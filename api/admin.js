// Admin login and the feedback list. The email and password live only in the server's environment.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { refuse } from './_llm.js';
import { db } from './_db.js';

const HOURS = 8;
const same = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());
// Changing the password signs everyone out, because it is part of the signature.
const seal = (until) => createHmac('sha256', `${process.env.ADMIN_PASSWORD}|${process.env.SUPABASE_SERVICE_ROLE_KEY}`).update(`admin|${process.env.ADMIN_EMAIL}|${until}`).digest('hex');
export const makeSession = (now = Date.now()) => { const until = now + HOURS * 3600_000; return `${until}.${seal(until)}`; };
export function validSession(cookie = '', now = Date.now()) {
  const [until, mark] = (/(?:^|;\s*)admin=([^;]+)/.exec(cookie)?.[1] || '').split('.');
  return Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && until && mark) && Number(until) > now && same(mark, seal(until));
}
const setCookie = (req, res, value, age) => {
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host || '');
  res.setHeader('Set-Cookie', `admin=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${age}${local ? '' : '; Secure'}`);
};
const misses = new Map(); // wrong passwords per visitor

export default async function handler(req, res) {
  if (refuse(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  const { action, email, password } = req.body || {};
  if (action === 'logout') { setCookie(req, res, '', 0); return res.status(200).json({ ok: true }); }
  if (action === 'login') {
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) return res.status(503).json({ error: 'Set ADMIN_EMAIL and ADMIN_PASSWORD on the server first.' });
    const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0]; const now = Date.now();
    const recent = (misses.get(ip) || []).filter((t) => now - t < 15 * 60_000);
    if (recent.length >= 6) return res.status(429).json({ error: 'Too many tries. Wait 15 minutes.' });
    const right = [same(String(email ?? '').trim().toLowerCase(), process.env.ADMIN_EMAIL.trim().toLowerCase()), same(password ?? '', process.env.ADMIN_PASSWORD)].every(Boolean);
    if (!right) { if (misses.size > 2000) misses.clear(); misses.set(ip, [...recent, now]); return res.status(401).json({ error: 'Wrong email or password.' }); }
    misses.delete(ip); setCookie(req, res, makeSession(), HOURS * 3600);
    return res.status(200).json({ ok: true });
  }
  if (!validSession(req.headers.cookie)) return res.status(401).json({ error: 'Please log in.' });
  try { return res.status(200).json({ items: await db('feedback?select=id,created_at,name,message&order=created_at.desc&limit=500') }); }
  catch (e) { console.error('[admin]', e.message); return res.status(503).json({ error: 'Could not read the feedback. Has supabase.sql been run?' }); }
}
