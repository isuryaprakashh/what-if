// The game's only door to AI. Every call has a written backup, so nothing here can stop play.
import { TASKS, TOMORROW, DOUBTS, ownTask } from '../content/story.js';
import { plain } from '../systems/plain.js';
import { parsePlan, parseWorld } from '../systems/parse.js';
import { cutout } from './cutout.js';
import { safeLook, lookFromWords } from '../art/looks.js';

const OFF = new URLSearchParams(location.search).get('ai') === 'off'; // add ?ai=off to test the backups

async function post(name, body, ms) {
  if (OFF) return null;
  try {
    const res = await fetch(`/api/${name}`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(ms),
    });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}

// Messy thoughts in, short to-do list out.
export async function makePlan(text) {
  if (!plain(text, 800)) return { tasks: [] }; // only emojis or symbols
  const got = await post('plan', { text }, 10000);
  if (got?.care) return { care: true, tasks: [] };
  if (Array.isArray(got?.tasks)) return { tasks: got.tasks };
  return parsePlan(text); // no AI: plain rules do the sorting
}

// Built-in story: AI only writes fresh doubts. Own list: AI writes everything about each task.
export async function makeJourney(items) {
  const own = Boolean(items?.length);
  const ask = own ? items.map((t) => t.title) : TASKS.map((t) => `${t.title}: ${t.body}`);
  const got = await post('journey', { items: ask }, 14500);
  if (own && got?.care) return { care: true, tasks: storyTasks() };
  const place = got?.world ? { ...got.world, own, ai: true } : own ? { ...parseWorld(ask), own } : null; const art = (got?.tasks || []).map(paint); // painting starts now, while the player is still in the bedroom
  if (!own) return { place, tasks: storyTasks(got?.tasks).map((t, i) => ({ ...t, art: art[i] })) };
  return { place, tasks: items.map((item, i) => ({ ...ownTask(item.title), ...filled(got?.tasks?.[i]), art: art[i], todo: item.title, step: item.step, id: `own${i}`, spots: TASKS[i].spots })) };
}
// One landmark painting, cut out and ready to stand in the dream. null when it could not be made.
async function paint({ landmark, sig }) {
  if (!landmark || !sig) return null;
  try { const got = await post('paint', { landmark, sig }, 20000); return got?.image ? await cutout(got.image) : null; } catch { return null; }
}
const filled = (t = {}) => Object.fromEntries(Object.entries(t).filter(([, v]) => v !== '')); // a missing line keeps its backup
const storyTasks = (ai) => TASKS.map((t, i) => ({ ...t, todo: t.title, doubts: ai?.[i]?.doubts || DOUBTS[t.id] }));

const brief = (t) => ({ title: t.title, status: t.status, dodges: t.dodges });

export async function tomorrowLine(event, { task, tasks, stage, said, last }) {
  const got = await post('tomorrow', { event, task: task && brief(task), tasks: tasks.map(brief), stage, said, last }, 7000);
  if (got?.line) return got.line;
  const title = (task || last?.find((t) => t.dodges) || last?.[0])?.title || '';
  const empty = event === 'end' && tasks.every((t) => t.status === 'letgo');
  return TOMORROW[empty ? 'endEmpty' : event].replaceAll('{task}', title);
}

// A description or a photo in, a character look out. null means the photo could not be used.
export async function makeLook({ text, photo }) {
  const got = await post('character', photo ? { photo } : { text }, photo ? 16000 : 10000);
  if (got?.look) return safeLook(got.look);
  return photo ? null : lookFromWords(text);
}

// What Tomorrow Me remembers between visits. Kept in this browser only.
const KEY = 'whatif.last';
export const remember = (tasks) => { try { localStorage.setItem(KEY, JSON.stringify(tasks.map(brief))); } catch { /* private mode */ } };
export function recall() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) && v.length ? v : null; } catch { return null; }
}
