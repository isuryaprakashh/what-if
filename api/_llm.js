import { plain } from '../src/systems/plain.js';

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

// One question to one model. Returns the cleaned answer, or null.
async function askOne(name, { system, user, image, check, maxTokens }, stop) {
  const [url, keyVar, modelVar] = ROUTES[name];
  try {
    const res = await fetch(url, {
      method: 'POST', signal: stop,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env[keyVar]}` },
      body: JSON.stringify({
        model: process.env[modelVar], max_tokens: maxTokens, temperature: 0.8, response_format: { type: 'json_object' },
        ...(url === GROQ && { reasoning_effort: 'low' }),
        messages: [{ role: 'system', content: system }, { role: 'user', content: image ? [{ type: 'text', text: JSON.stringify(user) }, { type: 'image_url', image_url: { url: image } }] : JSON.stringify(user) }],
      }),
    });
    if (!res.ok) {
      if (res.status === 429) restingUntil.set(name, Date.now() + 60_000);
      console.warn(`[ai] ${name}: HTTP ${res.status}`); return null;
    }
    const raw = (await res.json()).choices?.[0]?.message?.content || '';
    const good = check(JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)));
    if (!good) console.warn(`[ai] ${name}: unusable answer`);
    return good && { ...good, source: name };
  } catch (e) { if (!stop.aborted) console.warn(`[ai] ${name}: ${e.name}`); return null; }
}

// first: 'groq' or 'gemini', the service that owns this job. The other one is its backup.
// only: never use the other service (Groq's models here cannot see images).
// patienceMs: when a model is this slow, the next one starts too. The first good answer wins.
// check(json) returns the cleaned answer, or null if it is unusable.
export function askJson({ first, only, budgetMs, patienceMs = 3000, maxTokens = 900, ...ask }) {
  const ready = (process.env.LLM_ORDER || Object.keys(ROUTES).join(',')).split(',').map((s) => s.trim())
    .filter((n) => ROUTES[n] && process.env[ROUTES[n][1]] && process.env[ROUTES[n][2]] && (!only || n.startsWith(only)) && !(restingUntil.get(n) > Date.now()));
  const mine = ready.filter((n) => n.startsWith(first)); const others = ready.filter((n) => !n.startsWith(first));
  const line = ready.map((_, i) => [mine[i], others[i]]).flat().filter(Boolean); // owner, backup, owner, backup...
  return new Promise((resolve) => {
    const stop = new AbortController(); let at = 0; let running = 0; let slow = null; let over = null;
    const finish = (answer) => { clearTimeout(slow); clearTimeout(over); resolve(answer); stop.abort(); };
    const next = () => {
      clearTimeout(slow);
      if (stop.signal.aborted) return;
      if (at >= line.length) { if (!running) finish(null); return; }
      running++; slow = setTimeout(next, patienceMs);
      askOne(line[at++], { ...ask, maxTokens }, stop.signal).then((good) => { running--; if (good) finish(good); else next(); });
    };
    over = setTimeout(() => finish(null), budgetMs); next();
  });
}

// Plain, short, printable text. Returns '' when it is missing or too long.
export function clean(value, max) {
  if (typeof value !== 'string') return '';
  const s = value.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s*[—–]\s*/g, ', ').replace(/…/g, '...')
    .replace(/[^\x20-\x7e\u00a0-\u017f]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length <= max ? s : '';
}
// What players type, in any language, without emojis.
export const clip = plain;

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
