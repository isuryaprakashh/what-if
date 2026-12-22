import { DREAM, PATH, TREES, dreamBlocked, buildDream, noise } from '../art/dream.js';
import { makeCanvas, mix, addSmooth } from '../art/px.js';
import { makeMaze, centre, wallAt, MAZE_W, MAZE_H } from '../systems/maze.js';
import { THEMES, themeOf } from './themes.js';
import { spotOf } from '../systems/rules.js';

const mushroom = (s, x, y, tint = 0x60e0ff) => {
  s.add.image(x, y, 'mushroom').setOrigin(0.5, 1).setDepth(y);
  const g = s.add.image(x, y - 8, 'glow').setTint(tint).setScale(0.4).setAlpha(0.6).setBlendMode('ADD').setDepth(900);
  s.tweens.add({ targets: g, alpha: 0.3, duration: 1500 + x * 3, yoyo: true, repeat: -1 });
};

function beginning({ theme, name } = {}) {
  const look = THEMES[themeOf(theme)];
  return {
    title: name || 'The Beginning', look, w: DREAM.w, h: DREAM.h, start: PATH[0], exit: [618, 200], blocked: dreamBlocked,
    spot: spotOf, respawns: true,
    build(s) {
      buildDream(s, theme);
      s.sky = s.add.image(640, 360, 'sky').setTint(look.sky).setScale(0.9).setScrollFactor(0.05).setDepth(-20);
      s.add.image(0, 0, 'island').setOrigin(0).setDepth(-10);
      TREES.forEach(([x, y, c], i) => {
        s.add.image(x, y + 1, 'blobshadow').setScale(2, 1.6).setAlpha(0.3).setDepth(-5);
        const t = s.add.image(x, y + 3, `tree-${c}`).setOrigin(0.5, 1).setTint(look.trees).setDepth(y);
        s.tweens.add({ targets: t, scaleX: 1.025, duration: 1800 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      });
      [[140, 226], [232, 254], [296, 178], [372, 236], [440, 214], [508, 258], [570, 186], [286, 304], [384, 300]].forEach(([x, y]) => mushroom(s, x, y));
      [[212, 214], [452, 330], [540, 300]].forEach(([x, y]) => s.add.image(x, y, 'rock').setOrigin(0.5, 1).setDepth(y - 6));
    },
  };
}

function tangle(seed) {
  // Try mazes until the way through is neither trivial nor exhausting.
  let maze; let way;
  for (let i = 0; i < 200; i++) {
    maze = makeMaze(seed + i); way = maze.route(maze.start, maze.exit);
    if (way.length >= 15 && way.length <= 21) break;
  }
  const wall = (x, y) => wallAt(maze, x, y);
  // What you still carry stands on the way through, spread along it.
  const spot = (_, i, total) => centre(way[Math.round((way.length - 1) * (0.25 + 0.55 * (total > 1 ? i / (total - 1) : 0.4)))]);
  return {
    title: 'The Tangle', w: MAZE_W, h: MAZE_H, start: centre(maze.start), exit: centre(maze.exit), maze, spot, respawns: false,
    blocked: (x, y) => wall(x - 4, y) || wall(x + 4, y) || wall(x, y - 5) || wall(x, y + 2),
    build(s) {
      if (s.textures.exists('tangle')) s.textures.remove('tangle');
      const [c, ctx] = makeCanvas(MAZE_W, MAZE_H); const img = ctx.createImageData(MAZE_W, MAZE_H); const cache = new Map();
      const put = (x, y, hex) => {
        if (!cache.has(hex)) { const n = parseInt(hex.slice(1), 16); cache.set(hex, [n >> 16, (n >> 8) & 255, n & 255]); }
        const v = cache.get(hex); const i = (y * MAZE_W + x) * 4; img.data[i] = v[0]; img.data[i + 1] = v[1]; img.data[i + 2] = v[2]; img.data[i + 3] = 255;
      };
      const leaf = ['#2a3c74', '#345090', '#4468a8', '#6088c4']; const floor = ['#5c4680', '#664e8a', '#705894'];
      const lit = leaf.map((h) => mix(h, '#ffffff', 0.25));
      const solid = new Uint8Array(MAZE_W * MAZE_H);
      for (let y = 0; y < MAZE_H; y++) for (let x = 0; x < MAZE_W; x++) solid[y * MAZE_W + x] = wall(x, y) ? 1 : 0;
      const at = (x, y) => y < 0 || y >= MAZE_H || solid[y * MAZE_W + x];
      for (let y = 0; y < MAZE_H; y++) for (let x = 0; x < MAZE_W; x++) {
        const n = noise(x / 5, y / 4) * 0.6 + noise(x / 14 + 9, y / 12) * 0.4;
        if (at(x, y)) {
          const v = leaf[Math.min(3, Math.floor(n * 4 + 0.2))];
          put(x, y, !at(x, y + 6) ? (at(x, y + 5) ? '#1a2048' : (x % 5 === 0 ? '#1a2048' : '#222c5c')) : !at(x, y - 1) ? lit[2] : (noise(x * 1.7, y * 1.9) > 0.93 ? '#ffc0d8' : v));
        } else put(x, y, at(x, y - 3) ? '#43326a' : floor[Math.min(2, Math.floor(n * 3 + 0.15))]);
      }
      ctx.putImageData(img, 0, 0); addSmooth(s, 'tangle', c);
      s.add.image(0, 0, 'tangle').setOrigin(0).setDepth(-10);
      // Dead ends glow, so a wrong turn is still a nice place to be.
      for (let r = 0; r < 7; r++) for (let col = 0; col < 11; col++) {
        const here = [col, r]; const special = [maze.start, maze.exit].some(([a, b]) => a === col && b === r);
        if (!special && maze.around(here).length === 1) { const [x, y] = centre(here); mushroom(s, x - 9, y - 4, 0xff90e0); }
      }
    },
  };
}

// place: { theme, name } chosen by AI to suit the player's list.
export const makeWorld = (name, place) => (name === 'tangle' ? tangle(Math.floor(Math.random() * 1e9)) : beginning(place));
