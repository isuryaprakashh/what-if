import { audio } from './context.js';
import { SONGS, hz } from './songs.js';

function tone(ctx, out, { f, at, len, type, vol, attack = 0.01, detune = 0 }) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.value = f; o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack);
  g.gain.setValueAtTime(vol, at + Math.max(attack, len * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, at + len + 0.05);
  o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.08);
}
// Plays one step (an eighth note). Also used by the loudness check, so it takes any context.
export function playStep(ctx, out, song, step, at, dur) {
  const s = step % song.steps; const inBar = s % 8; const chord = song.chords[Math.floor(s / 8)];
  if (inBar === 0 || inBar === 5) tone(ctx, out, { f: hz(chord[0]), at, len: dur * (inBar ? 2.6 : 4.4), type: 'triangle', vol: 0.13 });
  if (inBar === 0 && song.pad) for (const n of chord.slice(1)) for (const d of [-6, 6]) tone(ctx, out, { f: hz(n), at, len: dur * 7.6, type: 'sine', vol: song.pad * 0.6, attack: dur * 1.5, detune: d });
  if (song.arp) tone(ctx, out, { f: hz(chord[[0, 2, 1, 3, 2, 3, 1, 2][inBar]] + 12), at, len: dur * 0.8, type: 'triangle', vol: song.arp });
  if (song.hat && inBar % 2) tone(ctx, out, { f: 6200, at, len: 0.012, type: 'square', vol: 0.006, attack: 0.001 });
  if (song.tick && inBar % 4 === 0) tone(ctx, out, { f: inBar ? 1500 : 1900, at, len: 0.015, type: 'square', vol: 0.012, attack: 0.001 });
  for (const m of song.melody) if (m.step === s) {
    const len = m.len * dur * 0.95; const f = hz(m.note);
    if (song.voice === 'bell') { tone(ctx, out, { f, at, len: len + 0.3, type: 'sine', vol: 0.1 }); tone(ctx, out, { f: f * 2, at, len: len * 0.5, type: 'sine', vol: 0.025 }); }
    else tone(ctx, out, { f, at, len, type: 'square', vol: 0.032, attack: 0.015 });
  }
}

let now = null; let wanted = null; let filter; let echo;
const mood = { weight: 0, relief: false };

function wire(ctx) {
  filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 6000;
  echo = ctx.createDelay(1); echo.delayTime.value = 0.36; const back = ctx.createGain(); back.gain.value = 0.28;
  filter.connect(audio.music); filter.connect(echo); echo.connect(back); back.connect(echo); back.connect(audio.music);
}
function start(name) {
  const { ctx } = audio; if (!filter) wire(ctx);
  const t = ctx.currentTime;
  if (now) { const old = now; old.gain.gain.cancelScheduledValues(t); old.gain.gain.setValueAtTime(old.gain.gain.value, t); old.gain.gain.linearRampToValueAtTime(0, t + 1.2); setTimeout(() => old.gain.disconnect(), 2500); }
  const gain = ctx.createGain(); gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + 1.5); gain.connect(filter);
  now = { name, song: SONGS[name], step: 0, next: t + 0.1, gain };
}
// What you carry makes the music slower and duller. Relief makes it bright and quick.
export const tempoFor = (weight, relief) => (relief ? 1.14 : 1 - 0.035 * Math.min(6, weight));
export const brightnessFor = (weight, relief) => (relief ? 12000 : 6000 * 0.68 ** Math.min(6, weight));

setInterval(() => {
  if (!audio.ctx || audio.ctx.state !== 'running' || !wanted) return;
  if (now?.name !== wanted) start(wanted);
  const t = audio.ctx.currentTime;
  if (now.next < t) now.next = t + 0.05; // the tab was asleep
  while (now.next < t + 0.3) {
    const dur = 30 / (now.song.bpm * tempoFor(mood.weight, mood.relief));
    playStep(audio.ctx, now.gain, now.song, now.step++, now.next, dur); now.next += dur;
  }
}, 90);

export const music = {
  // Safe to call before sound is allowed: it starts after the first key press.
  play(name) { wanted = name; this.feel(0, false); },
  feel(weight, relief) {
    if (weight === mood.weight && relief === mood.relief) return;
    mood.weight = weight; mood.relief = relief;
    if (filter) filter.frequency.setTargetAtTime(brightnessFor(weight, relief), audio.ctx.currentTime, 0.4);
  },
  get playing() { return now?.name; },
};
