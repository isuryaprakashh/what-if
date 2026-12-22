import { THEMES, themeOf } from '../worlds/themes.js';
import { DETAIL, addLarge, addSmooth, makeCanvas, rng, disc, mix } from './px.js';

export const DREAM = { w: 720, h: 460 };
export const PATH = [[116, 250], [190, 250], [262, 222], [330, 190], [400, 218], [470, 250], [530, 224], [610, 196]];
const POND = { x: 330, y: 288, rx: 40, ry: 17 };
export const TREES = [
  [104, 200, 'pink'], [150, 176, 'teal'], [232, 162, 'lilac'], [168, 330, 'teal'], [256, 366, 'pink'], [414, 150, 'pink'],
  [470, 128, 'teal'], [560, 160, 'lilac'], [574, 292, 'pink'], [494, 352, 'teal'], [386, 372, 'lilac'], [96, 296, 'lilac'], [316, 118, 'teal'], [624, 250, 'teal'],
];

function noiseFor(seed) {
  const r = rng(seed); const g = Array.from({ length: 4096 }, r);
  const at = (x, y) => g[((y & 63) << 6) | (x & 63)];
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x); const yi = Math.floor(y); const u = s(x - xi); const v = s(y - yi);
    const a = at(xi, yi) * (1 - u) + at(xi + 1, yi) * u; const b = at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u;
    return a * (1 - v) + b * v;
  };
}
export const noise = noiseFor(22);

export function onIsland(x, y) {
  const nx = (x - 360) / 302; const ny = (y - 246) / 168;
  return nx * nx + ny * ny + (noise(x / 46, y / 46) - 0.5) * 0.34 < 0.94;
}
const pondAt = (x, y) => ((x - POND.x) / POND.rx) ** 2 + ((y - POND.y) / POND.ry) ** 2;
function pathDistance(x, y) {
  let best = 1e9;
  for (let i = 1; i < PATH.length; i++) {
    const [ax, ay] = PATH[i - 1]; const [bx, by] = PATH[i];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
  }
  return best;
}
// Used for collision: the drawing and the walls come from the same functions.
export function dreamBlocked(x, y) {
  for (const [ox, oy] of [[-5, 0], [5, 0], [0, -4], [0, 4]]) if (!onIsland(x + ox, y + oy)) return true;
  if (pondAt(x, y) < 1.12) return true;
  return TREES.some(([tx, ty]) => Math.abs(x - tx) < 10 && Math.abs(y - ty) < 6);
}

let painted = null;
export function buildDream(scene, name) {
  const id = themeOf(name); if (painted === id && scene.textures.exists('island')) return;
  if (scene.textures.exists('island')) scene.textures.remove('island');
  painted = id; const { grass, sand, edge, tuft } = THEMES[id];
  const { w, h } = DREAM; const [c, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  const put = (x, y, hex) => { const i = (y * w + x) * 4; const n = parseInt(hex.slice(1), 16); img.data[i] = n >> 16; img.data[i + 1] = (n >> 8) & 255; img.data[i + 2] = n & 255; img.data[i + 3] = 255; };
  const pick = (arr, v, x, y) => arr[Math.max(0, Math.min(arr.length - 1, Math.floor(v * arr.length)))];
  const land = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) land[y * w + x] = onIsland(x, y) ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (land[y * w + x]) {
      const n = noise(x / 22, y / 16) * 0.65 + noise(x / 7 + 30, y / 6) * 0.35;
      const pd = pondAt(x, y); const d = pathDistance(x, y) + (noise(x / 8, y / 8 + 20) - 0.5) * 9;
      let col = pick(grass, n, x, y);
      if (d < 13) col = d > 11 ? '#8a6c90' : pick(sand, n, x, y);
      if (pd < 1.25) col = '#8a6c90';
      if (pd < 1) col = pd > 0.86 ? '#2a5a96' : (Math.floor(y) % 5 === 0 && noise(x / 9, y) > 0.6 ? '#b4ecf4' : '#4a90c4');
      if (y < 1 || !land[(y - 1) * w + x]) col = edge;
      put(x, y, col);
    } else {
      let k = 1; while (k < 40 && y - k >= 0 && !land[(y - k) * w + x]) k++;
      const depth = 12 + noise(x / 9, 5) * 26;
      if (y - k >= 0 && k < depth) put(x, y, k < 3 ? '#8a6c90' : mix('#6a4c80', '#2a1c4c', Math.min(1, k / depth + (((x >> 2) + (y >> 1)) % 3) * 0.08)));
    }
  }
  ctx.putImageData(img, 0, 0);
  const r = rng(7); const petals = ['#ffd0dc', '#fff0b0', '#c4b0ff', '#a8f4f0'];
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(r() * w); const y = Math.floor(r() * h);
    if (!onIsland(x, y - 4) || !onIsland(x, y + 4) || pondAt(x, y) < 1.4 || pathDistance(x, y) < 18) continue;
    if (r() < 0.6) { ctx.fillStyle = tuft; ctx.fillRect(x, y - 2, 1, 3); ctx.fillRect(x + 2, y - 1, 1, 2); ctx.fillStyle = '#2a6068'; ctx.fillRect(x + 1, y, 1, 1); }
    else { ctx.fillStyle = petals[Math.floor(r() * 4)]; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1); }
  }
  addSmooth(scene, 'island', c);
  if (!scene.textures.exists('sky')) buildSky(scene);
}

// The sky is painted large with real gradients, so it stays smooth on any screen.
export function buildSky(scene) {
  const [c, ctx] = makeCanvas(480 * DETAIL, 270 * DETAIL); ctx.scale(DETAIL, DETAIL);
  const g = ctx.createLinearGradient(0, 0, 0, 270);
  ['#16123a', '#1e1748', '#2a1d58', '#3a2668', '#4e3078', '#683c84', '#86508c', '#a86a94'].forEach((color, i, all) => g.addColorStop(i / (all.length - 1), color));
  ctx.fillStyle = g; ctx.fillRect(0, 0, 480, 270);
  const dot = (x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  const r = rng(3); for (let i = 0; i < 170; i++) dot(r() * 480, r() * 200, 0.3 + r() * 0.5, r() > 0.7 ? '#ffffff' : '#9c90d8');
  const halo = ctx.createRadialGradient(356, 62, 22, 356, 62, 52); halo.addColorStop(0, '#f4dcc066'); halo.addColorStop(1, '#f4dcc000'); ctx.fillStyle = halo; ctx.fillRect(300, 6, 112, 112);
  dot(356, 62, 25, '#f4dcc0'); dot(353, 59, 21, '#fff2d8'); dot(366, 70, 4, '#e0c0b0'); dot(344, 66, 3, '#e8d0b8'); dot(360, 50, 3, '#e8d0b8');
  addLarge(scene, 'sky', c);
}
