import Phaser from 'phaser';
import { savedLook } from './Choose.js';
import { buildHero } from '../art/character.js';
import { buildProps } from '../art/props.js';
import { buildBedroom } from '../art/bedroom.js';
import { buildSky } from '../art/dream.js';

export default class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    buildHero(this, 'hero', savedLook() || undefined); buildProps(this); buildBedroom(this); buildSky(this);
    this.scene.launch('Ui');
    this.scene.start('Title');
  }
}
