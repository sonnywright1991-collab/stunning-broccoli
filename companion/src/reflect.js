// Reflection: re-read finished conversations and tidy memory. This is where
// most of the "learning" happens: facts get added, corrected, merged and
// retired; procedures become skills; open threads become follow-ups.

import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { FACT_KINDS, messageText } from './store.js';
import { REFLECT_SYSTEM } from './prompts.js';
import { looksSecret, DEFAULT_MODEL } from './agent.js';
import { addUsage } from './usage.js';

export const ReflectionSchema = z.object({
  summary: z.string().describe('One or two sentences: what the conversation was about.'),
  add: z.array(z.object({ text: z.string(), kind: z.enum(FACT_KINDS), evidence: z.string() })),
  revise: z.array(z.object({ id: z.string(), text: z.string(), reason: z.string() })),
  retire: z.array(z.object({ id: z.string(), reason: z.string() })),
  merge: z.array(z.object({ keep_id: z.string(), remove_ids: z.array(z.string()), text: z.string() })),
  skills: z.array(z.object({ title: z.string(), when_to_use: z.string(), steps: z.array(z.string()) })),
  followups: z.array(z.string()),
});

const IDLE_MS = 10 * 60e3;

export function transcriptText(session, from = 0, store = null) {
  const lines = [];
  const push = lines.push.bind(lines);
  lines.push = (line) => (store?.isBlocked(line) ? lines.length : push(line));
  session.messages.forEach((m, i) => {
    if (i < from) return;
    const when = (session.times?.[i] || '').slice(0, 16).replace('T', ' ');
    if (m.role === 'user') {
      const t = messageText(m).trim();
      if (t) lines.push(`[${when}] THEM: ${t}`);
    } else if (m.role === 'assistant' && Array.isArray(m.content)) {
      for (const b of m.content) {
        if (b.type === 'text' && b.text.trim()) lines.push(`[${when}] COMPANION: ${b.text.trim()}`);
        if (b.type === 'tool_use') lines.push(`[${when}] (companion used ${b.name}: ${JSON.stringify(b.input)})`);
      }
    }
  });
  return lines.join('\n');
}

export function notesText(store) {
  const facts = store.activeFacts();
  const out = ['CURRENT FACTS:'];
  out.push(facts.length ? facts.map((f) => `- [${f.id}] (${f.kind}, confirmed ${f.confirmations}x, updated ${f.updated.slice(0, 10)}) ${f.text}`).join('\n') : '- (none)');
  out.push('', 'CURRENT SKILLS:');
  out.push(store.skills.length ? store.skills.map((s) => `- [${s.id}] ${s.title}: ${s.whenToUse}`).join('\n') : '- (none)');
  out.push('', 'OPEN FOLLOW-UPS:');
  const ag = store.openAgenda();
  out.push(ag.length ? ag.map((a) => `- ${a.text}`).join('\n') : '- (none)');
  return out.join('\n');
}

// Apply a reflection to the store, skipping anything that refers to unknown
// ids or looks like a secret. Returns a count of what changed.
export function applyReflection(store, r, sessionId) {
  const by = 'reflection';
  const changed = { added: 0, revised: 0, retired: 0, merged: 0, skills: 0, followups: 0, skipped: [] };
  const active = (id) => store.getFact(id)?.status === 'active';

  for (const m of r.merge) {
    const others = m.remove_ids.filter((id) => id !== m.keep_id && active(id));
    if (!active(m.keep_id) || !others.length || looksSecret(m.text)) {
      changed.skipped.push(`merge ${m.keep_id}`);
      continue;
    }
    store.reviseFact(m.keep_id, { text: m.text, reason: `merged with ${others.join(', ')}`, by });
    const keep = store.getFact(m.keep_id);
    for (const id of others) {
      keep.confirmations += store.getFact(id).confirmations || 1;
      store.retireFact(id, { reason: `merged into ${m.keep_id}`, by });
    }
    store.saveFacts();
    changed.merged++;
  }
  for (const v of r.revise) {
    if (!active(v.id) || looksSecret(v.text)) { changed.skipped.push(`revise ${v.id}`); continue; }
    store.reviseFact(v.id, { text: v.text, reason: v.reason, by, source: { sessionId } });
    changed.revised++;
  }
  for (const t of r.retire) {
    if (!active(t.id)) { changed.skipped.push(`retire ${t.id}`); continue; }
    store.retireFact(t.id, { reason: t.reason, by });
    changed.retired++;
  }
  for (const a of r.add) {
    if (looksSecret(a.text) || looksSecret(a.evidence)) { changed.skipped.push('add (looked like a secret)'); continue; }
    if (store.isBlocked(a.text)) { changed.skipped.push('add (a forgotten topic)'); continue; }
    const { duplicate } = store.addFact({ text: a.text, kind: a.kind, source: { sessionId, quote: a.evidence }, by });
    if (!duplicate) changed.added++;
  }
  for (const s of r.skills) {
    if (!s.steps.length) continue;
    store.addSkill({ title: s.title, whenToUse: s.when_to_use, steps: s.steps, by, sessionId });
    changed.skills++;
  }
  for (const f of r.followups) if (store.addAgenda(f, sessionId)) changed.followups++;
  return changed;
}

export async function reflectSession(store, session, { client = new Anthropic(), model = DEFAULT_MODEL, effort = 'high' } = {}) {
  const from = session.reflectedUpTo || 0;
  const transcript = transcriptText(session, from, store);
  if (!transcript.includes('THEM:')) return { skipped: 'no messages from them' };
  const res = await client.beta.messages.parse({
    model,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort, format: betaZodOutputFormat(ReflectionSchema) },
    system: REFLECT_SYSTEM,
    messages: [
      {
        role: 'user',
        content: `${notesText(store)}\n\nCONVERSATION (started ${session.created.slice(0, 10)}${from ? '; earlier parts were already reflected on' : ''}):\n${transcript}\n\nUpdate the notes.`,
      },
    ],
  });
  addUsage((store.reflectionUsage ||= {}), res.usage, res.model);
  if (res.stop_reason === 'refusal' || !res.parsed_output) {
    return { error: `reflection returned no usable output (stop_reason: ${res.stop_reason})` };
  }
  const r = res.parsed_output;
  const changed = applyReflection(store, r, session.id);
  session.reflected = true;
  session.reflectedUpTo = session.messages.length;
  session.reflectedAt = new Date().toISOString();
  session.summary = r.summary;
  store.saveSession(session);
  store.log({
    kind: 'reflection',
    by: 'reflection',
    sessionId: session.id,
    summary: r.summary,
    changes: changed,
  });
  return { summary: r.summary, changed };
}

// Reflect on every conversation that has new messages and has been idle for
// a while (or all of them with force).
export async function reflectPending(store, opts = {}) {
  const now = Date.now();
  const results = [];
  for (const s of store.listSessions()) {
    if (s.reflected || opts.skip?.has(s.id)) continue;
    if (!opts.force && now - Date.parse(s.updated) < IDLE_MS) continue;
    try {
      results.push({ sessionId: s.id, ...(await reflectSession(store, s, opts)) });
    } catch (err) {
      results.push({ sessionId: s.id, error: err.message });
    }
  }
  return results;
}
