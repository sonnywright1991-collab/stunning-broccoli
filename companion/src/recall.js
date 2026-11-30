// Search across everything the companion remembers: facts, skills and past
// conversation turns. Facts and skills get a boost over raw transcript, since
// they have been curated; recent items get a small boost too.

import { bm25 } from './text.js';
import { messageText } from './store.js';

const DAY = 86400e3;

export function transcriptChunks(store, { excludeSession } = {}) {
  const chunks = [];
  for (const s of store.listSessions()) {
    if (s.id === excludeSession) continue;
    s.messages.forEach((m, i) => {
      if (m.role !== 'user' && m.role !== 'assistant') return;
      const text = messageText(m).trim();
      if (!text) return;
      chunks.push({
        type: 'transcript',
        id: `${s.id}#${i}`,
        sessionId: s.id,
        role: m.role,
        date: s.times?.[i] || s.created,
        text: text.length > 600 ? text.slice(0, 600) + '…' : text,
      });
    });
  }
  return chunks;
}

export function recall(store, query, { k = 8, excludeSession, now = Date.now() } = {}) {
  const docs = [
    ...store.activeFacts().map((f) => ({ type: 'fact', id: f.id, kind: f.kind, date: f.updated, text: f.text })),
    ...store.skills.map((s) => ({
      type: 'skill',
      id: s.id,
      date: s.updated,
      title: s.title,
      text: `${s.title}. ${s.whenToUse}. ${s.steps.join(' ')}`,
      steps: s.steps,
      record: `${s.worked}/${s.uses} worked`,
    })),
    ...transcriptChunks(store, { excludeSession }),
  ];
  const weight = { fact: 1.5, skill: 1.3, transcript: 1 };
  return bm25(docs.filter((d) => !store.isBlocked(d.text)), query)
    .map((d) => {
      const ageDays = Math.max(0, (now - Date.parse(d.date || 0)) / DAY);
      return { ...d, score: d.score * weight[d.type] * (1 + 0.3 / (1 + ageDays / 30)) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

export function formatRecall(items) {
  if (!items.length) return 'Nothing relevant found in memory.';
  return items
    .map((it) => {
      const date = (it.date || '').slice(0, 10);
      if (it.type === 'fact') return `[fact ${it.id} · ${it.kind} · ${date}] ${it.text}`;
      if (it.type === 'skill')
        return `[skill ${it.id} · ${it.record}] ${it.title}\n  steps: ${it.steps.map((s, i) => `${i + 1}. ${s}`).join(' ')}`;
      return `[past chat ${date} · ${it.role === 'user' ? 'they said' : 'you said'}] ${it.text}`;
    })
    .join('\n');
}
