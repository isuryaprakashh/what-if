import { page, sky, view } from '../systems/fit.js';
import Phaser from 'phaser';
import { sfx } from '../audio/sfx.js';
import { music } from '../audio/music.js';
import { makeJourney } from '../services/ai.js';
import { found, ALL } from '../services/progress.js';
import { pick } from '../systems/touch.js';
import { askOwnList } from '../services/ownlist.js';

export default class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    music.play('title'); this.cameras.main.fadeIn(900, 11, 10, 24);
    page(this); sky(this);
    const hill = this.add.graphics();
    [[0x3a2660, 572, 26, 0.006], [0x241848, 622, 18, 0.009]].forEach(([c, y, a, f]) => {
      hill.fillStyle(c); for (let x = -480; x < 1760; x++) hill.fillRect(x, y + Math.sin(x * f) * a, 1, 260);
    });
    // The same person at five ages, crossing the same hill. The bag of backlog grows with every age.
    this.walkers = [0, 1, 2, 3, 4].map((s) => {
      const w = this.add.sprite(960 - s * 175, 0, `hero-${s}`).setScale(4).setOrigin(0.5, 0.94).play(`hero-${s}-side`);
      const size = 2 + s * 0.62; const tasks = ['letter', 'book', 'form', 'phone', 'letter'].slice(0, s + 1);
      w.bag = this.add.container(0, 0, [...tasks.map((t, i) => this.add.image((i - s / 2) * 5, -20 - (i % 2) * 5, `icon-${t}`).setAngle((i - s / 2) * 14)), this.add.image(0, 0, 'bag').setOrigin(0.5, 1)]).setScale(size);
      w.setDepth(1); w.back = 30 + size * 5; w.beat = s;
      return w;
    });
    // Drifting lights over the hill.
    this.add.particles(0, 0, 'dot', { x: { min: -400, max: 1680 }, y: { min: 420, max: 700 }, tint: [0xfff0a0, 0xffc0d8, 0xa0f4f0], scale: { min: 1.5, max: 3 }, alpha: { start: 0.8, end: 0 }, speedY: { min: -26, max: -8 }, speedX: { min: -10, max: 10 }, lifespan: 5000, frequency: 160, blendMode: 'ADD' });
    const title = this.add.text(640, 190, 'WHAT IF?', { fontFamily: 'Pixelify Sans', fontStyle: '600', fontSize: 148, color: '#fff2d8', stroke: '#1c1230', strokeThickness: 16 }).setOrigin(0.5);
    this.tweens.add({ targets: title, y: 200, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.text(640, 304, 'Your procrastination is tomorrow\'s weight.', { fontFamily: 'VT323', fontSize: 38, color: '#e0d0f8' }).setOrigin(0.5);
    this.add.text(640, 690, pick('Arrow keys or WASD to move   Enter to choose   M sound', 'Tap to begin'), { fontFamily: 'VT323', fontSize: 28, color: '#b8a8d8' }).setOrigin(0.5);

    const seen = found().length; this.add.text(640, 346, 'AI builds a dream world from your to-do list. Can you face it?', { fontFamily: 'VT323', fontSize: 32, color: '#a8f4d0', stroke: '#1c1230', strokeThickness: 6 }).setOrigin(0.5);
    if (seen) this.add.text(640, 40, `${seen} of ${ALL.length} endings found`, { fontFamily: 'VT323', fontSize: 30, color: '#ffd890', stroke: '#1c1230', strokeThickness: 6 }).setOrigin(0.5);
    this.add.text(1256, 690, 'Feedback', { fontFamily: 'VT323', fontSize: pick(28, 40), color: '#b8a8d8', padding: { x: 16, y: pick(4, 20) } }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true }).on('pointerup', () => { if (!locked) window.open('/feedback', '_blank', 'noopener'); });
    let at = 0; let locked = false;
    const labels = ['New Journey', 'Play the example list'];
    const rows = labels.map((_, i) => this.add.text(pick(640, 420 + i * 440), pick(402 + i * 50, 420), '', { fontFamily: 'VT323', fontSize: pick(44, 52), stroke: '#1c1230', strokeThickness: 8, padding: { x: 30, y: pick(0, 12) } }).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    const draw = () => rows.forEach((r, i) => r.setText(i === at ? `▶ ${labels[i]}  ` : labels[i]).setColor(i === at ? '#ffd890' : '#d8ccf0'));
    const go = async () => {
      if (locked) return; locked = true; sfx.unlock();
      const own = at === 0; const items = own ? await askOwnList() : null;
      if (own && !items) { this.time.delayedCall(200, () => { locked = false; }); return; }
      sfx.relief();
      // AI works while the player is still in the bedroom.
      const run = { items, journey: makeJourney(items) };
      this.cameras.main.fadeOut(700, 11, 10, 24);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Choose', run));
    };
    const move = () => { if (locked) return; at = 1 - at; sfx.blip(); draw(); };
    rows.forEach((r, i) => { r.on('pointerover', () => { if (!locked) { at = i; draw(); } }); r.on('pointerup', () => { at = i; draw(); go(); }); });
    for (const k of ['UP', 'DOWN', 'W', 'S']) this.input.keyboard.on(`keydown-${k}`, move);
    for (const k of ['ENTER', 'SPACE', 'E']) this.input.keyboard.on(`keydown-${k}`, go);
    draw();
  }
  update(time, dt) {
    for (const w of this.walkers) {
      w.x += dt * 0.045; if (w.x > view.right + 120) w.x = view.left - 80;
      w.y = 628 + Math.sin(w.x * 0.009) * 18;
      const step = Math.sin(time / 130 + w.beat); // the load swings with each step
      w.bag.setPosition(w.x - w.back, w.y - 14 + step * 2).setAngle(-6 + step * (1 + w.beat * 0.6));
    }
  }
}
