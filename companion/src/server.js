// Local web server: chat UI plus the "What I learned" page. Binds to
// 127.0.0.1 only. Mutating requests need an X-Companion header (which a
// cross-site page can't send without a CORS preflight we never approve) and a
// localhost Host header (against DNS rebinding).

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { messageText } from './store.js';
import { reflectPending, reflectSession } from './reflect.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(here, '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let data = '';
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 1e6) throw Object.assign(new Error('body too large'), { status: 413 });
  }
  if (!data) return {};
  try {
    return JSON.parse(data);
  } catch {
    throw Object.assign(new Error('invalid JSON'), { status: 400 });
  }
}

// What the UI shows of a session: text turns and tool activity, no system
// context or raw tool results.
export function sessionView(session) {
  const turns = [];
  session.messages.forEach((m, i) => {
    const at = session.times?.[i];
    if (m.role === 'user') {
      const text = messageText(m).trim();
      if (text) turns.push({ role: 'user', text, at });
    } else if (m.role === 'assistant' && Array.isArray(m.content)) {
      const text = m.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
      const tools = m.content.filter((b) => b.type === 'tool_use').map((b) => ({ name: b.name, input: b.input }));
      const last = turns[turns.length - 1];
      if (last?.role === 'assistant') {
        if (text) last.text += (last.text ? '\n\n' : '') + text;
        last.tools.push(...tools);
      } else {
        turns.push({ role: 'assistant', text, tools, at });
      }
    }
  });
  return { id: session.id, created: session.created, summary: session.summary || '', usage: session.usage, turns };
}

function sessionSummary(s) {
  const first = s.messages.find((m) => m.role === 'user' && messageText(m).trim());
  return {
    id: s.id,
    created: s.created,
    updated: s.updated,
    reflected: s.reflected,
    title: s.summary || (first ? messageText(first).trim().slice(0, 60) : 'New conversation'),
    costUsd: s.usage?.costUsd || 0,
  };
}

export function createServer({ store, companion, reflectOpts = {}, log = console.log }) {
  let reflecting = null;
  const runReflection = (force) => {
    if (!reflecting) {
      reflecting = reflectPending(store, { ...reflectOpts, force, skip: companion.busy }).finally(() => (reflecting = null));
    }
    return reflecting;
  };

  const routes = [
    ['GET', /^\/api\/state$/, () => ({
      name: companion.name,
      model: companion.model,
      sessions: store.listSessions().map(sessionSummary).reverse(),
      counts: { facts: store.activeFacts().length, skills: store.skills.length, followups: store.openAgenda().length },
    })],
    ['POST', /^\/api\/sessions$/, () => sessionSummary(store.createSession())],
    ['GET', /^\/api\/sessions\/(c_[0-9a-f]{10})$/, (m) => sessionView(store.getSession(m[1]))],
    ['DELETE', /^\/api\/sessions\/(c_[0-9a-f]{10})$/, (m) => (store.deleteSession(m[1]), { ok: true })],
    ['POST', /^\/api\/sessions\/(c_[0-9a-f]{10})\/reflect$/, async (m) => reflectSession(store, store.getSession(m[1]), reflectOpts)],
    ['GET', /^\/api\/memory$/, () => ({
      facts: store.facts,
      skills: store.skills,
      agenda: store.agenda,
      journal: store.journal.slice(-300).reverse(),
    })],
    ['POST', /^\/api\/memory$/, (m, body) => store.addFact({ text: body.text, kind: body.kind, by: 'you', source: { reason: 'added by you' } })],
    ['PATCH', /^\/api\/memory\/(f_[0-9a-f]{10})$/, (m, body) => {
      if (typeof body.pinned === 'boolean') store.pinFact(m[1], body.pinned);
      if (typeof body.text === 'string') store.reviseFact(m[1], { text: body.text, reason: 'edited by you', by: 'you' });
      return store.getFact(m[1]);
    }],
    ['POST', /^\/api\/memory\/(f_[0-9a-f]{10})\/retire$/, (m, body) => store.retireFact(m[1], { reason: body.reason || 'marked not true by you', by: 'you' })],
    ['DELETE', /^\/api\/memory\/(f_[0-9a-f]{10})$/, (m) => (store.forgetFact(m[1]), { ok: true })],
    ['DELETE', /^\/api\/skills\/(s_[0-9a-f]{10})$/, (m) => (store.deleteSkill(m[1]), { ok: true })],
    ['DELETE', /^\/api\/agenda\/(a_[0-9a-f]{10})$/, (m) => (store.closeAgenda(m[1]), { ok: true })],
    ['POST', /^\/api\/reflect$/, async (m, body) => ({ results: await runReflection(body.force !== false) })],
    ['GET', /^\/api\/export$/, () => store.exportAll()],
    ['POST', /^\/api\/wipe$/, (m, body) => {
      if (body.confirm !== 'wipe') throw Object.assign(new Error('send {"confirm":"wipe"}'), { status: 400 });
      store.wipe();
      return { ok: true };
    }],
  ];

  async function chat(req, res, id) {
    const body = await readBody(req);
    if (!body.text || typeof body.text !== 'string') return send(res, 400, { error: 'text is required' });
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive' });
    const emit = (ev) => res.write(`data: ${JSON.stringify(ev)}\n\n`);
    try {
      await companion.chat(id, body.text, emit);
      emit({ type: 'done' });
    } catch (err) {
      log(`[chat] ${err.status || ''} ${err.message}`);
      emit({ type: 'error', text: friendlyError(err) });
    }
    res.end();
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const host = (req.headers.host || '').replace(/:\d+$/, '');
      if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) return send(res, 403, { error: 'forbidden host' });

      if (url.pathname.startsWith('/api/')) {
        if (req.method !== 'GET' && req.headers['x-companion'] !== '1') return send(res, 403, { error: 'missing X-Companion header' });
        const cm = url.pathname.match(/^\/api\/sessions\/(c_[0-9a-f]{10})\/chat$/);
        if (cm && req.method === 'POST') return await chat(req, res, cm[1]);
        for (const [method, re, fn] of routes) {
          const m = url.pathname.match(re);
          if (m && req.method === method) {
            const body = ['POST', 'PATCH'].includes(method) ? await readBody(req) : {};
            return send(res, 200, await fn(m, body));
          }
        }
        return send(res, 404, { error: 'not found' });
      }

      if (req.method !== 'GET') return send(res, 405, { error: 'method not allowed' });
      const file = path.join(PUBLIC, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname));
      if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res, 404, { error: 'not found' });
      res.writeHead(200, {
        'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
        'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:",
      });
      fs.createReadStream(file).pipe(res);
    } catch (err) {
      const status = err.status && err.status < 500 ? err.status : /^no (active )?(fact|skill|session|agenda)/.test(err.message) ? 404 : 500;
      if (status === 500) log(`[server] ${err.stack || err.message}`);
      if (!res.headersSent) send(res, status, { error: err.message });
      else res.end();
    }
  });
  server.runReflection = runReflection;
  return server;
}

function friendlyError(err) {
  if (err.status === 401) return 'The API key was rejected. Set ANTHROPIC_API_KEY and restart.';
  if (err.status === 429) return 'Rate limited by the API. Wait a moment and try again.';
  if (err.status >= 500) return 'The API had a problem. Try again in a moment.';
  if (/credentials|apiKey|authToken/i.test(err.message)) return 'No API credentials found. Set ANTHROPIC_API_KEY and restart.';
  return err.message;
}
