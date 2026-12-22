import Phaser from 'phaser';
import { sfx } from '../audio/sfx.js';
import { touch } from './touch.js';

const BASE_SPEED = 66;
const GRIP = 0.012; // how quickly you reach full speed and stop, per millisecond

export default class Player {
  // blocked(x, y): true when the feet cannot stand there.
  constructor(scene, x, y, blocked) {
    this.scene = scene; this.blocked = blocked;
    this.dir = 'down'; this.stage = 0; this.speed = 1; this.lastFrame = 0; this.vx = 0; this.vy = 0;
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
    if (!dx && !dy) { dx = touch.x; dy = touch.y; } // the on-screen stick, 0 when it is not used

    if (!canMove) { this.vx = this.vy = 0; this.stop(); this.settle(delta); this.sync(); return; }
    // Ease towards the wanted speed, so starting, turning and stopping feel smooth.
    const dt = Math.min(delta, 50); const len = Math.max(1, Math.hypot(dx, dy)); const ease = 1 - Math.exp(-GRIP * dt); const top = BASE_SPEED * this.speed;
    this.vx += (dx / len * top - this.vx) * ease; this.vy += (dy / len * top - this.vy) * ease;
    const nx = this.x + this.vx * dt / 1000; const ny = this.y + this.vy * dt / 1000;
    // Axes are tested separately so the player slides along walls.
    if (!this.blocked(nx, this.y)) this.sprite.x = nx; else this.vx = 0;
    if (!this.blocked(this.x, ny)) this.sprite.y = ny; else this.vy = 0;
    this.settle(delta);
    if (!dx && !dy) { this.stop(); this.sync(); return; }
    const was = this.dir + this.sprite.flipX;
    this.dir = Math.abs(dx) > Math.abs(dy) * 0.7 ? 'side' : dy < 0 ? 'up' : 'down';
    if (this.dir === 'side') this.sprite.setFlipX(dx < 0);
    if (this.dir + this.sprite.flipX !== was) this.squash(1.06, 0.95);

    this.sprite.anims.play(`hero-${this.stage}-${this.dir}`, true);
    this.sprite.anims.timeScale = Phaser.Math.Clamp(this.speed, 0.6, 1.5);
    const f = this.sprite.anims.currentFrame?.index ?? 0;
    if (f !== this.lastFrame && f % 2 === 0) { sfx.step(); this.dust.emitParticleAt(this.x, this.y, 2); }
    this.lastFrame = f;
    this.sync();
  }
  // Squash or stretch, then spring back to normal.
  squash(x, y) { this.sprite.setScale(x, y); }
  // The body also breathes when still, and bounces and leans into the direction when walking.
  settle(delta) {
    const s = this.sprite; const k = 1 - Math.exp(-0.011 * delta); const t = this.scene.time.now; const pace = Math.min(1, Math.hypot(this.vx, this.vy) / BASE_SPEED);
    const lift = pace > 0.1 ? Math.abs(Math.sin(t / 95 * this.speed)) * 0.045 * pace : Math.sin(t / 520) * 0.012;
    s.setScale(s.scaleX + (1 - lift * 0.6 - s.scaleX) * k, s.scaleY + (1 + lift - s.scaleY) * k);
    s.angle += (this.vx / BASE_SPEED * 3.5 - s.angle) * k;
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
