// The game's only door to AI. Every call has a written backup, so nothing here can stop play.
import { TASKS, TOMORROW, DOUBTS, ownTask } from '../content/story.js';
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
  const got = await post('plan', { text }, 10000);
  if (got?.care) return { care: true, tasks: [] };
  if (Array.isArray(got?.tasks)) return { tasks: got.tasks };
  const parts = text.split(/[\n.;,!?]+|\band\b|\bbut\b/i).map((s) => s.trim()).filter((s) => s.length > 2);
  return { tasks: parts.slice(0, 4).map((s) => ({ title: s.slice(0, 60), step: '' })) };
}

// Built-in story: AI only writes fresh doubts. Own list: AI writes everything about each task.
export async function makeJourney(items) {
  const own = Boolean(items?.length);
  const ask = own ? items.map((t) => t.title) : TASKS.map((t) => `${t.title}: ${t.body}`);
  const got = await post('journey', { items: ask }, 14500);
  if (own && got?.care) return { care: true, tasks: storyTasks() };
  if (!own) return { tasks: storyTasks(got?.tasks) };
  return { tasks: items.map((item, i) => ({ ...ownTask(item.title), ...got?.tasks?.[i], todo: item.title, step: item.step, id: `own${i}`, spots: TASKS[i].spots })) };
}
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
