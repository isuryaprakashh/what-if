import { addTexture, addGlow, disc } from './px.js';
const LINE = '#1c1230';

export function buildProps(scene) {
  addGlow(scene, 'glow', 48);
  addTexture(scene, 'dot', 2, 2, (p) => p(0, 0, 2, 2, '#ffffff'));
  addTexture(scene, 'blobshadow', 16, 6, (_, c) => disc(c, 8, 3, 8, '#0a0618', 3));

  addTexture(scene, 'icon-letter', 13, 10, (p) => {
    p(1, 1, 11, 8, '#f4ead2'); p(1, 1, 11, 1, '#fffaf0');
    for (let i = 0; i < 5; i++) { p(1 + i, 2 + i, 1, 1, '#b99a86'); p(11 - i, 2 + i, 1, 1, '#b99a86'); }
    p(6, 6, 1, 1, '#d8505a');
  }, LINE);
  addTexture(scene, 'icon-book', 13, 11, (p) => {
    p(1, 1, 11, 9, '#c4504f'); p(1, 1, 2, 9, '#8c3448'); p(4, 3, 6, 1, '#f2c9a0'); p(4, 5, 4, 1, '#f2c9a0'); p(2, 9, 10, 1, '#f4ead2');
  }, LINE);
  addTexture(scene, 'icon-form', 11, 13, (p) => {
    p(1, 1, 9, 11, '#e6ecf4'); p(2, 3, 6, 1, '#7a86a8'); p(2, 5, 7, 1, '#a8b2cc'); p(2, 7, 5, 1, '#a8b2cc'); p(6, 9, 3, 2, '#4f9e8c');
  }, LINE);
  addTexture(scene, 'icon-phone', 9, 13, (p) => {
    p(1, 1, 7, 11, '#3a4470'); p(2, 2, 5, 7, '#7fd6e8'); p(3, 3, 2, 1, '#d8f8ff'); p(4, 10, 1, 1, '#d8505a');
  }, LINE);

  // The dread around a task: a round shadow with eyes.
  addTexture(scene, 'dread', 34, 36, (p, c) => {
    disc(c, 17, 20, 14, '#2a1a4a', 13); disc(c, 17, 21, 12, '#38245e', 10);
    p(8, 5, 3, 6, '#2a1a4a'); p(22, 4, 3, 7, '#2a1a4a'); p(15, 3, 3, 6, '#2a1a4a');
    p(4, 31, 5, 3, '#2a1a4a'); p(14, 32, 6, 3, '#2a1a4a'); p(24, 31, 5, 3, '#2a1a4a');
    p(10, 13, 4, 3, '#fff2c4'); p(20, 13, 4, 3, '#fff2c4'); p(12, 14, 2, 2, '#c43c5c'); p(20, 14, 2, 2, '#c43c5c');
  }, '#120a26');

  const tree = (key, hi, mid, lo) => addTexture(scene, key, 48, 60, (p, c) => {
    p(21, 38, 7, 20, '#5a3a52'); p(21, 38, 2, 20, '#7a5068'); p(18, 56, 13, 2, '#4a2e46');
    disc(c, 14, 30, 12, lo, 11); disc(c, 34, 30, 12, lo, 11); disc(c, 24, 22, 17, lo, 17);
    disc(c, 13, 27, 10, mid, 9); disc(c, 33, 27, 10, mid, 9); disc(c, 23, 19, 14, mid, 14);
    disc(c, 19, 14, 8, hi, 7); disc(c, 10, 24, 5, hi, 4); disc(c, 31, 23, 5, hi, 4);
    [[27, 10], [15, 21], [30, 30], [38, 27], [20, 31], [8, 31], [26, 20]].forEach(([x, y]) => p(x, y, 3, 1, hi));
  }, '#241438');
  tree('tree-pink', '#ffc4cf', '#e88aa8', '#a8588c');
  tree('tree-teal', '#a4ecc8', '#4fb09c', '#2c6e78');
  tree('tree-lilac', '#dcc8ff', '#a48ade', '#6a54a8');

  for (const open of [false, true]) addTexture(scene, open ? 'gate-open' : 'gate-shut', 50, 58, (p, c) => {
    disc(c, 25, 24, 22, '#8c7cae', 22); p(3, 24, 44, 32, '#8c7cae'); disc(c, 25, 22, 17, '#b4a4d0', 17);
    disc(c, 25, 25, 15, open ? '#ffd890' : '#241844', 15); p(10, 25, 30, 31, open ? '#ffd890' : '#241844');
    if (open) { disc(c, 25, 28, 10, '#fff2d8', 13); p(17, 34, 16, 22, '#fff2d8'); disc(c, 25, 32, 5, '#ffffff', 10); }
    else [[12, 0], [19, 4], [27, 2], [34, 5]].forEach(([x, o]) => { p(x, 16 + o, 3, 40 - o, '#3a5a5c'); p(x - 1, 24 + o, 2, 2, '#5a8a74'); p(x + 3, 38 + o, 2, 2, '#5a8a74'); });
    [[4, 30], [4, 42], [41, 34], [41, 46]].forEach(([x, y]) => p(x, y, 5, 1, '#6a5c8c')); p(3, 24, 1, 32, '#c4b4e0');
  }, '#241438');
  addTexture(scene, 'mushroom', 14, 16, (p) => {
    p(5, 7, 4, 8, '#e8dcf0'); p(5, 7, 1, 8, '#b8a4c8'); p(2, 3, 10, 4, '#6fd8e0'); p(4, 1, 6, 2, '#a8f4f0'); p(1, 5, 12, 2, '#48a4c0'); p(4, 3, 2, 1, '#ffffff');
  }, '#241438');
  addTexture(scene, 'rock', 20, 14, (p) => {
    p(2, 5, 16, 8, '#6a5c8c'); p(5, 2, 10, 4, '#8c7cae'); p(6, 2, 6, 1, '#b4a4d0'); p(2, 11, 16, 2, '#4a3e6a');
  }, '#241438');
}
