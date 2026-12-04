import { loadImage } from './boss.js';
import { clamp, field, layout } from './arena.js';
import { effectLayer, touches } from './attack-stage.js';
import { AttackEffects } from './effects.js';
import backdropUrl from '../assets/scenes/star-paradise.webp?url';

const motion = Object.freeze({ speed: 295, jump: 598, gravity: 1550, hitLock: 0.75, push: 190 });
const action = Object.freeze({ left: 'left', right: 'right', jump: 'jump' });
const keys = new Map([
  ['KeyA', action.left], ['ArrowLeft', action.left],
  ['KeyD', action.right], ['ArrowRight', action.right],
  ['Space', action.jump], ['KeyW', action.jump], ['ArrowUp', action.jump],
]);

/** 固定逻辑分辨率，胶囊的坐标和两类输入相互独立。 */
export class Scene {
  #canvas;
  #context;
  #boss;
  #combat;
  #effects = new AttackEffects();
  #background;
  #pressed = new Set();
  #touch = new Map();
  #x = layout.spawnX;
  #y = layout.ground;
  #vy = 0;
  #push = 0;
  #hurtTime = 0;
  #hits = 0;

  constructor(canvas, buttons, boss, combat, onArtError) {
    this.#canvas = canvas;
    this.#context = canvas.getContext('2d', { alpha: false });
    this.#boss = boss;
    this.#combat = combat;
    this.#bindInputs(buttons);
    new ResizeObserver(() => this.#resize()).observe(canvas);
    this.#resize();
    loadImage(backdropUrl).then((image) => {
      this.#background = image;
    }).catch(onArtError);
  }

  get playerX() { return this.#x; }
  get hits() { return this.#hits; }

  reset() {
    this.#pressed.clear();
    this.#touch.clear();
    this.#x = layout.spawnX;
    this.#y = layout.ground;
    this.#vy = 0;
    this.#push = 0;
    this.#hurtTime = 0;
    this.#hits = 0;
  }

  step(seconds) {
    const direction = Number(this.#active(action.right)) - Number(this.#active(action.left));
    this.#hurtTime = Math.max(0, this.#hurtTime - seconds);
    this.#moveX((direction * motion.speed + this.#push) * seconds);
    this.#push *= Math.max(0, 1 - seconds * 7);
    if (this.#y < layout.ground || this.#vy < 0) {
      const previousY = this.#y;
      this.#vy += motion.gravity * seconds;
      this.#y += this.#vy * seconds;
      // 弹窗的上沿也是实体，避免胶囊从梯形道具中穿落。
      for (const wall of this.#combat.frame.walls) {
        const top = wall.y - wall.h / 2;
        if (previousY <= top && this.#y >= top && Math.abs(this.#x - wall.x) * 2 < wall.w + layout.capsuleWidth) {
          this.#y = top;
          this.#vy = 0;
          break;
        }
      }
      if (this.#y >= layout.ground) {
        this.#y = layout.ground;
        this.#vy = 0;
      }
    }

    if (!this.#boss.live || this.#boss.loadingPerformance(this.#combat.active?.id)) return;
    const previousWalls = this.#combat.frame.walls;
    this.#combat.step(seconds * this.#boss.speed, this.#boss.phase, this.#x);
    this.#carryOnRisingPlatforms(previousWalls);
    this.#checkHit();
  }

  render() {
    const ctx = this.#context;
    if (this.#background) {
      ctx.drawImage(this.#background, 0, 0, layout.width, layout.height);
    } else {
      ctx.fillStyle = '#2a2137';
      ctx.fillRect(0, 0, layout.width, layout.height);
      ctx.fillStyle = '#3d2a42';
      ctx.fillRect(0, layout.ground - 52, layout.width, 149);
    }

    this.#shadow(layout.bossX, 119, 20, 0.42);
    this.#shadow(this.#x, 31, 9, this.#y === layout.ground ? 0.53 : 0.26);
    // 先铺舞台笔划，再让柜体挡住从显像管发出的笔锋。持有的道具最后贴到手上。
    this.#effects.draw(ctx, this.#combat.frame.effects, effectLayer.guide);
    this.#effects.draw(ctx, this.#combat.frame.effects, effectLayer.behind);
    this.#boss.draw(ctx, layout.bossX, layout.ground, layout.bossSize, this.#combat.frame);
    this.#effects.draw(ctx, this.#combat.frame.effects, effectLayer.front);
    this.#drawCapsule();
  }

  #moveX(amount) {
    if (!amount) return;
    const body = this.#capsule();
    const direction = Math.sign(amount);
    let next = clamp(this.#x + amount, field.left, field.right);
    for (const wall of this.#combat.frame.walls) {
      if (Math.abs(body.y - wall.y) * 2 >= body.h + wall.h) continue;
      const edge = wall.x - direction * (wall.w + body.w) / 2;
      if ((this.#x - edge) * direction <= 0 && (next - edge) * direction > 0) {
        next = edge;
      }
    }
    this.#x = next;
  }

  #capsule() {
    return { x: this.#x, y: this.#y - layout.capsuleHeight / 2, w: layout.capsuleWidth, h: layout.capsuleHeight };
  }

  #carryOnRisingPlatforms(previousWalls) {
    if (this.#vy < 0) return;
    for (const wall of this.#combat.frame.walls) {
      if (Math.abs(this.#x - wall.x) > wall.w / 2) continue;
      const top = wall.y - wall.h / 2;
      const previous = previousWalls.find((entry) => entry.x === wall.x);
      const previousTop = previous ? previous.y - previous.h / 2 : layout.ground;
      // 包括升到顶的最后一帧。脚底跟着抬升，胶囊不会在台阶停住时穿下去。
      if (this.#y > top && this.#y <= previousTop + 0.02) {
        this.#y = top;
        this.#vy = 0;
      }
    }
  }

  #checkHit() {
    if (this.#hurtTime) return;
    const body = this.#capsule();
    const hit = this.#combat.frame.hazards.find((hazard) => touches(body, hazard));
    if (!hit) return;
    this.#hits += 1;
    this.#hurtTime = motion.hitLock;
    this.#push = (body.x > hit.x ? 1 : -1) * motion.push;
    if (this.#grounded()) this.#vy = -185;
  }

  #resize() {
    const width = Math.round(this.#canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
    const height = Math.round(width * layout.height / layout.width);
    if (!width || (this.#canvas.width === width && this.#canvas.height === height)) return;
    this.#canvas.width = width;
    this.#canvas.height = height;
    this.#context.setTransform(width / layout.width, 0, 0, height / layout.height, 0, 0);
  }

  #drawCapsule() {
    const ctx = this.#context;
    const { capsuleWidth: width, capsuleHeight: height } = layout;
    const x = this.#x - width / 2;
    const y = this.#y - height;
    const fill = ctx.createLinearGradient(x, y, x + width, y + height);
    const flash = this.#hurtTime > 0 && Math.floor(this.#hurtTime * 18) % 2 === 0;
    fill.addColorStop(0, flash ? '#f9e0bd' : '#ffedbd');
    fill.addColorStop(1, flash ? '#d88b74' : '#ebaf72');
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#312039';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, width / 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fff5d6';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 23);
    ctx.quadraticCurveTo(x + 10, y + 14, x + 17, y + 11);
    ctx.stroke();
  }

  #shadow(x, rx, ry, opacity) {
    const ctx = this.#context;
    ctx.fillStyle = `rgba(21, 15, 31, ${opacity})`;
    ctx.beginPath();
    ctx.ellipse(x, layout.ground + 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  #active(value) {
    for (const code of this.#pressed) if (keys.get(code) === value) return true;
    for (const input of this.#touch.values()) if (input === value) return true;
    return false;
  }

  #jump() {
    if (this.#grounded()) this.#vy = -motion.jump;
  }

  #grounded() {
    if (this.#vy) return false;
    if (this.#y === layout.ground) return true;
    return this.#combat.frame.walls.some((wall) =>
      this.#y === wall.y - wall.h / 2 && Math.abs(this.#x - wall.x) * 2 < wall.w + layout.capsuleWidth);
  }

  #bindInputs(buttons) {
    this.#canvas.addEventListener('pointerdown', () => this.#canvas.focus({ preventScroll: true }));

    window.addEventListener('keydown', (event) => {
      const input = keys.get(event.code);
      if (!input || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest?.('input, select, textarea, [contenteditable]')) return;
      if (event.code === 'Space' && event.target.closest?.('button, a')) return;

      event.preventDefault();
      this.#pressed.add(event.code);
      if (input === action.jump && !event.repeat) this.#jump();
    });
    window.addEventListener('keyup', (event) => this.#pressed.delete(event.code));
    window.addEventListener('blur', () => {
      this.#pressed.clear();
      this.#touch.clear();
    });

    for (const button of buttons) {
      const input = button.dataset.move;
      button.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        button.setPointerCapture(event.pointerId);
        this.#touch.set(event.pointerId, input);
        if (input === action.jump) this.#jump();
      });
      button.addEventListener('lostpointercapture', (event) => this.#touch.delete(event.pointerId));
      button.addEventListener('click', (event) => {
        if (event.detail !== 0) return;
        if (input === action.jump) {
          this.#jump();
        } else {
          const direction = input === action.left ? -1 : 1;
          this.#moveX(direction * 42);
        }
      });
    }
  }
}
