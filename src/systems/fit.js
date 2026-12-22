// Fits the game to any screen shape. Text and menus are laid out on a page of 1280 x 720 in the middle.
// Wider screens, like a phone held sideways, simply see more of the world on both sides of it.
export const PAGE = { w: 1280, h: 720 };
const WIDEST = 2100; // enough for the longest phones

// w: canvas width. z: how much the page shrinks to stay above the phone's home bar.
// left, right and bottom: the edges of the screen, measured on the page.
export const view = { w: PAGE.w, z: 1, left: 0, right: PAGE.w, bottom: PAGE.h };

export function measure(width, height, homeBar = 0) {
  const w = Math.round(Math.min(WIDEST, Math.max(PAGE.w, PAGE.h * width / Math.max(1, height))));
  const full = PAGE.h * width / Math.max(1, height) >= PAGE.w; // the picture reaches the bottom of the screen
  const z = full ? 1 - Math.min(0.12, Math.max(0, homeBar) / Math.max(1, height)) : 1;
  return { w, z, left: PAGE.w / 2 - w / 2 / z, right: PAGE.w / 2 + w / 2 / z, bottom: PAGE.h / z };
}
// Reads the real screen. Returns true when the shape changed.
export function look(el) {
  const bar = parseFloat(getComputedStyle(document.getElementById('safe')).paddingBottom) || 0;
  const old = view.w + view.z; if (el.clientWidth && el.clientHeight) Object.assign(view, measure(el.clientWidth, el.clientHeight, bar)); return old !== view.w + view.z;
}
// Runs `fn` now, and again whenever the screen changes shape, for as long as the scene is open.
export function onFit(scene, fn) {
  fn(); const run = () => { if (scene.cameras?.main) fn(); };
  scene.scale.on('resize', run); scene.events.once('shutdown', () => scene.scale.off('resize', run));
}
// Shows the page in the middle of the screen.
export const page = (scene) => onFit(scene, () => scene.cameras.main.setZoom(view.z).setScroll(PAGE.w / 2 - view.w / 2, PAGE.h / 2 / view.z - PAGE.h / 2));
// From canvas pixels to a place on the page.
export const toPage = (x, y) => [view.left + x / view.z, y / view.z];
// The night sky behind a page. Mirrored copies at the sides keep it seamless on wide screens.
export function sky(scene, tint = 0xffffff, x = -60) {
  for (const i of [-1, 0, 1]) scene.add.image(x + i * 1600, -90, 'sky').setOrigin(0).setDisplaySize(1600, 900).setTint(tint).setFlipX(i !== 0);
}
