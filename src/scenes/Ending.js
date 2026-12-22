import { page, sky } from '../systems/fit.js';
import Phaser from 'phaser';
import * as rules from '../systems/rules.js';
import { ENDINGS, ENDING_HINTS } from '../content/story.js';
import { found, reach, ALL } from '../services/progress.js';
import { touch } from '../systems/touch.js';
import { music } from '../audio/music.js';
import { sfx } from '../audio/sfx.js';

// Morning. The dream's list becomes a real one, with a first small step for each task.
export default class Ending extends Phaser.Scene {
  constructor() { super('Ending'); }
  init({ run, line }) { this.run = run; this.linePromise = line; }
  create() {
    this.scene.get('Ui').clear(); music.play('ending'); this.cameras.main.fadeIn(1500, 255, 242, 216);
    const { tasks } = this.run; const id = rules.endingFor(tasks); const end = ENDINGS[id]; const isNew = reach(id); const seen = found(); const weight = rules.weightOf(tasks);
    const text = (x, y, t, size, color, more) => this.add.text(x, y, t, { fontFamily: 'VT323', fontSize: size, color, ...more });
    page(this); sky(this, 0xffc8a8, -160);
    const g = this.add.graphics(); // sunrise
    for (let i = 0; i < 12; i++) g.fillStyle(0xffb070, 0.05).fillCircle(280, 620, 90 + i * 42);
    g.fillStyle(0xfff0c8).fillCircle(280, 620, 74);
    for (let x = -480; x < 1760; x += 4) g.fillStyle(0x4a2c60).fillRect(x, Math.round((600 + Math.sin(x * 0.006) * 18) / 4) * 4, 4, 260);
    const hero = (x, stage, flip, tint) => { const s = this.add.sprite(x, 622, `hero-${stage}`, 'side0').setScale(5).setOrigin(0.5, 0.94).setFlipX(flip); if (tint) s.setTint(tint); return s; };
    hero(200, rules.stageFor(weight), false); hero(350, rules.tomorrowStage(weight), true, 0xb8dcff);

    this.add.particles(0, 0, 'dot', { x: { min: -400, max: 1680 }, y: -10, tint: [0xffd0dc, 0xfff0b0, 0xffffff], scale: { min: 1.5, max: 3 }, alpha: { start: 0.9, end: 0.2 }, speedY: { min: 30, max: 70 }, speedX: { min: -30, max: 10 }, lifespan: 12000, frequency: 260 });
    text(70, 50, end.title, 84, '#fff2d8', { fontFamily: 'Pixelify Sans', fontStyle: '600', stroke: '#1c1230', strokeThickness: 12 });
    text(74, 160, end.text, 32, '#fff2d8', { wordWrap: { width: 450 }, stroke: '#1c1230', strokeThickness: 5 });
    const quote = text(74, 290, '', 32, '#1c1230', { backgroundColor: '#c8e0ff', padding: { x: 16, y: 12 }, wordWrap: { width: 430 } }).setVisible(false);
    this.linePromise.then((l) => { if (this.scene.isActive()) quote.setText(`Tomorrow Me: ${l}`).setVisible(true); });

    g.fillStyle(0x120c26, 0.92).fillRect(590, 50, 630, 570).lineStyle(4, 0xb8a0e0).strokeRect(590, 50, 630, 570);
    text(622, 72, 'Your real list, for today', 38, '#ffd890', { fontFamily: 'Pixelify Sans', fontStyle: '600' });
    const left = tasks.filter((t) => t.status !== 'letgo'); const gone = tasks.filter((t) => t.status === 'letgo').map((t) => t.todo);
    // Finishing it in the dream was practice, so every box starts empty.
    // k shrinks the text until even a long list fits inside the panel.
    for (const k of [1, 0.88, 0.76, 0.66]) {
      let y = 132; const made = [];
      const row = (x, words, size, color, gap = 0) => { const t = text(x, y, words, Math.round(size * k), color, { wordWrap: { width: 1192 - x } }); made.push(t); y += t.height + gap * k; };
      for (const t of left) {
        row(622, `[ ] ${t.todo}`, 32, '#f4ecff', t.step ? 0 : 14);
        if (t.step) row(668, `First step: ${t.step}`, 25, '#a8f4d0', 14);
      }
      if (!left.length) row(622, 'Nothing. Go and have breakfast.', 32, '#f4ecff', 14);
      if (gone.length) row(622, `Let go: ${gone.join(', ')}`, 25, '#a898c8');
      if (y <= 606 || k === 0.66) break;
      made.forEach((t) => t.destroy());
    }

    // What is left to discover, with a nudge towards one of them.
    const next = ALL.find((e) => !seen.includes(e));
    text(640, touch.on ? 24 : 648, `${isNew ? 'New ending!   ' : ''}${seen.length} of ${ALL.length} endings found${next ? `   ${ENDING_HINTS[next]}` : '   You have seen them all.'}`, 30, '#a8f4d0', { stroke: '#1c1230', strokeThickness: 6 }).setOrigin(0.5);
    if (isNew) this.time.delayedCall(1300, () => sfx.found());

    const foot = (x, key, words) => text(x, touch.on ? 672 : 684, touch.on ? words : `${key}  ${words}`, touch.on ? 46 : 32, '#ffd890', { stroke: '#1c1230', strokeThickness: 6, padding: { x: 26, y: touch.on ? 14 : 2 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const list = left.map((t) => `[ ] ${t.todo}${t.step ? `\n    First step: ${t.step}` : ''}`).join('\n');
    if (left.length) {
      const copy = foot(360, 'C', 'Copy my list');
      const save = async () => { try { await navigator.clipboard.writeText(list); copy.setText('Copied'); } catch { copy.setText('Copying is blocked here'); } };
      copy.on('pointerup', save); this.input.keyboard.on('keydown-C', save);
    }
    const replay = foot(left.length ? 640 : 480, 'Enter', 'Play again');
    const tell = () => window.open('/feedback', '_blank', 'noopener');
    foot(left.length ? 920 : 800, 'F', 'Give feedback').on('pointerup', tell); this.input.keyboard.on('keydown-F', tell);
    const again = () => { sfx.blip(); this.scene.start('Title'); };
    this.time.delayedCall(1500, () => { replay.once('pointerup', again); for (const k of ['E', 'ENTER', 'SPACE']) this.input.keyboard.once(`keydown-${k}`, again); });
  }
}
