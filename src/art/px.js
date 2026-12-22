// Small helpers for drawing pixel art in code.
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}
export function painter(ctx, ox = 0, oy = 0) {
  return (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(ox + x, oy + y, w, h); };
}
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function mix(a, b, t) {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('');
}
// Dark line around everything drawn so far.
export function outline(ctx, color) {
  const { width: w, height: h } = ctx.canvas;
  const d = ctx.getImageData(0, 0, w, h).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  ctx.fillStyle = color;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) ctx.fillRect(x, y, 1, 1);
  }
}
export function disc(ctx, cx, cy, r, color, ry = r) {
  ctx.fillStyle = color;
  for (let y = -Math.ceil(ry); y <= ry; y++) {
    const half = Math.round(r * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    if (half > 0) ctx.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2, 1);
  }
}
// --- Smooth look ---
// The art is drawn small, then enlarged with rounded edges, so nothing looks blocky on screen.
export const DETAIL = 4;
// Scale2x: doubles the size and rounds corners by looking at each pixel's neighbours.
function double(src, w, h) {
  const out = new Uint32Array(w * h * 4); const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = src[y * w + x]; const a = at(x, y - 1); const b = at(x + 1, y); const c = at(x - 1, y); const d = at(x, y + 1); const i = (y * 2 * w * 2) + x * 2;
    out[i] = c === a && c !== d && a !== b ? a : p; out[i + 1] = a === b && a !== c && b !== d ? b : p;
    out[i + w * 2] = d === c && d !== b && c !== a ? c : p; out[i + w * 2 + 1] = b === d && b !== a && d !== c ? d : p;
  }
  return out;
}
// Returns an enlarged, rounded copy. `into` reuses an existing canvas.
export function enlarge(canvas, into) {
  let { width: w, height: h } = canvas; let px = new Uint32Array(canvas.getContext('2d').getImageData(0, 0, w, h).data.buffer);
  const goal = w * h > 60000 ? DETAIL : DETAIL * 2; // small art goes one step further, then shrinks, for a softer edge
  for (let k = 1; k < goal; k *= 2) { px = double(px, w, h); w *= 2; h *= 2; }
  const [big, b] = makeCanvas(w, h); b.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0);
  const out = into || makeCanvas(canvas.width * DETAIL, canvas.height * DETAIL)[0]; const o = out.getContext('2d');
  o.clearRect(0, 0, out.width, out.height); o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high'; o.drawImage(big, 0, 0, out.width, out.height);
  return out;
}
// Tells Phaser the enlarged picture still has its small size in the world.
function shrinkFrame(f) {
  f.cutWidth /= DETAIL; f.cutHeight /= DETAIL; f.width = f.cutWidth; f.height = f.cutHeight;
  f.data.sourceSize.w /= DETAIL; f.data.sourceSize.h /= DETAIL; f.halfWidth = f.data.sourceSize.w / 2; f.halfHeight = f.data.sourceSize.h / 2; f.centerX = f.halfWidth; f.centerY = f.halfHeight;
}
// For pictures that were already painted DETAIL times larger.
export function addLarge(scene, key, canvas) { if (!scene.textures.exists(key)) shrinkFrame(scene.textures.addCanvas(key, canvas).get('__BASE')); }
export function addSmooth(scene, key, canvas, frames) {
  const tex = scene.textures.addCanvas(key, enlarge(canvas)); shrinkFrame(tex.get('__BASE'));
  for (const [name, x, y, w, h] of frames || []) shrinkFrame(tex.add(name, 0, x * DETAIL, y * DETAIL, w * DETAIL, h * DETAIL));
  return tex;
}
export function addTexture(scene, key, w, h, draw, line, raw) {
  if (scene.textures.exists(key)) return;
  const [c, ctx] = makeCanvas(w, h);
  draw(painter(ctx), ctx);
  if (line) outline(ctx, line);
  if (raw) scene.textures.addCanvas(key, c); else addSmooth(scene, key, c);
}
// White banded light. Tint it and use additive blending.
export function addGlow(scene, key, r, steps = 7) {
  addTexture(scene, key, r * 2, r * 2, (_, ctx) => {
    for (let i = 0; i < steps; i++) disc(ctx, r, r, r * (1 - i / steps), 'rgba(255,255,255,0.09)');
  });
}
