import artwork from '../assets/boss/little-star-sister/boss-assets.json' with { type: 'json' };
import layers from '../assets/boss/little-star-sister/animation/layers/manifest.json' with { type: 'json' };
import attacks from '../assets/boss/little-star-sister/animation/attacks/manifest.json' with { type: 'json' };
import { layout, mix, receivers, unit } from './arena.js';

const scale = layout.bossSize / artwork.cellWidth;
const overloadParts = layers['03-overload-idle'].parts;

// 漂移表演第 23 帧柜体最下缘在原画 404 像素处。
export const driftContactOffset = (artwork.pivot[1] - 404) * scale;

// 按表演序列的原始姿势编号标注道具接触点，坐标使用原画的 512 像素画布。
const sockets = {
  microphone: [[0, 304, 274], [3, 255, 291], [8, 256, 292], [12, 254, 291],
    [15, 254, 294], [18, 260, 316], [21, 276, 315], [24, 278, 323], [26, 268, 331],
    [29, 266, 327], [33, 304, 271], [36, 304, 274]],
  giftPalm: [[15, 139, 216], [17, 110, 414], [18, 104, 421], [19, 102, 427], [21, 105, 395]],
  discThrow: [[4, 105, 326], [5, 263, 337], [7, 264, 340], [9, 192, 353],
    [10, 112, 340], [11, 62, 300], [12, 64, 305], [15, 66, 305]],
  discCatch: [[23, 126, 240], [24, 118, 236], [26, 121, 226], [28, 118, 231],
    [29, 121, 234], [31, 104, 320]],
};

export const attachment = Object.freeze(Object.fromEntries(Object.keys(sockets).map((key) => [key, key])));

export function performanceFrame(performance, track = attacks[performance.id]) {
  const { clock } = performance;
  let from = 0;
  let pose = 0;
  for (const [to, next] of track.beats ?? []) {
    if (clock <= to) return Math.round(mix(pose, next, unit(clock, from, to)) * (track.frames - 1));
    from = to;
    pose = next;
  }
  return Math.round(mix(pose, 1, unit(clock, from, 1)) * (track.frames - 1));
}

/** 使用与实际绘制相同的整数姿势，保证逐帧拖动时道具贴着手和麦克风。 */
export function actorSocket(performance, name) {
  const points = sockets[name];
  const pose = performanceFrame(performance);
  const after = points.findIndex(([index]) => index >= pose);
  const next = after < 0 ? points.length - 1 : after;
  const [to, x, y] = points[next];
  const [from, px, py] = points[Math.max(0, next - 1)];
  const u = to === from ? 1 : unit(pose, from, to);
  return {
    x: layout.bossX + (mix(px, x, u) - artwork.pivot[0]) * scale,
    y: layout.ground + (mix(py, y, u) - artwork.pivot[1]) * scale,
  };
}

// 显像管开口和频道卡共享这组比例，镜像后的发射点仍然落在玻璃内。
export const display = Object.freeze({ x: 0.155, y: 0.43, w: 0.51, h: 0.39, cx: 0.47, cy: 0.52 });

export function receiverFrame(track, receiver, frame, performance) {
  const pose = performance ? Math.floor(performance.clock * (artwork.atlasFrameCount - 1)) : frame;
  return track[(pose + receiver.offset) % track.length];
}

/** 飞回时使用当前素材的实际裁切中心，避免小电视还原到待机时跳位。 */
export function receiverHome(performance, index) {
  const receiver = receivers[index];
  const [, , w, h, dx, dy] = receiverFrame(overloadParts[receiver.id], receiver, 0, performance);
  return {
    x: layout.bossX + (dx + w / 2 - artwork.pivot[0]) * scale,
    y: layout.ground + (dy + h / 2 - artwork.pivot[1]) * scale,
  };
}

/** 接口与小电视使用同一张裁切帧、枢轴和旋转。 */
export function receiverSocket(frame, index) {
  const receiver = receivers[index];
  const track = overloadParts[receiver.id];
  const [, , w, h] = receiverFrame(track, receiver, 0, frame.performance);
  const { x, y, tilt, facing } = frame.fleet[receiver.id];
  const dx = (display.x + display.w * display.cx - 0.5) * w * scale * facing;
  const dy = (display.y + display.h * display.cy - 0.5) * h * scale;
  return { x: x + dx * Math.cos(tilt) - dy * Math.sin(tilt), y: y + dx * Math.sin(tilt) + dy * Math.cos(tilt) };
}
