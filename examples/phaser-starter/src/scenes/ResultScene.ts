import Phaser from 'phaser';
import { GameSize, GameStyle, SceneKey } from '../gameConfig';

/** 结算场景独立于玩法场景，重开时由 Scene Manager 重建关卡对象。 */
export class ResultScene extends Phaser.Scene {
  constructor() {
    super(SceneKey.Result);
  }

  create(): void {
    const centerX = GameSize.width / 2;
    const centerY = GameSize.height / 2;
    const { fontFamily } = GameStyle;

    this.add.text(centerX, centerY - 35, '信标已全部回收', {
      fontFamily,
      fontSize: '38px',
      color: '#edfaf7',
    }).setOrigin(0.5);

    const restart = () => this.scene.start(SceneKey.Play);
    const restartButton = this.add.text(centerX, centerY + 40, '重新开始 ↵', {
      fontFamily,
      fontSize: '20px',
      color: '#112629',
      backgroundColor: '#8ef4d5',
      padding: { x: 22, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const enter = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    enter.once(Phaser.Input.Keyboard.Events.DOWN, restart);
    restartButton.once(Phaser.Input.Events.POINTER_UP, restart);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      enter.off(Phaser.Input.Keyboard.Events.DOWN, restart);
    });
  }
}
