import Phaser from 'phaser';
import Player from '../systems/player.js';
import { LINES, GOODBYE_DOUBTS } from '../content/story.js';
import * as rules from '../systems/rules.js';
import { cellAt, centre } from '../systems/maze.js';
import { makeWorld } from '../worlds/index.js';
import { tomorrowLine, remember, recall } from '../services/ai.js';
import { music } from '../audio/music.js';
import { sfx } from '../audio/sfx.js';

// Everything that lasts for one playthrough, across worlds.
export const startRun = (defs) => ({ tasks: defs.map(rules.newTask), met: new Set(), said: [], guidesUsed: 0, last: recall() });

// Plays any dream world. The world itself (map, walls, gate) comes from worlds/.
export default class Dream extends Phaser.Scene {
  constructor() { super('Dream'); }
  init({ run, world }) { this.run = run; this.tasks = run.tasks; this.name = world; }
  create() {
    this.ui = this.scene.get('Ui'); this.ui.clear();
    this.world = makeWorld(this.name); music.play(this.name);
    this.weight = 0; this.relief = 0; this.grey = 0; this.told = this.name !== 'beginning';
    this.over = false; this.meeting = false; this.echoing = false;

    const { w, h, start, exit } = this.world; const cam = this.cameras.main;
    cam.setZoom(4).setBounds(0, 0, w, h).fadeIn(1800, 240, 226, 255);
    this.color = cam.postFX?.addColorMatrix();
    this.world.build(this);
    this.add.particles(0, 0, 'dot', { x: { min: 40, max: w - 40 }, y: { min: 60, max: h - 40 }, tint: [0xfff0a0, 0xa0f4f0, 0xffc0d8], scale: 0.6, alpha: { start: 0.9, end: 0 }, speed: { min: 3, max: 10 }, lifespan: 4500, frequency: 90, blendMode: 'ADD' }).setDepth(901);
    this.gate = this.add.image(exit[0], exit[1], 'gate-shut').setOrigin(0.5, 1).setDepth(exit[1] - 4);
    this.gateGlow = this.add.image(exit[0], exit[1] - 24, 'glow').setTint(0xffd070).setScale(1.1).setAlpha(0).setBlendMode('ADD').setDepth(903);
    this.gateOpen = false;

    this.views = [];
    this.player = new Player(this, ...start, (x, y) => this.world.blocked(x, y) || this.inDread(x, y));
    cam.startFollow(this.player.sprite, false, 0.12, 0.12, 0, 14);
    const open = this.tasks.filter(rules.isOpen);
    this.views = open.map((t, i) => this.makeView(t, i, open.length));
    if (!this.world.respawns) this.views.forEach((v) => v.box.setScale(rules.shadowScale(v.task) * 0.8));
    this.keysUse = this.input.keyboard.addKeys('E,ENTER,Q,ESC');
    this.refresh(); this.checkGate(true);
    this.ui.busy = true;
    const back = this.name === 'beginning' && this.run.last && this.askTomorrow('return');
    this.time.delayedCall(700, () => this.ui.place(this.world.title));
    this.time.delayedCall(2600, () => this.arrive(open.length, back));
  }
  async arrive(open, back) {
    if (this.name === 'beginning') await this.ui.say(LINES.dreamStart);
    else await this.ui.say([...LINES.tangleStart(this.guides), ...(open ? LINES.tangleCarry : [])]);
    this.tellGoal();
    if (back) await this.visit('return', back);
  }

  // --- Where to go ---
  get guides() { return rules.guidesLeft(this.tasks, this.run.guidesUsed); }
  get unfaced() { return this.tasks.filter((t) => t.status === 'waiting').length; }
  tellGoal() {
    if (this.over) return;
    if (this.name === 'tangle') { this.ui.objective('Find the light on the far side'); this.ui.hint(this.guides ? `Q  Send a guide ahead (${this.guides} left)` : 'No guides left. Find your own way.'); return; }
    const n = this.unfaced;
    this.ui.objective(n ? `Face what is waiting: ${this.tasks.length - n} of ${this.tasks.length}` : 'Go through the gate');
    this.ui.hint(n ? 'Follow the arrow. Press Enter next to a creature.' : 'Follow the arrow to the light.');
  }
  async checkGate(quiet) {
    if (this.gateOpen || (this.name === 'beginning' && this.unfaced)) return;
    this.gateOpen = true; this.gate.setTexture('gate-open');
    this.tweens.add({ targets: this.gateGlow, alpha: 0.8, duration: 900, onComplete: () => this.tweens.add({ targets: this.gateGlow, alpha: 0.45, duration: 1200, yoyo: true, repeat: -1 }) });
    if (quiet) return;
    sfx.young(); this.tellGoal();
    while (!this.ui.free || this.meeting) await this.wait(150);
    if (!this.over) await this.ui.say(LINES.gateOpen);
  }
  async pause() {
    this.ui.guide(); this.time.paused = true; // relief and arrivals wait too
    const held = this.relief; const exit = await this.ui.pause();
    this.time.paused = false; this.relief = held;
    if (exit) { this.over = true; this.scene.start('Title'); }
  }
  leave() {
    this.over = true; sfx.young(); this.ui.clear();
    const ending = this.name === 'tangle' && this.askTomorrow('end');
    this.cameras.main.fadeOut(1200, 255, 242, 216);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (ending) this.scene.start('Ending', { run: this.run, line: ending });
      else this.scene.restart({ run: this.run, world: 'tangle' });
    });
  }

  // Creatures are solid, but never trap a player they appear on top of.
  inDread(x, y) {
    return this.views.some(({ task, box }) => {
      if (!box.visible || !rules.isOpen(task)) return false;
      const gap = (px, py) => Math.hypot(px - box.x, (py - box.y) * 1.6);
      return gap(x, y) < 17 + 6 * task.dodges && gap(x, y) < gap(this.player.x, this.player.y);
    });
  }

  makeView(task, i = 0, total = 1) {
    const [x, y] = this.world.spot(task, i, total);
    const dread = this.add.image(0, 4, 'dread').setOrigin(0.5, 1).setAlpha(0.92);
    const icon = this.add.image(0, -8, `icon-${task.icon}`);
    const glow = this.add.image(0, -10, 'glow').setTint(0xff6090).setScale(0.6).setAlpha(0.35).setBlendMode('ADD');
    const box = this.add.container(x, y, [glow, dread, icon]).setDepth(y);
    this.tweens.add({ targets: dread, scaleY: 1.07, scaleX: 0.96, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: icon, y: -11, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return { task, box, dread };
  }

  update(time, dt) {
    this.relief = Math.max(0, this.relief - dt);
    this.player.speed = rules.speedFor(this.weight) * (this.relief > 0 ? rules.RELIEF_BOOST : 1);
    const free = this.ui.free && !this.over && !this.meeting;
    this.player.update(dt, free);

    // Relief makes the world vivid; weight drains its colour.
    const target = this.relief > 0 ? 0.7 : -0.13 * Math.min(6, this.weight);
    this.grey = Phaser.Math.Linear(this.grey, target, Math.min(1, dt / 400));
    this.color?.saturate(this.grey);

    this.ui.edges(0.2 + 0.09 * Math.min(6, this.weight)); music.feel(this.weight, this.relief > 0);
    if (Phaser.Input.Keyboard.JustDown(this.keysUse.ESC) && free) { this.pause(); return; }

    const { x, y } = this.player; const far = (a, b) => Phaser.Math.Distance.Between(x, y, a, b);
    let near = null; let best = 1e9; let next = null; let nextAt = 1e9;
    for (const v of this.views) {
      if (!rules.isOpen(v.task) || !v.box.visible) continue;
      const d = far(v.box.x, v.box.y);
      v.dread.x = d < 60 ? Math.sin(time / 28) * 0.7 : 0; // up close, it is more scared than you
      if (d < 30 + 8 * v.task.dodges && d < best) { best = d; near = v; }
      if (v.task.status === 'waiting' && d < nextAt) { nextAt = d; next = v; }
    }
    const [ex, ey] = this.world.exit; const atGate = far(ex, ey) < 22;

    // Arrow: the nearest thing not faced yet, then the gate.
    if (free && !near) {
      const view = this.cameras.main.worldView; const showGate = !next;
      const px = showGate ? ex : next.box.x; const py = showGate ? ey - 50 : next.box.y - 34;
      this.ui.guide((px - view.x) * 4, (py - view.y) * 4);
    } else this.ui.guide();

    if (free && atGate && this.gateOpen) return this.leave();
    this.ui.prompt(!free ? null : near ? `Enter  Face it: ${near.task.title}` : atGate ? 'Enter  Look at the gate' : null);
    const use = [this.keysUse.E, this.keysUse.ENTER].filter((k) => Phaser.Input.Keyboard.JustDown(k)).length > 0; const ask = Phaser.Input.Keyboard.JustDown(this.keysUse.Q);
    if (use && free && near) this.face(near);
    else if (use && free && atGate) this.ui.say(LINES.gateShut(this.unfaced));
    else if (ask && free && this.world.maze) this.echo();
  }

  // --- Guides: ghosts of you try every way from here ---
  async echo() {
    if (this.echoing) return;
    if (!this.guides) { this.ui.say(LINES.noEcho); return; }
    this.echoing = true; this.run.guidesUsed++; this.tellGoal(); sfx.relief();
    const { maze } = this.world; const here = cellAt(this.player.x, this.player.y);
    const best = maze.route(here, maze.exit);
    await Promise.all(maze.around(here).map((next) => {
      const right = best.length > 1 && next[0] === best[1][0] && next[1] === best[1][1];
      let way = right ? best.slice(0, 7) : [here, next];
      while (!right && way.length < 5) { // wander on until there is nowhere new to go
        const more = maze.around(way.at(-1)).filter((c) => !way.some((w) => w[0] === c[0] && w[1] === c[1]));
        if (!more.length) break; way.push(more[0]);
      }
      return this.ghost(way, right);
    }));
    this.echoing = false;
  }
  async ghost(way, right) {
    const g = this.add.sprite(this.player.x, this.player.y, `hero-${this.player.stage}`).setOrigin(0.5, 0.94).setAlpha(0.75).setTint(right ? 0xffe090 : 0x90b8ff).setDepth(890);
    const trail = this.add.particles(0, 0, 'dot', { follow: g, followOffset: { x: 0, y: -8 }, tint: right ? 0xffe090 : 0x90b8ff, lifespan: right ? 5000 : 900, frequency: 60, alpha: { start: 0.9, end: 0 }, speed: 3, blendMode: 'ADD' }).setDepth(889);
    for (const cell of way.slice(1)) {
      const [x, y] = centre(cell); const side = Math.abs(x - g.x) > 6;
      g.play(`hero-${this.player.stage}-${side ? 'side' : y < g.y ? 'up' : 'down'}`, true).setFlipX(side && x < g.x);
      await new Promise((r) => this.tweens.add({ targets: g, x, y, duration: 420, onComplete: r }));
    }
    trail.stop(); if (!right) this.burst(g.x, g.y - 10, 0x90b8ff, 14);
    this.tweens.add({ targets: g, alpha: 0, duration: 500, onComplete: () => g.destroy() });
    this.time.delayedCall(5200, () => trail.destroy());
  }

  // Match the hero, the pack and the to-do list to the current weight.
  refresh() {
    this.weight = rules.weightOf(this.tasks);
    this.player.setStage(rules.stageFor(this.weight)); this.ui.stage = this.player.stage;
    this.player.setPack(this.tasks.filter((t) => t.status === 'carried').map((t) => t.icon));
    this.ui.todo(this.tasks.map((t) => {
      const name = t.todo.length > 30 ? `${t.todo.slice(0, 28)}...` : t.todo;
      if (t.status === 'done') return { text: `[x] ${name}`, color: '#a8f4d0' };
      if (t.status === 'letgo') return { text: `[-] ${name}  let go`, color: '#a898c8' };
      if (t.status === 'carried') return { text: `[ ] ${name}  tomorrow x${t.dodges}`, color: '#ffb0c4' };
      return { text: `[ ] ${name}`, color: '#f4ecff' };
    }));
  }
  async changeAge(tint) {
    const before = this.player.stage; this.refresh();
    if (this.player.stage === before) return;
    const s = this.player.sprite;
    for (let i = 0; i < 6; i++) { s.setTintFill(i % 2 ? 0xffffff : tint); await this.wait(70); }
    s.clearTint();
  }
  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }
  burst(x, y, tint, n = 40) {
    this.add.particles(x, y, 'dot', { speed: { min: 20, max: 90 }, scale: { start: 1.2, end: 0 }, lifespan: 1100, tint, blendMode: 'ADD', emitting: false }).setDepth(950).explode(n);
  }

  // --- Tomorrow Me ---
  askTomorrow(event, task) {
    return tomorrowLine(event, { task, tasks: this.tasks, stage: rules.stageFor(rules.weightOf(this.tasks)), said: this.run.said, last: this.run.last });
  }
  // Ask for a line now, while the effects play. Call the result to show the meeting.
  react(choice, task) {
    remember(this.tasks); // saved after every choice, in case the tab closes
    const event = rules.momentFor(choice, task, this.tasks);
    if (!event || this.run.met.has(event)) return null;
    this.run.met.add(event);
    const line = this.askTomorrow(event, task);
    return () => this.visit(event, line);
  }
  async visit(event, linePromise) {
    // Another conversation may be open; wait for a quiet moment.
    while (!this.ui.free || this.meeting) await this.wait(150);
    this.meeting = true;
    const { x, y } = this.player;
    const [dx, dy] = [[26, 0], [-26, 0], [22, 12], [-22, 12], [22, -12], [-22, -12]].find(([a, b]) => !this.world.blocked(x + a, y + b)) || [20, 0];
    const stage = rules.tomorrowStage(this.weight); const tx = x + dx; const ty = y + dy;
    const him = this.add.sprite(tx + Math.sign(dx) * 14, ty, `hero-${stage}`).setOrigin(0.5, 0.94).setDepth(ty).setTint(0xb8dcff).setAlpha(0).setFlipX(dx > 0).play(`hero-${stage}-side`);
    const light = this.add.image(tx, ty - 14, 'glow').setTint(0x80b8ff).setScale(0.7).setAlpha(0).setBlendMode('ADD').setDepth(902);
    this.player.dir = 'side'; this.player.sprite.setFlipX(dx < 0);
    this.tweens.add({ targets: him, x: tx, alpha: 0.9, duration: 900 }); this.tweens.add({ targets: light, alpha: 0.6, duration: 900 });
    await this.wait(900); him.stop().setFrame('side0');
    const line = await linePromise; this.run.said.push(line);
    this.ui.futureStage = stage; await this.ui.say([line], 'future');
    this.tweens.add({ targets: [him, light], alpha: 0, duration: 800, onComplete: () => { him.destroy(); light.destroy(); } });
    this.meeting = false;
  }

  async face(view) {
    const { task, box } = view;
    const options = [{ id: 'start', label: 'Start', note: task.dodges ? 'Harder to begin than last time.' : 'I do it now. Beginning is the hard part.' }];
    if (rules.canPostpone(task)) options.push({ id: 'tomorrow', label: 'Tomorrow', note: 'I feel better now, and carry it later.' });
    options.push({ id: 'letgo', label: 'Let go', note: this.guides ? `Gone for good. Costs 1 of my ${this.guides} maze ${this.guides === 1 ? 'guide' : 'guides'}.` : 'Gone for good. A hard goodbye.' });
    const pick = await this.ui.choose({ title: task.title, body: task.body, who: 'me', options });
    if (pick === 'start') return this.start(view);
    if (pick === 'tomorrow') return this.tomorrow(view);
    return this.release(view);
  }
  async release(view) {
    const { task, box } = view; const first = !rules.letGoCount(this.tasks);
    const ok = await this.ui.hold({ ms: rules.goodbyeMs(this.tasks), title: `Goodbye, ${task.title}`, label: 'Me, letting go', doubts: rules.goodbyeDoubts(GOODBYE_DOUBTS, this.tasks), onProgress: (v) => box.setAlpha(1 - 0.6 * v) });
    if (!ok) { box.setAlpha(1); return; }
    rules.letGo(task); const line = this.react('letgo', task); sfx.letGo(); this.burst(box.x, box.y - 14, [0xc4b0ff, 0xffffff], 26);
    this.tweens.add({ targets: box, y: box.y - 60, alpha: 0, duration: 1600, onComplete: () => box.setVisible(false) });
    await this.changeAge(0xc4b0ff); await this.ui.say([task.letGo, ...(first && this.world.respawns ? LINES.firstLetGo(this.guides) : [])]); await line?.(); this.moveOn();
  }
  moveOn() { this.tellGoal(); this.checkGate(); }
  async start(view) {
    const { task, box } = view; const from = box.scaleX;
    const ok = await this.ui.hold({ ms: rules.holdMs(task), title: task.title, doubts: rules.doubtsFor(task), onProgress: (v) => box.setScale(from * (1 - 0.65 * v)) });
    if (!ok) { this.tweens.add({ targets: box, scale: from, duration: 250 }); return; }
    rules.finish(task); const line = this.react('start', task); sfx.young(); box.setVisible(false);
    this.burst(box.x, box.y - 10, [0xffd890, 0xffffff, 0xa0f4f0], 60); this.burst(this.player.x, this.player.y - 14, [0xffd890, 0xffffff]);
    this.cameras.main.flash(350, 255, 240, 200);
    await this.changeAge(0xffd890); await this.ui.say([task.done]); await line?.(); this.moveOn();
  }
  async tomorrow(view) {
    const { task, box } = view;
    rules.postpone(task); const line = this.react('tomorrow', task); this.relief = rules.RELIEF_MS; sfx.relief(); this.tellGoal();
    this.burst(box.x, box.y - 12, [0xffe070, 0xff90c0], 30);
    this.tweens.add({ targets: box, scale: 0, duration: 300, onComplete: () => box.setVisible(false) });
    // The good feeling comes first. The weight arrives when it ends.
    await this.wait(rules.RELIEF_MS);
    if (this.over) return;
    if (this.world.respawns) {
      const [x, y] = rules.spotOf(task);
      box.setPosition(x, y).setDepth(y).setVisible(true);
      this.tweens.add({ targets: box, scale: rules.shadowScale(task), duration: 600, ease: 'Back.out' });
    }
    sfx.weight(); this.cameras.main.shake(260, 0.004);
    await this.changeAge(0x8060c0);
    if (this.ui.free) {
      if (!this.world.respawns) await this.ui.say(LINES.tangleGone);
      else if (!this.told) { this.told = true; await this.ui.say(LINES.firstWeight); }
    }
    await line?.(); this.moveOn();
  }
}
