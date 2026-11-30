#!/usr/bin/env node
// Entry point.
//   node src/main.js            start the web app (http://localhost:4317)
//   node src/main.js chat       chat in the terminal
//   node src/main.js reflect    reflect on finished conversations now (e.g. from cron)
//
// Environment:
//   ANTHROPIC_API_KEY      API key (or an `ant auth login` profile)
//   COMPANION_DATA         data directory (default ./data)
//   COMPANION_NAME         the companion's name (default Wren)
//   COMPANION_MODEL        model id (default claude-opus-5-5)
//   COMPANION_EFFORT       chat effort: low | medium | high (default medium)
//   COMPANION_PORT         web port (default 4317)
//   COMPANION_REFLECT_MIN  minutes between automatic reflection runs, 0 = off (default 60)

import readline from 'node:readline/promises';
import { MemoryStore } from './store.js';
import { Companion, DEFAULT_MODEL } from './agent.js';
import { createServer } from './server.js';
import { reflectPending } from './reflect.js';

const env = process.env;
const store = new MemoryStore(env.COMPANION_DATA || 'data');
const model = env.COMPANION_MODEL || DEFAULT_MODEL;
const companion = new Companion({ store, model, effort: env.COMPANION_EFFORT || 'medium', name: env.COMPANION_NAME || 'Wren', log: console.error });
const reflectOpts = { client: companion.client, model };
const cmd = process.argv[2] || 'serve';

function printReflection(results) {
  if (!results.length) return console.log('Nothing new to reflect on.');
  for (const r of results) {
    if (r.error) console.log(`${r.sessionId}: error: ${r.error}`);
    else if (r.skipped) console.log(`${r.sessionId}: skipped (${r.skipped})`);
    else {
      const c = r.changed;
      console.log(`${r.sessionId}: ${r.summary}\n  +${c.added} facts, ${c.revised} revised, ${c.retired} retired, ${c.merged} merged, ${c.skills} skills, ${c.followups} follow-ups`);
    }
  }
}

if (cmd === 'serve') {
  const port = Number(env.COMPANION_PORT || 4317);
  const server = createServer({ store, companion, reflectOpts });
  server.listen(port, '127.0.0.1', () => console.log(`${companion.name} is at http://localhost:${port}  (data: ${store.dir})`));
  const every = Number(env.COMPANION_REFLECT_MIN ?? 60);
  if (every > 0) {
    setInterval(() => {
      server.runReflection(false).then((r) => r.length && printReflection(r)).catch((e) => console.error('[reflect]', e.message));
    }, every * 60e3).unref();
  }
} else if (cmd === 'reflect') {
  printReflection(await reflectPending(store, { ...reflectOpts, force: process.argv.includes('--all') }));
} else if (cmd === 'chat') {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  let session = store.createSession();
  console.log(`Talking to ${companion.name}. Commands: /new  /memory  /reflect  /quit\n`);
  for (;;) {
    const line = (await rl.question('you> ')).trim();
    if (!line) continue;
    if (line === '/quit') break;
    if (line === '/new') {
      session = store.createSession();
      console.log('(new conversation)\n');
      continue;
    }
    if (line === '/memory') {
      for (const f of store.profile(200)) console.log(`- [${f.id}] ${f.text}`);
      console.log();
      continue;
    }
    if (line === '/reflect') {
      printReflection(await reflectPending(store, { ...reflectOpts, force: true, skip: new Set() }));
      continue;
    }
    process.stdout.write(`${companion.name.toLowerCase()}> `);
    try {
      await companion.chat(session.id, line, (ev) => {
        if (ev.type === 'text') process.stdout.write(ev.text);
        else if (ev.type === 'tool' && ev.summary) process.stdout.write(`\x1b[2m[${ev.summary}]\x1b[0m `);
        else if (ev.type === 'notice') process.stdout.write(`\x1b[2m(${ev.text})\x1b[0m`);
      });
    } catch (err) {
      process.stdout.write(`\n(error: ${err.message})`);
    }
    process.stdout.write('\n\n');
  }
  rl.close();
} else {
  console.error(`unknown command "${cmd}" (use serve, chat or reflect)`);
  process.exit(1);
}
