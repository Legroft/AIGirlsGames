import { clamp, mix } from '../arena.js';
import { moveId, phases } from './choreography.js';
import manifest from '../../assets/boss/inflatable-castle/animation/manifest.json';

const media = import.meta.glob('../../assets/boss/inflatable-castle/animation/*.{webp,mp4}', {
  eager: true, import: 'default', query: '?url',
});
const urlByName = new Map(Object.entries(media).map(([path, url]) => [path.split('/').at(-1), url]));
export const reelUrl = urlByName.get('h3-performance.mp4');

const idles = Object.freeze(['idle-01', 'idle-02', 'idle-03']);
const handId = 'hand-flex';
const stageUnits = Object.freeze({
  plateX: manifest.worldRegion[0],
  plateY: manifest.worldRegion[1],
  plateW: manifest.worldRegion[2] - manifest.worldRegion[0],
  plateH: manifest.worldRegion[3] - manifest.worldRegion[1],
  faceX: manifest.faceWorld[0],
  faceY: manifest.faceWorld[1],
  faceW: manifest.faceWorld[2] - manifest.faceWorld[0],
  faceH: manifest.faceWorld[3] - manifest.faceWorld[1],
});

// 前三列为实机的落掌、接触停顿、收势结束时间。最后一列是 H3 原片的落掌位置。
const strikes = Object.freeze({
  [moveId.bounce]: [1.16, 1.39, 2.11, 0.83],
  [moveId.slideDrop]: [1.49, 1.8, 2.26, 0.89],
  [moveId.lastBreath]: [1.17, 1.66, 2.43, 0.88],
});

// 移动判定与变身按原片关键姿势逐段对齐。
const beats = Object.freeze({
  [moveId.railSweep]: [[0, 0], [0.9, 0.3], [1.2, 0.58], [1.57, 1], [2.08, 0], [3.4, 0]],
  [moveId.armSweep]: [[0, 0], [0.98, 0.18], [1.25, 0.38], [1.53, 0.63], [1.68, 1], [2.24, 0], [3.5, 0]],
  [moveId.lastRipple]: [[0, 0], [0.78, 0.055], [1.17, 0.158], [1.36, 0.263], [1.65, 0.842], [1.93, 1], [2.43, 0], [3.6, 0]],
  [moveId.railTear]: [[0, 0], [1.2, 0.36], [1.73, 0.53], [2.77, 0.86], [4, 1]],
  [moveId.towerFold]: [[0, 0], [1.05, 0.43], [1.49, 0.72], [1.83, 0.81], [2.89, 0.94], [4.1, 1]],
  [moveId.closing]: [[0, 0], [0.58, 0.32], [0.91, 0.49], [1.68, 0.68], [3.16, 0.92], [4.45, 1]],
});

function between(time, start, end) {
  return clamp((time - start) / (end - start), 0, 1);
}

function sampleCurve(points, time) {
  for (let i = 1; i < points.length; i += 1) {
    const [rightTime, rightFrame] = points[i];
    if (time <= rightTime) {
      const [leftTime, leftFrame] = points[i - 1];
      return mix(leftFrame, rightFrame, between(time, leftTime, rightTime));
    }
  }
  return points.at(-1)[1];
}

/** 逐帧预览与挑战都通过同一个战斗时间采样 H3 动画。 */
export function filmPosition(id, time) {
  if (beats[id]) return sampleCurve(beats[id], time);
  const [hit, hold, recover, sourceHit] = strikes[id];
  if (time <= hit) return sourceHit * between(time, 0, hit);
  if (time <= hold) return mix(sourceHit, 1, between(time, hit, hold));
  return 1 - between(time, hold, recover);
}

function drawTile(ctx, image, descriptor, position, x, y, width, height) {
  const [tileW, tileH] = descriptor.cell;
  const index = clamp(Math.round(position * (descriptor.frames - 1)), 0, descriptor.frames - 1);
  const sourceX = (index % descriptor.columns) * tileW;
  const sourceY = Math.floor(index / descriptor.columns) * tileH;
  ctx.drawImage(image, sourceX, sourceY, tileW, tileH, x, y, width, height);
}

/** 每次只解码当前阶段的 H3 图集，避免同时常驻三个阶段的像素。 */
export class CastleFilm {
  #entries = new Map();
  #phase = -1;

  preload(phase) {
    if (this.#phase === phase) return;
    this.#phase = phase;
    const config = phases[phase];
    const names = [idles[phase], ...config.loop, config.cut];
    const files = new Set();
    for (const name of names) {
      const clip = manifest.clips[name];
      if (!clip) continue;
      files.add(clip.full.file);
      if (name === moveId.bounce || name === moveId.armSweep) files.add(clip.face.file);
    }
    const hand = manifest.clips[handId]?.hand;
    if (hand) files.add(hand.file);
    for (const name of this.#entries.keys()) {
      if (!files.has(name)) this.#entries.delete(name);
    }
    for (const name of files) this.#load(name);
  }

  #load(name) {
    if (this.#entries.has(name)) return;
    const url = urlByName.get(name);
    if (!url) return;
    const image = new Image();
    const entry = { image, ready: false };
    this.#entries.set(name, entry);
    image.src = url;
    image.decode().then(() => { entry.ready = true; }).catch((error) => {
      console.warn('H3 动画图集加载失败', name, error);
    });
  }

  sample(battle) {
    this.preload(battle.phase);
    const heldClosing = !battle.active && battle.frame.doorOpen > 0.9;
    const cast = battle.active ?? (heldClosing ? battle.last : null);
    const id = cast?.id ?? idles[battle.phase];
    const clip = manifest.clips[id];
    if (!clip) return null;
    const interval = (clip.full.frames - 1) / clip.fps;
    const pos = cast ? filmPosition(id, battle.elapsed) : (battle.idleTime % interval) / interval;
    // 两招会按照玩家位置调整落点。超出原片机位时用 H3 脸和手掌分层跟随实机腕点。
    const offsetBounce = cast?.id === moveId.bounce && Math.abs(clamp(cast.target, 385, 834) - 625) > 75;
    const rightSweep = cast?.id === moveId.armSweep && cast.target > 665;
    return { clip, pos, layered: offsetBounce || rightSweep };
  }

  drawBody(ctx, sample) {
    if (!sample || sample.layered) return false;
    const { clip, pos } = sample;
    return this.#draw(ctx, clip.full, pos, stageUnits.plateX, stageUnits.plateY, stageUnits.plateW, stageUnits.plateH);
  }

  drawFace(ctx, sample) {
    if (!sample?.layered) return false;
    const { clip, pos } = sample;
    return this.#draw(ctx, clip.face, pos, stageUnits.faceX, stageUnits.faceY, stageUnits.faceW, stageUnits.faceH);
  }

  drawHand(ctx, sample, grip, scale, mirrored, amount) {
    const hand = manifest.clips[handId]?.hand;
    if (!sample?.layered || !hand) return false;
    const { width, height, ax, ay } = manifest.handWorld;
    ctx.save();
    ctx.translate(grip.x, grip.y);
    ctx.rotate(grip.angle);
    ctx.scale(mirrored ? -scale : scale, scale);
    const drawn = this.#draw(ctx, hand, amount, -width * ax, -height * ay, width, height);
    ctx.restore();
    return drawn;
  }

  #draw(ctx, descriptor, position, x, y, width, height) {
    const entry = this.#entries.get(descriptor.file);
    if (!entry?.ready) return false;
    drawTile(ctx, entry.image, descriptor, position, x, y, width, height);
    return true;
  }
}
