// Token usage and an approximate cost, so the person can see what the
// companion costs to run. Prices are USD per million tokens (first-party API,
// as of 2026-11); cache writes are billed at 1.25x input.

const PRICES = {
  'claude-opus-5-5': [4, 20, 0.2],
  'claude-sonnet-5-5': [2, 10, 0.1],
  'claude-haiku-5-5': [0.1, 0.5, 0.01],
  'claude-fable-5-2': [8, 40, 0.2],
  'claude-opus-5': [5, 25, 0.5],
  'claude-opus-4-8': [5, 25, 0.5],
  'claude-sonnet-5': [2, 10, 0.2],
};

export function priceFor(model) {
  const key = Object.keys(PRICES).find((k) => String(model || '').startsWith(k));
  return key ? PRICES[key] : null;
}

export function addUsage(acc, usage, model) {
  if (!usage) return acc;
  const u = {
    input: usage.input_tokens || 0,
    output: usage.output_tokens || 0,
    cacheRead: usage.cache_read_input_tokens || 0,
    cacheWrite: usage.cache_creation_input_tokens || 0,
  };
  for (const [k, v] of Object.entries(u)) acc[k] = (acc[k] || 0) + v;
  const p = priceFor(model);
  if (p) {
    const [inp, out, read] = p;
    acc.costUsd = (acc.costUsd || 0) + (u.input * inp + u.cacheWrite * inp * 1.25 + u.cacheRead * read + u.output * out) / 1e6;
  }
  acc.calls = (acc.calls || 0) + 1;
  return acc;
}
