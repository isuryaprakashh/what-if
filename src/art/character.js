import { makeCanvas, painter, outline, mix } from './px.js';
import { HIM } from './looks.js';

export const FRAME = { w: 26, h: 34 };
export const STAGES = 5;
const DIRS = ['down', 'side', 'up'];

// Five ages of the same person: the hair greys and the back bends.
const AGES = [
  { grey: 0, stoop: 0, fade: 0 },
  { grey: 0.12, stoop: 0, fade: 0.12, tired: true },
  { grey: 0.45, stoop: 1, fade: 0.25, tired: true, lines: true },
  { grey: 0.8, stoop: 2, fade: 0.38, lines: true, long: true },
  { grey: 1, stoop: 3, fade: 0.5, lines: true, long: true, cane: true },
];

export function drawFrame(p, dir, frame, stage, pal) {
  const a = AGES[stage];
  const hair = mix(pal.hair, '#e6e4ee', a.grey);
  const hairHi = mix(hair, '#ffffff', 0.18);
  const skin = mix(pal.skin, '#d9b8a8', a.fade);
  const skinLo = mix(skin, '#8a4a50', 0.3);
  const top = mix(pal.top, '#8a8398', a.fade);
  const topLo = mix(top, '#2a1c3c', 0.32);
  const topHi = mix(top, '#ffffff', 0.2);
  const pants = mix(pal.pants, '#55536b', a.fade);
  const cloth = mix(pal.headColor, '#8a8398', a.fade); const clothLo = mix(cloth, '#2a1c3c', 0.3); const clothHi = mix(cloth, '#ffffff', 0.25);
  const covered = pal.headwear === 'hijab' || pal.headwear === 'turban';
  const bald = pal.style === 'bald' || covered; const buzz = pal.style === 'buzz';
  const long = !bald && !buzz && (pal.style === 'long' || (a.long && pal.style === 'short'));
  const robe = pal.outfit === 'kurta' ? 4 : pal.outfit === 'dress' ? 3 : 0; // how far the top covers the legs
  const eye = '#2a1a2e';
  const step = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const bob = step ? -1 : 0;
  const hy = 7 + a.stoop + bob; // head top
  const by = 18 + (a.stoop > 1 ? 1 : 0) + bob; // body top
  const bh = 26 - by;

  if (dir === 'side') {
    const lean = a.stoop;
    // legs
    p(11 + step * 2, 26, 4, 4, pants); p(11 + step * 2, 30, 5, 2, pal.shoe);
    p(12 - step * 2, 26, 3, 4, mix(pants, '#1a1430', 0.25)); p(12 - step * 2, 30, 4, 2, pal.shoe);
    // body
    p(9, by, 8, bh, top); p(9, by, 2, bh, topLo); p(9, 25, 8, 1, topLo);
    if (lean > 1) p(8, by + 1, 1, 4, topLo);
    if (robe) { p(8, 25, 10, robe, top); p(8, 24 + robe, 10, 1, topLo); }
    if (pal.outfit === 'jacket') p(15, by, 2, bh, '#e8e4f0');
    // head
    const x = 8 + lean;
    p(x, hy, 10, 10, skin); p(x + 8, hy + 5, 2, 1, skin); p(x + 10, hy + 6, 1, 2, skin);
    if (buzz) { p(x, hy - 1, 9, 3, hair); p(x, hy + 2, 4, 4, hair); }
    else if (!bald) {
      p(x - 1, hy - 2, 10, 5, hair); p(x - 1, hy + 2, 5, long ? 10 : 6, hair); p(x + 1, hy - 2, 5, 1, hairHi);
      if (long) p(x - 2, hy + 3, 2, 9, hair);
      if (pal.style === 'bun') { p(x - 4, hy - 2, 4, 5, hair); p(x - 3, hy - 2, 1, 1, hairHi); }
      if (pal.style === 'curly') { p(x - 2, hy - 3, 4, 3, hair); p(x + 3, hy - 4, 4, 3, hair); p(x - 3, hy + 1, 3, 4, hair); p(x - 2, hy + 6, 4, 4, hair); p(x + 4, hy - 4, 1, 1, hairHi); }
    }
    if (pal.headwear === 'cap') { p(x - 1, hy - 3, 10, 4, cloth); p(x + 9, hy, 4, 1, clothLo); p(x, hy - 3, 6, 1, clothHi); }
    if (pal.headwear === 'beanie') { p(x - 1, hy - 4, 11, 5, cloth); p(x - 1, hy, 11, 2, clothLo); p(x + 1, hy - 4, 4, 1, clothHi); }
    if (pal.headwear === 'turban') { p(x - 2, hy - 4, 12, 6, cloth); p(x - 1, hy - 5, 9, 1, cloth); p(x, hy - 2, 9, 1, clothLo); p(x + 2, hy - 4, 5, 1, clothHi); p(x - 1, hy + 2, 3, 4, cloth); }
    if (pal.headwear === 'hijab') { p(x - 1, hy - 2, 10, 4, cloth); p(x - 2, hy, 6, 11, cloth); p(x, hy + 9, 9, 3, cloth); p(x + 1, hy - 2, 5, 1, clothHi); p(x + 3, hy + 2, 1, 7, clothLo); }
    if (pal.beard) { p(x + 4, hy + 7, 6, 3, hair); p(x + 5, hy + 10, 4, 1, hair); p(x + 8, hy + 8, 1, 1, skinLo); }
    p(x + 7, hy + 5, 1, 2, eye);
    p(x + 7, hy + 8, 2, 1, skinLo);
    if (a.tired || a.lines) p(x + 7, hy + 7, 2, 1, skinLo);
    if (pal.glasses) { p(x + 5, hy + 4, 5, 1, eye); p(x + 5, hy + 7, 4, 1, eye); p(x + 5, hy + 5, 1, 2, eye); p(x + 6, hy + 5, 1, 1, '#d8f0ff'); p(x + 2, hy + 5, 3, 1, eye); }
    // arm
    const ax = 12 - step * 2 + (lean > 1 ? 1 : 0);
    p(ax, by + 2, 3, 5, topHi); p(ax, by + 7, 3, 2, skin);
    if (a.cane) { p(20, by + 5, 1, 32 - by - 5, '#8a5a3c'); p(18, by + 4, 3, 1, '#a8714a'); }
    return;
  }
  const back = dir === 'up';
  // legs
  p(8, 26, 4, 4 - (step > 0 ? 2 : 0), pants); p(8, 30 - (step > 0 ? 2 : 0), 4, 2, pal.shoe);
  p(14, 26, 4, 4 - (step < 0 ? 2 : 0), pants); p(14, 30 - (step < 0 ? 2 : 0), 4, 2, pal.shoe);
  // body and arms
  p(8, by, 10, bh, top); p(8, 25, 10, 1, topLo); p(10, by, 6, 1, topHi);
  if (!back) { p(12, by + 1, 2, 3, topLo); p(10, 23, 6, 1, topLo); }
  if (!back && pal.outfit === 'shirt') { p(10, by, 2, 2, topHi); p(14, by, 2, 2, topHi); p(12, by + 4, 2, 1, topLo); p(12, by + 6, 2, 1, topLo); p(10, 23, 6, 1, top); }
  if (!back && pal.outfit === 'jacket') { p(11, by, 4, bh, '#e8e4f0'); p(10, by, 1, bh, topLo); p(15, by, 1, bh, topLo); }
  if (robe) { p(7, 25, 12, robe, top); p(7, 24 + robe, 12, 1, topLo); if (!back) p(12, by + 3, 2, 3 + robe, topLo); }
  p(6, by + 1, 2, 5 - step, topLo); p(6, by + 6 - step, 2, 2, skin);
  p(18, by + 1, 2, 5 + step, topLo); p(18, by + 6 + step, 2, 2, skin);
  // head
  p(8, hy, 10, 10, skin); p(7, hy + 4, 1, 3, skin); p(18, hy + 4, 1, 3, skin);
  if (buzz) p(8, hy - 1, 10, 3, hair);
  else if (!bald) {
    p(7, hy - 2, 12, 4, hair); p(9, hy - 3, 8, 1, hair); p(10, hy - 2, 5, 1, hairHi);
    if (pal.style === 'bun') { p(10, hy - 6, 6, 4, hair); p(11, hy - 6, 2, 1, hairHi); }
    if (pal.style === 'curly') { p(5, hy - 1, 4, 7, hair); p(17, hy - 1, 4, 7, hair); p(7, hy - 4, 4, 3, hair); p(12, hy - 5, 4, 3, hair); p(16, hy - 3, 3, 3, hair); p(13, hy - 5, 1, 1, hairHi); }
  }
  if (back) {
    if (buzz) p(8, hy + 1, 10, 5, hair);
    else if (!bald) { p(7, hy + 1, 12, long ? 11 : 7, hair); p(9, hy + 3, 1, 3, hairHi); p(14, hy + 2, 1, 4, hairHi); }
  } else {
    if (!bald && !buzz) {
      p(7, hy + 2, 2, long ? 10 : 3, hair); p(17, hy + 2, 2, long ? 10 : 3, hair);
      p(9, hy + 2, 3, 1, hair); p(14, hy + 2, 2, 1, hair);
    }
    const squint = stage >= 3 ? 1 : 2;
    p(10, hy + 7 - squint, 1, squint, eye); p(15, hy + 7 - squint, 1, squint, eye);
    if (a.tired) { p(10, hy + 7, 2, 1, skinLo); p(14, hy + 7, 2, 1, skinLo); }
    if (stage === 0) { p(9, hy + 7, 1, 1, '#f08a80'); p(16, hy + 7, 1, 1, '#f08a80'); }
    if (a.lines) { p(9, hy + 8, 1, 1, skinLo); p(16, hy + 8, 1, 1, skinLo); p(11, hy + 3, 4, 1, skinLo); }
    if (pal.beard) { p(8, hy + 7, 2, 3, hair); p(16, hy + 7, 2, 3, hair); p(9, hy + 8, 8, 3, hair); }
    p(12, hy + 8, 2, 1, pal.beard ? '#c87870' : skinLo);
    if (pal.glasses) { for (const g of [9, 14]) { p(g, hy + 5, 3, 2, '#d8f0ff'); p(g, hy + 7, 3, 1, eye); p(g, hy + 4, 3, 1, eye); } p(8, hy + 5, 1, 1, eye); p(12, hy + 5, 2, 1, eye); p(17, hy + 5, 1, 1, eye); p(10, hy + 5, 1, 2, eye); p(15, hy + 5, 1, 2, eye); }
  }
  if (pal.headwear === 'cap') { p(7, hy - 3, 12, 4, cloth); p(9, hy - 4, 8, 1, cloth); p(9, hy - 3, 5, 1, clothHi); if (!back) p(7, hy + 1, 12, 1, clothLo); }
  if (pal.headwear === 'beanie') { p(7, hy - 4, 12, 5, cloth); p(9, hy - 5, 8, 1, cloth); p(7, hy, 12, 2, clothLo); p(9, hy - 4, 5, 1, clothHi); }
  if (pal.headwear === 'turban') { p(6, hy - 4, 14, 6, cloth); p(8, hy - 5, 10, 1, cloth); p(9, hy - 3, 5, 1, clothHi); p(7, hy + 1, 5, 1, clothLo); p(12, hy, 2, 1, clothLo); p(14, hy - 1, 5, 1, clothLo); if (back) p(8, hy + 2, 10, 5, cloth); }
  if (pal.headwear === 'hijab') { p(7, hy - 2, 12, 4, cloth); p(6, hy, 3, 11, cloth); p(17, hy, 3, 11, cloth); p(8, hy + 9, 10, 3, cloth); p(10, hy - 2, 5, 1, clothHi); p(9, hy + 11, 8, 1, clothLo); if (back) p(7, hy, 12, 12, cloth); }
  if (a.cane) { p(21, by + 6, 1, 32 - by - 6, '#8a5a3c'); p(19, by + 5, 3, 1, '#a8714a'); }
}

// Draws all five ages. Calling it again with the same name repaints the same character.
export function buildHero(scene, name = 'hero', look = HIM) {
  for (let s = 0; s < STAGES; s++) {
    const key = `${name}-${s}`; const known = scene.textures.exists(key);
    const canvas = known ? scene.textures.get(key).getSourceImage() : makeCanvas(FRAME.w * 4, FRAME.h * 3)[0];
    const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height);
    DIRS.forEach((d, row) => {
      for (let f = 0; f < 4; f++) drawFrame(painter(ctx, f * FRAME.w, row * FRAME.h), d, f, s, look);
    });
    outline(ctx, '#1c1230');
    if (known) { scene.textures.get(key).refresh(); continue; }
    const tex = scene.textures.addCanvas(key, canvas);
    DIRS.forEach((d, row) => {
      for (let f = 0; f < 4; f++) tex.add(`${d}${f}`, 0, f * FRAME.w, row * FRAME.h, FRAME.w, FRAME.h);
      scene.anims.create({
        key: `${key}-${d}`, frameRate: 8 - s, repeat: -1,
        frames: [0, 1, 2, 3].map((f) => ({ key, frame: `${d}${f}` })),
      });
    });
  }
}
