import Phaser from 'phaser';
import { buildHero } from '../art/character.js';
import { HIM, HER, safeLook } from '../art/looks.js';
import { pick, goWide } from '../systems/touch.js';
import { askOwnLook } from '../services/makeown.js';
import { sfx } from '../audio/sfx.js';

const KEY = 'whatif.look';
export function savedLook() { try { const v = JSON.parse(localStorage.getItem(KEY)); return v ? safeLook(v) : null; } catch { return null; } }

// Pick a character before the story starts. `run` is passed straight on to the bedroom.
export default class Choose extends Phaser.Scene {
  constructor() { super('Choose'); }
  init(run) { this.run = run; }
  create() {
    this.cameras.main.fadeIn(600, 11, 10, 24); this.locked = false; this.at = 0;
    this.own = savedLook();
    this.add.image(-60, -90, 'sky').setOrigin(0).setDisplaySize(1600, 900).setTint(0xa8a0c8);
    this.heading = this.text(640, 78, 'Who is dreaming?', 60, '#fff2d8', 'Pixelify Sans');
    this.foot = this.text(640, 672, '', 32, '#ffd890');
    buildHero(this, 'him', HIM); buildHero(this, 'her', HER); buildHero(this, 'own', this.own || HIM);

    this.cards = ['Him', 'Her', 'Make my own'].map((name, i) => {
      const x = 290 + i * 350; const frame = this.add.graphics();
      const who = this.add.sprite(x, 460, `${['him', 'her', 'own'][i]}-0`, 'down0').setScale(8).setOrigin(0.5, 0.94);
      if (i === 2 && !this.own) who.setTintFill(0x4a3878);
      const mark = i === 2 && !this.own ? this.text(x, 330, '?', 90, '#ffd890', 'Pixelify Sans') : null;
      const label = this.text(x, 540, name, 40, '#f4ecff');
      this.add.zone(x, 370, 300, 420).setInteractive({ useHandCursor: true })
        .on('pointerover', () => { if (!this.locked && !this.family) { this.at = i; this.draw(); } })
        .on('pointerup', () => { if (!this.locked && !this.family) { this.at = i; this.draw(); this.pick(); } });
      return { x, frame, who, mark, label, key: ['him', 'her', 'own'][i] };
    });
    this.input.keyboard.on('keydown', (e) => {
      if (this.locked || e.repeat) return;
      if (this.family) { this.familyKey(e.code); return; }
      if (['ArrowLeft', 'KeyA'].includes(e.code)) this.move(-1); else if (['ArrowRight', 'KeyD'].includes(e.code)) this.move(1);
      else if (['Enter', 'Space', 'KeyE'].includes(e.code)) this.pick();
      else if (e.code === 'Escape') { this.locked = true; this.scene.start('Title'); }
    });
    this.family = null; this.draw();
  }
  text(x, y, t, size, color, font = 'VT323') {
    return this.add.text(x, y, t, { fontFamily: font, fontStyle: font === 'VT323' ? '' : '600', fontSize: size, color, stroke: '#1c1230', strokeThickness: 8 }).setOrigin(0.5);
  }
  move(by) { this.at = (this.at + by + 3) % 3; sfx.blip(); this.draw(); }
  draw() {
    this.foot.setText(pick('Left and right to choose   Enter to pick   Esc to go back', 'Tap the one you want to be'));
    this.cards.forEach((c, i) => {
      const on = i === this.at;
      c.frame.clear().fillStyle(0x120c26, on ? 0.9 : 0.55).fillRect(c.x - 150, 160, 300, 420).lineStyle(5, on ? 0xffd890 : 0x4a3878).strokeRect(c.x - 150, 160, 300, 420);
      c.label.setColor(on ? '#ffd890' : '#c8b8e8');
      if (on) c.who.play(`${c.key}-0-down`, true); else c.who.stop().setFrame('down0');
    });
  }
  async pick() {
    sfx.blip();
    if (this.at < 2) return this.begin(this.at ? HER : HIM);
    if (this.own) return this.meet();
    return this.create_();
  }
  // Ask for a description or a photo, then show the result.
  async create_() {
    this.locked = true; const look = await askOwnLook(); this.time.delayedCall(200, () => { this.locked = false; });
    if (!look) { if (this.family) this.closeFamily(); return; }
    this.own = look; try { localStorage.setItem(KEY, JSON.stringify(look)); } catch { /* private mode */ }
    buildHero(this, 'own', look); this.cards[2].who.clearTint(); this.cards[2].mark?.destroy(); this.cards[2].mark = null;
    sfx.young(); this.meet();
  }
  // The new character at all five ages: now, and later.
  meet() {
    this.family?.destroy(); const box = this.add.container(0, 0).setDepth(10); this.family = box;
    box.add(this.add.rectangle(640, 360, 1280, 720, 0x120c26));
    box.add(this.text(640, 110, 'This is you', 60, '#fff2d8', 'Pixelify Sans')); box.add(this.text(640, 172, 'and this is who carries whatever you leave for tomorrow', 34, '#c8b8e8'));
    [0, 1, 2, 3, 4].forEach((s) => box.add(this.add.sprite(290 + s * 175, 480, `own-${s}`).setScale(s ? 6 : 8).setOrigin(0.5, 0.94).play(`own-${s}-${s ? 'side' : 'down'}`)));
    [[pick('Enter  Begin', 'Begin'), 'KeyE'], [pick('R  Change', 'Change'), 'KeyR'], [pick('Esc  Back', 'Back'), 'Escape']].forEach(([label, code], i) => {
      box.add(this.text(390 + i * 250, 590, label, pick(40, 52), '#ffd890').setPadding(30, pick(0, 14)).setInteractive({ useHandCursor: true }).on('pointerup', () => { if (!this.locked) this.familyKey(code); }));
    });
  }
  closeFamily() { this.family.destroy(); this.family = null; this.draw(); }
  familyKey(code) {
    if (['Enter', 'Space', 'KeyE'].includes(code)) this.begin(this.own);
    else if (code === 'KeyR') this.create_(); else if (code === 'Escape') this.closeFamily();
  }
  begin(look) {
    this.locked = true; sfx.relief(); buildHero(this, 'hero', look); goWide();
    this.cameras.main.fadeOut(600, 11, 10, 24);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Intro', this.run));
  }
}
