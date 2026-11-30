// Browser UI. No framework: a few render functions over fetch calls.

const $ = (id) => document.getElementById(id);
const H = { 'content-type': 'application/json', 'x-companion': '1' };

async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
  return body;
}

function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 3500);
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Minimal Markdown: paragraphs, lists, bold, italics, inline code.
function md(text) {
  const inline = (s) =>
    esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return text
    .trim()
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.split('\n');
      if (lines.every((l) => /^\s*([-*]|\d+\.)\s+/.test(l))) {
        const tag = /^\s*\d+\./.test(lines[0]) ? 'ol' : 'ul';
        return `<${tag}>${lines.map((l) => `<li>${inline(l.replace(/^\s*([-*]|\d+\.)\s+/, ''))}</li>`).join('')}</${tag}>`;
      }
      return `<p>${lines.map(inline).join('<br>')}</p>`;
    })
    .join('');
}

const when = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d) / 864e5);
  if (days < 1) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (days < 7) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const TOOL_LABEL = {
  recall: 'remembering', remember: 'learned', revise_memory: 'updated', retire_memory: 'let go of',
  save_skill: 'learned a skill', forget: 'forgot', skill_feedback: 'skill check', add_followup: 'will follow up', close_followup: 'followed up',
};

const state = { sessionId: null, name: 'Companion', sending: false, tab: 'facts', memory: null };

// ---- sessions -----------------------------------------------------------

async function loadState() {
  const s = await api('/api/state');
  state.name = s.name;
  $('name').textContent = s.name;
  document.title = s.name;
  $('input').placeholder = `Talk to ${s.name}…`;
  const c = s.counts;
  const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
  $('counts').textContent = [n(c.facts, 'thing known', 'things known'), n(c.skills, 'skill', 'skills'), n(c.followups, 'follow-up', 'follow-ups')].join(' · ');
  const list = $('session-list');
  list.innerHTML = '';
  for (const it of s.sessions) {
    const li = document.createElement('li');
    li.className = it.id === state.sessionId ? 'active' : '';
    li.innerHTML = `<span class="s-title">${esc(it.title)}</span><span class="s-meta">${when(it.updated)}${it.reflected ? ' · reflected' : ''}</span>`;
    li.onclick = () => openSession(it.id);
    list.appendChild(li);
  }
  return s;
}

async function openSession(id) {
  state.sessionId = id;
  try { localStorage.setItem('companion.session', id); } catch {}
  $('sessions').classList.remove('open');
  const view = await api(`/api/sessions/${id}`);
  renderTranscript(view);
  loadState();
}

async function newSession() {
  const s = await api('/api/sessions', { method: 'POST', body: '{}' });
  await openSession(s.id);
  $('input').focus();
}

function renderTranscript(view) {
  const box = $('messages');
  box.innerHTML = '';
  if (!view.turns.length) {
    box.innerHTML = `<div class="empty"><h1>Hi, I'm ${esc(state.name)}.</h1><p>I keep notes as we talk, so I get to know you over time. You can see and change everything I remember under <strong>What I learned</strong>.</p></div>`;
    return;
  }
  for (const t of view.turns) {
    const bubble = addBubble(t.role, t.text);
    if (t.role === 'assistant' && t.tools?.length) addActivity(bubble, t.tools.map((x) => toolChip(x.name, describeInput(x))));
  }
  box.scrollTop = box.scrollHeight;
}

function describeInput(t) {
  const i = t.input || {};
  return i.text || i.new_text || i.title || i.query || '';
}

function addBubble(role, text) {
  const row = document.createElement('div');
  row.className = `bubble-row ${role}`;
  const b = document.createElement('div');
  b.className = 'bubble';
  if (role === 'user') b.textContent = text;
  else b.innerHTML = md(text || '');
  row.appendChild(b);
  $('messages').appendChild(row);
  return row;
}

function toolChip(name, detail, error) {
  const learn = ['remember', 'revise_memory', 'save_skill', 'retire_memory', 'add_followup', 'forget'].includes(name);
  const label = TOOL_LABEL[name] || name;
  return { cls: error ? 'err' : learn ? 'learn' : '', text: error ? `${label}: ${error}` : detail ? `${label}: ${detail}` : label };
}

function addActivity(afterRow, chips) {
  let act = afterRow.nextElementSibling;
  if (!act || !act.classList.contains('activity')) {
    act = document.createElement('div');
    act.className = 'activity';
    afterRow.after(act);
  }
  for (const c of chips) {
    const span = document.createElement('span');
    span.className = `chip ${c.cls}`;
    span.textContent = c.text.length > 90 ? c.text.slice(0, 90) + '…' : c.text;
    act.appendChild(span);
  }
}

// ---- sending ------------------------------------------------------------

async function send(text) {
  if (state.sending || !text.trim()) return;
  if (!state.sessionId) await newSession();
  state.sending = true;
  $('send').disabled = true;
  const box = $('messages');
  box.querySelector('.empty')?.remove();
  addBubble('user', text);
  const row = addBubble('assistant', '');
  const bubble = row.firstChild;
  bubble.classList.add('typing');
  let reply = '';
  const scroll = () => (box.scrollTop = box.scrollHeight);
  scroll();

  try {
    const res = await fetch(`/api/sessions/${state.sessionId}/chat`, { method: 'POST', headers: H, body: JSON.stringify({ text }) });
    if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 2);
        if (!line.startsWith('data: ')) continue;
        const ev = JSON.parse(line.slice(6));
        if (ev.type === 'text') {
          reply += ev.text;
          bubble.innerHTML = md(reply);
        } else if (ev.type === 'tool') {
          if (ev.name !== 'recall' || ev.error) addActivity(row, [toolChip(ev.name, ev.summary.replace(/^[^:]+:\s*/, ''), ev.error)]);
        } else if (ev.type === 'notice') {
          toast(ev.text);
        } else if (ev.type === 'error') {
          throw new Error(ev.text);
        }
        scroll();
      }
    }
  } catch (err) {
    if (!reply) row.remove();
    const n = document.createElement('div');
    n.className = 'notice';
    n.textContent = `Couldn't get a reply: ${err.message}`;
    box.appendChild(n);
  } finally {
    bubble.classList.remove('typing');
    state.sending = false;
    $('send').disabled = false;
    scroll();
    loadState();
    if (!$('memory').hidden) loadMemory();
  }
}

// ---- memory panel ---------------------------------------------------------

async function loadMemory() {
  state.memory = await api('/api/memory');
  renderTab();
}

const KIND_LABEL = { identity: 'Who you are', relationship: 'People in your life', preference: 'What you like', goal: 'Goals and plans', event: 'Events', context: 'Context', other: 'Other' };

function factItem(f) {
  const el = document.createElement('div');
  el.className = `item${f.pinned ? ' pinned' : ''}`;
  const src = f.sources.filter((s) => s.quote).map((s) => `<li>“${esc(s.quote)}” <span>(${when(s.at)})</span></li>`).join('');
  const hist = f.history.map((h) => `<li>was: ${esc(h.text)} <span>(until ${when(h.until)}${h.reason ? ', ' + esc(h.reason) : ''})</span></li>`).join('');
  el.innerHTML = `
    <div class="text">${esc(f.text)}</div>
    <div class="meta">${f.pinned ? '📌 always remembered · ' : ''}confirmed ${f.confirmations}× · ${f.status === 'active' ? 'updated' : 'retired'} ${when(f.updated)} · by ${esc(f.sources[0]?.by || 'companion')}${f.retiredReason ? ' · ' + esc(f.retiredReason) : ''}</div>
    ${src || hist ? `<details><summary>Why I think this</summary><ul>${src}${hist}</ul></details>` : ''}
    <div class="actions"></div>`;
  const actions = el.querySelector('.actions');
  const act = (label, fn, cls = '') => {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = cls;
    b.onclick = async () => {
      try { await fn(); await loadMemory(); loadState(); } catch (e) { toast(e.message); }
    };
    actions.appendChild(b);
  };
  if (f.status === 'active') {
    act(f.pinned ? 'Unpin' : 'Pin', () => api(`/api/memory/${f.id}`, { method: 'PATCH', body: JSON.stringify({ pinned: !f.pinned }) }));
    act('Edit', () => editFact(el, f));
    act('Not true', () => api(`/api/memory/${f.id}/retire`, { method: 'POST', body: '{}' }));
  }
  act('Forget', async () => {
    if (!confirm('Delete this memory permanently?')) throw new Error('Kept.');
    await api(`/api/memory/${f.id}`, { method: 'DELETE' });
  }, 'danger');
  return el;
}

function editFact(el, f) {
  return new Promise((resolve, reject) => {
    const ta = document.createElement('textarea');
    ta.value = f.text;
    ta.rows = 2;
    el.querySelector('.text').replaceWith(ta);
    ta.focus();
    ta.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        api(`/api/memory/${f.id}`, { method: 'PATCH', body: JSON.stringify({ text: ta.value }) }).then(resolve, reject);
      } else if (e.key === 'Escape') reject(new Error('Edit cancelled.'));
    };
    toast('Enter to save, Esc to cancel');
  });
}

function renderTab() {
  const body = $('tab-body');
  const m = state.memory;
  body.innerHTML = '';
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));

  if (state.tab === 'facts') {
    const form = document.createElement('form');
    form.className = 'add-fact';
    form.innerHTML = `<input placeholder="Tell me something to remember…" maxlength="300"><button class="btn">Add</button>`;
    form.onsubmit = async (e) => {
      e.preventDefault();
      const v = form.querySelector('input').value.trim();
      if (!v) return;
      try { await api('/api/memory', { method: 'POST', body: JSON.stringify({ text: v, kind: 'other' }) }); await loadMemory(); loadState(); } catch (err) { toast(err.message); }
    };
    body.appendChild(form);
    const active = m.facts.filter((f) => f.status === 'active');
    if (!active.length) body.insertAdjacentHTML('beforeend', `<p class="hint">Nothing yet. As we talk I'll note what matters, and you can correct anything here.</p>`);
    for (const [kind, label] of Object.entries(KIND_LABEL)) {
      const fs = active.filter((f) => f.kind === kind).sort((a, b) => b.pinned - a.pinned || b.updated.localeCompare(a.updated));
      if (!fs.length) continue;
      const g = document.createElement('div');
      g.className = 'group';
      g.innerHTML = `<h3>${label}</h3>`;
      fs.forEach((f) => g.appendChild(factItem(f)));
      body.appendChild(g);
    }
  } else if (state.tab === 'retired') {
    body.insertAdjacentHTML('beforeend', `<p class="hint">Things I used to believe. Kept so changes are visible; forget them to delete for good.</p>`);
    m.facts.filter((f) => f.status !== 'active').forEach((f) => body.appendChild(factItem(f)));
  } else if (state.tab === 'skills') {
    if (!m.skills.length) body.innerHTML = `<p class="hint">No skills yet. When we work out a way of doing something that works for you, I'll save the steps and reuse them.</p>`;
    for (const s of m.skills) {
      const el = document.createElement('div');
      el.className = 'item';
      el.innerHTML = `<div class="text"><strong>${esc(s.title)}</strong></div><div class="meta">${esc(s.whenToUse)} · used ${s.uses}×, worked ${s.worked}×</div>
        <ol>${s.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
        ${s.notes.length ? `<details><summary>Notes</summary><ul>${s.notes.map((n) => `<li>${n.worked ? '✓' : '✗'} ${esc(n.note)}</li>`).join('')}</ul></details>` : ''}
        <div class="actions"><button class="danger">Delete</button></div>`;
      el.querySelector('button').onclick = async () => { await api(`/api/skills/${s.id}`, { method: 'DELETE' }); loadMemory(); };
      body.appendChild(el);
    }
  } else if (state.tab === 'agenda') {
    const open = m.agenda.filter((a) => !a.done);
    if (!open.length) body.innerHTML = `<p class="hint">Nothing to follow up on.</p>`;
    for (const a of open) {
      const el = document.createElement('div');
      el.className = 'item';
      el.innerHTML = `<div class="text">${esc(a.text)}</div><div class="meta">noted ${when(a.created)}</div><div class="actions"><button>Dismiss</button></div>`;
      el.querySelector('button').onclick = async () => { await api(`/api/agenda/${a.id}`, { method: 'DELETE' }); loadMemory(); };
      body.appendChild(el);
    }
  } else if (state.tab === 'journal') {
    body.insertAdjacentHTML('beforeend', `<p class="hint">Every change to my memory, newest first.</p>`);
    for (const j of m.journal) {
      const el = document.createElement('div');
      el.className = 'item';
      let extra = '';
      if (j.kind === 'reflection' && j.changes) {
        const c = j.changes;
        extra = ` · +${c.added} facts, ${c.revised} revised, ${c.retired} retired, ${c.merged} merged, ${c.skills} skills`;
      }
      el.innerHTML = `<div class="text">${esc(j.summary || j.kind)}</div><div class="meta">${esc(j.kind)} · by ${esc(j.by)} · ${when(j.at)}${extra}${j.reason ? ' · ' + esc(j.reason) : ''}</div>`;
      body.appendChild(el);
    }
  }
}

// ---- wiring -------------------------------------------------------------

$('composer').onsubmit = (e) => {
  e.preventDefault();
  const v = $('input').value;
  $('input').value = '';
  $('input').style.height = '';
  send(v);
};
$('input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    $('composer').requestSubmit();
  }
});
$('input').addEventListener('input', (e) => {
  e.target.style.height = '';
  e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
});
$('new-btn').onclick = newSession;
$('toggle-sessions').onclick = () => $('sessions').classList.toggle('open');
$('memory-btn').onclick = () => {
  const m = $('memory');
  m.hidden = !m.hidden;
  if (!m.hidden) loadMemory();
};
$('close-memory').onclick = () => ($('memory').hidden = true);
document.querySelectorAll('.tabs button').forEach((b) => (b.onclick = () => { state.tab = b.dataset.tab; renderTab(); }));
$('reflect-btn').onclick = async () => {
  const btn = $('reflect-btn');
  btn.disabled = true;
  btn.textContent = 'Reflecting…';
  try {
    const { results } = await api('/api/reflect', { method: 'POST', body: JSON.stringify({ force: true }) });
    const done = results.filter((r) => r.changed);
    const n = done.reduce((a, r) => a + r.changed.added + r.changed.revised + r.changed.retired + r.changed.merged + r.changed.skills, 0);
    const errs = results.filter((r) => r.error);
    toast(errs.length ? `Reflection failed: ${errs[0].error}` : done.length ? `Reflected on ${done.length} conversation(s): ${n} change(s) to memory.` : 'Nothing new to reflect on.');
    loadState();
    if (!$('memory').hidden) loadMemory();
  } catch (e) {
    toast(e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Reflect now';
  }
};
$('wipe-btn').onclick = async () => {
  if (prompt('This deletes every memory, skill and conversation. Type "wipe" to confirm.') !== 'wipe') return;
  await api('/api/wipe', { method: 'POST', body: JSON.stringify({ confirm: 'wipe' }) });
  state.sessionId = null;
  location.reload();
};

(async () => {
  const s = await loadState();
  let last = null;
  try { last = localStorage.getItem('companion.session'); } catch {}
  const target = s.sessions.find((x) => x.id === last) || s.sessions[0];
  if (target) await openSession(target.id);
  else await newSession();
})().catch((e) => toast(e.message));
