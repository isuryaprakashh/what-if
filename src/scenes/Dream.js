import { onFit, toPage, view } from '../systems/fit.js';
import Phaser from 'phaser';
import Player from '../systems/player.js';
import { kindOf } from '../systems/parse.js';
import { LINES, GOODBYE_DOUBTS } from '../content/story.js';
import * as rules from '../systems/rules.js';
import { cellAt, centre } from '../systems/maze.js';
import { pick as either } from '../systems/touch.js';
import { LANDMARKS } from '../worlds/themes.js';
import { makeWorld } from '../worlds/index.js';
import { tomorrowLine, remember, recall } from '../services/ai.js';
import { music } from '../audio/music.js';
import { sfx } from '../audio/sfx.js';

const CALM = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; // no shake or zoom for players who ask for less motion

// Everything that lasts for one playthrough, across worlds.
export const startRun = (defs, place) => ({ place, tasks: defs.map(rules.newTask), met: new Set(), said: [], guidesUsed: 0, last: recall() });

// Plays any dream world. The world itself (map, walls, gate) comes from worlds/.
export default class Dream extends Phaser.Scene {
  constructor() { super('Dream'); }
  init({ run, world }) { this.run = run; this.tasks = run.tasks; this.name = world; }
  create() {
    this.ui = this.scene.get('Ui'); this.ui.clear();
    this.world = makeWorld(this.name, this.run.place); this.marks = []; music.play(this.name);
    this.weight = 0; this.relief = 0; this.grey = 0; this.told = this.name !== 'beginning';
    this.over = false; this.meeting = false; this.echoing = false;

    const { w, h, start, exit } = this.world; const cam = this.cameras.main;
    cam.setZoom(4).setBounds(0, 0, w, h).fadeIn(1800, 240, 226, 255);
    this.color = cam.postFX?.addColorMatrix();
    this.world.build(this);
    if (this.sky) onFit(this, () => { this.skySize = Math.max(0.9, view.w * 0.00066); this.sky.setX(view.w / 2).setScale(this.skySize * 4 / cam.zoom); });
    this.add.particles(0, 0, 'dot', { x: { min: 40, max: w - 40 }, y: { min: 60, max: h - 40 }, tint: this.world.look?.air || [0xfff0a0, 0xa0f4f0, 0xffc0d8], scale: 0.6, alpha: { start: 0.9, end: 0 }, speed: { min: 3, max: 10 }, gravityY: this.world.look?.fall || 0, lifespan: 4500, frequency: 90, blendMode: 'ADD' }).setDepth(901);
    this.gate = this.add.image(exit[0], exit[1], 'gate-shut').setOrigin(0.5, 1).setDepth(exit[1] - 4);
    this.gateGlow = this.add.image(exit[0], exit[1] - 24, 'glow').setTint(0xffd070).setScale(1.1).setAlpha(0).setBlendMode('ADD').setDepth(903);
    this.gateOpen = false;

    this.views = [];
    this.player = new Player(this, ...start, (x, y) => this.solid(x, y) || this.inDread(x, y));
    cam.startFollow(this.player.sprite, false, 0.12, 0.12, 0, 14);
    const open = this.tasks.filter(rules.isOpen);
    this.views = open.map((t, i) => this.makeView(t, i, open.length));
    if (!this.world.respawns) this.views.forEach((v) => v.box.setScale(rules.shadowScale(v.task) * 0.8));
    this.sparkle = this.add.particles(0, 0, 'dot', { speed: { min: 4, max: 18 }, scale: { start: 1, end: 0 }, lifespan: 650, tint: [0xffe070, 0xff90c0, 0xa0f4f0], blendMode: 'ADD', emitting: false }).setDepth(880);
    if (this.world.respawns) this.tasks.forEach((t, i) => this.plant(t, i));
    this.keysUse = this.input.keyboard.addKeys('E,ENTER,Q,ESC');
    this.refresh(); this.checkGate(true);
    this.ui.busy = true;
    const back = this.name === 'beginning' && this.run.last && this.askTomorrow('return');
    this.time.delayedCall(700, () => this.ui.place(this.world.title, this.name === 'beginning' && this.run.place?.own ? 'built from your to-do list' : ''));
    const wide = this.name === 'beginning' && !CALM; if (wide) this.reveal(cam);
    this.time.delayedCall(wide ? 3900 : 2600, () => this.arrive(open.length, back));
  }
  // Opens on the whole world made from the player's list, then glides down to them.
  reveal(cam) {
    const { w, h } = this.world; // the island stays in the middle, also when the screen shows more than all of it
    const zoom = (z) => { const extra = Math.max(0, (cam.width / z - w) / 2); cam.setZoom(z).setBounds(-extra, 0, w + extra * 2, h); this.sky.setScale(this.skySize * 4 / z); }; zoom(1.85);
    this.tweens.addCounter({ from: 1.85, to: 4, delay: 1700, duration: 2000, ease: 'Sine.inOut', onUpdate: (t) => zoom(t.getValue()), onComplete: () => zoom(4) });
  }
  async arrive(open, back) {
    if (this.name === 'beginning') await this.ui.say(LINES.dreamStart(this.run.place?.own, this.marks.length > 0, this.run.place?.ai));
    else await this.ui.say([...LINES.tangleStart(this.guides), ...(open ? LINES.tangleCarry : [])]);
    this.tellGoal();
    if (back) await this.visit('return', back);
  }

  solid(x, y) { return this.world.blocked(x, y) || this.marks.some((m) => Math.abs(x - m.x) < 13 && Math.abs(y - m.y + 2) < 6 && Math.abs(this.player.y - m.y + 2) + Math.abs(this.player.x - m.x) > 8); }

  // --- Landmarks: one AI painting for each task, standing in the dream ---
  // If a painting could not be made, a landmark drawn in code stands there instead.
  async plant(task, i) {
    const art = await Promise.race([task.art, new Promise((r) => setTimeout(r, 12000))]); const spot = LANDMARKS[i];
    if (!spot || !this.scene.isActive() || this.name !== 'beginning' || this.over) return;
    const [x, y] = spot; let key = `mark-${kindOf(task.todo || task.title).mark}`; let size = 1.35;
    if (art) { key = `art-${task.id}`; if (this.textures.exists(key)) this.textures.remove(key); this.textures.addCanvas(key, art); size = 66 / Math.max(art.width, art.height); }
    this.add.image(x, y, 'blobshadow').setScale((art ? art.width : 30) * size / 15, 1.7).setAlpha(0.35).setDepth(-5);
    const glow = this.add.image(x, y - 26, 'glow').setTint(0xffd890).setScale(0.9).setAlpha(0).setBlendMode('ADD').setDepth(y - 1);
    const img = this.add.image(x, y + 2, key).setOrigin(0.5, 1).setScale(0).setDepth(y); this.marks.push({ x, y, img, glow, task, size });
    this.tweens.add({ targets: img, scale: size, duration: 700, ease: 'Back.out' }); this.paintMark(this.marks.at(-1));
  }
  // Dim while it waits, bright once it is finished, a ghost once it is let go.
  paintMark(m) {
    const s = m.task.status; m.img.setTint(s === 'done' ? 0xffffff : s === 'letgo' ? 0xc0b0ff : 0xb0a4cc);
    this.tweens.add({ targets: m.img, alpha: s === 'letgo' ? 0.35 : 1, duration: 900 }); this.tweens.add({ targets: m.glow, alpha: s === 'done' ? 0.7 : 0, duration: 900 });
  }

  // --- Where to go ---
  get guides() { return rules.guidesLeft(this.tasks, this.run.guidesUsed); }
  get unfaced() { return this.tasks.filter((t) => t.status === 'waiting').length; }
  tellGoal() {
    if (this.over) return;
    if (this.name === 'tangle') { this.ui.objective('Find the light on the far side'); this.ui.hint(this.guides ? either(`Q  Send a guide ahead (${this.guides} left)`, 'Lost? Tap Guide to send one ahead.') : 'No guides left. Find your own way.'); return; }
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

    if (this.relief > 0 && Math.hypot(this.player.vx, this.player.vy) > 20) this.sparkle.emitParticleAt(this.player.x, this.player.y - 6, 1);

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
      const seen = this.cameras.main.worldView; const showGate = !next;
      const px = showGate ? ex : next.box.x; const py = showGate ? ey - 50 : next.box.y - 34;
      this.ui.guide(...toPage((px - seen.x) * 4, (py - seen.y) * 4));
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
    this.marks.forEach((m) => { if (m.shown !== m.task.status) { m.shown = m.task.status; this.paintMark(m); } });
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
    const p = this.add.particles(x, y, 'dot', { speed: { min: 20, max: 90 }, scale: { start: 1.2, end: 0 }, lifespan: 1100, tint, blendMode: 'ADD', emitting: false }).setDepth(950); p.explode(n); this.time.delayedCall(1300, () => p.destroy());
  }
  // Lean in while the player holds on, spring back when they stop.
  lean(v) { if (!CALM && this.cameras.main) this.cameras.main.zoom = 4 + 0.45 * v; }
  unlean() { if (this.cameras.main) this.tweens.add({ targets: this.cameras.main, zoom: 4, duration: 420, ease: 'Back.out' }); }
  // Everything freezes for a blink, so the big moment lands.
  freeze(ms = 80) { sfx.hit(); if (CALM) return; this.scene.pause(); this.ui.time.delayedCall(ms, () => this.ui.scene.resume('Dream')); }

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
    const [dx, dy] = [[26, 0], [-26, 0], [22, 12], [-22, 12], [22, -12], [-22, -12]].find(([a, b]) => !this.solid(x + a, y + b)) || [20, 0];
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
    const options = [{ id: 'start', label: 'What if I start now?', note: task.ifStart, cost: task.dodges ? 'Harder than last time' : 'Start' }];
    if (rules.canPostpone(task)) options.push({ id: 'tomorrow', label: 'What if I leave it for tomorrow?', note: task.ifWait, cost: 'Postpone: light now, heavy later' });
    options.push({ id: 'letgo', label: 'What if I let it go?', note: task.ifLetGo, cost: this.guides ? `Let go: costs 1 of my ${this.guides} maze ${this.guides === 1 ? 'guide' : 'guides'}` : 'Let go: a hard goodbye' });
    const pick = await this.ui.choose({ title: task.title, body: task.body, who: 'me', tall: true, options });
    if (pick === 'start') return this.start(view);
    if (pick === 'tomorrow') return this.tomorrow(view);
    return this.release(view);
  }
  async release(view) {
    const { task, box } = view; const first = !rules.letGoCount(this.tasks);
    const ok = await this.ui.hold({ ms: rules.goodbyeMs(this.tasks), title: `Goodbye, ${task.title}`, label: 'Me, letting go', doubts: rules.goodbyeDoubts(GOODBYE_DOUBTS, this.tasks), onProgress: (v) => { box.setAlpha(1 - 0.6 * v); this.lean(v); } }); this.unlean();
    if (!ok) { box.setAlpha(1); return; }
    rules.letGo(task); const line = this.react('letgo', task); sfx.letGo(); this.burst(box.x, box.y - 14, [0xc4b0ff, 0xffffff], 26);
    this.tweens.add({ targets: box, y: box.y - 60, alpha: 0, duration: 1600, onComplete: () => box.setVisible(false) });
    await this.changeAge(0xc4b0ff); await this.ui.say([task.letGo, ...(first && this.world.respawns ? LINES.firstLetGo(this.guides) : [])]); await line?.(); this.moveOn();
  }
  moveOn() { this.tellGoal(); this.checkGate(); }
  async start(view) {
    const { task, box } = view; const from = box.scaleX;
    const ok = await this.ui.hold({ ms: rules.holdMs(task), title: task.title, doubts: rules.doubtsFor(task), onProgress: (v) => { box.setScale(from * (1 - 0.65 * v)); this.lean(v); } }); this.unlean();
    if (!ok) { this.tweens.add({ targets: box, scale: from, duration: 250 }); return; }
    rules.finish(task); const line = this.react('start', task); sfx.young(); box.setVisible(false);
    this.burst(box.x, box.y - 10, [0xffd890, 0xffffff, 0xa0f4f0], 60); this.burst(this.player.x, this.player.y - 14, [0xffd890, 0xffffff]);
    this.cameras.main.flash(350, 255, 240, 200); this.player.squash(0.8, 1.3); this.freeze();
    await this.changeAge(0xffd890); await this.ui.say([task.done]); await line?.(); this.moveOn();
  }
  async tomorrow(view) {
    const { task, box } = view;
    rules.postpone(task); const line = this.react('tomorrow', task); this.relief = rules.RELIEF_MS; sfx.relief(); this.player.squash(0.82, 1.25); this.tellGoal();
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
    sfx.weight(); this.player.squash(1.35, 0.7); if (!CALM) this.cameras.main.shake(220, 0.005);
    await this.changeAge(0x8060c0);
    if (this.ui.free) {
      if (!this.world.respawns) await this.ui.say(LINES.tangleGone);
      else if (!this.told) { this.told = true; await this.ui.say(LINES.firstWeight); }
    }
    await line?.(); this.moveOn();
  }
}
