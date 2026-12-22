import Phaser from 'phaser';
import { sfx } from '../audio/sfx.js';

const BASE_SPEED = 66;

export default class Player {
  // blocked(x, y): true when the feet cannot stand there.
  constructor(scene, x, y, blocked) {
    this.scene = scene; this.blocked = blocked;
    this.dir = 'down'; this.stage = 0; this.speed = 1; this.lastFrame = 0;
    this.shadow = scene.add.image(x, y, 'blobshadow').setAlpha(0.35);
    this.sprite = scene.add.sprite(x, y, 'hero-0', 'down0').setOrigin(0.5, 0.94);
    this.dust = scene.add.particles(0, 0, 'dot', { speed: { min: 3, max: 12 }, angle: { min: 200, max: 340 }, scale: { start: 0.7, end: 0 }, alpha: 0.5, lifespan: 380, emitting: false }).setDepth(y - 2);
    this.pack = []; // icons carried on the back
    this.keys = scene.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.sync();
  }
  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }

  setStage(stage) {
    this.stage = stage;
    this.sprite.setTexture(`hero-${stage}`, `${this.dir}0`);
  }
  setPack(icons) {
    this.pack.forEach((i) => i.destroy());
    this.pack = icons.map((icon) => this.scene.add.image(0, 0, `icon-${icon}`));
    this.sync();
  }
  stop() { this.sprite.anims.stop(); this.sprite.setFrame(`${this.dir}0`); this.lastFrame = 0; }

  update(delta, canMove) {
    const k = this.keys;
    let dx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown);
    let dy = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    if (!canMove || (!dx && !dy)) { this.stop(); this.sync(); return; }

    this.dir = dx ? 'side' : dy < 0 ? 'up' : 'down';
    if (dx) this.sprite.setFlipX(dx < 0);
    const len = Math.hypot(dx, dy);
    const dist = BASE_SPEED * this.speed * Math.min(delta, 50) / 1000;
    const nx = this.x + dx / len * dist; const ny = this.y + dy / len * dist;
    // Axes are tested separately so the player slides along walls.
    if (!this.blocked(nx, this.y)) this.sprite.x = nx;
    if (!this.blocked(this.x, ny)) this.sprite.y = ny;

    this.sprite.anims.play(`hero-${this.stage}-${this.dir}`, true);
    this.sprite.anims.timeScale = Phaser.Math.Clamp(this.speed, 0.6, 1.5);
    const f = this.sprite.anims.currentFrame?.index ?? 0;
    if (f !== this.lastFrame && f % 2 === 0) { sfx.step(); this.dust.emitParticleAt(this.x, this.y, 2); }
    this.lastFrame = f;
    this.sync();
  }
  sync() {
    const { x, y } = this;
    this.shadow.setPosition(x, y).setDepth(y - 1); this.dust.setDepth(y - 0.5);
    this.sprite.setDepth(y);
    const side = this.dir === 'side' ? (this.sprite.flipX ? 8 : -8) : 0;
    this.pack.forEach((icon, i) => {
      icon.setPosition(x + side + (i % 2 ? 1 : -1), y - (side ? 12 : this.dir === 'up' ? 11 : 27) - i * 6);
      icon.setDepth(y + (this.dir === 'up' ? 0.1 + i * 0.01 : -0.1 + i * 0.01));
    });
  }
}
