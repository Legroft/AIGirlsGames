import manifest from '../assets/boss/little-star-sister/boss-assets.json' with { type: 'json' };
import layered from '../assets/boss/little-star-sister/animation/layers/manifest.json' with { type: 'json' };
import performances from '../assets/boss/little-star-sister/animation/attacks/manifest.json' with { type: 'json' };
import { partId, phaseId, receivers } from './arena.js';
import { display, performanceFrame, receiverFrame } from './attack-rig.js';
import { signal, tints } from './attack-stage.js';
import { chalkStroke, paperNoise, paperStar } from './paint.js';

const sprites = import.meta.glob('/assets/boss/little-star-sister/sprites/runtime/*.png', {
  eager: true, query: '?url', import: 'default',
});
const atlases = import.meta.glob([
  '/assets/boss/little-star-sister/animation/web/*-sheet.webp',
  '!/assets/boss/little-star-sister/animation/web/02-signal-idle-sheet.webp',
  '!/assets/boss/little-star-sister/animation/web/03-overload-idle-sheet.webp',
], {
  eager: true, query: '?url', import: 'default',
});
const layerTextures = import.meta.glob('/assets/boss/little-star-sister/animation/layers/*.webp', {
  eager: true, query: '?url', import: 'default',
});
const attackTextures = import.meta.glob('/assets/boss/little-star-sister/animation/attacks/*.webp', {
  eager: true, query: '?url', import: 'default',
});

const labels = {
  [phaseId.host]: '欢乐主持人',
  [phaseId.glitch]: '信号异常',
  [phaseId.overload]: '节目失控',
};
const assetRoot = '/assets/boss/little-star-sister';
const atlasCacheLimit = 2;

export const phases = Object.entries(labels).map(([id, label]) => ({
  id,
  label,
  imageUrl: sprites[`${assetRoot}/${manifest.staticSprites.aligned}/${id}.png`],
}));

export const clips = manifest.animations.map((clip) => ({
  ...clip,
  layers: layered[clip.id]?.parts,
  label: clip.loop
    ? `${labels[clip.startPose]} · 待机`
    : `${labels[clip.startPose]} → ${labels[clip.endPose]}`,
  imageUrl: layered[clip.id]
    ? layerTextures[`${assetRoot}/animation/layers/${layered[clip.id].texture}`]
    : atlases[`${assetRoot}/animation/web/${clip.atlas.split('/').at(-1).replace('.png', '.webp')}`],
}));

export const actor = Object.freeze({
  name: manifest.character,
  size: manifest.cellWidth,
  pivot: manifest.pivot,
  columns: manifest.atlasColumns,
  rows: manifest.atlasRows,
  fps: manifest.atlasFps,
  frames: manifest.atlasFrameCount,
  duration: manifest.atlasFrameCount / manifest.atlasFps,
});

export const loadState = Object.freeze({ loading: 'loading', ready: 'ready', error: 'error' });

export async function loadImage(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** 管理当前动画和逐帧进度。切换瞬间先用对应站姿，再显示载入的序列图。 */
export class BossPlayback {
  #atlasCache = new Map();
  #performances = new Map();
  #poses = new Map();
  #take = null;

  constructor() {
    this.speed = 1;
    for (const phase of phases) {
      loadImage(phase.imageUrl)
        .then((image) => this.#poses.set(phase.id, image))
        .catch(() => {});
    }
  }

  get take() {
    return this.#take;
  }

  get live() {
    const { clip, playing, status } = this.#take;
    return clip.loop && playing && status === loadState.ready;
  }

  loadingPerformance(id) {
    const entry = this.#performances.get(id);
    return entry?.image === null;
  }

  get frame() {
    return Math.min(actor.frames - 1, Math.floor(this.#take.time * actor.fps + 1e-7));
  }

  get phase() {
    const { clip } = this.#take;
    return this.frame === actor.frames - 1 ? clip.endPose : clip.startPose;
  }

  selectPhase(id) {
    return this.selectClip(clips.find((clip) => clip.loop && clip.startPose === id).id);
  }

  async selectClip(id) {
    const clip = clips.find((item) => item.id === id);
    const take = { clip, time: 0, playing: true, image: null, status: loadState.loading };
    this.#take = take;
    if (clip.loop) this.#preparePerformances(clip.startPose);

    try {
      take.image = await this.#atlas(clip);
      take.status = loadState.ready;
    } catch {
      take.playing = false;
      take.status = loadState.error;
    }
  }

  toggle() {
    const take = this.#take;
    if (take.status !== loadState.ready) return;
    if (!take.playing && take.time >= actor.duration) {
      this.restart();
    } else {
      take.playing = !take.playing;
    }
  }

  pause() {
    this.#take.playing = false;
  }

  restart() {
    if (this.#take.status === loadState.error) {
      return this.selectClip(this.#take.clip.id);
    }
    if (this.#take.status === loadState.ready) {
      this.#take.time = 0;
      this.#take.playing = true;
    }
  }

  seek(frame) {
    const take = this.#take;
    if (take.status !== loadState.ready) return;
    take.playing = false;
    take.time = !take.clip.loop && frame === actor.frames - 1 ? actor.duration : frame / actor.fps;
  }

  step(seconds) {
    const take = this.#take;
    if (!take.playing || take.status !== loadState.ready) return;
    take.time += seconds * this.speed;
    if (take.time < actor.duration) return;

    if (take.clip.loop) {
      take.time %= actor.duration;
    } else {
      take.time = actor.duration;
      take.playing = false;
    }
  }

  draw(context, x, ground, size, pose) {
    const scale = size / actor.size;
    const left = x - actor.pivot[0] * scale;
    const top = ground - actor.pivot[1] * scale;
    const { image, clip } = this.#take;
    const stage = { x, ground, left, top, scale };
    const performance = this.#performances.get(pose.performance?.id);

    if (image && clip.layers) {
      this.#drawParts(context, image, clip.layers, stage, pose, performance);
    } else if (performance?.image) {
      this.#drawPerformance(context, stage, pose, performance);
    } else if (image) {
      const frame = this.frame;
      const cellSize = image.width / actor.columns;
      const sx = (frame % actor.columns) * cellSize;
      const sy = Math.floor(frame / actor.columns) * cellSize;
      context.drawImage(image, sx, sy, cellSize, cellSize, left, top, size, size);
    } else {
      const pose = this.#poses.get(clip.startPose);
      if (pose) context.drawImage(pose, left, top, size, size);
    }
  }

  // 过场仍使用原始 H3 合成帧。待机把同一张纹理中的部件独立定位、取帧和变换。
  #drawParts(ctx, texture, parts, stage, pose, performance) {
    const frame = this.frame;
    this.#drawPart(ctx, texture, parts[partId.pedestal][0], stage);
    if (performance?.image) this.#drawPerformance(ctx, stage, pose, performance);
    else {
      this.#drawPart(ctx, texture, parts[partId.cabinet][frame], stage, pose.body, {
        x: stage.x, y: stage.ground - 186,
      });
    }
    for (const receiver of receivers) {
      const track = parts[receiver.id];
      if (!track) continue;
      const rect = receiverFrame(track, receiver, frame, pose.performance);
      this.#drawPart(ctx, texture, rect, stage, pose.fleet[receiver.id]);
    }
  }

  // H3 只替换主机。底座和小电视按自己的轨道、蓄力状态与位置绘制。
  #drawPerformance(ctx, stage, pose, { image, track }) {
    const index = performanceFrame(pose.performance, track);
    const sx = (index % track.columns) * track.cell;
    const sy = Math.floor(index / track.columns) * track.cell;
    const pivot = { x: stage.x, y: stage.ground - 186 };
    const box = [sx, sy, track.cell, track.cell, 0, 0];
    this.#drawPart(ctx, image, box, stage, pose.body, pivot, actor.size);
  }

  #preparePerformances(phase) {
    for (const [id, entry] of this.#performances) {
      if (entry.track.phase !== phase) this.#performances.delete(id);
    }
    for (const [id, track] of Object.entries(performances)) {
      if (track.phase !== phase || this.#performances.has(id)) continue;
      const entry = { image: null, track };
      this.#performances.set(id, entry);
      const url = attackTextures[`${assetRoot}/animation/attacks/${track.file}`];
      loadImage(url).then((image) => { entry.image = image; }).catch(() => {
        if (this.#performances.get(id) === entry) this.#performances.delete(id);
      });
    }
  }

  #drawPart(ctx, texture, [sx, sy, sw, sh, dx, dy], stage, pose, pivot, worldSize) {
    const { left, top, scale } = stage;
    const x = left + dx * scale;
    const y = top + dy * scale;
    const w = (worldSize ?? sw) * scale;
    const h = (worldSize ?? sh) * scale;
    if (!pose) {
      ctx.drawImage(texture, sx, sy, sw, sh, x, y, w, h);
      return;
    }
    const origin = pivot ?? { x: x + w / 2, y: y + h / 2 };
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.tilt ?? 0);
    ctx.scale((pose.facing ?? 1) * (pose.flip ? -1 : 1), 1);
    ctx.drawImage(texture, sx, sy, sw, sh, x - origin.x, y - origin.y, w, h);
    if (pose.charge > 0.33 && pose.screen?.mode === signal.ready) {
      this.#drawTuneMarks(ctx, x - origin.x, y - origin.y, w, h, pose.charge);
    }
    if (pose.screen?.power > 0.14) {
      this.#drawReceiverScreen(ctx, x - origin.x + w * display.x, y - origin.y + h * display.y,
        w * display.w, h * display.h, pose.screen);
    }
    ctx.restore();
  }

  #drawTuneMarks(ctx, x, y, w, h, power) {
    ctx.save();
    ctx.globalAlpha = power * 0.87;
    for (let i = 0; i < 3; i++) {
      const fromX = x + w * (0.67 + i * 0.116);
      const fromY = y + h * (0.32 + 0.023 * i);
      chalkStroke(ctx, fromX, fromY, fromX + 5 + i * 3, fromY - 10 + i * 1.5, {
        color: tints.gold, width: 2.4, seed: i,
      });
    }
    ctx.restore();
  }

  // 显像管里像贴着手绘频道卡。引导、出招和回落使用各自的图形。
  #drawReceiverScreen(ctx, x, y, w, h, { mode, color, tick, power }) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, w * 0.14);
    ctx.clip();
    ctx.fillStyle = mode === signal.fire ? '#69505a' : '#453743';
    ctx.globalAlpha = Math.min(0.92, power);
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = power;
    const mid = y + h * display.cy;
    if (mode === signal.fire) {
      const radius = Math.min(w, h) * (0.35 + 0.06 * Math.sin(tick * 1.4));
      paperStar(ctx, x + w * display.cx, mid, radius, color, tints.ink);
      chalkStroke(ctx, x + w * 0.14, mid - 4, x + w * 0.25, mid - 6, { color: tints.ivory, width: 1.4 });
      chalkStroke(ctx, x + w * 0.75, mid + 2, x + w * 0.84, mid + 4, { color: tints.ivory, width: 1.2 });
    } else if (mode === signal.ready) {
      const colors = [tints.rose, tints.gold, tints.teal];
      for (let i = 0; i < colors.length; i++) {
        const px = x + w * (0.16 + i * 0.235);
        const top = y + h * (0.21 + paperNoise(i, 9) * 0.045);
        const rise = h * (0.44 + 0.17 * Math.sin(tick + i * 0.65));
        chalkStroke(ctx, px, mid + h * 0.24, px + (i % 2 ? 1 : -1), Math.min(top + h * 0.22, mid - rise * 0.20), {
          color: colors[i], width: w * 0.19, seed: i,
        });
      }
    } else {
      chalkStroke(ctx, x + w * 0.22, mid + 1, x + w * 0.79, mid - 1,
        { color: color + 'a5', width: 1.6, broken: true });
    }
    ctx.restore();
  }

  #atlas(clip) {
    if (this.#atlasCache.has(clip.id)) {
      const cached = this.#atlasCache.get(clip.id);
      this.#atlasCache.delete(clip.id);
      this.#atlasCache.set(clip.id, cached);
      return cached;
    }

    const pending = loadImage(clip.imageUrl).catch((error) => {
      if (this.#atlasCache.get(clip.id) === pending) this.#atlasCache.delete(clip.id);
      throw error;
    });
    this.#atlasCache.set(clip.id, pending);

    if (this.#atlasCache.size > atlasCacheLimit) {
      this.#atlasCache.delete(this.#atlasCache.keys().next().value);
    }

    return pending;
  }
}
