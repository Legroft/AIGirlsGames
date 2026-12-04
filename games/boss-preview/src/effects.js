import { loadImage } from './boss.js';
import { layout } from './arena.js';
import { effect, effectLayer, prop, rayStyle, spriteAnchor, tints } from './attack-stage.js';
import { chalkStroke, paintBand, paperNoise, paperStar, tracePaintBand } from './paint.js';
import cels from '../assets/boss/little-star-sister/sprites/effects/cels/manifest.json';

const sheet = import.meta.glob([
  '/assets/boss/little-star-sister/sprites/props/*.png',
  '/assets/boss/little-star-sister/sprites/attack-parts/*.png',
  '/assets/boss/little-star-sister/sprites/effects/*.png',
  '/assets/boss/little-star-sister/sprites/effects/cels/*.webp',
  '!/assets/boss/little-star-sister/sprites/props/gift-open.png',
  '!/assets/boss/little-star-sister/sprites/props/microphone.png',
  '!/assets/boss/little-star-sister/sprites/props/mini-crt.png',
  '!/assets/boss/little-star-sister/sprites/props/rainbow-beam.png',
  '!/assets/boss/little-star-sister/sprites/props/sound-burst.png',
  '!/assets/boss/little-star-sister/sprites/props/star-projectile.png',
], { eager: true, query: '?url', import: 'default' });
const sprites = Object.fromEntries(Object.entries(sheet)
  .map(([path, url]) => [path.split('/').at(-1).replace(/\.(png|webp)$/, ''), url]));

const paper = Object.freeze({
  dust: 'dust-puff', impact: 'ink-impact', star: prop.star,
  coral: 'paper-coral', blue: 'paper-blue', brush: 'dry-streak',
});
const rainbow = [tints.rose, tints.gold, tints.teal, tints.purple];
const scraps = [paper.coral, paper.star, paper.blue, paper.brush, paper.star];
const strip = Object.freeze({ dust: 'dust', impact: 'impact', brush: 'brush', paper: 'paper' });

function stamp(ctx, image, x, y, size, angle = 0) {
  if (!image) return false;
  const height = size * image.naturalHeight / image.naturalWidth;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(image, -size / 2, -height / 2, size, height);
  ctx.restore();
  return true;
}

/** 使用图集固定的接触点和原画比例。每帧独立重画轮廓，世界坐标不随裁切范围变化。 */
function drawCel(ctx, art, id, age, x, y, size, tilt = 0) {
  const image = art.get(id);
  if (!image) return false;
  const { frames, columns, cell, pivot } = cels[id];
  const i = Math.min(Math.floor(Math.max(0, age) * frames), frames - 1);
  const scale = size / cell;
  ctx.save();
  ctx.translate(x, y);
  if (tilt) ctx.rotate(tilt);
  ctx.drawImage(image, (i % columns) * cell, Math.floor(i / columns) * cell, cell, cell,
    -pivot[0] * scale, -pivot[1] * scale, size, size);
  ctx.restore();
  return true;
}

function drawLine(ctx, item) {
  const color = item.color ?? tints.gold;
  const width = item.width ?? (item.solid ? 6 : 2.5);
  if (item.solid) {
    chalkStroke(ctx, item.x, item.y, item.toX, item.toY, { color: tints.ink, width: width + 3, seed: 3 });
  }
  chalkStroke(ctx, item.x, item.y, item.toX, item.toY, { color, width, broken: !item.solid, seed: 3 });
}

function drawRing(ctx, item) {
  const color = item.color ?? tints.gold;
  const widths = item.double ? [1, 0.75] : [1];
  ctx.lineWidth = item.floor ? 2.7 : 3.2;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (const [index, ratio] of widths.entries()) {
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) {
      const angle = i * Math.PI / 14;
      const ripple = paperNoise(i % 28, 2 + index) * 1.9;
      const x = item.x + Math.cos(angle) * (item.radius * ratio + ripple);
      const y = item.y + Math.sin(angle) * ((item.floor ? 9 : item.radius) * ratio + ripple * 0.8);
      if (i % 7 === 0 || (i + index * 3) % 11 === 8) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawRay(ctx, item, art) {
  const dx = item.toX - item.x;
  const dy = item.toY - item.y;
  const length = Math.hypot(dx, dy);
  const color = item.color ?? tints.rose;
  // 射线扫到舞台地板时，色带和笔锋都收在接触面上。
  if (item.style === rayStyle.rainbow && item.toY >= layout.ground - item.width / 2) {
    ctx.beginPath();
    ctx.rect(0, 0, layout.width, layout.ground + 2);
    ctx.clip();
  }
  ctx.translate(item.x, item.y);
  ctx.rotate(Math.atan2(dy, dx));

  paintBand(ctx, length, 0, item.width + 6, tints.ink, 7);
  if (item.style === rayStyle.rainbow) {
    const channel = (item.width - 2) / rainbow.length;
    rainbow.forEach((tint, i) => paintBand(ctx, length, (i - 1.5) * channel, channel + 1.15, tint, i + 8));
  } else if (item.style === rayStyle.tether) {
    paintBand(ctx, length, 0, item.width - 3, color, 7);
    chalkStroke(ctx, 1, item.width * 0.27, length - 1, item.width * 0.27,
      { color: tints.ivory, width: 2, broken: true, seed: 10 });
  } else {
    paintBand(ctx, length, 0, item.width - 2, color, 4);
    chalkStroke(ctx, 3, -4, length - 3, -1, { color: tints.ivory, width: 4.4, broken: true, seed: 11 });
    chalkStroke(ctx, 5, 3, length - 5, 4.5, { color: tints.ivory + '9c', width: 2.5, broken: true, seed: 28 });
  }

  const outer = ctx.globalAlpha;
  // 把真实的干笔贴图裁在连续色带内，用略错开的长度和角度刷出颜料纹。
  ctx.save();
  tracePaintBand(ctx, length, 0, item.width - 4, 4);
  ctx.clip();
  const brush = art.get(paper.brush);
  if (brush) {
    const stride = 72;
    ctx.globalCompositeOperation = 'multiply';
    for (let i = 0; i * stride < length + stride; i++) {
      ctx.globalAlpha = outer * (0.24 + paperNoise(i, 7) * 0.12);
      stamp(ctx, brush, i * stride + paperNoise(i, 4) * 22, paperNoise(i, 12) * item.width * 0.29,
        74 + paperNoise(i, 11) * 23, paperNoise(i, 17) * 0.23);
    }
  }
  ctx.restore();

  // 露在颜料上的铅笔纤维有不同长短和角度，避免规则的电流纹。
  ctx.globalAlpha = outer * 0.48;
  for (let i = 0; i * 19 + 12 < length; i++) {
    const x = 12 + i * 19 + paperNoise(i, 4) * 4;
    const y = paperNoise(i, 6) * item.width * 0.32;
    chalkStroke(ctx, x, y, Math.min(length - 1, x + 10 + paperNoise(i, 5) * 5), y - 3.5,
      { color: i % 3 ? tints.ivory : tints.ink, width: i % 4 ? 1.25 : 1.7 });
  }
  ctx.globalAlpha = outer * 0.68;
  for (let x = (item.wave * 10) % 119 + 18; x < length - 10; x += 119) {
    paperStar(ctx, x, -item.width * 0.1 + Math.sin(x * 0.09) * 2.2, 3.1, tints.ivory);
  }
  // 短笔划在展开和收笔时读各自图形，稳定连线期间只保留刷痕和纸纤维。
  if (item.extension < 1) {
    const retract = item.age > 0.5;
    const celAge = retract ? 0.49 + (1 - item.extension) * 0.48 : item.extension * 0.49;
    ctx.globalAlpha = outer * 0.80;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, -item.width * 2, length + 6, item.width * 4);
    ctx.clip();
    drawCel(ctx, art, strip.brush, celAge, length, 0, item.width * 2.6);
    ctx.restore();
  }
}

function drawNote(ctx, x, y, size) {
  ctx.fillStyle = tints.ivory;
  ctx.strokeStyle = tints.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x - size * 0.22, y + size * 0.36, size * 0.22, size * 0.15, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.29);
  ctx.quadraticCurveTo(x - size * 0.04, y - size * 0.03, x + size * 0.05, y - size * 0.50);
  ctx.quadraticCurveTo(x + size * 0.43, y - size * 0.33, x + size * 0.32, y - size * 0.08);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = tints.ivory;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawTile(ctx, item) {
  const { x, y, w, hot, color, power } = item;
  const rise = hot ? 35 + power * 28 : 12 + power * 8;
  const left = x - w / 2;
  const right = x + w / 2;
  ctx.beginPath();
  ctx.moveTo(left, y + 5);
  ctx.quadraticCurveTo(left + 5, y - rise * 0.45, left + 8, y - rise + 2);
  for (let i = 1; i < 8; i++) {
    const u = i / 8;
    const offset = paperNoise(i, 4) * (hot ? 8 : 2.9);
    ctx.lineTo(left + w * u, y - rise + offset);
  }
  ctx.quadraticCurveTo(right - 7, y - rise * 0.61, right, y + 6);
  ctx.quadraticCurveTo(x, y + 9, left, y + 5);
  ctx.fillStyle = color + (hot ? 'dc' : '5f');
  ctx.fill();
  ctx.strokeStyle = hot ? tints.ink : color;
  ctx.lineWidth = hot ? 2.6 : 1.6;
  ctx.lineJoin = 'round';
  if (!hot) ctx.setLineDash([7, 5, 3, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 9; i++) {
    const px = left + (0.06 + i * 0.105) * w;
    const py = y - (i % 3) * 3.4;
    if (hot) {
      chalkStroke(ctx, px, py, px + 7, py - rise * (0.43 + (i % 4) * 0.1),
        { color: i % 3 ? tints.ivory + '96' : tints.ink + '77', width: i % 2 ? 1.25 : 2, seed: i });
    } else {
      chalkStroke(ctx, px, py, px + 5, py - 3, { color, width: 1.2, seed: i });
    }
  }
  if (item.glyph) {
    if (item.glyph === '♫') drawNote(ctx, x - 7, y - 27, 17);
    drawNote(ctx, x + (item.glyph === '♫' ? 5 : 0), y - 29, 21);
  }
}

function drawSpot(ctx, item) {
  const { x, y, w, fromY, color } = item;
  ctx.fillStyle = color + '27';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.12, fromY);
  ctx.quadraticCurveTo(x - w * 0.32, (y + fromY) * 0.5, x - w * 0.5, y);
  ctx.quadraticCurveTo(x, y + 13, x + w * 0.5, y);
  ctx.quadraticCurveTo(x + w * 0.30, (y + fromY) * 0.5, x + w * 0.11, fromY);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const px = x - w * 0.42 + i * w * 0.137;
    chalkStroke(ctx, px, y + 3, px + w * 0.035, y - 7,
      { color: color + 'aa', width: i % 2 ? 1.5 : 2, seed: i });
  }
  chalkStroke(ctx, x - w / 2, y, x + w / 2, y, { color, width: 2.8, broken: true, seed: 31 });
}

function drawBurst(ctx, item, art) {
  const { age, x, y, color, radius, count = 12, fan } = item;
  const outer = ctx.globalAlpha;
  const travel = 1 - (1 - age) ** 2;
  ctx.globalAlpha = outer * (1 - age) ** 0.8;

  if (fan) {
    ctx.beginPath();
    ctx.rect(0, 0, layout.width, y + 2);
    ctx.clip();
    if (!drawCel(ctx, art, strip.dust, age, x, y, radius * 1.25)) {
      stamp(ctx, art.get(paper.dust), x, y - 5, radius * 0.56);
    }
  } else if (!drawCel(ctx, art, strip.impact, age, x, y, radius * 0.88) && age < 0.43) {
    stamp(ctx, art.get(paper.impact), x, y, radius * 0.52);
  }

  for (let i = 0; i < count; i++) {
    const phase = (i + 0.35) / count;
    const angle = (fan ? -Math.PI + phase * Math.PI : phase * 2 * Math.PI) + paperNoise(i, 5) * 0.21;
    const amplitude = radius * (0.70 + paperNoise(i, 7) * 0.23);
    const ox = x + Math.cos(angle) * amplitude * travel;
    const oy = y + Math.sin(angle) * amplitude * travel + age ** 2 * (fan ? 26 : 16);
    const unit = Math.max(5, Math.min(19, radius * (0.115 + paperNoise(i, 8) * 0.041)));
    const id = scraps[i % scraps.length];
    const tilt = angle + (1.8 + (i % 3) * 0.8) * (i % 2 ? -age : age);
    const size = unit * (1 - age * 0.27);
    const tumbles = i % 3 !== 2 && drawCel(ctx, art, strip.paper, (age * (1.5 + i % 3 * 0.4) + i * 0.13) % 1,
      ox, oy, size * 1.32, tilt);
    if (!tumbles && !stamp(ctx, art.get(id), ox, oy, size, tilt)) {
      paperStar(ctx, ox, oy, unit * 0.29, color, tints.ink);
    }
  }
}

function drawRibbon(ctx, item, art) {
  const { x, y, toX, toY, power, color, age } = item;
  const length = Math.hypot(toX - x, toY - y);
  if (length < 1 || power < 0.01) return;
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(toY - y, toX - x));
  const outer = ctx.globalAlpha;
  ctx.globalAlpha = outer * (0.34 + power * 0.49);
  paintBand(ctx, length, 0, 3.2 + power * 8, color, 13);
  chalkStroke(ctx, 7, -8, length * 0.83, -13, { color: tints.ivory, width: 2, broken: true, seed: 9 });
  chalkStroke(ctx, 0, 8.5, length * 0.75, 13, { color: tints.ink, width: 2, broken: true, seed: 4 });
  ctx.globalAlpha = outer * (0.31 + power * 0.20);
  const size = Math.min(length, 125);
  if (!drawCel(ctx, art, strip.brush, age, length * 0.86, 0, size)) {
    stamp(ctx, art.get(paper.brush), length * 0.36, 0, size, 0.03);
  }
}

const shapes = {
  [effect.line]: drawLine, [effect.ring]: drawRing, [effect.ray]: drawRay,
  [effect.tile]: drawTile, [effect.spot]: drawSpot, [effect.burst]: drawBurst, [effect.ribbon]: drawRibbon,
};

/** 同一招式时间点重建粉笔预告、塞璐璐色带和纸屑，暂停时轮廓固定。 */
export class AttackEffects {
  #images = new Map();

  constructor() {
    for (const id of new Set([...Object.values(prop), ...Object.values(paper), ...Object.keys(cels)])) {
      if (!sprites[id]) continue;
      loadImage(sprites[id]).then((image) => this.#images.set(id, image)).catch(() => {});
    }
  }

  draw(ctx, items, layer) {
    for (const item of items) {
      const depth = item.layer ?? (item.guide || item.floor ? effectLayer.guide : effectLayer.behind);
      if (depth !== layer) continue;
      ctx.save();
      ctx.globalAlpha = item.alpha ?? 1;
      if (item.kind === effect.sprite) this.#drawSprite(ctx, item);
      else shapes[item.kind](ctx, item, this.#images);
      ctx.restore();
    }
  }

  #drawSprite(ctx, item) {
    const image = this.#images.get(item.source);
    if (!image) {
      if (item.source === paper.star) paperStar(ctx, item.x, item.y, item.w * 0.44, tints.gold, tints.ink);
      return;
    }
    if (item.cutBelow !== undefined) {
      ctx.beginPath();
      ctx.rect(0, 0, layout.width, item.cutBelow);
      ctx.clip();
    }
    ctx.translate(item.x, item.y);
    if (item.tilt) ctx.rotate(item.tilt);
    if (item.flip) ctx.scale(-1, 1);
    if (item.anchor === spriteAnchor.register) {
      ctx.drawImage(image, -item.w / 2, -item.h, item.w, item.h);
    } else if (item.anchor) {
      const height = item.w * image.naturalHeight / image.naturalWidth;
      ctx.drawImage(image, -item.w / 2, -height, item.w, height);
    } else {
      ctx.drawImage(image, -item.w / 2, -item.h / 2, item.w, item.h);
    }
  }
}
