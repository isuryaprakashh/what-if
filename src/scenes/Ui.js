import { page, onFit, view } from '../systems/fit.js';
import Phaser from 'phaser';
import { sfx } from '../audio/sfx.js';
import { audio } from '../audio/context.js';
import { makeCanvas } from '../art/px.js';
import { touch, pick as either, words, show } from '../systems/touch.js';

const VOICES = {
  me: { name: 'Me, thinking', color: '#ffd890' },
  doubt: { name: 'My overthinking', color: '#ff9cbc' },
  future: { name: 'Tomorrow Me', color: '#a8d0ff' },
  guide: { name: 'How to play', color: '#a8f4d0' },
};
const FONT = 'VT323'; const W = 1280; const H = 720;

// Draws dialogue, choices and the HUD on top of whichever world scene is running.
export default class Ui extends Phaser.Scene {
  constructor() { super('Ui'); }
  create() {
    page(this); this.buildVignette();
    this.stage = 0; this.futureStage = 4; // how old the faces look
    this.busy = false; this.quietUntil = 0; this.active = null; this.hud = null; this.holding = false; this.walking = null;
    this.promptText = this.add.text(W / 2, H - 70, '', { fontFamily: FONT, fontSize: 32, color: '#fff4d0', backgroundColor: '#1c1436e6', padding: { x: 18, y: 8 } }).setOrigin(0.5).setVisible(false);
    this.objectiveText = this.add.text(W / 2, 40, '', { fontFamily: FONT, fontSize: 44, color: '#ffd890', stroke: '#1c1436', strokeThickness: 6, backgroundColor: '#120c26e6', padding: { x: 22, y: 6 } }).setOrigin(0.5).setVisible(false);
    this.hintText = this.add.text(W / 2, 88, '', { fontFamily: FONT, fontSize: 28, color: '#e0d4f8', stroke: '#1c1436', strokeThickness: 4, backgroundColor: '#120c26cc', padding: { x: 14, y: 4 } }).setOrigin(0.5).setVisible(false);
    this.arrow = this.add.graphics();
    this.holdKeys = this.input.keyboard.addKeys('E,SPACE,ENTER'); // made early, so a key already held down counts
    this.input.keyboard.addCapture('UP,DOWN,LEFT,RIGHT,SPACE');
    this.input.keyboard.on('keydown', (e) => {
      sfx.unlock(); if (e.repeat) return;
      if (e.code === 'KeyM') { this.toast(audio.toggle() ? 'Sound off' : 'Sound on'); return; }
      this.active?.key(e.code);
    });
    this.input.on('pointerdown', () => { sfx.unlock(); this.active?.key('Click'); });
    this.scene.bringToTop();
  }
  // Which touch controls are useful right now. Menus and dialogue are tapped directly.
  update() {
    const on = (k) => this.scene.isActive(k); const world = on('Dream') ? this.scene.get('Dream') : on('Bedroom') ? this.scene.get('Bedroom') : null;
    if (this.holding) { show({ act: 'Hold', ready: true, back: 'Stop' }); return; }
    if (world && this.free && !world.leaving && !world.over) {
      const t = this.promptText.visible ? this.promptText.text : ''; const short = t.includes(':') ? t.split(':')[0] : t.split(' ')[0];
      show({ stick: true, act: short || true, ready: Boolean(t), guides: world.world?.maze && !world.echoing ? world.guides : 0, back: 'Pause' }); return;
    }
    show({ back: on('Intro') ? 'Skip' : on('Choose') && !this.scene.get('Choose').family ? 'Back' : '' });
  }
  // Soft dark edges that close in as you carry more.
  buildVignette() {
    if (!this.textures.exists('vignette')) {
      const [c, ctx] = makeCanvas(320, 180); const g = ctx.createRadialGradient(160, 90, 70, 160, 90, 190);
      g.addColorStop(0, 'rgba(10,6,24,0)'); g.addColorStop(1, 'rgba(10,6,24,1)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 180);
      this.textures.addCanvas('vignette', c);
    }
    this.vignette = this.add.image(0, 0, 'vignette').setOrigin(0).setAlpha(0); onFit(this, () => this.vignette.setX(view.left).setDisplaySize(view.right - view.left, view.bottom));
  }
  edges(alpha) { this.vignette.alpha += (alpha - this.vignette.alpha) * 0.05; }
  // Esc menu. Returns true when the player wants to leave.
  async pause() {
    for (;;) {
      const pick = await this.choose({ title: 'Paused', body: 'Take your time. Nothing here has a deadline.', cancel: 'resume', options: [
        { id: 'resume', label: 'Resume' }, { id: 'sound', label: audio.muted ? 'Sound: off' : 'Sound: on' }, { id: 'exit', label: 'Exit to title', note: 'This dream will be lost.' }] });
      if (pick === 'sound') audio.toggle(); else return pick === 'exit';
    }
  }
  // Worlds ask this before moving the player or reacting to E.
  get free() { return !this.busy && this.time.now > this.quietUntil; }
  prompt(text) { this.promptText.setText(words(text) || '').setVisible(Boolean(text) && !this.busy); }
  // The current goal, top centre. It pops whenever it changes, so it gets noticed.
  objective(text = '') {
    if (text === this.objectiveText.text) return;
    this.tweens.killTweensOf(this.objectiveText);
    this.objectiveText.setText(text).setVisible(Boolean(text)).setScale(1);
    if (text) this.tweens.add({ targets: this.objectiveText, scale: { from: 1.35, to: 1 }, duration: 500, ease: 'Back.out' });
  }
  // The to-do list, on the left, below the goal. rows: [{ text, color }]
  todo(rows = []) {
    this.todoBox?.destroy(); this.todoBox = null;
    if (!rows.length) return;
    const lines = [{ text: 'To do', color: '#ffd890' }, ...rows].map((r, i) => this.add.text(16, 10 + i * 30, r.text, { fontFamily: FONT, fontSize: 27, color: r.color }));
    const w = Math.max(...lines.map((l) => l.width)) + 32; const h = lines.length * 30 + 18;
    const g = this.add.graphics().fillStyle(0x120c26, 0.82).fillRect(0, 0, w, h).lineStyle(3, 0x6a58a0).strokeRect(0, 0, w, h);
    this.todoBox = this.add.container(24, 122, [g, ...lines]);
  }
  hint(text) { this.hintText.setText(words(text) || '').setVisible(Boolean(text)); }
  clear() { this.stage = 0; this.vignette.setAlpha(0); this.prompt(); this.objective(); this.hint(); this.todo(); this.guide(); }
  // Arrow to the next place to go. x and y are places on the page; it sticks to the edge when off screen.
  guide(x, y) {
    this.arrow.clear(); if (x === undefined || this.busy) return;
    const off = x < view.left + 60 || x > view.right - 60 || y < 170 || y > H - 60; const bounce = Math.sin(this.time.now / 180) * 8;
    const ax = off ? Phaser.Math.Clamp(x, view.left + 60, view.right - 60) : x; const ay = off ? Phaser.Math.Clamp(y, 160, H - 70) : y - 40;
    const turn = off ? Math.atan2(y - ay, x - ax) : Math.PI / 2;
    const at = (d, side) => ({ x: ax + Math.cos(turn) * (d + bounce) - Math.sin(turn) * side, y: ay + Math.sin(turn) * (d + bounce) + Math.cos(turn) * side });
    const shape = (tip, back, wide) => [at(tip, 0), at(-back, wide), at(-back * 0.35, 0), at(-back, -wide)];
    this.arrow.fillStyle(0x1c1230).fillPoints(shape(40, 30, 28), true).fillStyle(0xffd890).fillPoints(shape(28, 20, 17), true);
  }
  toast(text) {
    this.note?.destroy();
    this.note = this.add.text(W - 28, 24, text, { fontFamily: FONT, fontSize: 28, color: '#fff4d0', backgroundColor: '#1c1436e6', padding: { x: 14, y: 6 } }).setOrigin(1, 0);
    this.tweens.add({ targets: this.note, alpha: 0, delay: 1000, duration: 500 });
  }
  // A small word that floats up and fades.
  pop(x, y, words, color = '#a8f4d0') {
    const t = this.add.text(x, y, words, { fontFamily: 'Pixelify Sans', fontStyle: '600', fontSize: 40, color, stroke: '#1c1230', strokeThickness: 8 }).setOrigin(0.5).setScale(0.5);
    this.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'Back.out' }); this.tweens.add({ targets: t, y: y - 50, alpha: 0, delay: 420, duration: 480, onComplete: () => t.destroy() });
  }
  // Big name shown on entering a place.
  place(name, below = '') {
    const t = this.add.text(W / 2, 200, name, { fontFamily: 'Pixelify Sans', fontStyle: '600', fontSize: 72, color: '#fff2d8', stroke: '#1c1230', strokeThickness: 12 }).setOrigin(0.5).setAlpha(0);
    const s = this.add.text(W / 2, 262, below, { fontFamily: FONT, fontSize: 40, color: '#a8f4d0', stroke: '#1c1230', strokeThickness: 8 }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: [t, s], alpha: 1, duration: 700, hold: below ? 1900 : 1300, yoyo: true, onComplete: () => { t.destroy(); s.destroy(); } });
  }

  open(height) {
    this.busy = true; this.promptText.setVisible(false);
    const box = this.add.container(0, 0); const y = H - height - 34;
    const g = this.add.graphics();
    g.fillStyle(0x120c26, 0.94).fillRect(140, y, 1000, height).lineStyle(4, 0xb8a0e0).strokeRect(140, y, 1000, height).lineStyle(4, 0x4a3878).strokeRect(148, y + 8, 984, height - 16);
    box.add(g); box.setAlpha(0).setY(26); this.tweens.add({ targets: box, y: 0, alpha: 1, duration: 170, ease: 'Cubic.out' });
    return { box, y };
  }
  close(box) { this.tweens.killTweensOf(box); box.destroy(); this.active = null; this.busy = false; this.quietUntil = this.time.now + 180; }

  // Name, colour and face of whoever is talking, so it is never a guess.
  speaker(box, y, who) {
    const { name, color } = VOICES[who];
    box.add(this.add.text(168, y - 28, name, { fontFamily: 'Pixelify Sans', fontStyle: '600', fontSize: 28, color: '#1c1230', backgroundColor: color, padding: { x: 14, y: 6 } }));
    const line = Phaser.Display.Color.HexStringToColor(color).color;
    box.add(this.add.graphics().fillStyle(0x2a2050).fillRect(168, y + 24, 100, 100).lineStyle(4, line).strokeRect(168, y + 24, 100, 100));
    if (who === 'guide') box.add(this.add.text(218, y + 74, 'i', { fontFamily: 'Pixelify Sans', fontStyle: '600', fontSize: 72, color }).setOrigin(0.5));
    else if (who === 'doubt') box.add(this.add.image(218, y + 74, 'dread').setScale(2.5));
    else {
      const face = this.add.image(170, y + 26, `hero-${who === 'future' ? this.futureStage : this.stage}`, 'face').setOrigin(0).setScale(4.8);
      if (who === 'future') face.setTint(0xb8dcff);
      box.add(face);
    }
  }
  // A line is a string (the player's own thought) or { who, text }.
  async say(lines, who = 'me') { for (const l of lines) await (typeof l === 'string' ? this.line(l, who) : this.line(l.text, l.who)); }
  line(raw, who) {
    const text = words(raw);
    return new Promise((resolve) => {
      const style = { fontFamily: FONT, fontSize: 34, color: who === 'doubt' ? '#ffc4d4' : '#f4ecff', wordWrap: { width: 810 } };
      const probe = this.add.text(0, 0, text, style); const wrapped = probe.getWrappedText().join('\n'); const tall = probe.height; probe.destroy();
      const { box, y } = this.open(Math.max(148, tall + 74)); let n = 0;
      this.speaker(box, y, who);
      const t = this.add.text(294, y + 26, '', style);
      const more = this.add.text(1110, y + Math.max(148, tall + 74) - 46, either('Enter ▼', 'Tap ▼'), { fontFamily: FONT, fontSize: 28, color: '#ffd890' }).setOrigin(1, 0).setVisible(false);
      box.add([t, more]);
      const full = () => { n = wrapped.length; t.setText(wrapped); more.setVisible(true); this.tweens.add({ targets: more, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 }); type.remove(); };
      const type = this.time.addEvent({ delay: 26, loop: true, callback: () => { n++; t.setText(wrapped.slice(0, n)); if (n % 3 === 0 && wrapped[n - 1] > ' ') sfx.voice(who); if (n >= wrapped.length) full(); } });
      this.active = { key: (k) => {
        if (!['KeyE', 'Space', 'Enter', 'Click'].includes(k)) return;
        if (n < wrapped.length) full(); else { this.tweens.killTweensOf(more); this.close(box); resolve(); }
      } };
    });
  }
  // options: [{ id, label, note, cost }]. tall: the note gets its own line below the label. Resolves with the chosen id. who: whose thought `body` is, if anyone's.
  choose({ title, body, options, cancel, who, tall }) {
    return new Promise((resolve) => {
      const x = who ? 294 : 180; const style = { fontFamily: FONT, fontSize: 32, color: '#f4ecff', wordWrap: { width: 1104 - x } };
      const probe = this.add.text(0, 0, body, style); const top = 72 + probe.height + 14; const step = touch.on ? 88 : tall ? 74 : 46; probe.destroy(); // a finger needs bigger rows
      const { box, y } = this.open(Math.max(who ? 144 : 0, top + options.length * step + 22)); let at = 0; let down = -1; const ready = this.time.now + 200;
      if (who) this.speaker(box, y, who);
      box.add(this.add.text(x, y + 24, title, { fontFamily: 'Pixelify Sans', fontStyle: '600', fontSize: 32, color: '#ffd890' }));
      box.add(this.add.text(x, y + 68, body, style));
      const rows = options.map((o, i) => {
        const ry = y + top + i * step; const pad = touch.on ? (tall ? 8 : 20) : 0;
        const row = this.add.text(x, ry + pad, '', { fontFamily: FONT, fontSize: 34, color: '#f4ecff' });
        const note = this.add.text(tall ? x + 34 : x + 240, ry + pad + (tall ? 35 : 4), o.note || '', { fontFamily: FONT, fontSize: 28, color: tall ? '#d8ccf0' : '#b8a8d8' });
        const cost = this.add.text(1112, ry + pad + 5, o.cost || '', { fontFamily: FONT, fontSize: 25, color: '#a898c8' }).setOrigin(1, 0);
        // The whole row can be pressed. It must be pressed and released, so a tap that closed the last line cannot choose by accident.
        const area = this.add.zone(x - 14, ry, 1132 - x, step).setOrigin(0).setInteractive({ useHandCursor: true });
        area.on('pointerover', () => { at = i; draw(); }); area.on('pointerdown', () => { down = i; at = i; draw(); }); area.on('pointerup', () => { if (down === i) { at = i; pick(); } });
        if (touch.on) box.add(this.add.graphics().fillStyle(0x2a2050, 0.9).fillRect(x - 14, ry + 3, 1132 - x, step - 6));
        box.add([row, note, cost, area]); return row;
      });
      const draw = () => rows.forEach((r, i) => r.setX(x + (i === at ? 10 : 0)).setText(`${i === at ? '▶' : ' '} ${options[i].label}`).setColor(i === at ? '#ffd890' : '#f4ecff'));
      const pick = () => { if (this.time.now < ready) return; sfx.confirm(); this.close(box); resolve(options[at].id); };
      this.active = { key: (k) => {
        if (k === 'ArrowUp' || k === 'KeyW') { at = (at + options.length - 1) % options.length; sfx.blip(); draw(); }
        else if (k === 'ArrowDown' || k === 'KeyS') { at = (at + 1) % options.length; sfx.blip(); draw(); }
        else if (k === 'Escape' && cancel) { this.close(box); resolve(cancel); }
        else if (/^Digit[1-9]$/.test(k) && Number(k[5]) <= options.length) { at = Number(k[5]) - 1; pick(); }
        else if (['KeyE', 'Space', 'Enter'].includes(k)) pick();
      } };
      draw();
    });
  }
  // Hold E or Space until the bar fills. Doubts drift in and drain it until
  // they are pushed away with the arrow key on their side. Esc gives up.
  hold({ ms, title, doubts, onProgress, label = 'Me, trying to start' }) {
    return new Promise((resolve) => {
      const { box, y } = this.open(130); box.add(this.add.text(168, y - 28, label, { fontFamily: 'Pixelify Sans', fontStyle: '600', fontSize: 28, color: '#1c1230', backgroundColor: VOICES.me.color, padding: { x: 14, y: 6 } })); let v = 0; let beep = 0; let sent = 0; let doubt = null; let streak = 0;
      this.holding = true;
      this.todoBox?.setVisible(false); // doubts fly through that space
      const keys = this.holdKeys; const g = this.add.graphics();
      const hint = this.add.text(1100, y + 24, '', { fontFamily: FONT, fontSize: 28, color: '#a898c8' }).setOrigin(1, 0);
      box.add([this.add.text(180, y + 24, title, { fontFamily: FONT, fontSize: 32, color: '#f4ecff' }), hint, g]);

      const arrive = () => {
        const left = touch.on || sent % 2 === 0; const text = doubts[sent]; sent++; const arrows = !touch.on; const said = `My overthinking:\n${text}`; sfx.doubt();
        const t = this.add.text(left ? 60 : W - 60, 170 + (sent % 3) * 60, !arrows ? said : left ? `←  ${said.replace('\n', '\n   ')}` : `${said}  →`, {
          fontFamily: FONT, fontSize: 40, color: '#ffc4d4', backgroundColor: '#2a1238e6', padding: { x: 16, y: 10 }, stroke: '#1c1230', strokeThickness: 6,
        }).setOrigin(left ? 0 : 1, 0.5).setAlpha(0);
        this.tweens.add({ targets: t, alpha: 1, x: left ? 200 : W - 200, duration: 500, ease: 'Sine.out' });
        t.setInteractive({ useHandCursor: true }).on('pointerdown', push);
        doubt = { t, left, at: this.time.now }; box.add(t);
      };
      const push = () => {
        if (!doubt) return; const { t, left, at } = doubt; doubt = null; if (touch.on) navigator.vibrate?.(15);
        // Answering a doubt quickly wins back some ground, and the sound climbs with each one in a row.
        const quick = this.time.now - at < 1100; streak = quick ? streak + 1 : 0; sfx.push(streak); if (quick) { v = Math.min(0.97, v + 0.07); this.pop(W / 2, y - 60, streak > 1 ? `Quick! x${streak}` : 'Quick!'); }
        this.tweens.killTweensOf(t);
        this.tweens.add({ targets: t, x: left ? -500 : W + 500, alpha: 0, angle: left ? -14 : 14, duration: 280, ease: 'Quad.in' });
      };
      const end = (ok) => { this.holding = false; this.events.off('update', tick); this.todoBox?.setVisible(true); this.close(box); resolve(ok); };
      const tick = (_, dt) => {
        const down = keys.E.isDown || keys.SPACE.isDown || keys.ENTER.isDown;
        v = Phaser.Math.Clamp(v + (doubt ? -0.35 : down ? 1 : -0.8) * dt / ms, 0, 1);
        if (down && !doubt && (beep += dt) > 110) { beep = 0; sfx.charge(v); }
        if (!doubt && down && sent < doubts.length && v > (sent + 1) / (doubts.length + 1.5)) arrive();
        hint.setText(doubt ? either(`Press ${doubt.left ? '←' : '→'} to push the doubt away`, 'Tap the doubt to push it away') : either('Hold E or Enter   Esc to stop', 'Keep holding the button')).setColor(doubt ? '#ffc4d4' : '#a898c8');
        g.clear().fillStyle(0x3a2c60).fillRect(180, y + 76, 920, 24).fillStyle(doubt ? 0xd8608c : 0xe8a33d).fillRect(180, y + 76, Math.round(920 * v / 8) * 8, 24);
        onProgress?.(v); if (v >= 1) end(true);
      };
      this.active = { key: (k) => {
        if (k === 'Escape') end(false);
        else if (doubt && (doubt.left ? ['ArrowLeft', 'KeyA'] : ['ArrowRight', 'KeyD']).includes(k)) push();
      } };
      this.events.on('update', tick);
    });
  }
}
