// Tiny synth sounds, so there are no audio files to license.
import { audio } from './context.js';

function note(freq, at = 0, len = 0.12, type = 'square', vol = 0.05, slide = 0) {
  const { ctx } = audio; if (!ctx) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(audio.sfx); o.start(t); o.stop(t + len);
}
export const sfx = {
  unlock: () => audio.unlock(),
  blip: () => note(520, 0, 0.05, 'square', 0.02),
  step: () => note(95, 0, 0.05, 'triangle', 0.06),
  relief: () => [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.07, 0.16, 'square', 0.035)),
  weight: () => { note(150, 0, 0.6, 'sawtooth', 0.05, 0.45); note(74, 0.1, 0.7, 'triangle', 0.12, 0.6); },
  young: () => [392, 494, 587, 784, 988, 1175].forEach((f, i) => note(f, i * 0.09, 0.4, 'triangle', 0.08)),
  letGo: () => [784, 659, 494].forEach((f, i) => note(f, i * 0.16, 0.5, 'sine', 0.07)),
  tick: () => note(1400, 0, 0.03, 'square', 0.03),
  charge: (k) => note(180 + 320 * k, 0, 0.06, 'triangle', 0.04),
};
