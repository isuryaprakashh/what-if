// Tidies text typed by players. Used in the browser and on the server, so both agree.
const EMOJI = /\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|\ufe0f|\u200d\p{Extended_Pictographic})*|[\u{1f1e6}-\u{1f1ff}\u{1f3fb}-\u{1f3ff}\ufe0f\u20e3]/gu;
const HIDDEN = /[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/gu; // control characters, half emojis, and marks that flip text around
const cut = (s, max) => [...s].slice(0, max).join('').trim(); // counts whole characters, so an emoji is never split

// For tasks and prompts: any language, no emojis, one line. '' when no letters or numbers are left.
export function plain(value, max) {
  const s = cut(String(value ?? '').replace(EMOJI, ' ').replace(HIDDEN, ' ').replace(/\s+/g, ' ').trim(), max);
  return /[\p{L}\p{N}]/u.test(s) ? s : '';
}
// For feedback: keeps emojis and line breaks.
export const note = (value, max) => cut((typeof value === 'string' ? value : '').replace(/\r\n?/g, '\n').replace(HIDDEN, (c) => (c === '\n' ? c : ' ')).replace(/\n{3,}/g, '\n\n').trim(), max);
