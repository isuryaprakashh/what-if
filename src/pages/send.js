import '@fontsource/vt323/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import './page.css';

// Sends JSON to one of our own functions. Always returns { ok, status, data }.
export async function send(name, body) {
  try {
    const res = await fetch(`/api/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
    return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
  } catch { return { ok: false, status: 0, data: { error: 'No connection. Please try again.' } }; }
}
