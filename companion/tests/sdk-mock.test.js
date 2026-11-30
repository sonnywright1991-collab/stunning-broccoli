// End-to-end through the real @anthropic-ai/sdk against a local mock of the
// Messages API (SSE streaming for chat, JSON for structured reflection). This
// checks that request shapes, streaming tool input and parsed output all work
// with the actual SDK, without spending API credits.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { MemoryStore } from '../src/store.js';
import { Companion } from '../src/agent.js';
import { reflectSession } from '../src/reflect.js';
import { checkSystemPlacement } from './fake-client.js';

function sse(res, events) {
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const [event, data] of events) res.write(`event: ${event}\ndata: ${JSON.stringify({ type: event, ...data })}\n\n`);
  res.end();
}

const start = (model) => ['message_start', { message: { id: 'msg_1', type: 'message', role: 'assistant', model, content: [], stop_reason: null, usage: { input_tokens: 50, output_tokens: 1 } } }];
const end = (stop_reason) => [
  ['message_delta', { delta: { stop_reason, stop_sequence: null }, usage: { output_tokens: 30 } }],
  ['message_stop', {}],
];

function mockApi() {
  const requests = [];
  let chatTurn = 0;
  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const c of req) body += c;
    const json = JSON.parse(body);
    requests.push({ path: req.url, headers: req.headers, body: json });
    if (json.stream) {
      chatTurn++;
      if (chatTurn === 1) {
        // A thinking block, then a tool call whose input arrives in pieces.
        const input = JSON.stringify({ text: 'Is learning Portuguese for a trip to Lisbon in March 2027.', kind: 'goal', quote: "I'm learning Portuguese" });
        return sse(res, [
          start(json.model),
          ['content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } }],
          ['content_block_delta', { index: 0, delta: { type: 'signature_delta', signature: 'sig123' } }],
          ['content_block_stop', { index: 0 }],
          ['content_block_start', { index: 1, content_block: { type: 'tool_use', id: 'toolu_1', name: 'remember', input: {} } }],
          ['content_block_delta', { index: 1, delta: { type: 'input_json_delta', partial_json: input.slice(0, 25) } }],
          ['content_block_delta', { index: 1, delta: { type: 'input_json_delta', partial_json: input.slice(25) } }],
          ['content_block_stop', { index: 1 }],
          ...end('tool_use'),
        ]);
      }
      return sse(res, [
        start(json.model),
        ['content_block_start', { index: 0, content_block: { type: 'text', text: '' } }],
        ['content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'Boa sorte! ' } }],
        ['content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'Lisbon in March is lovely.' } }],
        ['content_block_stop', { index: 0 }],
        ...end('end_turn'),
      ]);
    }
    // Structured reflection: the JSON comes back as a text block.
    const out = {
      summary: 'They are learning Portuguese for a March trip.',
      add: [{ text: 'Practises Portuguese with Duolingo every morning.', kind: 'preference', evidence: 'every morning on Duolingo' }],
      revise: [],
      retire: [],
      merge: [],
      skills: [],
      followups: ['Ask how the Portuguese is going.'],
    };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ id: 'msg_2', type: 'message', role: 'assistant', model: json.model, content: [{ type: 'text', text: JSON.stringify(out) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 400, output_tokens: 90 } }));
  });
  return { server, requests };
}

test('real SDK: streamed tool call, thinking replay, and structured reflection', async () => {
  const { server, requests } = mockApi();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const client = new Anthropic({ apiKey: 'test-key', baseURL: `http://127.0.0.1:${server.address().port}`, maxRetries: 0 });
  const store = new MemoryStore(fs.mkdtempSync(path.join(os.tmpdir(), 'companion-sdk-')));
  try {
    const c = new Companion({ store, client, log: () => {} });
    const s = store.createSession();
    let streamed = '';
    const reply = await c.chat(s.id, "I'm learning Portuguese, every morning on Duolingo, for Lisbon in March", (e) => {
      if (e.type === 'text') streamed += e.text;
    });
    assert.equal(reply, 'Boa sorte! Lisbon in March is lovely.');
    assert.equal(streamed, reply);
    assert.equal(store.activeFacts()[0].kind, 'goal');

    const [r1, r2] = requests;
    assert.match(r1.path, /^\/v1\/messages/);
    assert.match(r1.headers['anthropic-beta'], /server-side-fallback-2026-07-01/);
    assert.equal(r1.body.fallbacks, 'default');
    assert.equal(r1.body.output_config.effort, 'medium');
    assert.equal(r1.body.thinking, undefined, 'Opus 5.5 runs adaptive thinking by default');
    checkSystemPlacement(r2.body.messages);
    const replayed = r2.body.messages[2].content;
    assert.equal(replayed[0].type, 'thinking');
    assert.equal(replayed[0].signature, 'sig123');
    assert.deepEqual(replayed[1].input.kind, 'goal');

    const r = await reflectSession(store, store.getSession(s.id), { client });
    assert.equal(r.changed.added, 1);
    assert.equal(r.changed.followups, 1);
    const reflectReq = requests[2].body;
    assert.equal(reflectReq.output_config.format.type, 'json_schema');
    assert.equal(reflectReq.output_config.effort, 'high');
    assert.ok(reflectReq.output_config.format.schema.properties.add);
    assert.equal(store.activeFacts().length, 2);
  } finally {
    server.close();
  }
});
