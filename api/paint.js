// Paints one dream landmark for a task, with Cloudflare Workers AI. Keys stay on the server.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { clip, refuse } from './_llm.js';

export const config = { maxDuration: 20 };

// Only text signed by our own server gets painted, so this is not a free image generator for strangers.
export function sign(text) {
  const key = process.env.CLOUDFLARE_API_TOKEN;
  return key ? createHmac('sha256', key).update(String(text)).digest('hex').slice(0, 32) : '';
}

const signed = (text, sig) => {
  const good = Buffer.from(sign(text)); const got = Buffer.from(String(sig ?? ''));
  return good.length > 0 && good.length === got.length && timingSafeEqual(good, got);
};

const prompt = (thing) => `A single storybook video game prop: ${thing}. Exactly one compact solid object, centred, small in the frame, the whole object visible with a wide empty margin on all four sides, seen slightly from above. Soft smooth illustrated shading, thick dark outline around the whole object, dreamy twilight colours of deep purple, teal and gold. It floats alone on a perfectly flat pure white background with nothing underneath it. No ground, no floor, no base, no cast shadow, no arch or frame around it, no scenery, no people, no text, no letters, no numbers.`;

// flux-2 takes a form and a picture size; the older flux-1 takes JSON and a step count.
function ask(model, text) {
  if (!model.includes('flux-2')) return { headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: text, steps: 4 }) };
  const form = new FormData();
  form.append('prompt', text); form.append('width', '512'); form.append('height', '512');
  return { headers: {}, body: form };
}

export default async function handler(req, res) {
  if (refuse(req, res)) return;
  const { landmark, sig } = req.body || {};
  if (typeof landmark !== 'string' || landmark.length > 200 || !signed(landmark, sig)) return res.status(403).json({ error: 'Not allowed' });
  const thing = clip(landmark, 200);
  if (!thing) return res.status(400).json({ error: 'Nothing to paint' });
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const model = process.env.CF_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b';
  if (!account) return res.status(503).json({ error: 'Painter unavailable' });
  // flux-2 sometimes flags a harmless prompt (it does with "a giant running shoe"), so flux-1 gets a turn then.
  const until = AbortSignal.timeout(12000); // shared by both tries
  try {
    for (const name of new Set([model, '@cf/black-forest-labs/flux-1-schnell'])) {
      const { headers, body } = ask(name, prompt(thing));
      const got = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${name}`, {
        method: 'POST', signal: until, body,
        headers: { ...headers, authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
      });
      const image = got.ok ? (await got.json()).result?.image : null;
      if (image) return res.status(200).json({ image });
      console.warn(`[paint] ${name}: HTTP ${got.status}`);
      if (got.status !== 400) break;
    }
  } catch (e) { console.warn(`[paint] ${e.name}`); }
  return res.status(503).json({ error: 'Painter unavailable' });
}
