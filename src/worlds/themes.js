// The looks a dream can have. AI picks one to suit the player's list; the game does the painting.
export const THEMES = {
  meadow: { grass: ['#2c6a70', '#33787a', '#3d8a80', '#4c9c86'], sand: ['#a98aa8', '#bd9fb6', '#d2b6c2'], edge: '#8cd4a8', tuft: '#6cc09a', trees: 0xffffff, sky: 0xffffff, air: [0xfff0a0, 0xa0f4f0, 0xffc0d8], fall: 0 },
  autumn: { grass: ['#74503c', '#885f40', '#9c7046', '#b0834e'], sand: ['#8a6a78', '#a08088', '#b89a98'], edge: '#ecc070', tuft: '#d89a50', trees: 0xffb070, sky: 0xffd8b8, air: [0xffa850, 0xffd070, 0xe87850], fall: 16 },
  snow: { grass: ['#7894bc', '#8caaca', '#a2bed8', '#bcd4e6'], sand: ['#8c86b0', '#a29cc2', '#b8b4d2'], edge: '#eef8ff', tuft: '#e4f2ff', trees: 0xc8e4ff, sky: 0xc0d4ff, air: [0xffffff, 0xd8ecff], fall: 20 },
  desert: { grass: ['#a87a58', '#b88a62', '#c89c6e', '#d6ae7e'], sand: ['#8c6474', '#a27a84', '#b89094'], edge: '#f4d8a0', tuft: '#88a068', trees: 0xe0e890, sky: 0xffc8a8, air: [0xffe0a0, 0xffc880], fall: 3 },
  candy: { grass: ['#a45c94', '#b66ea4', '#c882b4', '#d898c2'], sand: ['#d8b89c', '#e8ccac', '#f4dec0'], edge: '#ffd0e8', tuft: '#ffc0dc', trees: 0xffd0f0, sky: 0xffc8f0, air: [0xffa8d8, 0xffffff, 0xa8f0ff], fall: 0 },
  forest: { grass: ['#1e4a40', '#275a48', '#326c50', '#428058'], sand: ['#6c5a5c', '#80706a', '#948678'], edge: '#80c080', tuft: '#5ca068', trees: 0x98d8a0, sky: 0xa8d0c8, air: [0xc8ff90, 0xfff0a0], fall: 0 },
  ocean: { grass: ['#28588c', '#326a9c', '#3e7eae', '#5094be'], sand: ['#b4a488', '#c8b89a', '#dcceb0'], edge: '#a0f0f0', tuft: '#70d0d8', trees: 0x90e8ff, sky: 0x98c8ff, air: [0xa0f4f0, 0xffffff], fall: -14 },
};
export const themeOf = (name) => (Object.hasOwn(THEMES, name) ? name : 'meadow');
// Where the landmark of each task stands, close to where that task first waits.
export const LANDMARKS = [[166, 224], [286, 180], [418, 308], [444, 182]];
