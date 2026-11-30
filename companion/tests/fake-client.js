// A scripted stand-in for the Anthropic client: each stream() call pops the
// next scripted response. Records every request for assertions.

export function fakeClient({ turns = [], reflections = [] } = {}) {
  const calls = [];
  const parseCalls = [];
  const client = {
    calls,
    parseCalls,
    beta: {
      messages: {
        stream(params) {
          calls.push(structuredClone(params));
          const next = turns.shift();
          if (!next) throw new Error('fake client: no scripted turn left');
          const handlers = { text: [] };
          return {
            on(ev, cb) {
              (handlers[ev] ||= []).push(cb);
              return this;
            },
            async finalMessage() {
              if (next.throw) throw next.throw;
              const content = next.content || [];
              for (const b of content) if (b.type === 'text') for (const cb of handlers.text) cb(b.text);
              return {
                id: 'msg_fake',
                model: params.model,
                role: 'assistant',
                content,
                stop_reason: next.stop_reason || (content.some((b) => b.type === 'tool_use') ? 'tool_use' : 'end_turn'),
                usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
              };
            },
          };
        },
        async parse(params) {
          parseCalls.push(structuredClone({ ...params, output_config: { ...params.output_config, format: undefined } }));
          const next = reflections.shift();
          if (!next) throw new Error('fake client: no scripted reflection left');
          return { model: params.model, stop_reason: 'end_turn', parsed_output: next, usage: { input_tokens: 500, output_tokens: 80 } };
        },
      },
    },
  };
  return client;
}

export const text = (t) => ({ type: 'text', text: t, citations: null });
export const think = () => ({ type: 'thinking', thinking: '', signature: 'sig' });
let n = 0;
export const use = (name, input) => ({ type: 'tool_use', id: `toolu_${++n}`, name, input });

export const emptyReflection = (over = {}) => ({ summary: 'chat', add: [], revise: [], retire: [], merge: [], skills: [], followups: [], ...over });

// The API's rule for mid-conversation system messages: each follows a user
// message and is either last or followed by an assistant message.
export function checkSystemPlacement(messages) {
  messages.forEach((m, i) => {
    if (m.role !== 'system') return;
    if (i === 0 || messages[i - 1].role !== 'user') throw new Error(`system message at ${i} does not follow a user message`);
    if (i < messages.length - 1 && messages[i + 1].role !== 'assistant') throw new Error(`system message at ${i} is followed by ${messages[i + 1].role}`);
  });
}
