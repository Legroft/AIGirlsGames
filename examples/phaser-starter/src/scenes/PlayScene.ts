import Phaser from 'phaser';
import { GameSize, GameStyle, SceneKey } from '../gameConfig';

const PlayerSpeed = 240;
const PlayerTexture = 'player';
const BeaconPositions = [
  { x: 110, y: 160 },
  { x: 690, y: 160 },
  { x: 690, y: 400 },
] as const;
const WallLayouts = [
  { x: 300, y: 181, width: 24, height: 185 },
  { x: 480, y: 317, width: 24, height: 185 },
] as const;

/** 用 Arcade Physics 演示移动、墙体碰撞和信标拾取。 */
export class PlayScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private arrows!: Phaser.Types.Input.Keyboard.CursorKeys;
  private movementKeys!: Record<'up' | 'left' | 'down' | 'right', Phaser.Input.Keyboard.Key>;

  constructor() {
    super(SceneKey.Play);
  }

  create(): void {
    const { width, height } = GameSize;
    this.add.grid(width / 2, height / 2, width, height, 32, 32, 0x112629, 0, 0x315154, 0.38);

    const walls = this.physics.add.staticGroup();
    for (const wall of WallLayouts) {
      const shape = this.add.rectangle(wall.x, wall.y, wall.width, wall.height, 0x34545a);
      walls.add(shape.setStrokeStyle(2, 0x507478));
    }

    this.createPlayerTexture();
    this.player = this.physics.add.sprite(110, 400, PlayerTexture).setCollideWorldBounds(true);
    this.physics.add.collider(this.player, walls);

    const keyboard = this.input.keyboard!;
    const { W, A, S, D } = Phaser.Input.Keyboard.KeyCodes;
    this.arrows = keyboard.createCursorKeys();
    this.movementKeys = {
      up: keyboard.addKey(W),
      left: keyboard.addKey(A),
      down: keyboard.addKey(S),
      right: keyboard.addKey(D),
    };

    const beacons = this.physics.add.staticGroup();
    for (const position of BeaconPositions) {
      const beacon = this.add.circle(position.x, position.y, 10, 0xffcb72);
      beacons.add(beacon.setStrokeStyle(2, 0xffe9ae));

      // 对轮廓做循环补间，让可见反馈与拾取碰撞体分开。
      const pulse = this.add.circle(position.x, position.y, 15).setStrokeStyle(2, 0xffcb72);
      const tween = this.tweens.add({ targets: pulse, scale: 1.7, alpha: 0, duration: 900, repeat: -1 });
      beacon.once(Phaser.GameObjects.Events.DESTROY, () => {
        tween.remove();
        pulse.destroy();
      });
    }

    const score = this.add.text(width - 24, 16, '', {
      fontFamily: GameStyle.fontFamily,
      fontSize: '18px',
      color: '#ccdedb',
      backgroundColor: GameStyle.background,
      padding: { x: 6, y: 3 },
    }).setOrigin(1, 0).setDepth(1);

    const updateScore = () => {
      const remaining = beacons.getLength();
      score.setText(`信标 ${BeaconPositions.length - remaining} / ${BeaconPositions.length}`);
      if (remaining === 0) {
        this.scene.start(SceneKey.Result);
      }
    };

    updateScore();
    this.physics.add.overlap(this.player, beacons, (_player, beacon) => {
      beacon.destroy();
      updateScore();
    });
  }

  update(): void {
    const { up, left, down, right } = this.movementKeys;
    const horizontal = Number(this.arrows.right.isDown || right.isDown) - Number(this.arrows.left.isDown || left.isDown);
    const vertical = Number(this.arrows.down.isDown || down.isDown) - Number(this.arrows.up.isDown || up.isDown);
    // 归一化避免斜向移动比水平或垂直方向快。
    const speed = PlayerSpeed / Math.max(1, Math.hypot(horizontal, vertical));
    this.player.setVelocity(horizontal * speed, vertical * speed);
  }

  private createPlayerTexture(): void {
    // 纹理由游戏全局持有，重开时直接复用。
    if (this.textures.exists(PlayerTexture)) {
      return;
    }

    const graphics = this.make.graphics(undefined, false);
    graphics.fillStyle(0x8ef4d5).fillRoundedRect(0, 0, 32, 32, 8);
    graphics.fillStyle(0x193638).fillCircle(16, 16, 6);
    graphics.generateTexture(PlayerTexture, 32, 32);
    graphics.destroy();
  }
}
