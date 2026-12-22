// Game rules only: no Phaser, no AI. Numbers here are the balance knobs.
export const MAX_DODGES = 3;
export const GUIDES = 3;
export const RELIEF_MS = 3500;
export const RELIEF_BOOST = 1.4;
const MIN_SPEED = 0.6;
const STAGE_AT = [1, 2, 4, 6]; // weight needed for age stages 1 to 4

export const newTask = (def) => ({ ...def, status: 'waiting', dodges: 0 });

// Which moment Tomorrow Me should react to after a choice.
export function momentFor(choice, task, tasks) {
  if (choice === 'tomorrow') return stageFor(weightOf(tasks)) >= 3 ? 'heavy' : 'firstTomorrow';
  if (choice === 'letgo') return 'letgo';
  return task.dodges ? 'faced' : null;
}
// Still carrying something: Tomorrow. Let everything go: Quiet. Mostly let go: Acceptance. Otherwise: Freedom.
export function endingFor(tasks) {
  const count = (s) => tasks.filter((t) => t.status === s).length;
  if (tasks.some(isOpen)) return 'tomorrow';
  if (count('letgo') === tasks.length) return 'quiet';
  return count('letgo') >= count('done') ? 'acceptance' : 'freedom';
}
// He is always further along than you, unless nothing is left to carry.
export const tomorrowStage = (weight) => (weight ? Math.min(4, stageFor(weight) + 2) : 0);

// A task weighs more every time it is postponed.
export const weightOf = (tasks) =>
  tasks.reduce((sum, t) => sum + (t.status === 'carried' ? t.dodges : 0), 0);

export const speedFor = (weight) => Math.max(MIN_SPEED, 1 - 0.07 * weight);
export const stageFor = (weight) => STAGE_AT.filter((w) => weight >= w).length;
export const holdMs = (task) => 1500 + 700 * task.dodges;
// More dodging means more doubts to push away.
export const doubtsFor = (task) => (task.doubts || []).slice(0, 2 + task.dodges);
export const shadowScale = (task) => 1 + 0.45 * task.dodges;
export const canPostpone = (task) => isOpen(task) && task.dodges < MAX_DODGES;
export const isOpen = (task) => task.status === 'waiting' || task.status === 'carried';

export function postpone(task) {
  if (!canPostpone(task)) return false;
  task.dodges += 1;
  task.status = 'carried';
  return true;
}
export function finish(task) {
  if (!isOpen(task)) return false;
  task.status = 'done';
  return true;
}
export function letGo(task) {
  if (!isOpen(task)) return false;
  task.status = 'letgo';
  return true;
}
// Letting go has a price: a goodbye that gets harder each time, and one maze guide.
export const letGoCount = (tasks) => tasks.filter((t) => t.status === 'letgo').length;
export const guidesLeft = (tasks, used = 0) => Math.max(0, GUIDES - used - letGoCount(tasks));
export const goodbyeMs = (tasks) => 1500 + 600 * letGoCount(tasks);
export const goodbyeDoubts = (all, tasks) => all.slice(0, 1 + letGoCount(tasks));
export const spotOf = (task) => task.spots[task.dodges % task.spots.length];
