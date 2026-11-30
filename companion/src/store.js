// Local-first memory store. Everything lives in plain JSON files under one
// data directory, so the user can read, back up, version or delete it.
//
//   data/facts.json     what the companion believes about the user
//   data/skills.json    procedures that worked, reusable next time
//   data/journal.json   a log of every change to memory and why
//   data/sessions/*.json  full conversation transcripts (API message format)

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { tokenize } from './text.js';

export const FACT_KINDS = ['identity', 'preference', 'goal', 'relationship', 'event', 'context', 'other'];

const nowIso = () => new Date().toISOString();
const newId = (prefix) => `${prefix}_${crypto.randomBytes(5).toString('hex')}`;

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    // A corrupt file is kept aside rather than silently overwritten.
    const aside = `${file}.corrupt-${Date.now()}`;
    fs.renameSync(file, aside);
    console.error(`[store] ${path.basename(file)} was unreadable; moved to ${aside}`);
    return fallback;
  }
}

function writeJson(file, value) {
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, file); // atomic on the same filesystem
}

function similarity(a, b) {
  const A = new Set(tokenize(a));
  const B = new Set(tokenize(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

export class MemoryStore {
  constructor(dir) {
    this.dir = path.resolve(dir);
    this.sessionsDir = path.join(this.dir, 'sessions');
    fs.mkdirSync(this.sessionsDir, { recursive: true });
    this.files = {
      facts: path.join(this.dir, 'facts.json'),
      skills: path.join(this.dir, 'skills.json'),
      journal: path.join(this.dir, 'journal.json'),
      agenda: path.join(this.dir, 'agenda.json'),
      blocked: path.join(this.dir, 'forgotten.json'),
    };
    this.facts = readJson(this.files.facts, []);
    this.skills = readJson(this.files.skills, []);
    this.journal = readJson(this.files.journal, []);
    this.agenda = readJson(this.files.agenda, []);
    const bl = readJson(this.files.blocked, null);
    this.blockSalt = bl?.salt || crypto.randomBytes(16).toString('hex');
    this.blocked = bl?.groups || [];
  }

  saveFacts() { writeJson(this.files.facts, this.facts); }
  saveSkills() { writeJson(this.files.skills, this.skills); }
  saveJournal() { writeJson(this.files.journal, this.journal); }
  saveAgenda() { writeJson(this.files.agenda, this.agenda); }

  log(entry) {
    this.journal.push({ id: newId('j'), at: nowIso(), ...entry });
    this.saveJournal();
  }

  // ---- facts -------------------------------------------------------------

  activeFacts() {
    return this.facts.filter((f) => f.status === 'active');
  }

  getFact(id) {
    return this.facts.find((f) => f.id === id) || null;
  }

  findDuplicate(text) {
    let best = null;
    for (const f of this.activeFacts()) {
      const s = similarity(f.text, text);
      if (s >= 0.75 && (!best || s > best.s)) best = { f, s };
    }
    return best?.f || null;
  }

  // Add a fact. A near-duplicate of an active fact is not stored twice; it
  // counts as a confirmation instead, which raises that fact's weight.
  addFact({ text, kind = 'other', source = {}, by = 'companion' }) {
    text = String(text || '').trim();
    if (!text) throw new Error('fact text is empty');
    if (!FACT_KINDS.includes(kind)) kind = 'other';
    const dup = this.findDuplicate(text);
    if (dup) {
      dup.confirmations = (dup.confirmations || 1) + 1;
      dup.lastConfirmed = nowIso();
      this.saveFacts();
      return { fact: dup, duplicate: true };
    }
    const fact = {
      id: newId('f'),
      text,
      kind,
      status: 'active',
      pinned: false,
      confirmations: 1,
      created: nowIso(),
      updated: nowIso(),
      lastConfirmed: nowIso(),
      sources: [{ ...source, at: nowIso(), by }],
      history: [],
    };
    this.facts.push(fact);
    this.saveFacts();
    this.log({ kind: 'add', by, factId: fact.id, summary: `Learned: ${text}`, reason: source.reason || '' });
    return { fact, duplicate: false };
  }

  // Revise keeps the old wording in history, so a change of mind is visible
  // ("used to live in Leeds; since 2026-11 lives in York").
  reviseFact(id, { text, reason = '', by = 'companion', source }) {
    const fact = this.getFact(id);
    if (!fact || fact.status !== 'active') throw new Error(`no active fact ${id}`);
    text = String(text || '').trim();
    if (!text) throw new Error('new text is empty');
    if (text === fact.text) return fact;
    fact.history.push({ text: fact.text, until: nowIso(), reason, by });
    const old = fact.text;
    fact.text = text;
    fact.updated = nowIso();
    if (source) fact.sources.push({ ...source, at: nowIso(), by });
    this.saveFacts();
    this.log({ kind: 'revise', by, factId: id, summary: `"${old}" → "${text}"`, reason });
    return fact;
  }

  // Retire = no longer believed true (outdated, wrong). Kept for the record.
  retireFact(id, { reason = '', by = 'companion' } = {}) {
    const fact = this.getFact(id);
    if (!fact || fact.status !== 'active') throw new Error(`no active fact ${id}`);
    fact.status = 'retired';
    fact.updated = nowIso();
    fact.retiredReason = reason;
    this.saveFacts();
    this.log({ kind: 'retire', by, factId: id, summary: `No longer believed: ${fact.text}`, reason });
    return fact;
  }

  // Forget = the user wants it gone. Hard delete, no copy kept, and the
  // journal records only that something was forgotten, not what.
  forgetFact(id) {
    const i = this.facts.findIndex((f) => f.id === id);
    if (i < 0) throw new Error(`no fact ${id}`);
    this.facts.splice(i, 1);
    this.saveFacts();
    for (const j of this.journal) {
      if (j.factId === id) {
        j.summary = '(forgotten at your request)';
        j.reason = '';
      }
    }
    this.log({ kind: 'forget', by: 'you', factId: id, summary: 'A memory was deleted at your request' });
  }

  pinFact(id, pinned) {
    const fact = this.getFact(id);
    if (!fact) throw new Error(`no fact ${id}`);
    fact.pinned = !!pinned;
    this.saveFacts();
    return fact;
  }

  // What gets loaded into every conversation: pinned facts first, then the
  // most-confirmed and most-recent, capped so the prompt stays small.
  profile(limit = 60) {
    const score = (f) => (f.pinned ? 1e6 : 0) + (f.confirmations || 1) * 10 + Date.parse(f.updated) / 1e11;
    return this.activeFacts().sort((a, b) => score(b) - score(a)).slice(0, limit);
  }

  // ---- skills ------------------------------------------------------------

  getSkill(id) {
    return this.skills.find((s) => s.id === id) || null;
  }

  addSkill({ title, whenToUse, steps, by = 'companion', sessionId }) {
    title = String(title || '').trim();
    if (!title || !Array.isArray(steps) || !steps.length) throw new Error('a skill needs a title and steps');
    const dup = this.skills.find((s) => similarity(s.title + ' ' + s.whenToUse, title + ' ' + whenToUse) >= 0.7);
    if (dup) {
      dup.steps = steps;
      dup.whenToUse = whenToUse || dup.whenToUse;
      dup.updated = nowIso();
      this.saveSkills();
      this.log({ kind: 'skill-update', by, skillId: dup.id, summary: `Refined skill: ${dup.title}` });
      return { skill: dup, duplicate: true };
    }
    const skill = {
      id: newId('s'),
      title,
      whenToUse: String(whenToUse || ''),
      steps: steps.map(String),
      uses: 0,
      worked: 0,
      notes: [],
      created: nowIso(),
      updated: nowIso(),
      sessionId,
    };
    this.skills.push(skill);
    this.saveSkills();
    this.log({ kind: 'skill-add', by, skillId: skill.id, summary: `New skill: ${title}` });
    return { skill, duplicate: false };
  }

  skillFeedback(id, { worked, note = '' }) {
    const skill = this.getSkill(id);
    if (!skill) throw new Error(`no skill ${id}`);
    skill.uses++;
    if (worked) skill.worked++;
    if (note) skill.notes.push({ at: nowIso(), worked: !!worked, note });
    skill.updated = nowIso();
    this.saveSkills();
    return skill;
  }

  deleteSkill(id) {
    const i = this.skills.findIndex((s) => s.id === id);
    if (i < 0) throw new Error(`no skill ${id}`);
    const [s] = this.skills.splice(i, 1);
    this.saveSkills();
    this.log({ kind: 'skill-delete', by: 'you', skillId: id, summary: `Deleted skill: ${s.title}` });
  }

  // ---- forgotten topics ---------------------------------------------------
  // When the person asks to forget something, matching facts are retired and
  // the topic's words are kept only as salted hashes, so old transcripts that
  // mention it are never recalled again, without the words being stored.

  forgetTopic(terms, { by = 'companion' } = {}) {
    const groups = terms.map((t) => tokenize(t)).filter((g) => g.length);
    if (!groups.length) throw new Error('nothing to forget');
    const retired = [];
    for (const f of this.activeFacts()) {
      const toks = new Set(tokenize(f.text));
      if (groups.some((g) => g.every((w) => toks.has(w)))) {
        this.retireFact(f.id, { reason: 'asked to forget', by });
        f.text = '(forgotten)';
        f.history = [];
        f.sources = f.sources.map(({ at, by: who }) => ({ at, by: who }));
        retired.push(f.id);
      }
    }
    for (const j of this.journal) if (retired.includes(j.factId)) { j.summary = '(forgotten at your request)'; j.reason = ''; }
    this.saveFacts();
    this.saveJournal();
    for (const g of groups) this.blocked.push(g.map((w) => this.hashWord(w)));
    writeJson(this.files.blocked, { salt: this.blockSalt, groups: this.blocked });
    this.log({ kind: 'forget', by, summary: `Forgot a topic at your request (${retired.length} note(s) cleared)` });
    return retired;
  }

  hashWord(w) {
    return crypto.createHash('sha256').update(`${this.blockSalt}:${w}`).digest('hex').slice(0, 24);
  }

  isBlocked(text) {
    if (!this.blocked.length) return false;
    const hs = new Set(tokenize(text).map((w) => this.hashWord(w)));
    return this.blocked.some((g) => g.every((h) => hs.has(h)));
  }

  // ---- agenda: things to check with the user next time -----------------

  addAgenda(text, sessionId) {
    text = String(text || '').trim();
    if (!text || this.agenda.some((a) => !a.done && similarity(a.text, text) >= 0.7)) return null;
    const item = { id: newId('a'), text, created: nowIso(), sessionId, done: false };
    this.agenda.push(item);
    this.saveAgenda();
    return item;
  }

  openAgenda() {
    return this.agenda.filter((a) => !a.done);
  }

  closeAgenda(id) {
    const a = this.agenda.find((x) => x.id === id);
    if (!a) throw new Error(`no agenda item ${id}`);
    a.done = true;
    a.closed = nowIso();
    this.saveAgenda();
  }

  // ---- sessions ----------------------------------------------------------

  sessionFile(id) {
    if (!/^c_[0-9a-f]{10}$/.test(id)) throw new Error('bad session id');
    return path.join(this.sessionsDir, `${id}.json`);
  }

  createSession() {
    const session = { id: newId('c'), created: nowIso(), updated: nowIso(), reflected: false, messages: [], times: {}, shownIds: [], usage: {} };
    writeJson(this.sessionFile(session.id), session);
    return session;
  }

  getSession(id) {
    const s = readJson(this.sessionFile(id), null);
    if (!s) throw new Error(`no session ${id}`);
    return s;
  }

  saveSession(session) {
    session.updated = nowIso();
    writeJson(this.sessionFile(session.id), session);
  }

  listSessions() {
    return fs
      .readdirSync(this.sessionsDir)
      .filter((f) => /^c_[0-9a-f]{10}\.json$/.test(f))
      .map((f) => readJson(path.join(this.sessionsDir, f), null))
      .filter(Boolean)
      .sort((a, b) => a.created.localeCompare(b.created));
  }

  deleteSession(id) {
    fs.rmSync(this.sessionFile(id), { force: true });
  }

  // ---- export / wipe -----------------------------------------------------

  exportAll() {
    return { exported: nowIso(), facts: this.facts, skills: this.skills, journal: this.journal, agenda: this.agenda, sessions: this.listSessions() };
  }

  wipe() {
    for (const f of Object.values(this.files)) fs.rmSync(f, { force: true });
    fs.rmSync(this.sessionsDir, { recursive: true, force: true });
    fs.mkdirSync(this.sessionsDir, { recursive: true });
    this.facts = [];
    this.skills = [];
    this.journal = [];
    this.agenda = [];
    this.blocked = [];
  }
}

// Plain text of a message's content, for search and for the transcript view.
export function messageText(msg) {
  if (typeof msg.content === 'string') return msg.content;
  return (msg.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n');
}
