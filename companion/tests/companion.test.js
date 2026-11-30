import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { MemoryStore } from '../src/store.js';
import { recall } from '../src/recall.js';
import { bm25, tokenize } from '../src/text.js';
import { Companion, echoable, looksSecret } from '../src/agent.js';
import { applyReflection, reflectSession, reflectPending, transcriptText } from '../src/reflect.js';
import { createServer } from '../src/server.js';
import { fakeClient, text, think, use, emptyReflection, checkSystemPlacement } from './fake-client.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'companion-test-'));
const quiet = () => {};

// ---- store ---------------------------------------------------------------

test('facts: add, duplicate counts as confirmation, revise keeps history, retire', () => {
  const st = new MemoryStore(tmp());
  const { fact } = st.addFact({ text: 'Has a sister named Maya who lives in Lisbon.', kind: 'relationship', source: { quote: 'my sister Maya' } });
  const again = st.addFact({ text: 'has a sister named Maya, lives in Lisbon', kind: 'relationship' });
  assert.equal(again.duplicate, true);
  assert.equal(st.activeFacts().length, 1);
  assert.equal(st.getFact(fact.id).confirmations, 2);

  st.reviseFact(fact.id, { text: 'Has a sister named Maya who lives in Porto.', reason: 'Maya moved' });
  const f = st.getFact(fact.id);
  assert.equal(f.text, 'Has a sister named Maya who lives in Porto.');
  assert.equal(f.history[0].text, 'Has a sister named Maya who lives in Lisbon.');

  st.retireFact(fact.id, { reason: 'wrong person' });
  assert.equal(st.activeFacts().length, 0);
  assert.equal(st.getFact(fact.id).status, 'retired');
  assert.throws(() => st.reviseFact(fact.id, { text: 'x' }), /no active fact/);
});

test('facts: forget deletes the fact and scrubs its text from the journal', () => {
  const dir = tmp();
  const st = new MemoryStore(dir);
  const { fact } = st.addFact({ text: 'Is training for the Berlin marathon.', kind: 'goal' });
  st.forgetFact(fact.id);
  assert.equal(st.getFact(fact.id), null);
  const onDisk = fs.readFileSync(path.join(dir, 'facts.json'), 'utf8') + fs.readFileSync(path.join(dir, 'journal.json'), 'utf8');
  assert.ok(!onDisk.includes('Berlin'), 'forgotten text must not remain on disk');
});

test('store persists and reloads; corrupt files are set aside, not lost', () => {
  const dir = tmp();
  const st = new MemoryStore(dir);
  st.addFact({ text: 'Prefers tea over coffee.', kind: 'preference' });
  assert.equal(new MemoryStore(dir).activeFacts().length, 1);
  fs.writeFileSync(path.join(dir, 'skills.json'), '{not json');
  const orig = console.error;
  console.error = quiet;
  const st2 = new MemoryStore(dir);
  console.error = orig;
  assert.deepEqual(st2.skills, []);
  assert.ok(fs.readdirSync(dir).some((f) => f.startsWith('skills.json.corrupt-')));
});

test('profile puts pinned facts first and respects the limit', () => {
  const st = new MemoryStore(tmp());
  const ids = ['Likes jazz.', 'Works as a nurse.', 'Lives in York.'].map((t) => st.addFact({ text: t, kind: 'other' }).fact.id);
  st.pinFact(ids[0], true);
  const p = st.profile(2);
  assert.equal(p.length, 2);
  assert.equal(p[0].id, ids[0]);
});

test('session ids are validated (no path traversal)', () => {
  const st = new MemoryStore(tmp());
  assert.throws(() => st.getSession('../facts'), /bad session id/);
});

test('agenda dedupes open items', () => {
  const st = new MemoryStore(tmp());
  assert.ok(st.addAgenda('Ask how the interview on Friday went'));
  assert.equal(st.addAgenda('ask how the interview on friday went'), null);
});

// ---- search --------------------------------------------------------------

test('tokenize drops stopwords and stems', () => {
  assert.deepEqual(tokenize("I'm running the marathons"), ['runn', 'marathon']);
});

test('bm25 ranks the matching doc first', () => {
  const r = bm25(
    [
      { id: 'a', text: 'Prefers tea over coffee' },
      { id: 'b', text: 'Has a dog called Biscuit' },
    ],
    'what is my dog called',
  );
  assert.equal(r[0].id, 'b');
  assert.equal(r.length, 1);
});

test('recall searches facts, skills and past conversations, but not the current one', () => {
  const st = new MemoryStore(tmp());
  st.addFact({ text: 'Has a dog called Biscuit.', kind: 'relationship' });
  st.addSkill({ title: 'Plan their week', whenToUse: 'Sunday planning', steps: ['List fixed events', 'Pick three priorities'] });
  const old = st.createSession();
  old.messages.push({ role: 'user', content: 'My landlord is raising the rent in January' });
  st.saveSession(old);
  const cur = st.createSession();
  cur.messages.push({ role: 'user', content: 'landlord rent again' });
  st.saveSession(cur);

  assert.equal(recall(st, 'dog Biscuit')[0].type, 'fact');
  assert.equal(recall(st, 'plan my week priorities')[0].type, 'skill');
  const hits = recall(st, 'landlord rent', { excludeSession: cur.id });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].sessionId, old.id);
});

// ---- agent loop ------------------------------------------------------------

test('chat: runs a remember tool, saves the fact, and replays thinking blocks unchanged', async () => {
  const st = new MemoryStore(tmp());
  const client = fakeClient({
    turns: [
      { content: [think(), use('remember', { text: 'Has a dog called Biscuit.', kind: 'relationship', quote: 'my dog Biscuit' })] },
      { content: [think(), text('Biscuit is a great name.')] },
    ],
  });
  const c = new Companion({ store: st, client, log: quiet });
  const s = st.createSession();
  const events = [];
  const reply = await c.chat(s.id, 'My dog Biscuit chewed my shoe', (e) => events.push(e));

  assert.equal(reply, 'Biscuit is a great name.');
  assert.equal(st.activeFacts()[0].text, 'Has a dog called Biscuit.');
  assert.equal(st.activeFacts()[0].sources[0].quote, 'my dog Biscuit');
  assert.ok(events.some((e) => e.type === 'tool' && e.name === 'remember' && e.summary.includes('Biscuit')));

  const second = client.calls[1];
  assert.equal(second.model, 'claude-opus-5-5');
  assert.equal(second.fallbacks, 'default');
  assert.deepEqual(second.betas, ['server-side-fallback-2026-07-01']);
  assert.deepEqual(second.messages.map((m) => m.role), ['user', 'system', 'assistant', 'user']);
  assert.equal(second.messages[2].content[0].type, 'thinking');
  assert.equal(second.messages[3].content[0].type, 'tool_result');
  checkSystemPlacement(second.messages);

  // Every tool declares a full schema and streams its input.
  for (const t of second.tools) {
    assert.equal(t.eager_input_streaming, true);
    assert.deepEqual(t.input_schema.required, Object.keys(t.input_schema.properties));
  }
  // The system prompt has no dates or memory in it, so it caches.
  assert.ok(!/20\d\d-\d\d-\d\d/.test(second.system));
  const saved = st.getSession(s.id);
  assert.equal(saved.messages.length, 5);
  assert.equal(saved.usage.calls, 2);
  assert.ok(saved.usage.costUsd > 0);
});

test('chat: first turn gets the profile and follow-ups; later turns only new relevant memories', async () => {
  const st = new MemoryStore(tmp());
  st.addFact({ text: 'Works night shifts as a nurse.', kind: 'identity' });
  const dog = st.addFact({ text: 'Has a dog called Biscuit.', kind: 'relationship' }).fact;
  st.addAgenda('Ask how the exam went.');
  const client = fakeClient({ turns: [{ content: [text('Hi!')] }, { content: [text('Ha.')] }, { content: [text('Ok.')] }] });
  const c = new Companion({ store: st, client, log: quiet });
  const s = st.createSession();

  await c.chat(s.id, 'hello');
  const ctx1 = client.calls[0].messages[1].content;
  assert.match(ctx1, /night shifts/);
  assert.match(ctx1, /Ask how the exam went/);

  await c.chat(s.id, 'what did biscuit the dog do');
  const ctx2 = client.calls[1].messages.at(-1).content;
  assert.doesNotMatch(ctx2, /What you believe about them/);
  assert.doesNotMatch(ctx2, /Biscuit/, 'already shown in the profile, so not repeated');
  checkSystemPlacement(client.calls[1].messages);
  assert.ok(st.getSession(s.id).shownIds.includes(dog.id));
});

test('chat: refuses to store secrets', async () => {
  const st = new MemoryStore(tmp());
  const client = fakeClient({
    turns: [{ content: [use('remember', { text: 'Bank password is: hunter2', kind: 'other', quote: '' })] }, { content: [text("I won't keep that.")] }],
  });
  const c = new Companion({ store: st, client, log: quiet });
  const s = st.createSession();
  const events = [];
  await c.chat(s.id, 'remember my bank password is hunter2', (e) => events.push(e));
  assert.equal(st.facts.length, 0);
  assert.match(events.find((e) => e.type === 'tool').error, /Secrets are never stored/);
  assert.equal(client.calls[1].messages.at(-1).content[0].is_error, true);
});

test('looksSecret catches common secret shapes but not ordinary sentences', () => {
  assert.ok(looksSecret('card 4111 1111 1111 1111'));
  assert.ok(looksSecret('my PIN is 4821'));
  assert.ok(looksSecret('sk-ant-api03-abcdefghijklmnop'));
  assert.ok(!looksSecret('Ran 10 km on 2026-11-29 in 52 minutes.'));
  assert.ok(!looksSecret('Thinks the password policy at work is annoying.'));
});

test('chat: invalid tool input is returned as an error, not run', async () => {
  const st = new MemoryStore(tmp());
  const client = fakeClient({ turns: [{ content: [use('remember', { text: 'x', kind: 'not-a-kind' })] }, { content: [text('ok')] }] });
  const c = new Companion({ store: st, client, log: quiet });
  const s = st.createSession();
  await c.chat(s.id, 'hi');
  assert.equal(st.facts.length, 0);
  assert.match(client.calls[1].messages.at(-1).content[0].content, /invalid input/);
});

test('chat: an interrupted tool call is repaired on the next turn', async () => {
  const st = new MemoryStore(tmp());
  const s = st.createSession();
  s.messages.push({ role: 'user', content: 'hi' }, { role: 'assistant', content: [use('recall', { query: 'x' })] });
  st.saveSession(s);
  const client = fakeClient({ turns: [{ content: [text('Sorry, where were we?')] }] });
  await new Companion({ store: st, client, log: quiet }).chat(s.id, 'hello?');
  const userMsg = client.calls[0].messages[2];
  assert.equal(userMsg.content[0].type, 'tool_result');
  assert.equal(userMsg.content[0].tool_use_id, s.messages[1].content[0].id);
  assert.equal(userMsg.content[1].text, 'hello?');
});

test('chat: max_tokens never runs a possibly truncated tool call', async () => {
  const st = new MemoryStore(tmp());
  const client = fakeClient({ turns: [{ stop_reason: 'max_tokens', content: [text('Let me'), use('remember', { text: 'Half a', kind: 'other', quote: '' })] }] });
  const s = st.createSession();
  await new Companion({ store: st, client, log: quiet }).chat(s.id, 'hi');
  assert.equal(st.facts.length, 0);
  assert.ok(st.getSession(s.id).messages.at(-1).content.every((b) => b.type !== 'tool_use'));
});

test('chat: one message at a time per conversation', async () => {
  const st = new MemoryStore(tmp());
  const client = fakeClient({ turns: [{ content: [text('a')] }] });
  const c = new Companion({ store: st, client, log: quiet });
  const s = st.createSession();
  const p = c.chat(s.id, 'one');
  await assert.rejects(c.chat(s.id, 'two'), /already answering/);
  await p;
});

test('echoable drops pre-fallback thinking and tool_use, keeps text and the boundary', () => {
  const content = [think(), text('Partial '), use('recall', { query: 'a' }), { type: 'fallback', from: {}, to: {} }, think(), text('Rest')];
  assert.deepEqual(echoable(content).map((b) => b.type), ['text', 'fallback', 'thinking', 'text']);
  assert.equal(echoable([think(), text('x')]).length, 2);
});

// ---- reflection ------------------------------------------------------------

test('applyReflection adds, revises, merges, retires and skips unknown ids', () => {
  const st = new MemoryStore(tmp());
  const a = st.addFact({ text: 'Lives in Leeds.', kind: 'identity' }).fact;
  const b = st.addFact({ text: 'Enjoys bouldering.', kind: 'preference' }).fact;
  const c = st.addFact({ text: 'Goes climbing on weekends.', kind: 'preference' }).fact;
  const changed = applyReflection(
    st,
    emptyReflection({
      add: [{ text: 'Starts a new job on 2026-12-01.', kind: 'event', evidence: 'start Monday' }],
      revise: [{ id: a.id, text: 'Lives in York (moved from Leeds in November 2026).', reason: 'moved' }, { id: 'f_0000000000', text: 'x', reason: '' }],
      merge: [{ keep_id: b.id, remove_ids: [c.id], text: 'Enjoys bouldering, usually on weekends.' }],
      skills: [{ title: 'Weekly plan', when_to_use: 'Sunday evenings', steps: ['Review calendar', 'Pick 3 priorities'] }],
      followups: ['Ask how the first week at the new job went.'],
    }),
    'c_0000000000',
  );
  assert.equal(changed.added, 1);
  assert.equal(changed.revised, 1);
  assert.equal(changed.merged, 1);
  assert.deepEqual(changed.skipped, ['revise f_0000000000']);
  assert.equal(st.getFact(c.id).status, 'retired');
  assert.equal(st.getFact(b.id).confirmations, 2);
  assert.match(st.getFact(a.id).text, /York/);
  assert.equal(st.skills.length, 1);
  assert.equal(st.openAgenda().length, 1);
});

test('reflectSession sends the transcript and notes, then marks the session reflected', async () => {
  const st = new MemoryStore(tmp());
  st.addFact({ text: 'Prefers short answers.', kind: 'preference' });
  const client = fakeClient({
    turns: [{ content: [text('Good luck with the interview!')] }],
    reflections: [emptyReflection({ summary: 'Talked about an interview.', followups: ['Ask how the interview on 2026-12-04 went.'] })],
  });
  const comp = new Companion({ store: st, client, log: quiet });
  const s = st.createSession();
  await comp.chat(s.id, 'I have a job interview on Friday');
  const r = await reflectSession(st, st.getSession(s.id), { client });
  assert.equal(r.summary, 'Talked about an interview.');
  const prompt = client.parseCalls[0].messages[0].content;
  assert.match(prompt, /Prefers short answers/);
  assert.match(prompt, /THEM: I have a job interview on Friday/);
  assert.doesNotMatch(prompt, /Memory context/, 'system context is not part of the transcript');
  assert.equal(client.parseCalls[0].fallbacks, 'default');
  const saved = st.getSession(s.id);
  assert.equal(saved.reflected, true);
  assert.equal(saved.reflectedUpTo, saved.messages.length);
  assert.equal(st.journal.at(-1).kind, 'reflection');
  assert.equal(transcriptText(saved, saved.reflectedUpTo), '');
});

test('reflectPending skips recent conversations unless forced, and busy ones always', async () => {
  const st = new MemoryStore(tmp());
  const s = st.createSession();
  s.messages.push({ role: 'user', content: 'hello there' });
  st.saveSession(s);
  const client = fakeClient({ reflections: [emptyReflection()] });
  assert.equal((await reflectPending(st, { client })).length, 0);
  assert.equal((await reflectPending(st, { client, force: true, skip: new Set([s.id]) })).length, 0);
  const res = await reflectPending(st, { client, force: true });
  assert.equal(res.length, 1);
  assert.equal(res[0].summary, 'chat');
});

// ---- server ----------------------------------------------------------------

async function withServer(fn, turns = []) {
  const st = new MemoryStore(tmp());
  const client = fakeClient({ turns });
  const companion = new Companion({ store: st, client, log: quiet });
  const server = createServer({ store: st, companion, reflectOpts: { client }, log: quiet });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://localhost:${server.address().port}`;
  const call = (p, opts = {}) => fetch(base + p, { ...opts, headers: { 'content-type': 'application/json', 'x-companion': '1', ...(opts.headers || {}) } });
  try {
    await fn({ call, base, st });
  } finally {
    server.close();
  }
}

test('server: serves the UI and rejects foreign hosts, missing headers and path traversal', () =>
  withServer(async ({ call, base }) => {
    assert.equal((await fetch(base + '/')).status, 200);
    assert.match(await (await fetch(base + '/app.js')).text(), /loadMemory/);
    // fetch() can't override Host, so use a raw request (DNS-rebinding check).
    const status = await new Promise((resolve, reject) => {
      const u = new URL(base);
      http.get({ host: '127.0.0.1', port: u.port, path: '/api/state', headers: { host: 'evil.example' } }, (r) => resolve(r.statusCode)).on('error', reject);
    });
    assert.equal(status, 403);
    assert.equal((await fetch(base + '/api/sessions', { method: 'POST' })).status, 403);
    assert.equal((await fetch(base + '/%2e%2e/package.json')).status, 404);
    assert.equal((await call('/api/memory/f_0000000000', { method: 'DELETE' })).status, 404);
  }));

test('server: chat streams events and memory edits round-trip', () =>
  withServer(
    async ({ call, st }) => {
      const s = await (await call('/api/sessions', { method: 'POST', body: '{}' })).json();
      const res = await call(`/api/sessions/${s.id}/chat`, { method: 'POST', body: JSON.stringify({ text: 'I love hiking in the Peak District' }) });
      const events = (await res.text()).split('\n\n').filter(Boolean).map((l) => JSON.parse(l.slice(6)));
      assert.deepEqual(events.map((e) => e.type), ['tool', 'text', 'done']);

      const view = await (await call(`/api/sessions/${s.id}`)).json();
      assert.deepEqual(view.turns.map((t) => t.role), ['user', 'assistant']);
      assert.equal(view.turns[1].tools[0].name, 'remember');

      const mem = await (await call('/api/memory')).json();
      const id = mem.facts[0].id;
      await call(`/api/memory/${id}`, { method: 'PATCH', body: JSON.stringify({ text: 'Loves hiking, especially in the Peak District.', pinned: true }) });
      assert.equal(st.getFact(id).pinned, true);
      assert.equal(st.getFact(id).history[0].by, 'you');
      await call(`/api/memory/${id}`, { method: 'DELETE' });
      assert.equal(st.facts.length, 0);

      assert.equal((await call('/api/wipe', { method: 'POST', body: '{}' })).status, 400);
      assert.equal((await call('/api/wipe', { method: 'POST', body: JSON.stringify({ confirm: 'wipe' }) })).status, 200);
      assert.equal(st.listSessions().length, 0);
    },
    [
      { content: [use('remember', { text: 'Loves hiking in the Peak District.', kind: 'preference', quote: 'I love hiking' })] },
      { content: [text('Nice, which trail is your favourite?')] },
    ],
  ));

// ---- forgetting a topic ----------------------------------------------------

test('forget tool clears notes and blocks past mentions from recall and reflection, storing no plain text', async () => {
  const dir = tmp();
  const st = new MemoryStore(dir);
  st.addFact({ text: 'Their ex is called Dan; they broke up in summer 2026.', kind: 'relationship' });
  st.addFact({ text: 'Has a dog called Biscuit.', kind: 'relationship' });
  const old = st.createSession();
  old.messages.push({ role: 'user', content: 'My ex Dan texted me again today' });
  st.saveSession(old);
  assert.equal(recall(st, 'ex Dan texted').length, 2, 'before forgetting, both the note and the old chat match');

  const client = fakeClient({ turns: [{ content: [use('forget', { terms: ['Dan'] })] }, { content: [text('Done.')] }] });
  const s = st.createSession();
  await new Companion({ store: st, client, log: quiet }).chat(s.id, 'please forget everything about Dan');

  assert.equal(st.activeFacts().length, 1);
  assert.deepEqual(recall(st, 'ex Dan texted', { excludeSession: s.id }), []);
  assert.equal(recall(st, 'dog Biscuit')[0].type, 'fact');
  const disk = ['facts.json', 'journal.json', 'forgotten.json'].map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('');
  assert.ok(!disk.includes('Dan'), 'forgotten words are not stored in memory files');
  assert.ok(!transcriptText(st.getSession(old.id), 0, st).includes('Dan'));
  const r = applyReflection(st, emptyReflection({ add: [{ text: 'Ex is called Dan.', kind: 'relationship', evidence: '' }] }), s.id);
  assert.equal(r.added, 0);
  assert.equal(new MemoryStore(dir).isBlocked('Dan called'), true, 'block list survives a restart');
});

test('chat: a dropped stream is retried once; API and setup errors are not', async () => {
  const st = new MemoryStore(tmp());
  const s = st.createSession();
  const dropped = fakeClient({ turns: [{ throw: new TypeError('terminated') }, { content: [text('Back.')] }] });
  assert.equal(await new Companion({ store: st, client: dropped, log: quiet }).chat(s.id, 'hi'), 'Back.');

  const s2 = st.createSession();
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const noAuth = fakeClient({ turns: [{ throw: new Anthropic.AnthropicError('Could not resolve authentication method.') }, { content: [text('never')] }] });
  await assert.rejects(new Companion({ store: st, client: noAuth, log: quiet }).chat(s2.id, 'hi'), /authentication/);
  assert.equal(noAuth.calls.length, 1);
});

test('chat: after a failed turn, the next message still produces a valid request', async () => {
  const st = new MemoryStore(tmp());
  const s = st.createSession();
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = fakeClient({ turns: [{ throw: new Anthropic.AnthropicError('boom') }, { content: [text('Here now.')] }] });
  const c = new Companion({ store: st, client, log: quiet });
  await assert.rejects(c.chat(s.id, 'first try'));
  assert.equal(await c.chat(s.id, 'second try'), 'Here now.');
  const msgs = client.calls[1].messages;
  assert.deepEqual(msgs.map((m) => m.role), ['user', 'user', 'system']);
  checkSystemPlacement(msgs);
});
