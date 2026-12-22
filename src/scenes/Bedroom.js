import { onFit, toPage, view } from '../systems/fit.js';
import Phaser from 'phaser';
import Player from '../systems/player.js';
import { startRun } from './Dream.js';
import { ROOM } from '../art/bedroom.js';
import { DESK_TASK, LINES, CARE } from '../content/story.js';
import { pick } from '../systems/touch.js';
import { music } from '../audio/music.js';
import { sfx } from '../audio/sfx.js';

// Solid furniture as [left, top, right, bottom], measured at the feet.
const SOLID = [[32, 60, 84, 138], [82, 60, 104, 76], [172, 60, 210, 74], [208, 60, 276, 82], [272, 60, 292, 78]];

export default class Bedroom extends Phaser.Scene {
  constructor() { super('Bedroom'); }
  init(run) {
    this.run = run;
    this.deskTask = run.items ? { title: run.items[0].title, body: 'This has been waiting for a while.' } : DESK_TASK;
  }
  create() {
    this.ui = this.scene.get('Ui'); this.goal = null; this.postponed = false; this.leaving = false; this.ui.clear(); music.play('bedroom');
    const cam = this.cameras.main; cam.setZoom(4).fadeIn(1200, 11, 10, 24);

    onFit(this, () => cam.centerOn(160, 90));
    this.add.image(0, 0, 'room').setOrigin(0).setDepth(-10);
    const prop = (key, x, y) => this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y);
    prop('bed', 57, 136); prop('nightstand', 94, 76); prop('shelf', 191, 72); prop('desk', 242, 86); prop('plant', 281, 78);
    this.chair = prop('chair', 226, 97);

    // Night: a blue wash, then moonlight, lamp and screen on top.
    this.add.rectangle(160, 90, 720, 260, 0x5a58a8).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(1000).setAlpha(0.6);
    const moon = this.add.graphics().setDepth(1001).setBlendMode(Phaser.BlendModes.ADD);
    moon.fillStyle(0x7090ff, 0.13).fillPoints([[112, 64], [156, 64], [196, 158], [132, 158]].map(([x, y]) => new Phaser.Geom.Point(x, y)), true);
    const glow = (x, y, tint, scale, alpha) => this.add.image(x, y, 'glow').setTint(tint).setScale(scale).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(1002);
    this.lamp = glow(221, 58, 0xffa040, 0.95, 0.6); glow(243, 60, 0x70b0ff, 0.6, 0.5); glow(94, 58, 0xff4040, 0.22, 0.6);
    this.tweens.add({ targets: this.lamp, alpha: 0.5, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.particles(0, 0, 'dot', { x: { min: 125, max: 185 }, y: { min: 66, max: 150 }, scale: 0.5, alpha: { start: 0.5, end: 0 }, speedY: { min: -3, max: 2 }, speedX: { min: -2, max: 2 }, lifespan: 4000, frequency: 350 }).setDepth(1003);

    this.player = new Player(this, 160, 124, (x, y) => this.blocked(x, y));
    this.spots = [
      { x: 242, y: 90, r: 26, text: 'Enter  Look at the desk', run: () => this.desk() },
      { x: 90, y: 112, r: 24, text: 'Enter  Go to bed', run: () => this.bed() },
      { x: 100, y: 78, r: 16, text: 'Enter  Check the clock', run: () => this.ui.say(LINES.clock) },
      { x: 134, y: 70, r: 20, text: 'Enter  Look outside', run: () => this.ui.say(LINES.window) },
      { x: 191, y: 78, r: 16, text: 'Enter  Look at the shelf', run: () => this.ui.say(LINES.shelf) },
    ];
    this.use = this.input.keyboard.addKeys('E,ENTER'); this.esc = this.input.keyboard.addKey('ESC');
    this.time.delayedCall(1300, async () => { await this.ui.say(LINES.bedroomStart); this.goal = [968, 215]; this.ui.objective('Look at the desk'); this.ui.hint(pick('Arrow keys or WASD to walk. Enter to look. Esc to pause.', 'Slide your left thumb to walk. The button on the right looks at things.')); });
    this.ui.busy = true; // hold still while the room fades in
  }
  blocked(x, y) {
    if (x < ROOM.x + 7 || x > ROOM.x + ROOM.w - 7 || y < ROOM.floor + 6 || y > ROOM.y + ROOM.h - 2) return true;
    return SOLID.some(([l, t, r, b]) => x > l - 4 && x < r + 4 && y > t && y < b + 2);
  }
  update(_, dt) {
    const free = this.ui.free && !this.leaving; this.ui.edges(0.45);
    if (Phaser.Input.Keyboard.JustDown(this.esc) && free) { this.ui.pause().then((exit) => { if (exit) this.scene.start('Title'); }); return; }
    this.player.update(dt, free);
    let near = null; let best = 1e9;
    for (const s of this.spots) { const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, s.x, s.y); if (d < s.r && d < best) { best = d; near = s; } }
    this.ui.prompt(free ? near?.text : null);
    if (free && this.goal && !near) this.ui.guide(...toPage(this.goal[0] - 640 + view.w / 2, this.goal[1])); else this.ui.guide(); // arrow over the desk, then the bed
    const pressed = [this.use.E, this.use.ENTER].filter((k) => Phaser.Input.Keyboard.JustDown(k)).length;
    if (pressed && free && near) near.run();
  }
  async desk() {
    if (this.postponed) return this.ui.say(LINES.decided);
    const options = [{ id: 'start', label: 'What if I start now?', note: 'One bad sentence, and it has begun.', cost: 'Start' }, { id: 'tomorrow', label: 'What if I do it tomorrow?', note: 'I will feel better right now.', cost: 'Postpone' }];
    if (await this.ui.choose({ ...this.deskTask, who: 'me', tall: true, options }) === 'start') {
      await this.ui.say(this.run.items ? LINES.deskStartOwn : LINES.deskStart);
      await this.ui.choose({ ...this.deskTask, who: 'me', tall: true, options: [options[1]] });
    }
    this.postponed = true; sfx.relief();
    this.tweens.killTweensOf(this.lamp); this.tweens.add({ targets: this.lamp, alpha: 0.12, duration: 900 });
    await this.ui.say(LINES.deskTomorrow);
    this.goal = [228, 300]; this.ui.objective('Go to bed'); this.ui.hint('The bed is on the left.');
  }
  async bed() {
    if (!this.postponed) return this.ui.say(LINES.bedTooSoon);
    this.leaving = true; this.ui.clear();
    this.cameras.main.fadeOut(1400, 11, 10, 24);
    await new Promise((r) => this.cameras.main.once('camerafadeoutcomplete', r));
    // The clock runs to midnight in the dark.
    const clock = this.ui.add.text(640, 360, '11:47', { fontFamily: 'Pixelify Sans', fontStyle: '600', fontSize: 120, color: '#ff6a6a' }).setOrigin(0.5);
    for (let m = 48; m <= 60; m++) {
      await new Promise((r) => this.time.delayedCall(m === 60 ? 420 : 110, r));
      clock.setText(m === 60 ? '12:00' : `11:${m}`); sfx.tick();
    }
    this.ui.tweens.add({ targets: clock, alpha: 0, delay: 700, duration: 700, onComplete: async () => {
      clock.destroy();
      // Usually ready by now. If AI is slow, say so instead of showing a black screen.
      const wait = this.ui.add.text(640, 360, this.run.items ? 'Building a dream from your to-do list...' : 'Falling asleep...', { fontFamily: 'VT323', fontSize: 40, color: '#b8a8d8' }).setOrigin(0.5).setAlpha(0);
      this.ui.tweens.add({ targets: wait, alpha: 1, delay: 500, duration: 600 });
      const { tasks, care, place } = await this.run.journey;
      this.ui.tweens.killTweensOf(wait); wait.destroy();
      if (care) await this.ui.say(CARE, 'guide');
      this.scene.start('Dream', { run: startRun(tasks, place), world: 'beginning' });
    } });
  }
}
