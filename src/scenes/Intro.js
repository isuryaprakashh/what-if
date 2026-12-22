import { page, sky, view } from '../systems/fit.js';
import Phaser from 'phaser';
import { INTRO } from '../content/story.js';
import { pick } from '../systems/touch.js';
import { sfx } from '../audio/sfx.js';

const GROUND = 520;
const ICONS = ['letter', 'book', 'form', 'phone'];

// The whole idea in about 20 seconds, starring the player's own character.
// Enter goes to the next beat, Esc skips. `run` is passed straight on to the bedroom.
export default class Intro extends Phaser.Scene {
  constructor() { super('Intro'); }
  init(run) { this.run = run; }
  create() {
    this.cameras.main.fadeIn(700, 11, 10, 24); this.at = -1; this.over = false;
    page(this); sky(this, 0x9088c0);
    const hill = this.add.graphics().fillStyle(0x241848);
    for (let x = -480; x < 1760; x += 4) hill.fillRect(x, GROUND - 6 + Math.round(Math.sin(x * 0.012) * 1.5) * 4, 4, 240);
    this.add.graphics().fillStyle(0x0b0a18).fillRect(-480, -10, 2240, 80).fillRect(-480, 580, 2240, 260);
    this.caption = this.add.text(640, 632, '', { fontFamily: 'VT323', fontSize: 44, color: '#fff2d8' }).setOrigin(0.5);
    this.add.text(1250, 694, pick('Enter  Next      Esc  Skip', 'Tap to go on'), { fontFamily: 'VT323', fontSize: 28, color: '#b8a8d8' }).setOrigin(1, 0.5);

    this.me = this.add.sprite(520, GROUND, 'hero-0', 'down0').setScale(7).setOrigin(0.5, 0.94);
    this.pile = ICONS.map((icon, i) => {
      const x = 700 + i * 105;
      const box = this.add.container(x, GROUND, [this.add.image(0, 0, 'dread').setOrigin(0.5, 1), this.add.image(0, -12, `icon-${icon}`)]).setScale(3);
      this.tweens.add({ targets: box, scaleY: 3.15, duration: 800 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      return box;
    });
    this.input.keyboard.on('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'Escape') this.finish(); else if (['Enter', 'Space', 'KeyE'].includes(e.code)) this.next();
    });
    this.input.on('pointerup', () => this.next());
    this.next();
  }
  next() {
    if (this.over) return;
    this.at++; this.timer?.remove();
    if (this.at >= INTRO.length) { this.finish(); return; }
    this.caption.setText(INTRO[this.at]).setAlpha(0); this.tweens.add({ targets: this.caption, alpha: 1, duration: 350 });
    [() => {}, this.dodge, this.relief, this.carrier, this.meet, this.title][this.at].call(this);
    this.timer = this.time.delayedCall([3200, 2600, 2600, 4200, 3400, 3000][this.at], () => this.next());
  }
  // "I'll do it tomorrow": the pile blinks away.
  dodge() {
    sfx.blip();
    this.pile.forEach((box, i) => {
      this.tweens.killTweensOf(box);
      this.tweens.add({ targets: box, scale: 0, delay: 500 + i * 130, duration: 260, ease: 'Back.in' });
      this.time.delayedCall(740 + i * 130, () => this.spark(box.x, GROUND - 50, [0xffe070, 0xff90c0]));
    });
  }
  relief() {
    sfx.relief(); this.spark(520, GROUND - 90, [0xffe070, 0xffffff], 40);
    this.tweens.add({ targets: this.me, y: GROUND - 34, duration: 190, yoyo: true, repeat: 2, ease: 'Quad.out' });
  }
  // Someone old walks in, carrying all of it.
  carrier() {
    sfx.weight(); this.tweens.killTweensOf(this.me); this.me.setY(GROUND);
    const him = this.add.sprite(0, 0, 'hero-4').setScale(7).setOrigin(0.5, 0.94).setTint(0xb8dcff).setFlipX(true).play('hero-4-side');
    this.him = him; this.load_ = ICONS.map((icon, i) => this.add.image(62 + (i % 2) * 8, -64 - i * 44, `icon-${icon}`).setScale(4));
    this.old = this.add.container(view.right + 80, GROUND, [...this.load_, him]);
    this.children.moveBelow(this.old, this.caption);
    this.tweens.add({ targets: this.old, x: 780, duration: 3600, onComplete: () => him.stop().setFrame('side0') });
  }
  meet() {
    this.tweens.killTweensOf(this.old); this.old.setX(780); this.him.stop().setFrame('side0');
    this.me.setFrame('side0'); sfx.tick();
    const glow = this.add.image(650, GROUND - 80, 'glow').setTint(0x80b8ff).setScale(4).setAlpha(0).setBlendMode('ADD');
    this.tweens.add({ targets: glow, alpha: 0.5, duration: 1200 });
  }
  title() {
    sfx.young();
    const t = this.add.text(640, 200, 'WHAT IF?', { fontFamily: 'Pixelify Sans', fontStyle: '600', fontSize: 130, color: '#fff2d8', stroke: '#1c1230', strokeThickness: 16 }).setOrigin(0.5).setScale(0.7).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 500, ease: 'Back.out' });
  }
  spark(x, y, tint, n = 16) {
    this.add.particles(x, y, 'dot', { speed: { min: 60, max: 260 }, scale: { start: 4, end: 0 }, lifespan: 800, tint, blendMode: 'ADD', emitting: false }).explode(n);
  }
  finish() {
    if (this.over) return;
    this.over = true; this.timer?.remove(); this.cameras.main.fadeOut(600, 11, 10, 24);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Bedroom', this.run));
  }
}
