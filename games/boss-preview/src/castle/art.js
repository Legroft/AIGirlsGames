import { clamp, mix } from '../arena.js';
import { field, stageGround } from './choreography.js';
import interiorUrl from '../../assets/boss/inflatable-castle/interior.webp?url';
export { default as conceptUrl } from '../../assets/boss/inflatable-castle/concept.png?url';

const spriteUrls = import.meta.glob('../../assets/boss/inflatable-castle/sprites/*.png', {
  eager: true, import: 'default', query: '?url',
});

const sprite = Object.freeze({
  face: ['face-ready', 'face-worried', 'face-tired'],
  arm: 'arm', hand: 'hand', arch: 'arch', shell: 'shell', floor: 'floor',
  rail: ['rail-full', 'rail-flat'], tower: ['tower-full', 'tower-flat'], slide: ['slide-full', 'slide-flat'],
});

const ink = '#312238';
const tau = Math.PI * 2;
const shoulders = Object.freeze({ left: { x: 334, y: 396 }, right: { x: 955, y: 396 } });

function loadImage(url) {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => image);
}

/** 游戏直接加载导出的独立透明部件。 */
export async function loadCastleArt() {
  const sources = Object.entries(spriteUrls).map(([path, url]) => [path.split('/').at(-1).slice(0, -4), url]);
  const entries = await Promise.all([['background', interiorUrl], ...sources].map(async ([name, url]) => [name, await loadImage(url)]));
  const art = Object.fromEntries(entries);
  for (const name of Object.values(sprite).flat()) {
    if (!art[name]) throw new Error(`缺少 ${name}.png`);
  }
  return art;
}

function stamp(ctx, img, x, y, w, h, { ax = 0.5, ay = 0.5, angle = 0, opacity = 1, mirror = false } = {}) {
  if (opacity <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (mirror) ctx.scale(-1, 1);
  ctx.globalAlpha *= opacity;
  ctx.drawImage(img, -w * ax, -h * ay, w, h);
  ctx.restore();
}

function oval(ctx, x, y, radiusX, radiusY, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, tau);
  ctx.fillStyle = fill;
  ctx.fill();
}

function cubic(start, a, b, end, t) {
  const remaining = 1 - t;
  return remaining ** 3 * start + 3 * remaining ** 2 * t * a + 3 * remaining * t ** 2 * b + t ** 3 * end;
}

function rounded(ctx, x, y, w, h, radius, color) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

/** 袖筒按曲线分段变形，使贴图上的横纹始终贴着气管。 */
function sleeve(ctx, image, start, wrist, side, deflate) {
  const dx = wrist.x - start.x;
  const dy = wrist.y - start.y;
  const curl = side === 'left' ? -1 : 1;
  const a = { x: start.x + dx * 0.36 + curl * 36, y: start.y + 37 };
  const b = { x: wrist.x - dx * 0.29, y: wrist.y - dy * 0.3 + 19 };
  const position = (t) => ({
    x: cubic(start.x, a.x, b.x, wrist.x, t),
    y: cubic(start.y, a.y, b.y, wrist.y, t),
  });
  const length = Math.hypot(dx, dy);
  const steps = Math.max(10, Math.round(length / 18));
  for (let i = 0; i < steps; i += 1) {
    const head = position(i / steps);
    const tail = position((i + 1) / steps);
    const height = Math.hypot(tail.x - head.x, tail.y - head.y);
    const width = mix(72, 49, i / steps) * (1 - 0.33 * deflate);
    const sourceY = i / steps * image.height;
    const remaining = image.height - sourceY;
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(Math.atan2(tail.y - head.y, tail.x - head.x) - Math.PI / 2);
    ctx.drawImage(image, 0, sourceY, image.width, Math.min(image.height / steps + 5, remaining), -width / 2, -1, width, height + 3);
    ctx.restore();
  }
}

export class CastleRenderer {
  #canvas;
  #ctx;
  #art;
  #film;

  constructor(canvas, art, film) {
    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d', { alpha: false });
    this.#art = art;
    this.#film = film;
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }

  resize() {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(this.#canvas.clientWidth * scale);
    if (!width || this.#canvas.width === width) return;
    this.#canvas.width = width;
    this.#canvas.height = Math.round(width * field.height / field.width);
  }

  paint(battle) {
    const ctx = this.#ctx;
    const { frame, player } = battle;
    ctx.setTransform(this.#canvas.width / field.width, 0, 0, this.#canvas.height / field.height, 0, 0);
    ctx.drawImage(this.#art.background, 0, 0, field.width, field.height);
    ctx.save();
    ctx.translate(Math.sin(frame.idleTime * 96) * frame.shake * 0.45, frame.shake * 0.21);
    const sample = this.#film.sample(battle);
    const playingBody = this.#drawFilmBody(frame, sample);
    if (!playingBody) {
      this.#rearWall(frame);
      this.#fittings(frame);
    }
    this.#floor(frame);
    this.#drawTelegraphs(frame);
    if (!playingBody) this.#pose(frame, sample);
    this.#drawEffects(frame);
    this.#drawWeakPoint(frame);
    this.#drawPlayer(player, frame);
    ctx.restore();
  }

  #drawFilmBody(frame, sample) {
    if (!sample || sample.layered) return false;
    const ctx = this.#ctx;
    ctx.save();
    // H3 画面覆盖角色演出，脚下始终使用当前可碰撞地形。
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(field.width, 0);
    for (let x = field.width; x >= 0; x -= 16) {
      ctx.lineTo(x, stageGround(x, frame) + 1);
    }
    ctx.closePath();
    ctx.clip();
    const drawn = this.#film.drawBody(ctx, sample);
    ctx.restore();
    return drawn;
  }

  #rearWall(f) {
    const ctx = this.#ctx;
    const sag = f.phaseIndex * 9 + 48 * f.deflate;
    const breathe = Math.sin(f.idleTime * 2.7) * (3 - f.phaseIndex * 0.9);
    stamp(ctx, this.#art[sprite.shell], 627, 527 + sag * 0.32, 1106, 266 - sag + breathe, { ay: 1 });
    const archFoot = stageGround(157, f) + 6;
    const doorGlow = ctx.createLinearGradient(137, archFoot - 206, 198, archFoot);
    doorGlow.addColorStop(0, '#614452');
    doorGlow.addColorStop(1, f.doorOpen > 0.6 ? '#d4925c' : '#312139');
    rounded(ctx, 82, archFoot - 238, 161, 229, 59, doorGlow);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(100, archFoot - 234, 124, 234, [56, 56, 0, 0]);
    ctx.clip();
    const curtainLift = 142 * f.doorOpen;
    ctx.beginPath();
    ctx.moveTo(93, archFoot - 248);
    ctx.lineTo(230, archFoot - 248);
    ctx.lineTo(230, archFoot - 3 - curtainLift);
    ctx.quadraticCurveTo(159, archFoot + 13 - curtainLift * 0.23, 95, archFoot - 3);
    ctx.closePath();
    ctx.fillStyle = '#642c43';
    ctx.fill();
    ctx.strokeStyle = '#a95657';
    ctx.lineWidth = 3;
    for (let x = 105; x < 225; x += 18) {
      const lift = curtainLift * ((x - 105) / 120);
      ctx.beginPath();
      ctx.moveTo(x, archFoot - 228);
      ctx.quadraticCurveTo(x + lift * 0.18, archFoot - 112, x, archFoot - 7 - lift);
      ctx.stroke();
    }
    ctx.restore();
    stamp(ctx, this.#art[sprite.arch], 155, archFoot, 246, 254 - 24 * f.deflate, { ay: 1 });
  }

  #fittings(f) {
    const ctx = this.#ctx;
    const railBase = stageGround(265, f) - 5;
    const railBlend = f.railDamage;
    stamp(ctx, this.#art[sprite.rail[0]], 135, railBase, 240, 110 + f.railLift - railBlend * 64, { ax: 0, ay: 1, angle: f.railTilt, opacity: 1 - railBlend });
    stamp(ctx, this.#art[sprite.rail[1]], 129, railBase + 13, 253, 54, { ax: 0, ay: 1, opacity: railBlend });

    const towerBlend = f.towerDamage;
    const towerBase = stageGround(1113, f) + 8;
    stamp(ctx, this.#art[sprite.tower[0]], 1109, towerBase, 152, 374 * (1 - f.towerSag - 0.46 * towerBlend), { ay: 1, angle: -towerBlend * 0.83 - f.towerSag * 0.13, opacity: 1 - towerBlend });
    stamp(ctx, this.#art[sprite.tower[1]], 1088, towerBase + 5, 279, 111 - 22 * f.deflate, { ay: 1, opacity: towerBlend });

    const slideBase = stageGround(1004, f) + 5;
    stamp(ctx, this.#art[sprite.slide[0]], 1128 - 21 * f.slideSnap, slideBase, 305 + 202 * f.slideSnap, 219 + 107 * f.slideLift - 65 * f.slideSnap - towerBlend * 46, { ax: 1, ay: 1, angle: 0.23 * (f.slideLift - f.slideSnap), opacity: 1 - towerBlend });
    stamp(ctx, this.#art[sprite.slide[1]], 1149, field.floor + 4, 327, 103 - f.slideSnap * 48, { ax: 1, ay: 1, opacity: towerBlend });
  }

  #floor(f) {
    const ctx = this.#ctx;
    const floor = this.#art[sprite.floor];
    const start = 75;
    const end = 1205;
    const segments = 73;
    const span = (end - start) / segments;
    for (let segment = 0; segment < segments; segment += 1) {
      const x = start + segment * span;
      const sx = floor.width * segment / segments;
      const sourceWidth = Math.min(floor.width / segments + 1, floor.width - sx);
      const sampleWidth = Math.min(span + 1, end - x);
      const top = stageGround(x, f) - 5;
      const nextTop = stageGround(x + sampleWidth, f) - 5;
      // 贴图分片沿同一条地面曲线倾斜，塌陷后的坡面不会画成台阶。
      ctx.save();
      ctx.transform(1, (nextTop - top) / sampleWidth, 0, 1, x, top);
      ctx.drawImage(floor, sx, 0, sourceWidth, floor.height, 0, 0, sampleWidth, 94 - 35 * f.deflate);
      ctx.restore();
    }
  }

  #pose(f, sample) {
    const ctx = this.#ctx;
    const breathe = Math.sin(f.idleTime * 2.7) * (4.8 - f.phaseIndex * 1.5);
    const sag = 9 * f.phaseIndex + 31 * f.deflate;
    const faceHeight = 235 - 31 * (f.phaseIndex === 2) - 72 * f.deflate;
    const faceIndex = f.phaseIndex === 0 && f.railDamage >= 0.42 ? 1 : f.phaseIndex;
    stamp(ctx, this.#art[sprite.face[faceIndex]], 635, 398 + sag + f.faceLift + breathe, 245 + 8 * f.deflate, faceHeight - breathe * 0.4, { angle: f.faceLean + 0.15 * f.deflate });
    this.#film.drawFace(ctx, sample);
    for (const side of ['left', 'right']) {
      const shoulder = { ...shoulders[side], y: shoulders[side].y + sag * 0.43 };
      const grip = f[side];
      const wrist = { x: grip.x - Math.sin(grip.angle) * 24, y: grip.y + Math.cos(grip.angle) * 33 };
      sleeve(ctx, this.#art[sprite.arm], shoulder, wrist, side, f.deflate);
      const size = 122 - 26 * f.deflate;
      const reach = clamp((grip.y - 428) / 130, 0, 1);
      const mirrored = side === 'right';
      const drawn = this.#film.drawHand(ctx, sample, grip, size / 122, mirrored, reach);
      if (!drawn) stamp(ctx, this.#art[sprite.hand], grip.x, grip.y, size, size * (1 - 0.17 * f.deflate), { angle: grip.angle, mirror: mirrored });
    }
  }

  #drawTelegraphs(f) {
    const ctx = this.#ctx;
    for (const { x0, x1, force } of f.tells) {
      const alpha = clamp(0.35 + force * 0.52, 0, 1);
      ctx.strokeStyle = `rgba(255, 224, 142, ${alpha})`;
      ctx.setLineDash([15, 8]);
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = x0; x < x1 + 16; x += 16) {
        const px = Math.min(x, x1);
        ctx.lineTo(px, stageGround(px, f) + 1);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  #drawEffects(f) {
    const ctx = this.#ctx;
    for (const wave of f.waves) {
      const top = stageGround(wave.x, f);
      const base = top + wave.height;
      ctx.strokeStyle = `rgba(255, 224, 154, ${Math.min(wave.height / 45, 0.84)})`;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(wave.x - wave.width, base);
      ctx.quadraticCurveTo(wave.x, top - wave.height, wave.x + wave.width, base);
      ctx.stroke();
    }
    if (f.impact) {
      const { x, progress, strength } = f.impact;
      const y = stageGround(x, f) - 10;
      for (let i = 0; i < 10; i += 1) {
        const angle = Math.PI + (i + 0.5) * Math.PI / 10;
        const radius = progress * strength * (6 + (i % 3) * 3);
        oval(ctx, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 4.5 - progress * 3, 3, `rgba(255, 211, 130, ${1 - progress})`);
      }
    }
    if (f.hiss) {
      const { x, y, progress } = f.hiss;
      ctx.strokeStyle = `rgba(220, 241, 226, ${(1 - progress) * 0.75})`;
      ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 30 + 56 * progress, y - 23 + 14 * i, x + 52 + 68 * progress, y - 49 + 27 * i);
        ctx.stroke();
      }
    }
  }

  #drawWeakPoint(f) {
    if (!f.vulnerable) return;
    const ctx = this.#ctx;
    const { weakX } = f;
    const y = stageGround(weakX, f) - 11;
    const pulse = 0.5 + 0.5 * Math.sin(f.idleTime * 11);
    oval(ctx, weakX, y, 49 + pulse * 6, 16, `rgba(255, 209, 129, ${0.13 + 0.12 * pulse})`);
    ctx.strokeStyle = '#ffd482';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(weakX - 39, y);
    ctx.lineTo(weakX + 39, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffe4ad';
    ctx.beginPath();
    ctx.moveTo(weakX - 7, y - 28);
    ctx.lineTo(weakX + 7, y - 28);
    ctx.lineTo(weakX, y - 19);
    ctx.fill();
  }

  #drawPlayer(p, f) {
    const ctx = this.#ctx;
    const w = field.playerWidth;
    const h = field.playerHeight;
    const x = p.x - w / 2;
    const y = p.y - h;
    oval(ctx, p.x, stageGround(p.x, f) + 3, 29, 8, p.grounded ? '#2d1b33a8' : '#2d1b334f');
    const fill = ctx.createLinearGradient(x, y, x + w, y + h);
    const blink = p.hurt > 0 && Math.floor(p.hurt * 22) % 2 === 0;
    fill.addColorStop(0, blink ? '#fff4ed' : '#fff4c4');
    fill.addColorStop(1, blink ? '#f38b8d' : '#e4aa63');
    rounded(ctx, x, y, w, h, w / 2, fill);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    oval(ctx, p.x + p.facing * 8, y + 23, 3.1, 5.5, ink);
    oval(ctx, p.x - p.facing * 2, y + 23, 2.2, 4.5, ink);
    if (p.swing > 0) {
      const swing = 1 - p.swing / 0.2;
      ctx.save();
      ctx.translate(p.x, y + 34);
      ctx.scale(p.facing, 1);
      ctx.strokeStyle = `rgba(254, 240, 179, ${1 - swing})`;
      ctx.lineWidth = 9 - 6 * swing;
      ctx.beginPath();
      ctx.ellipse(34, 0, 54 + 47 * swing, 25 + 13 * swing, -0.14, -1.02, 1.16);
      ctx.stroke();
      ctx.restore();
    }
  }
}
