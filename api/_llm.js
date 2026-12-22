// Text AI gateway: tries each model in turn. Keys stay on the server.
const GROQ = 'https://api.groq.com/openai/v1/chat/completions';
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
const ROUTES = {
  groq_smart: [GROQ, 'GROQ_API_KEY', 'GROQ_MODEL_SMART'],
  groq_fast: [GROQ, 'GROQ_API_KEY', 'GROQ_MODEL_FAST'],
  gemini_fast: [GEMINI, 'GEMINI_API_KEY', 'GEMINI_MODEL_FAST'],
  gemini_smart: [GEMINI, 'GEMINI_API_KEY', 'GEMINI_MODEL_SMART'],
  gemini_flash: [GEMINI, 'GEMINI_API_KEY', 'GEMINI_MODEL_FLASH'],
};
const restingUntil = new Map(); // models that said "too many requests"

// first: 'groq' or 'gemini', the service that owns this job. The other one is its backup.
// only: never use the other service (Groq's models here cannot see images).
// backupMs: time kept free for that backup.
// check(json) returns the cleaned answer, or null if it is unusable.
export async function askJson({ system, user, image, check, first, only, budgetMs, backupMs, maxTokens = 900 }) {
  const order = (process.env.LLM_ORDER || Object.keys(ROUTES).join(',')).split(',').map((s) => s.trim());
  order.sort((a, b) => b.startsWith(first) - a.startsWith(first));
  const deadline = Date.now() + budgetMs;
  for (const name of order) {
    const [url, keyVar, modelVar] = ROUTES[name] || [];
    const key = process.env[keyVar]; const model = process.env[modelVar];
    // The owner must stop early enough to leave its backup time to answer.
    const left = deadline - Date.now() - (name.startsWith(first) ? backupMs : 0);
    if (only && !name.startsWith(only)) continue;
    if (left < 400 || !key || !model || restingUntil.get(name) > Date.now()) continue;
    try {
      const res = await fetch(url, {
        method: 'POST',
        signal: AbortSignal.timeout(Math.min(left, Number(process.env.LLM_TIMEOUT_MS) || 8000)),
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model, max_tokens: maxTokens, temperature: 0.9, response_format: { type: 'json_object' },
          ...(url === GROQ && { reasoning_effort: 'low' }),
          messages: [{ role: 'system', content: system }, { role: 'user', content: image ? [{ type: 'text', text: JSON.stringify(user) }, { type: 'image_url', image_url: { url: image } }] : JSON.stringify(user) }],
        }),
      });
      if (!res.ok) {
        if (res.status === 429) restingUntil.set(name, Date.now() + 60_000);
        console.warn(`[ai] ${name}: HTTP ${res.status}`);
        continue;
      }
      const raw = (await res.json()).choices?.[0]?.message?.content || '';
      const good = check(JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)));
      if (good) return { ...good, source: name };
      console.warn(`[ai] ${name}: unusable answer`);
    } catch (e) { console.warn(`[ai] ${name}: ${e.name}`); }
  }
  return null;
}

// Plain, short, printable text. Returns '' when it is missing or too long.
export function clean(value, max) {
  if (typeof value !== 'string') return '';
  const s = value.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s*[—–]\s*/g, ', ').replace(/…/g, '...')
    .replace(/[^\x20-\x7e\u00a0-\u017f]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length <= max ? s : '';
}
export const clip = (value, max) => clean(String(value ?? '').slice(0, max), max);

const hits = new Map();
// Light protection for the free quota. Returns true when the request was refused.
export function refuse(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return true; }
  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0]; const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  if (hits.size > 2000) hits.clear();
  hits.set(ip, [...recent, now]);
  if (recent.length >= 25) { res.status(429).json({ error: 'Slow down' }); return true; }
  return false;
}
