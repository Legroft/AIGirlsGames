import Phaser from 'phaser';
import { GameSize, GameStyle } from './gameConfig';
import { PlayScene } from './scenes/PlayScene';
import { ResultScene } from './scenes/ResultScene';
import './style.css';

new Phaser.Game({
  type: Phaser.AUTO,
  scale: {
    parent: 'game',
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    ...GameSize,
  },
  backgroundColor: GameStyle.background,
  physics: { default: 'arcade' },
  scene: [PlayScene, ResultScene],
});
