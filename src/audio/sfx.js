// Synth sound effects, so there are no audio files to license.
// Each big sound is layered (a sharp start, a body, a soft tail in the reverb) and never plays at quite the same pitch twice.
import { audio } from './context.js';

let room = null; let hiss = null; let owner = null;
function wire(ctx) {
  owner = ctx;
  hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const tail = ctx.createBuffer(2, ctx.sampleRate * 1.6, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const t = tail.getChannelData(c); for (let i = 0; i < t.length; i++) t[i] = (Math.random() * 2 - 1) * (1 - i / t.length) ** 3; }
  room = ctx.createConvolver(); room.buffer = tail; const wet = ctx.createGain(); wet.gain.value = 0.5; room.connect(wet).connect(audio.sfx);
}
const vary = (f, by = 0.03) => f * (1 + (Math.random() * 2 - 1) * by);
function out(ctx, t, len, vol, attack, wet) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  g.connect(audio.sfx); if (wet) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s).connect(room); }
  return g;
}
function note(f, { at = 0, len = 0.12, type = 'sine', vol = 0.05, slide = 1, attack = 0.004, wet = 0 } = {}) {
  const { ctx } = audio; if (!ctx) return; if (owner !== ctx) wire(ctx);
  const t = ctx.currentTime + at; const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
  o.connect(out(ctx, t, len, vol, attack, wet)); o.start(t); o.stop(t + len);
}
// Filtered noise: footsteps, whooshes, impacts and air.
function air(f, { at = 0, len = 0.1, vol = 0.05, to = f, q = 1, kind = 'bandpass', attack = 0.003, wet = 0 } = {}) {
  const { ctx } = audio; if (!ctx) return; if (owner !== ctx) wire(ctx);
  const t = ctx.currentTime + at; const s = ctx.createBufferSource(); s.buffer = hiss; const b = ctx.createBiquadFilter();
  b.type = kind; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
  s.connect(b).connect(out(ctx, t, len, vol, attack, wet)); s.start(t, Math.random() * 0.4); s.stop(t + len);
}
// Big moments push the music down for a second.
function duck(depth = 0.35, hold = 0.45) {
  const { ctx } = audio; if (!ctx) return; const g = audio.music.gain; const t = ctx.currentTime;
  g.cancelScheduledValues(t); g.setTargetAtTime(depth, t, 0.03); g.setTargetAtTime(0.8, t + hold, 0.35);
}
const VOICE = { me: [330, 'triangle', 0.045], doubt: [190, 'sawtooth', 0.018], future: [220, 'sine', 0.07], guide: [660, 'sine', 0.03] };

export const sfx = {
  unlock: () => audio.unlock(),
  blip: () => { note(vary(620), { len: 0.07, type: 'triangle', vol: 0.05, slide: 1.25 }); air(vary(4000, 0.12), { len: 0.02, vol: 0.03 }); },
  confirm: () => { note(587, { len: 0.1, type: 'triangle', vol: 0.06, wet: 0.3 }); note(880, { at: 0.06, len: 0.2, type: 'triangle', vol: 0.06, wet: 0.4 }); },
  voice: (who) => { const [f, type, vol] = VOICE[who] || VOICE.me; note(vary(f, 0.1), { len: 0.055, type, vol }); },
  step: () => { air(vary(420, 0.25), { len: 0.07, vol: 0.05, to: 160 }); note(vary(88, 0.12), { len: 0.06, vol: 0.06, slide: 0.7 }); },
  relief: () => {
    air(700, { len: 0.5, to: 6000, vol: 0.03, attack: 0.2, wet: 0.5 });
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { note(f, { at: i * 0.055, len: 0.3, type: 'triangle', vol: 0.05, wet: 0.5 }); note(f * 2, { at: i * 0.055, len: 0.12, vol: 0.015 }); });
  },
  weight: () => {
    duck(); note(130, { len: 0.7, type: 'sine', vol: 0.3, slide: 0.3, wet: 0.3 }); note(98, { at: 0.02, len: 0.8, type: 'sawtooth', vol: 0.03, slide: 0.5, wet: 0.3 });
    air(900, { len: 0.3, to: 90, vol: 0.16, kind: 'lowpass', wet: 0.4 });
  },
  hit: () => { note(170, { len: 0.22, vol: 0.28, slide: 0.35 }); air(2400, { len: 0.12, to: 300, vol: 0.12, wet: 0.5 }); },
  young: () => {
    duck(0.45, 0.8); air(1200, { len: 0.9, to: 9000, vol: 0.025, attack: 0.3, wet: 0.7 });
    [392, 494, 587, 784, 988, 1175].forEach((f, i) => { note(f, { at: i * 0.075, len: 0.6, vol: 0.08, wet: 0.6 }); note(f * 1.004, { at: i * 0.075, len: 0.5, type: 'triangle', vol: 0.03, wet: 0.5 }); });
    [392, 588, 784].forEach((f) => note(f, { at: 0.48, len: 1.3, vol: 0.05, attack: 0.05, wet: 0.7 }));
  },
  letGo: () => { air(3000, { len: 1.4, to: 500, vol: 0.03, attack: 0.3, wet: 0.8 }); [784, 659, 494, 392].forEach((f, i) => note(f, { at: i * 0.17, len: 0.8, vol: 0.07, attack: 0.02, wet: 0.8 })); },
  tick: () => { air(vary(5200, 0.08), { len: 0.03, vol: 0.09, q: 3 }); note(1400, { len: 0.03, vol: 0.02 }); },
  // Doubts arrive with a growl. Pushing them away rises in pitch with each quick push in a row.
  doubt: () => { note(vary(150), { len: 0.45, type: 'sawtooth', vol: 0.045, slide: 0.6, wet: 0.5 }); note(vary(159), { len: 0.45, type: 'sawtooth', vol: 0.035, slide: 0.6, wet: 0.5 }); },
  push: (streak = 0) => {
    air(500, { len: 0.22, to: 3800, vol: 0.14, attack: 0.03, wet: 0.2 }); const f = 523 * 2 ** ([0, 2, 4, 7, 9, 12][Math.min(5, streak)] / 12);
    note(f, { len: 0.16, type: 'triangle', vol: 0.08, wet: 0.4 }); note(f * 1.5, { at: 0.05, len: 0.2, type: 'triangle', vol: 0.05, wet: 0.4 });
  },
  charge: (k) => { note(180 + 420 * k, { len: 0.09, type: 'triangle', vol: 0.035 + 0.03 * k }); if (k > 0.6) note((180 + 420 * k) * 1.5, { len: 0.07, vol: 0.03 * k }); },
  found: () => [659, 784, 988, 1319].forEach((f, i) => note(f, { at: i * 0.1, len: 0.7, vol: 0.07, wet: 0.7 })),
};
