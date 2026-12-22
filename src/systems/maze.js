// The maze is made by code, not AI, so it can always be solved.
import { rng } from '../art/px.js';

export const COLS = 11; export const ROWS = 7; export const PITCH = 48; const WALL = 16;
export const MAZE_W = COLS * PITCH + WALL; export const MAZE_H = ROWS * PITCH + WALL;
const key = (c, r) => r * COLS + c;
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function makeMaze(seed) {
  const rand = rng(seed); const links = Array.from({ length: COLS * ROWS }, () => new Set());
  const inside = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
  const join = (a, b) => { links[a].add(b); links[b].add(a); };
  const start = [0, Math.floor(rand() * ROWS)]; const exit = [COLS - 1, Math.floor(rand() * ROWS)];
  const seen = new Set([key(...start)]); const stack = [start];
  while (stack.length) {
    const [c, r] = stack.at(-1);
    const next = DIRS.map(([x, y]) => [c + x, r + y]).filter(([x, y]) => inside(x, y) && !seen.has(key(x, y)));
    if (!next.length) { stack.pop(); continue; }
    const n = next[Math.floor(rand() * next.length)];
    join(key(c, r), key(...n)); seen.add(key(...n)); stack.push(n);
  }
  // A few extra openings, so wrong turns sometimes loop back instead of ending.
  for (let i = 0; i < 5; i++) {
    const c = 1 + Math.floor(rand() * (COLS - 2)); const r = 1 + Math.floor(rand() * (ROWS - 2)); const [x, y] = DIRS[Math.floor(rand() * 4)];
    join(key(c, r), key(c + x, r + y));
  }
  const cell = (k) => [k % COLS, Math.floor(k / COLS)];
  const maze = { start, exit, links, linked: (a, b) => links[key(...a)].has(key(...b)), around: (a) => [...links[key(...a)]].map(cell) };
  // Shortest route between two cells, both included. `avoid` is a cell not to step on.
  maze.route = (from, to, avoid) => {
    const prev = new Map([[key(...from), null]]); const q = [key(...from)]; const goal = key(...to); const no = avoid && key(...avoid);
    while (q.length) {
      const k = q.shift(); if (k === goal) break;
      for (const n of links[k]) if (!prev.has(n) && n !== no) { prev.set(n, k); q.push(n); }
    }
    if (!prev.has(goal)) return null;
    const out = []; for (let k = goal; k !== null; k = prev.get(k)) out.unshift(cell(k));
    return out;
  };
  return maze;
}
export const centre = ([c, r]) => [c * PITCH + WALL + 16, r * PITCH + WALL + 18];
export const cellAt = (x, y) => [Math.max(0, Math.min(COLS - 1, Math.floor((x - WALL / 2) / PITCH))), Math.max(0, Math.min(ROWS - 1, Math.floor((y - WALL / 2) / PITCH)))];

export function wallAt(maze, x, y) {
  if (x < 0 || y < 0 || x >= MAZE_W || y >= MAZE_H) return true;
  const c = Math.floor(x / PITCH); const r = Math.floor(y / PITCH); const vx = x - c * PITCH < WALL; const vy = y - r * PITCH < WALL;
  if (vx && vy) return true;
  if (vx) return c === 0 || c >= COLS || r >= ROWS || !maze.linked([c - 1, r], [c, r]);
  if (vy) return r === 0 || r >= ROWS || c >= COLS || !maze.linked([c, r - 1], [c, r]);
  return c >= COLS || r >= ROWS;
}
