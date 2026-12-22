// Everything a character can be made of. AI may only pick from these.
export const HAIR = ['short', 'long', 'bun', 'curly', 'buzz', 'bald'];
export const HEADWEAR = ['none', 'cap', 'beanie', 'hijab', 'turban'];
export const OUTFIT = ['hoodie', 'shirt', 'jacket', 'kurta', 'dress'];

export const HIM = { skin: '#f0b48c', hair: '#3a2438', top: '#e8a33d', pants: '#3d4a7a', shoe: '#5a3348', style: 'short', headwear: 'none', headColor: '#c4504f', outfit: 'hoodie', glasses: false, beard: false };
export const HER = { skin: '#d89868', hair: '#2a1a28', top: '#4fae9c', pants: '#5a3f6e', shoe: '#8c3448', style: 'long', headwear: 'none', headColor: '#c4504f', outfit: 'hoodie', glasses: false, beard: false };

const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d);
const one = (v, list, d) => (list.includes(v) ? v : d);
// Makes any answer safe to draw. Anything missing or strange falls back to the default.
export function safeLook(v = {}, d = HIM) {
  return {
    skin: hex(v?.skin, d.skin), hair: hex(v?.hair, d.hair), top: hex(v?.top, d.top), pants: hex(v?.pants, d.pants), shoe: hex(v?.shoe, d.shoe), headColor: hex(v?.headColor, d.headColor),
    style: one(v?.style, HAIR, d.style), headwear: one(v?.headwear, HEADWEAR, d.headwear), outfit: one(v?.outfit, OUTFIT, d.outfit),
    glasses: v?.glasses === true, beard: v?.beard === true,
  };
}

// Backup when AI is unavailable: look for plain words in the description.
const COLORS = { black: '#2a2430', brown: '#6a4030', blonde: '#e8c468', blond: '#e8c468', red: '#c8443c', ginger: '#c8643c', grey: '#8c8c9c', gray: '#8c8c9c', white: '#ece8f0', blue: '#4a78c8', navy: '#2c3a6c', green: '#4a9a5c', yellow: '#e8c040', orange: '#e88838', purple: '#8a5cc0', pink: '#e888b0', beige: '#d8c098', teal: '#3c9c9c' };
export function lookFromWords(text) {
  const t = ` ${text.toLowerCase()} `; const has = (...w) => w.some((x) => t.includes(x));
  const names = Object.keys(COLORS).join('|');
  const near = (words) => COLORS[t.match(new RegExp(`\\b(${names})\\b(?:(?!\\b(?:${names})\\b)[\\w ]){0,18}?\\b(?:${words})`))?.[1]];
  return safeLook({
    hair: near('hair|bun|curls'), top: near('hoodie|shirt|jacket|kurta|dress|sweater|top|coat'), pants: near('pants|jeans|trousers|skirt'), shoe: near('shoes|boots|sneakers'), headColor: near('cap|beanie|hijab|turban'),
    style: has('bald') ? 'bald' : has('buzz', 'shaved') ? 'buzz' : has('bun ') ? 'bun' : has('curly', 'curls', 'afro') ? 'curly' : has('long') ? 'long' : 'short',
    headwear: has('hijab') ? 'hijab' : has('turban') ? 'turban' : has('beanie') ? 'beanie' : has(' cap') ? 'cap' : 'none',
    outfit: has('kurta') ? 'kurta' : has('dress') ? 'dress' : has('jacket', 'coat') ? 'jacket' : has('shirt') ? 'shirt' : 'hoodie',
    glasses: has('glasses', 'specs'), beard: has('beard'),
  });
}
