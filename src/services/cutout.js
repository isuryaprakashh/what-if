// Turns a painted landmark (one object on a plain background) into a clean see-through cut-out.
const WORK = 512; // largest side worked on
const NEAR = 56; // how far (biggest channel difference) a pixel may be from the background and still count as it

const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// base64 JPEG in; a canvas whose longest side is `size` out, or null when the picture cannot be cut cleanly.
export async function cutout(base64, size = 256) {
  const img = new Image();
  img.src = base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`;
  try { await img.decode(); } catch { return null; }
  const fit = Math.min(1, WORK / Math.max(img.width, img.height));
  const w = Math.round(img.width * fit); const h = Math.round(img.height * fit); const n = w * h;
  const work = canvasOf(w, h); const ctx = work.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h); const px = data.data;

  // The background colour is the middle value of the four corners.
  const corners = [0, w - 1, n - w, n - 1];
  const bg = [0, 1, 2].map((c) => { const v = corners.map((i) => px[i * 4 + c]).sort((a, b) => a - b); return (v[1] + v[2]) / 2; });
  const isBg = (i) => Math.max(Math.abs(px[i * 4] - bg[0]), Math.abs(px[i * 4 + 1] - bg[1]), Math.abs(px[i * 4 + 2] - bg[2])) <= NEAR;

  const around = (i) => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w < n ? i + w : -1];
  const stack = new Int32Array(n);
  // Visits every pixel joined to `start` that passes `test`, marking it in `seen`.
  const flood = (start, seen, value, test) => {
    let top = 0; let count = 0; stack[top++] = start; seen[start] = value;
    while (top) {
      const i = stack[--top]; count++;
      for (const j of around(i)) if (j >= 0 && !seen[j] && test(j)) { seen[j] = value; stack[top++] = j; }
    }
    return count;
  };

  // 1) Flood in from the edges, so the same colour inside the object stays.
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const edge = i < w || i >= n - w || i % w === 0 || i % w === w - 1;
    if (edge && !out[i] && isBg(i)) flood(i, out, 1, isBg);
  }

  // Clear big holes too, like the gap under a handle. Small light details inside the object stay.
  const hole = new Int32Array(n); let id = 0; const holes = [0];
  const pure = (i) => !out[i] && Math.max(Math.abs(px[i * 4] - bg[0]), Math.abs(px[i * 4 + 1] - bg[1]), Math.abs(px[i * 4 + 2] - bg[2])) <= 10;
  for (let i = 0; i < n; i++) if (!hole[i] && pure(i)) holes.push(flood(i, hole, ++id, pure));
  for (let i = 0; i < n; i++) if (hole[i] && holes[hole[i]] > n * 0.0012) out[i] = 1;

  // 2) Drop specks and splashes floating away from the object.
  const part = new Int32Array(n); const sizes = [0];
  for (let i = 0; i < n; i++) if (!out[i] && !part[i]) sizes.push(flood(i, part, sizes.length, (j) => !out[j]));
  const biggest = sizes.reduce((a, b) => Math.max(a, b), 0);
  let kept = 0; let touching = 0;
  for (let i = 0; i < n; i++) {
    if (!out[i] && sizes[part[i]] < biggest * 0.03) out[i] = 1;
    if (out[i]) continue;
    kept++;
    if (i < w || i >= n - w || i % w === 0 || i % w === w - 1) touching++;
  }
  if (kept > n * 0.8 || kept < n * 0.03 || touching > (w + h) * 0.15) return null;

  // 3) Soft edge: shave one pixel, blur the mask, and colour the rim from inside so no pale fringe is left.
  const core = new Uint8Array(n);
  for (let i = 0; i < n; i++) core[i] = !out[i] && around(i).every((j) => j >= 0 && !out[j]) ? 1 : 0;
  const rgb = px.slice();
  let x0 = w; let y0 = h; let x1 = -1; let y1 = -1;
  for (let i = 0; i < n; i++) {
    const x = i % w; const y = (i - x) / w;
    let solid = 0; let r = 0; let g = 0; let b = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const j = i + dy * w + dx;
      if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h || !core[j]) continue;
      solid++; r += rgb[j * 4]; g += rgb[j * 4 + 1]; b += rgb[j * 4 + 2];
    }
    px[i * 4 + 3] = Math.round((solid / 9) * 255);
    if (!solid) continue;
    if (!core[i]) { px[i * 4] = r / solid; px[i * 4 + 1] = g / solid; px[i * 4 + 2] = b / solid; }
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (x1 < 0) return null;
  ctx.putImageData(data, 0, 0);

  // 4) Trim to the object and scale its longest side to `size`.
  const cw = x1 - x0 + 1; const ch = y1 - y0 + 1; const k = size / Math.max(cw, ch);
  const done = canvasOf(Math.max(1, Math.round(cw * k)), Math.max(1, Math.round(ch * k)));
  const d = done.getContext('2d');
  d.imageSmoothingQuality = 'high';
  d.drawImage(work, x0, y0, cw, ch, 0, 0, done.width, done.height);
  return done;
}
