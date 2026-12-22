// Saves one piece of feedback.
import { refuse } from './_llm.js';
import { db } from './_db.js';
import { note } from '../src/systems/plain.js';

export default async function handler(req, res) {
  if (refuse(req, res)) return;
  const { name, message, website } = req.body || {};
  if (website) return res.status(200).json({ ok: true }); // a hidden field that only bots fill in
  const row = { name: note(name, 60).replace(/\s+/g, ' ') || null, message: note(message, 2000) };
  if (!row.message) return res.status(400).json({ error: 'Please write something first.' });
  try { await db('feedback', { method: 'POST', body: JSON.stringify(row), headers: { prefer: 'return=minimal' } }); return res.status(200).json({ ok: true }); }
  catch (e) { console.error('[feedback]', e.message); return res.status(503).json({ error: 'Could not save that right now. Please try again.' }); }
}
