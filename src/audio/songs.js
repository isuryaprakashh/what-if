// Original music, written as notes. One bar is 8 steps. '-' holds, '.' is silence.
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const midi = (s) => N[s.slice(0, -1)] + (Number(s.at(-1)) + 1) * 12;
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const notes = (s) => s.trim().split(/\s+/).map(midi);
// 'E5 - . G5' becomes [{ step, note, len }]
function line(bars) {
  const out = [];
  bars.join(' ').trim().split(/\s+/).forEach((t, step) => {
    if (t === '-') { if (out.length) out.at(-1).len++; } else if (t !== '.') out.push({ step, note: midi(t), len: 1 });
  });
  return out;
}
const song = (bpm, voice, chords, melody, extra = {}) => ({ bpm, voice, chords: chords.map(notes), melody: line(melody), steps: chords.length * 8, ...extra });

export const SONGS = {
  title: song(76, 'bell', ['A2 E3 G3 C4', 'F2 C3 E3 A3', 'C3 G3 B3 E4', 'G2 D3 A3 B3', 'A2 E3 G3 C4', 'F2 C3 E3 A3', 'D3 A3 C4 F4', 'E3 G#3 B3 D4'], [
    'E5 - - - C5 - D5 -', 'E5 - - - - - . .', 'G5 - - E5 - - D5 -', 'B4 - - - - - . .',
    'C5 - - - E5 - A5 -', 'G5 - F5 - E5 - C5 -', 'D5 - - F5 - - E5 D5', 'E5 - - - - - . .'], { arp: 0.035, pad: 0.05 }),
  bedroom: song(58, 'bell', ['D3 A3 C4 F4', 'A2 E3 G3 C4', 'A#2 F3 A3 D4', 'F2 C3 E3 A3'], [
    'A4 - - - . . F4 -', 'E4 - - - - - . .', 'D5 - - C5 - - A4 -', 'C5 - - - - - . .'], { arp: 0, pad: 0.06, tick: true }),
  beginning: song(96, 'pulse', ['C3 G3 C4 E4', 'G2 D3 G3 B3', 'A2 E3 A3 C4', 'F2 C3 F3 A3', 'C3 G3 C4 E4', 'G2 D3 G3 B3', 'F2 C3 F3 A3', 'G2 D3 G3 B3'], [
    'G5 - E5 - C5 - D5 E5', 'D5 - - B4 - - . .', 'C5 - E5 - A5 - G5 E5', 'F5 - - - E5 - D5 -',
    'E5 - G5 - C6 - B5 G5', 'D5 - G5 - B5 - - -', 'A5 - G5 F5 E5 - F5 -', 'D5 - - - - - . .'], { arp: 0.03, pad: 0.03, hat: true }),
  tangle: song(88, 'pulse', ['E2 B2 G3 B3', 'C3 G3 B3 E4', 'A2 E3 G3 C4', 'B2 F#3 A3 D#4', 'E2 B2 G3 B3', 'G2 D3 F#3 B3', 'C3 G3 B3 E4', 'B2 F#3 A3 D#4'], [
    'E4 - . G4 . B4 - .', 'A4 - G4 - . . . .', 'C5 - . B4 . A4 - .', 'B4 - - - F#4 - . .',
    'G4 - . B4 . E5 - .', 'D5 - B4 - . . . .', 'E5 - D5 B4 - G4 - -', 'F#4 - - - D#4 - . .'], { arp: 0.04, pad: 0.03, hat: true }),
  ending: song(80, 'bell', ['F2 C3 A3 C4', 'G2 D3 B3 D4', 'E3 G3 B3 D4', 'A2 E3 C4 E4', 'F2 C3 A3 C4', 'G2 D3 B3 D4', 'C3 G3 C4 E4', 'C3 G3 B3 E4'], [
    'A4 - C5 - F5 - E5 -', 'D5 - - B4 - - G4 -', 'B4 - D5 - G5 - F#5 -', 'E5 - - - C5 - - -',
    'F5 - E5 - C5 - A4 -', 'B4 - D5 - G5 - - -', 'E5 - - - D5 - C5 -', 'C5 - - - - - . .'], { arp: 0.035, pad: 0.05 }),
};
