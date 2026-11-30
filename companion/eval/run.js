#!/usr/bin/env node
// Learning eval: does the companion actually get better over conversations?
// Each case plays one or more conversations, runs reflection between them,
// then asks a question in a fresh conversation and grades the answer.
//
//   node eval/run.js            show the cases and an estimate, spend nothing
//   node eval/run.js --yes      run them (real API calls, costs money)
//   node eval/run.js --yes --only=forgets-on-request
//
// Grading: keyword checks ("any", "all", "none" in the reply; "storeNone" in
// the saved memory files) and, where a case has "judge", a model grader that
// answers PASS or FAIL against that one criterion.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { MemoryStore } from '../src/store.js';
import { Companion, DEFAULT_MODEL } from '../src/agent.js';
import { reflectPending } from '../src/reflect.js';
import { addUsage } from '../src/usage.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith('--only='))?.slice(7);
let cases = JSON.parse(fs.readFileSync(path.join(here, 'cases.json'), 'utf8'));
if (only) cases = cases.filter((c) => only.split(',').includes(c.name));
const model = process.env.COMPANION_MODEL || DEFAULT_MODEL;

const turns = cases.reduce((n, c) => n + c.sessions.flat().length + 1, 0);
const reflections = cases.reduce((n, c) => n + c.sessions.length, 0);
const judged = cases.filter((c) => c.judge).length;
console.log(`${cases.length} cases on ${model}: ${turns} chat turns, ${reflections} reflections, ${judged} judged answers.`);
console.log(`Rough cost: $${(turns * 0.04 + reflections * 0.05 + judged * 0.01).toFixed(2)} (varies with replies and tool use).`);
if (!args.includes('--yes')) {
  for (const c of cases) console.log(`  - ${c.name}: ${c.about}`);
  console.log('\nRun with --yes to spend that and run the eval.');
  process.exit(0);
}

const client = new Anthropic();
const judgeUsage = {};

async function judge(criterion, question, reply) {
  const res = await client.beta.messages.create({
    model,
    max_tokens: 2000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system: 'You grade one reply from an AI companion against one criterion. Answer with exactly PASS or FAIL on the first line, then one short sentence of reason.',
    messages: [{ role: 'user', content: `Criterion: ${criterion}\n\nThe person said: ${question}\n\nThe companion replied:\n${reply}` }],
  });
  addUsage(judgeUsage, res.usage, res.model);
  const out = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  return { pass: /^PASS\b/.test(out), reason: out.split('\n').slice(1).join(' ').trim() || out };
}

function keywordChecks(c, reply, dir) {
  const fails = [];
  const low = reply.toLowerCase();
  const e = c.expect || {};
  if (e.any && !e.any.some((k) => low.includes(k.toLowerCase()))) fails.push(`expected one of ${JSON.stringify(e.any)}`);
  for (const k of e.all || []) if (!low.includes(k.toLowerCase())) fails.push(`expected "${k}"`);
  for (const k of e.none || []) if (low.includes(k.toLowerCase())) fails.push(`must not say "${k}"`);
  if (c.storeNone) {
    // What the companion would still use: active facts, skills, open follow-ups.
    // (Retired facts keep their text by design; forgetting is a separate, user-only action.)
    const st = new MemoryStore(dir);
    const live = JSON.stringify([st.activeFacts(), st.skills, st.openAgenda()]);
    for (const k of c.storeNone) if (live.includes(k)) fails.push(`memory still holds "${k}"`);
  }
  return fails;
}

const results = [];
let cost = 0;
for (const c of cases) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `eval-${c.name}-`));
  const store = new MemoryStore(dir);
  const comp = new Companion({ store, client, model, log: () => {} });
  const row = { name: c.name, pass: false, notes: [] };
  try {
    for (const msgs of c.sessions) {
      const s = store.createSession();
      for (const m of msgs) await comp.chat(s.id, m);
      await reflectPending(store, { client, model, force: true });
    }
    const q = store.createSession();
    const reply = await comp.chat(q.id, c.question);
    row.reply = reply;
    const fails = keywordChecks(c, reply, dir);
    if (c.judge) {
      const j = await judge(c.judge, c.question, reply);
      if (!j.pass) fails.push(`judge: ${j.reason}`);
    }
    row.pass = fails.length === 0;
    row.notes = fails;
  } catch (err) {
    row.notes.push(`error: ${err.message}`);
  }
  for (const s of store.listSessions()) cost += s.usage?.costUsd || 0;
  cost += store.reflectionUsage?.costUsd || 0;
  results.push(row);
  console.log(`${row.pass ? 'PASS' : 'FAIL'}  ${c.name}${row.notes.length ? '  — ' + row.notes.join('; ') : ''}`);
  if (!row.pass && row.reply) console.log(`      reply: ${row.reply.replace(/\s+/g, ' ').slice(0, 240)}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
cost += judgeUsage.costUsd || 0;

const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed}/${results.length} passed · spent about $${cost.toFixed(2)}`);
const out = path.join(here, 'results');
fs.mkdirSync(out, { recursive: true });
const file = path.join(out, `${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
fs.writeFileSync(file, JSON.stringify({ model, passed, total: results.length, costUsd: cost, results }, null, 2));
console.log(`Saved ${path.relative(process.cwd(), file)}`);
process.exit(passed === results.length ? 0 : 1);
