import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMaze, centre, wallAt, cellAt } from '../src/systems/maze.js';

test('300 mazes can all be solved, and the solution is open ground', () => {
  for (let seed = 0; seed < 300; seed++) {
    const m = makeMaze(seed * 7919); const way = m.route(m.start, m.exit);
    assert.ok(way && way.length >= 11, `seed ${seed}`);
    for (let i = 1; i < way.length; i++) {
      const [ax, ay] = centre(way[i - 1]); const [bx, by] = centre(way[i]);
      for (let t = 0; t <= 48; t++) {
        const x = ax + (bx - ax) * t / 48; const y = ay + (by - ay) * t / 48;
        for (const [dx, dy] of [[-4, 0], [4, 0], [0, -5], [0, 2]]) assert.ok(!wallAt(m, x + dx, y + dy), `seed ${seed} blocked at ${x},${y}`);
      }
    }
    assert.deepEqual(cellAt(...centre(m.exit)), m.exit);
  }
});
