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
export function addTexture(scene, key, w, h, draw, line) {
  if (scene.textures.exists(key)) return;
  const [c, ctx] = makeCanvas(w, h);
  draw(painter(ctx), ctx);
  if (line) outline(ctx, line);
  scene.textures.addCanvas(key, c);
}
// White banded light. Tint it and use additive blending.
export function addGlow(scene, key, r, steps = 7) {
  addTexture(scene, key, r * 2, r * 2, (_, ctx) => {
    for (let i = 0; i < steps; i++) disc(ctx, r, r, r * (1 - i / steps), 'rgba(255,255,255,0.09)');
  });
}
