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

  // Landmarks used when AI could not paint one: one for each kind of task.
  const mark = (name, draw) => addTexture(scene, `mark-${name}`, 40, 48, draw, LINE);
  mark('phone', (p) => { // a phone box
    p(9, 3, 22, 4, '#a8323e'); p(7, 7, 26, 37, '#c8434c'); p(7, 7, 3, 37, '#e2656a'); p(30, 7, 3, 37, '#9a2c3a'); p(10, 9, 20, 4, '#fff0c8'); p(13, 10, 14, 1, '#c8434c');
    p(11, 15, 18, 25, '#8fd8e4'); p(12, 16, 5, 23, '#c4f0f4'); for (const y of [21, 27, 33]) p(11, y, 18, 1, '#c8434c'); p(16, 15, 1, 25, '#c8434c'); p(23, 15, 1, 25, '#c8434c');
    p(19, 23, 7, 8, '#3a4470'); p(20, 24, 5, 2, '#ffd890'); p(6, 43, 28, 3, '#7a2432');
  });
  mark('letter', (p, c) => { // a mailbox
    p(17, 26, 6, 20, '#8a5a3e'); p(17, 26, 2, 20, '#b07850'); p(12, 44, 16, 2, '#5c8a4c'); disc(c, 13, 16, 8, '#3f78a8', 9); p(13, 7, 18, 19, '#3f78a8'); p(13, 7, 18, 3, '#6ca6d0'); disc(c, 13, 17, 6, '#28507c', 7);
    p(7, 15, 13, 8, '#fff4dc'); for (let i = 0; i < 6; i++) { p(7 + i, 15 + i, 1, 1, '#c09a80'); p(19 - i, 15 + i, 1, 1, '#c09a80'); } p(29, 3, 2, 12, '#d8505a'); p(29, 3, 7, 5, '#d8505a');
  });
  mark('book', (p) => { // a tall stack of books, one open on top
    p(4, 38, 32, 7, '#3f7c6c'); p(4, 38, 32, 2, '#5ca48c'); p(32, 40, 4, 4, '#f4ead2'); p(7, 31, 28, 7, '#c4504f'); p(7, 31, 28, 2, '#e07a70'); p(7, 33, 4, 4, '#f4ead2'); p(5, 24, 28, 7, '#4a5a9c'); p(5, 24, 28, 2, '#7484c4'); p(29, 26, 4, 4, '#f4ead2');
    p(3, 10, 16, 13, '#fffaf0'); p(21, 10, 16, 13, '#f0e4cc'); p(19, 12, 2, 12, '#b99a86'); p(3, 22, 34, 2, '#8c3448'); for (const y of [13, 16, 19]) { p(6, y, 10, 1, '#b0a4b8'); p(24, y, 10, 1, '#a898a8'); } p(27, 8, 3, 11, '#ffc860');
  });
  mark('board', (p) => { // a notice board full of papers
    p(6, 8, 4, 38, '#8a5a3e'); p(30, 8, 4, 38, '#6e4634'); p(3, 7, 34, 25, '#a8744c'); p(3, 7, 34, 2, '#c8946a'); p(6, 11, 28, 18, '#d8ae7c'); p(1, 3, 38, 5, '#7c4238'); p(1, 3, 38, 2, '#a45c4c');
    p(8, 12, 10, 13, '#fffaf0'); p(10, 15, 6, 1, '#8894b4'); p(10, 18, 6, 1, '#8894b4'); p(10, 21, 4, 1, '#8894b4'); p(20, 13, 12, 7, '#ffe39c'); p(22, 15, 8, 1, '#b08a50'); p(21, 22, 9, 6, '#a8dcc8'); p(12, 11, 2, 2, '#d8505a'); p(25, 12, 2, 2, '#4f78c8'); p(25, 21, 2, 2, '#d8505a');
  });
  mark('flag', (p, c) => { // a flag on a small hill: the first finish line
    disc(c, 20, 44, 17, '#5c9a58', 6); disc(c, 18, 42, 12, '#7cba6c', 4); p(14, 3, 3, 39, '#e8d8c0'); p(16, 3, 1, 39, '#b8a08c'); disc(c, 15, 3, 2, '#ffc860');
    for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) p(17 + x * 4, 6 + y * 4 + (x > 2 ? 1 : 0), 4, 4, (x + y) % 2 ? '#fff6e4' : '#e0584f'); p(25, 40, 7, 3, '#4f78c8'); p(25, 42, 9, 2, '#fff6e4');
  });
  mark('home', (p) => { // a small tidy house
    p(7, 22, 26, 23, '#f0d8b0'); p(28, 22, 5, 23, '#d4b48c'); for (let i = 0; i < 9; i++) p(3 + i * 1.5 | 0, 22 - i * 2, 34 - (i * 1.5 | 0) * 2, 2, i % 2 ? '#c8604f' : '#dc7a62'); p(27, 5, 4, 10, '#a8685c');
    p(16, 31, 9, 14, '#6c8cc4'); p(16, 31, 2, 14, '#94b0dc'); p(22, 38, 1, 2, '#ffd890'); p(9, 27, 6, 7, '#ffe9a0'); p(27, 27, 5, 7, '#ffe9a0'); p(12, 27, 1, 7, '#a8744c'); p(9, 30, 6, 1, '#a8744c'); p(5, 44, 30, 2, '#5c9a58');
  });
  mark('lamp', (p, c) => { // a street lamp, for everything else
    p(18, 16, 4, 28, '#4a4470'); p(18, 16, 1, 28, '#7a74a8'); p(13, 43, 14, 3, '#38325a'); p(15, 40, 10, 3, '#4a4470'); p(11, 4, 18, 2, '#38325a'); p(15, 1, 10, 3, '#4a4470'); p(12, 6, 16, 11, '#ffe08c'); p(14, 7, 6, 9, '#fff6d0'); p(12, 17, 16, 2, '#38325a'); p(19, 6, 1, 11, '#c89850'); disc(c, 28, 40, 3, '#e890a8'); disc(c, 12, 42, 2, '#ffc860');
  });

  // The backlog bag: a patched sack, tied at the neck.
  addTexture(scene, 'bag', 20, 22, (p, c) => {
    disc(c, 10, 14, 8, '#7a4a3a', 7); disc(c, 9, 13, 7, '#a0684a', 6); disc(c, 7, 11, 3, '#c08a60', 3);
    p(7, 4, 6, 3, '#a0684a'); p(5, 2, 10, 2, '#c08a60'); p(6, 6, 8, 1, '#ffd890'); p(11, 13, 4, 4, '#5c7a9c'); p(11, 13, 4, 1, '#8ca8c4');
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
