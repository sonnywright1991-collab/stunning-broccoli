// The conversation loop: a streaming Messages API call with the memory tools,
// run until the model stops calling tools. Session history is append-only
// (thinking blocks are passed back unchanged), and every step is saved to
// disk, so a crash mid-turn loses nothing and the next turn repairs it.

import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { FACT_KINDS } from './store.js';
import { recall, formatRecall } from './recall.js';
import { chatSystemPrompt, memoryContext } from './prompts.js';
import { addUsage } from './usage.js';

export const DEFAULT_MODEL = 'claude-opus-5-5';
const BETAS = ['server-side-fallback-2026-07-01'];
const MAX_STEPS = 10;

// Text that looks like a secret is refused before it reaches memory.
const SECRETY = [
  /\b(?:\d[ -]?){13,19}\b/, // card-like digit runs
  /\b(?:password|passcode|passwd|pin)\b\s*(?:is|:|=)/i,
  /\b(?:sk|pk|ghp|xox[bp])[-_][A-Za-z0-9_-]{10,}/, // API-key-like tokens
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];
export const looksSecret = (t) => SECRETY.some((re) => re.test(t));

const S = {
  recall: z.object({ query: z.string().min(1) }),
  remember: z.object({ text: z.string().min(1), kind: z.enum(FACT_KINDS), quote: z.string() }),
  revise_memory: z.object({ id: z.string(), new_text: z.string().min(1), reason: z.string() }),
  retire_memory: z.object({ id: z.string(), reason: z.string() }),
  save_skill: z.object({ title: z.string().min(1), when_to_use: z.string(), steps: z.array(z.string()).min(1) }),
  skill_feedback: z.object({ id: z.string(), worked: z.boolean(), note: z.string() }),
  forget: z.object({ terms: z.array(z.string().min(1)).min(1) }),
  add_followup: z.object({ text: z.string().min(1) }),
  close_followup: z.object({ id: z.string() }),
};

const str = (description) => ({ type: 'string', description });
const tool = (name, description, properties) => ({
  name,
  description,
  eager_input_streaming: true,
  input_schema: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false },
});

export const TOOLS = [
  tool('recall', 'Search your memory: saved facts, saved skills and past conversations. Returns the best matches with ids and dates.', {
    query: str('Keywords to search for, e.g. "sister wedding date" or "weekly plan format".'),
  }),
  tool('remember', 'Save one durable fact about the person. Near-duplicates of an existing note count as a confirmation instead of a new note.', {
    text: str('Short standalone third-person sentence, e.g. "Has a sister, Maya, who lives in Lisbon."'),
    kind: { type: 'string', enum: FACT_KINDS, description: 'Category of the fact.' },
    quote: str('Their own words this is based on (empty string if none).'),
  }),
  tool('revise_memory', 'Rewrite a saved fact that is outdated or was wrong. The old wording is kept in its history.', {
    id: str('Fact id, e.g. f_1a2b3c4d5e.'),
    new_text: str('The corrected fact as a standalone sentence.'),
    reason: str('Why it changed, e.g. "they said they moved in October 2026".'),
  }),
  tool('retire_memory', 'Mark a saved fact as no longer true, or as something they asked you to forget.', {
    id: str('Fact id.'),
    reason: str('Why it is being retired.'),
  }),
  tool('save_skill', 'Save a multi-step procedure that worked for them and that they will likely want again.', {
    title: str('Short name, e.g. "Plan their week".'),
    when_to_use: str('When this applies.'),
    steps: { type: 'array', items: { type: 'string' }, description: 'The steps, in order.' },
  }),
  tool('skill_feedback', 'After reusing a saved skill, record whether it worked and what to change.', {
    id: str('Skill id, e.g. s_1a2b3c4d5e.'),
    worked: { type: 'boolean', description: 'Did it work for them this time?' },
    note: str('What to keep or change next time (empty string if nothing).'),
  }),
  tool('forget', 'They asked you to forget something. Clears every note about it and stops past conversations about it from being recalled. Pass the key words that identify it.', {
    terms: { type: 'array', items: { type: 'string' }, description: 'Key words or names that identify what to forget, e.g. ["Dan"] or ["night terrors"].' },
  }),
  tool('add_followup', 'Note something to check with them in a future conversation.', {
    text: str('e.g. "Ask how the job interview on 2026-12-04 went."'),
  }),
  tool('close_followup', 'Close a follow-up item once you have raised it.', { id: str('Follow-up id, e.g. a_1a2b3c4d5e.') }),
];

// Content blocks to replay after a mid-output fallback: blocks before the last
// fallback boundary other than text and paired server-tool blocks are dropped,
// and the fallback block itself stays where it was.
export function echoable(content) {
  const last = content.map((b) => b.type).lastIndexOf('fallback');
  if (last < 0) return content;
  const resultIds = new Set(content.filter((b) => b.tool_use_id && b.type.endsWith('_tool_result')).map((b) => b.tool_use_id));
  return content.filter((b, i) => {
    if (i >= last) return true;
    if (b.type === 'text') return true;
    if (b.type === 'server_tool_use') return resultIds.has(b.id);
    if (b.type.endsWith('_tool_result')) return true;
    return false;
  });
}

function pendingToolUses(messages) {
  const last = messages[messages.length - 1];
  if (!last || last.role !== 'assistant' || !Array.isArray(last.content)) return [];
  return last.content.filter((b) => b.type === 'tool_use');
}

export class Companion {
  constructor({ store, client, model = DEFAULT_MODEL, effort = 'medium', name = 'Wren', log = () => {} }) {
    this.store = store;
    this.client = client || new Anthropic();
    this.model = model;
    this.effort = effort;
    this.name = name;
    this.system = chatSystemPrompt(name);
    this.log = log;
    this.busy = new Set();
  }

  runTool(name, input, session) {
    const schema = S[name];
    if (!schema) return { error: `unknown tool ${name}` };
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { error: `invalid input: ${parsed.error.issues.map((i) => i.path.join('.') + ' ' + i.message).join('; ')}` };
    const a = parsed.data;
    const source = { sessionId: session.id };
    const st = this.store;
    switch (name) {
      case 'recall': {
        const items = recall(st, a.query, { excludeSession: session.id });
        return { text: formatRecall(items), summary: `searched memory for "${a.query}" (${items.length} found)` };
      }
      case 'remember': {
        if (looksSecret(a.text) || looksSecret(a.quote)) return { error: 'Refused: that looks like a password, number or key. Secrets are never stored.' };
        const { fact, duplicate } = st.addFact({ text: a.text, kind: a.kind, source: { ...source, quote: a.quote } });
        return duplicate
          ? { text: `Already known as [${fact.id}] "${fact.text}"; counted as a confirmation.`, summary: `confirmed: ${fact.text}`, factId: fact.id }
          : { text: `Saved as [${fact.id}].`, summary: `remembered: ${fact.text}`, factId: fact.id };
      }
      case 'revise_memory': {
        if (looksSecret(a.new_text)) return { error: 'Refused: that looks like a secret.' };
        const f = st.reviseFact(a.id, { text: a.new_text, reason: a.reason, source });
        return { text: `Updated [${f.id}].`, summary: `updated: ${f.text}`, factId: f.id };
      }
      case 'retire_memory': {
        const f = st.retireFact(a.id, { reason: a.reason });
        return { text: `Retired [${f.id}].`, summary: `no longer believes: ${f.text}`, factId: f.id };
      }
      case 'save_skill': {
        const { skill, duplicate } = st.addSkill({ title: a.title, whenToUse: a.when_to_use, steps: a.steps, sessionId: session.id });
        return { text: `${duplicate ? 'Refined existing' : 'Saved'} skill [${skill.id}].`, summary: `${duplicate ? 'refined' : 'learned'} skill: ${skill.title}` };
      }
      case 'skill_feedback': {
        const s = st.skillFeedback(a.id, { worked: a.worked, note: a.note });
        return { text: `Recorded (${s.worked}/${s.uses} worked).`, summary: `skill ${a.worked ? 'worked' : "didn't work"}: ${s.title}` };
      }
      case 'forget': {
        const ids = st.forgetTopic(a.terms);
        return { text: `Forgotten: cleared ${ids.length} note(s); past mentions will not be recalled.`, summary: `forgot something you asked me to (${ids.length} note(s))` };
      }
      case 'add_followup': {
        const item = st.addAgenda(a.text, session.id);
        return item ? { text: `Noted as [${item.id}].`, summary: `will follow up: ${a.text}` } : { text: 'Already on the follow-up list.' };
      }
      case 'close_followup': {
        st.closeAgenda(a.id);
        return { text: 'Closed.', summary: '' };
      }
    }
  }

  // Per-turn context: the full profile on the first turn, then only memories
  // relevant to this message that the session hasn't seen yet.
  contextFor(session, userText) {
    const st = this.store;
    const firstTurn = !session.messages.some((m) => m.role === 'assistant');
    const shown = new Set(session.shownIds);
    const profile = firstTurn ? st.profile() : [];
    for (const f of profile) shown.add(f.id);
    const hits = recall(st, userText, { k: 6, excludeSession: session.id }).filter((h) => !shown.has(h.id) && h.score > 1);
    for (const h of hits) shown.add(h.id);
    session.shownIds = [...shown];
    return memoryContext({
      profile,
      relevant: hits.length ? formatRecall(hits) : '',
      agenda: firstTurn ? st.openAgenda() : [],
      skills: firstTurn ? st.skills : [],
      now: new Date().toString(),
      firstTurn,
    });
  }

  push(session, msg) {
    session.messages.push(msg);
    session.times[session.messages.length - 1] = new Date().toISOString();
    session.reflected = false;
    this.store.saveSession(session);
  }

  // onEvent receives {type: 'text', text} | {type: 'tool', name, summary, error} | {type: 'notice', text}
  async chat(sessionId, userText, onEvent = () => {}) {
    if (this.busy.has(sessionId)) throw new Error('this conversation is already answering a message');
    this.busy.add(sessionId);
    try {
      return await this.#chat(sessionId, String(userText), onEvent);
    } finally {
      this.busy.delete(sessionId);
    }
  }

  async #chat(sessionId, userText, onEvent) {
    const session = this.store.getSession(sessionId);

    // If the last turn failed before any reply, its memory-context message is
    // left at the end; drop it so this turn's context follows this message.
    // (Nothing comes after it, so no thinking block depends on it.)
    while (session.messages.at(-1)?.role === 'system') {
      session.messages.pop();
      delete session.times[session.messages.length];
    }

    // Repair a turn that was interrupted between a tool call and its result.
    const dangling = pendingToolUses(session.messages);
    const content = dangling.length
      ? [
          ...dangling.map((t) => ({ type: 'tool_result', tool_use_id: t.id, is_error: true, content: 'Interrupted before this ran.' })),
          { type: 'text', text: userText },
        ]
      : userText;
    this.push(session, { role: 'user', content });
    this.push(session, { role: 'system', content: this.contextFor(session, userText) });

    let reply = '';
    let retries = 0;
    // One extra pass after the last allowed tool step, so the model always
    // gets to answer.
    for (let step = 0; step <= MAX_STEPS; step++) {
      const finalStep = step >= MAX_STEPS - 1;
      const replyBefore = reply;
      const stream = this.client.beta.messages.stream({
        model: this.model,
        max_tokens: 16000,
        betas: BETAS,
        fallbacks: 'default',
        cache_control: { type: 'ephemeral' },
        output_config: { effort: this.effort },
        system: this.system,
        tools: TOOLS,
        messages: session.messages,
      });
      stream.on('text', (text) => {
        reply += text;
        onEvent({ type: 'text', text });
      });

      let msg;
      try {
        msg = await stream.finalMessage();
      } catch (err) {
        // Retry once for a stream that dropped mid-way (a plain network error)
        // or streamed tool input that didn't parse (the SDK reports that as a
        // base AnthropicError, with no subclass). API errors, and setup errors
        // such as missing credentials, are not retried.
        const unparseable = err instanceof Anthropic.AnthropicError && !(err instanceof Anthropic.APIError) && /tool parameter JSON/.test(err.message);
        const dropped = !(err instanceof Anthropic.AnthropicError);
        if (!(unparseable || dropped) || retries++ >= 1) throw err;
        this.log(`[chat] stream failed (${err.message}); retrying`);
        onEvent({ type: 'notice', text: 'Connection hiccup; retrying.' });
        reply = replyBefore;
        step--;
        continue;
      }
      addUsage(session.usage, msg.usage, msg.model);

      if (msg.stop_reason === 'refusal') {
        const text = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('') || "I can't help with that one.";
        this.push(session, { role: 'assistant', content: [{ type: 'text', text }] });
        onEvent({ type: 'notice', text: 'The model declined to answer this message.' });
        return reply || text;
      }

      const out = echoable(msg.content);
      const toolUses = out.filter((b) => b.type === 'tool_use');

      if (msg.stop_reason === 'max_tokens') {
        // Never run a tool on input that may be truncated.
        const kept = out.filter((b) => b.type !== 'tool_use');
        this.push(session, { role: 'assistant', content: kept.length ? kept : [{ type: 'text', text: '…' }] });
        onEvent({ type: 'notice', text: 'The reply hit the length limit.' });
        return reply;
      }

      this.push(session, { role: 'assistant', content: out });

      if (msg.stop_reason === 'pause_turn') continue;
      if (!toolUses.length) return reply;

      const results = [];
      for (const t of toolUses) {
        let r;
        try {
          r = finalStep ? { error: 'Step limit reached; answer now without more tools.' } : this.runTool(t.name, t.input, session);
        } catch (err) {
          r = { error: err.message };
        }
        onEvent({ type: 'tool', name: t.name, summary: r.summary || '', error: r.error || '' });
        results.push({ type: 'tool_result', tool_use_id: t.id, content: r.error || r.text, ...(r.error ? { is_error: true } : {}) });
      }
      this.push(session, { role: 'user', content: results });
      if (reply && !reply.endsWith('\n')) {
        reply += '\n\n';
        onEvent({ type: 'text', text: '\n\n' });
      }
    }
    return reply;
  }
}
