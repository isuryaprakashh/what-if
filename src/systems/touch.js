// On-screen controls for phones: a stick on the left, buttons on the right.
// Buttons send the same key events as a keyboard, so the game has one set of rules for both.
const CODES = { Enter: 13, Escape: 27, KeyQ: 81 };
const REACH = 56; const DEAD = 0.18; // how far the thumb travels, in screen pixels, and the part of it that is ignored

export const touch = { on: matchMedia('(pointer: coarse)').matches, x: 0, y: 0 };
const pad = document.getElementById('pad'); const find = (s) => pad.querySelector(s);
const zone = find('.zone'); const ring = find('.ring'); const knob = find('.knob'); const act = find('.act'); const guide = find('.guide'); const back = find('.back');
const turn = document.getElementById('turn'); let upright = false; // true when the player prefers to play upright

// Words that match how the player is playing.
export const pick = (keys, taps) => (touch.on ? taps : keys);
export const words = (t) => (touch.on && t ? t.replace(/^Enter {2}/, '').replace(/press Enter/i, (m) => (m[0] === 'P' ? 'Tap' : 'tap') + ' the big button').replace('Press Q', 'Tap Guide') : t);

const send = (type, code) => {
  const e = new KeyboardEvent(type, { code, key: code, bubbles: true });
  Object.defineProperty(e, 'keyCode', { get: () => CODES[code] }); window.dispatchEvent(e);
};
const held = new Map(); // button -> key it is holding down
const press = (b, code) => { if (held.has(b)) return; held.set(b, code); b.classList.add('down'); navigator.vibrate?.(8); send('keydown', code); };
const release = (b) => { if (!held.has(b)) return; const code = held.get(b); held.delete(b); b.classList.remove('down'); send('keyup', code); };
for (const [b, code] of [[act, 'Enter'], [guide, 'KeyQ'], [back, 'Escape']]) {
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* finger already gone */ } press(b, code); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => release(b));
}

// The stick appears under the thumb, wherever it lands on the left half.
let finger = null; let ox = 0; let oy = 0;
const put = (x, y) => { ring.style.left = `${x}px`; ring.style.top = `${y}px`; };
const letGo = () => { finger = null; touch.x = touch.y = 0; knob.style.transform = ''; ring.classList.remove('live'); ring.style.left = ring.style.top = ''; };
zone.addEventListener('pointerdown', (e) => {
  e.preventDefault(); if (finger !== null) return;
  finger = e.pointerId; try { zone.setPointerCapture(finger); } catch { /* finger already gone */ }
  const box = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; put(ox - box.left, oy - box.top); ring.classList.add('live');
});
zone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== finger) return;
  const dx = e.clientX - ox; const dy = e.clientY - oy; const d = Math.hypot(dx, dy) || 1; const far = Math.min(1, d / REACH);
  knob.style.transform = `translate(${dx / d * far * REACH}px, ${dy / d * far * REACH}px)`;
  const push = far < DEAD ? 0 : 0.35 + 0.65 * (far - DEAD) / (1 - DEAD); // a light push walks slowly
  touch.x = dx / d * push; touch.y = dy / d * push;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(type, (e) => { if (e.pointerId === finger) letGo(); });

// Follow whatever the player used last: a finger or a real keyboard.
window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') touch.on = true; }, true);
window.addEventListener('keydown', (e) => { if (e.isTrusted && /^(Arrow|Key[WASD])/.test(e.code)) touch.on = false; });
const drop = () => { letGo(); [...held.keys()].forEach(release); };
window.addEventListener('blur', drop); document.addEventListener('visibilitychange', drop);
// Keeps the typing form above the on-screen keyboard, also on iPhones, where the page itself does not shrink.
const fit = () => { const v = window.visualViewport; const s = document.documentElement.style; s.setProperty('--seen', `${v.height}px`); s.setProperty('--from', `${v.offsetTop}px`); };
if (window.visualViewport) for (const type of ['resize', 'scroll']) window.visualViewport.addEventListener(type, fit);
for (const el of [pad, document.getElementById('game')]) el.addEventListener('contextmenu', (e) => e.preventDefault());
turn.querySelector('button').onclick = () => { upright = true; };

// Full screen and sideways where the browser allows it. iPhones refuse, and the game still works.
export async function goWide() {
  if (!touch.on || !document.fullscreenEnabled || document.fullscreenElement) return;
  try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { /* not supported here */ }
}

// Called every frame with what is useful right now; everything else stays hidden.
// { stick, act, ready, guides, back }: texts, or nothing to hide that control.
let shown = '';
export function show(now) {
  const typing = Boolean(document.querySelector('.own'));
  const state = touch.on ? { ...now, typing, turn: !typing && !upright && innerHeight > innerWidth } : {};
  const key = JSON.stringify(state); if (key === shown) return; shown = key;
  turn.hidden = !state.turn;
  const set = (el, on) => { if (el.hidden === !on) return; el.hidden = !on; if (!on) release(el); };
  if (!state.stick) letGo();
  zone.hidden = !state.stick; set(act, state.act); set(guide, state.guides); set(back, state.back && !typing);
  act.textContent = state.act === true ? '' : state.act || ''; act.classList.toggle('ready', Boolean(state.ready)); act.classList.toggle('high', !state.stick);
  guide.textContent = `Guide ${state.guides || ''}`; back.textContent = state.back || '';
}
