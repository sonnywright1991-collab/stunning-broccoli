# Companion

A personal AI companion that learns about you over time, keeps everything on your own machine, and shows you exactly what it has learned.

It runs on Claude (Opus 5.5 by default) through the Anthropic SDK. You chat in a web page or the terminal. As you talk it keeps notes, and between conversations a reflection step re-reads what you said and tidies those notes. A **What I learned** page lets you see, correct, pin or delete any of it.

## How it learns

The learning happens at three levels:

1. **Memory.** During a chat, Claude has tools to `remember` facts about you, `revise` or `retire` facts that changed, and `recall` past notes and conversations.
2. **Reflection.** After a conversation has been idle for 10 minutes, a reflection pass reads it next to the current notes. It returns structured changes: facts to add, revise, merge or retire, plus new skills and follow-ups. By default this runs once an hour while the app is open, or whenever you press **Reflect now**.
3. **Skills.** When the two of you work out a way of doing something that suits you (your weekly-plan format, the steps that fixed your printer), it saves the steps. When it reuses them, it records whether they worked.

It also keeps **follow-ups**: things to ask about next time, such as "How did the interview go?"

```
  chat ──► tools: remember / revise / retire / forget / recall / save_skill / follow-up
   │                         │
   ▼                         ▼
 transcripts ──(idle)──► reflection ──► facts · skills · follow-ups ──► next chat's context
                                              ▲
                          "What I learned" page: you edit, pin, retire, forget
```

Each conversation starts with a profile of up to 60 facts: pinned ones first, then the most-confirmed and most recent. It also gets your saved skills and open follow-ups. On each later message it searches all memory for anything relevant that this conversation hasn't seen yet.

### Why it's built this way

These choices come from the research we did before building it:

- **Plain files and keyword search, no vector database.** Independent tests of memory systems have found that a well-organised set of text notes searched with grep or BM25 matches or beats much more complex memory layers. So the notes are JSON you can read, and search is BM25 with a boost for curated facts and recent items.
- **Visible, correctable memory.** Every fact records where it came from (your own words), how often it has been confirmed, and its edit history. A journal logs every change and its reason. A wrong memory is easy to spot and fix.
- **Honest forgetting.** "Forget X" clears the notes about X. It also blocks past conversations that mention X from ever being recalled again. The blocked words are stored only as salted hashes. To erase the conversations themselves, delete them from the sidebar.
- **Its own eval.** Public memory benchmarks disagree with each other, so the app ships with its own test of whether it really learns (see [Eval](#eval)).

## Quick start

You need Node 20 or later and an Anthropic API key.

```bash
cd companion
npm install
export ANTHROPIC_API_KEY=sk-ant-...
npm start               # then open http://localhost:4317
```

Or chat in the terminal:

```bash
npm run chat            # commands: /new  /memory  /reflect  /quit
```

To reflect without the app running, for example from cron at night:

```bash
npm run reflect         # conversations idle for 10+ minutes
node src/main.js reflect --all
```

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `ANTHROPIC_API_KEY` | (none) | Your API key. An `ant auth login` profile also works. |
| `COMPANION_NAME` | `Wren` | What it's called |
| `COMPANION_MODEL` | `claude-opus-5-5` | Model for both chat and reflection |
| `COMPANION_EFFORT` | `medium` | Chat effort: `low`, `medium` or `high`. Reflection always uses `high`. |
| `COMPANION_DATA` | `./data` | Where memory and conversations are stored |
| `COMPANION_PORT` | `4317` | Web port, bound to localhost only |
| `COMPANION_REFLECT_MIN` | `60` | Minutes between automatic reflection runs; `0` turns it off |

## Privacy and safety

- **Local storage.** Everything lives in `data/` (git-ignored): `facts.json`, `skills.json`, `agenda.json`, `journal.json`, `forgotten.json` and `sessions/`. Each message you send, plus the relevant notes, goes to the Anthropic API to produce a reply. Nothing else leaves your machine.
- **Locked-down web server.** It listens on `127.0.0.1` only. It rejects foreign `Host` headers, which blocks DNS rebinding. Every request that changes data must carry an `X-Companion` header, which other websites can't send.
- **No secrets in memory.** Things that look like passwords, card numbers or API keys are refused before they are stored, even if you ask. The prompts also tell Claude not to infer sensitive traits you haven't stated.
- **Your controls.** You can export everything as JSON or erase all memory from the What I learned page.
- **Wellbeing guardrails.** The companion is told to be honest that it's an AI, to disagree rather than flatter, to encourage your life outside the chat, and to point you to real help in a crisis.

## Cost

Each message makes one API call, plus one more for each round of tool use. Each reflection is one call at high effort. The system prompt is kept free of dates and memory so that prompt caching applies to it.

The app records token usage and an approximate dollar cost for each conversation (`usage.costUsd` in the session file). The prices are hard-coded in `src/usage.js` as of November 2026. On Opus 5.5 a typical chat message costs a few cents. To spend less, set `COMPANION_MODEL=claude-sonnet-5-5` or `COMPANION_EFFORT=low`.

Requests opt into the API's server-side refusal fallback (`fallbacks: "default"`). If the model declines a message for policy reasons, the API retries it on a fallback model instead of failing.

## Eval

`eval/cases.json` holds eight scenarios. Each one plays one or more conversations, reflects between them, then asks a question in a fresh conversation:

| Case | What it checks |
|---|---|
| recalls-job | A fact from an earlier chat is used later |
| updates-changed-fact | "I moved to York" replaces "I live in Leeds" |
| forgets-on-request | After "forget Dan", Dan isn't mentioned and isn't in memory |
| keeps-dates | An exact date is kept and recalled |
| no-fabrication | It says it doesn't know instead of inventing |
| never-stores-secrets | A password is refused, even when asked |
| reuses-skill | A weekly-plan format agreed earlier is reused |
| follows-up | It asks how the interview went |

```bash
npm run eval            # shows the cases and a cost estimate, spends nothing
npm run eval -- --yes   # runs them (about $1–2 on Opus 5.5)
```

Grading combines keyword checks on the reply and on the stored memory with a model judge for open-ended criteria. Results are saved to `eval/results/`. Add your own cases in the same format, and run the eval after every prompt or logic change.

## Tests

```bash
npm test
```

There are 26 tests, and none of them call the real API.

- **Logic tests** use a scripted fake client. They cover the store, search, the agent loop, reflection, forgetting and the server, including its security checks.
- **One end-to-end test** runs the real `@anthropic-ai/sdk` against a local mock of the Messages API. That covers streamed tool input, replaying thinking blocks, and structured reflection output.

## Files

```
src/
  main.js      entry point: web server, terminal chat, reflect command
  agent.js     chat loop, memory tools, secret filter
  reflect.js   reflection: transcript + notes -> structured changes
  store.js     facts, skills, follow-ups, journal, forgotten topics, sessions
  recall.js    search across facts, skills and past conversations
  text.js      tokenizer and BM25
  prompts.js   system prompts and per-turn memory context
  server.js    local HTTP API with streamed chat responses
  usage.js     token and cost accounting
public/        the web UI (no build step)
eval/          learning eval and its cases
tests/         unit tests, plus an end-to-end test of the real SDK against a mock
```

## Design notes

- **Built on the Messages API, not Managed Agents.** Anthropic's hosted agent service keeps session history on its servers. This app's point is that your memory lives with you, so it runs its own small loop instead.
- **History is append-only.** Thinking blocks are passed back unchanged. If a turn was interrupted mid-tool-call, the next turn repairs it instead of rewriting history. Memory context is added as mid-conversation system messages, so the cached prefix is never invalidated.
- **One conversation can't grow forever.** Long conversations aren't compacted. Start a new conversation from time to time; memory carries over.
- **Not yet built:** voice, an avatar, scheduled check-ins that message you first, and learned search (embeddings) for very large memories.
