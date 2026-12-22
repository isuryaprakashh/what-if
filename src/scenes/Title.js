import Phaser from 'phaser';
import { sfx } from '../audio/sfx.js';
import { music } from '../audio/music.js';
import { makeJourney } from '../services/ai.js';
import { askOwnList } from '../services/ownlist.js';

export default class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    music.play('title'); this.cameras.main.fadeIn(900, 11, 10, 24);
    this.add.image(-60, -90, 'sky').setOrigin(0).setDisplaySize(1600, 900);
    const hill = this.add.graphics();
    [[0x3a2660, 560, 26, 0.006], [0x241848, 600, 18, 0.009]].forEach(([c, y, a, f]) => {
      hill.fillStyle(c); for (let x = 0; x < 1280; x += 4) hill.fillRect(x, Math.round((y + Math.sin(x * f) * a) / 4) * 4, 4, 200);
    });
    // The same person at five ages, crossing the same hill.
    this.walkers = [0, 1, 2, 3, 4].map((s) => {
      const w = this.add.sprite(860 - s * 130, 0, `hero-${s}`).setScale(4).setOrigin(0.5, 0.94).play(`hero-${s}-side`);
      return w;
    });
    // Drifting lights over the hill.
    this.add.particles(0, 0, 'dot', { x: { min: 0, max: 1280 }, y: { min: 420, max: 700 }, tint: [0xfff0a0, 0xffc0d8, 0xa0f4f0], scale: { min: 1.5, max: 3 }, alpha: { start: 0.8, end: 0 }, speedY: { min: -26, max: -8 }, speedX: { min: -10, max: 10 }, lifespan: 5000, frequency: 160, blendMode: 'ADD' });
    const title = this.add.text(640, 190, 'WHAT IF?', { fontFamily: 'Pixelify Sans', fontStyle: '600', fontSize: 148, color: '#fff2d8', stroke: '#1c1230', strokeThickness: 16 }).setOrigin(0.5);
    this.tweens.add({ targets: title, y: 200, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.text(640, 304, 'Every choice leaves a trace.', { fontFamily: 'VT323', fontSize: 38, color: '#e0d0f8' }).setOrigin(0.5);
    this.add.text(640, 690, 'Arrow keys or WASD to move   Enter to choose   M sound', { fontFamily: 'VT323', fontSize: 28, color: '#b8a8d8' }).setOrigin(0.5);

    let at = 0; let locked = false;
    const labels = ['New Journey', 'Play the example list'];
    const rows = labels.map((_, i) => this.add.text(640, 392 + i * 54, '', { fontFamily: 'VT323', fontSize: 44, stroke: '#1c1230', strokeThickness: 8 }).setOrigin(0.5).setInteractive({ useHandCursor: true }));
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
  update(_, dt) {
    for (const w of this.walkers) {
      w.x += dt * 0.045; if (w.x > 1340) w.x = -60;
      w.y = 606 + Math.sin(w.x * 0.009) * 18;
    }
  }
}
