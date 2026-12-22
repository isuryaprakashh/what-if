import Phaser from 'phaser';
import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';
import '@fontsource/vt323/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import { look, view } from './systems/fit.js';
import Boot from './scenes/Boot.js';
import Title from './scenes/Title.js';
import Choose from './scenes/Choose.js';
import Intro from './scenes/Intro.js';
import Bedroom from './scenes/Bedroom.js';
import Dream from './scenes/Dream.js';
import Ending from './scenes/Ending.js';
import Ui from './scenes/Ui.js';

// Phaser draws text to a canvas, so the fonts must be ready first.
await Promise.allSettled([
  document.fonts.load('24px "VT323"'),
  document.fonts.load('600 24px "Pixelify Sans"'),
]);

const stage = document.getElementById('game'); look(stage);
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: view.w,
  height: 720,
  backgroundColor: '#0b0a18',
  antialias: true, roundPixels: false, // smooth edges, and movement that glides instead of snapping
  input: { activePointers: 3 }, // hold with one thumb, push doubts away with the other
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Title, Choose, Intro, Bedroom, Dream, Ending, Ui],
});
if (import.meta.env.DEV) window.__game = game; else { inject(); injectSpeedInsights(); } // visits and page speed, on the live site only

// Refit whenever the page changes size or shape: turning the phone, going full screen, browser bars sliding away.
const refit = () => {
  if (look(stage)) game.scale.setGameSize(view.w, 720);
  game.scale.getParentBounds(); game.scale.refresh();
};
new ResizeObserver(refit).observe(stage);
// Phones report their new size a little late after turning.
const turned = () => { window.scrollTo(0, 0); for (const ms of [60, 300, 900]) setTimeout(refit, ms); };
window.addEventListener('orientationchange', turned); window.addEventListener('pageshow', turned); window.visualViewport?.addEventListener('resize', refit);
