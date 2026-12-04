import { clamp, layout, mix, receivers, smooth, unit } from './arena.js';
import { receiverHome } from './attack-rig.js';

export const prop = Object.freeze({
  gift: 'gift-closed', disc: 'cd-disc', popup: 'error-popup',
  star: 'paper-star', rabbitCoil: 'rabbit-coil', rabbitUp: 'rabbit-up',
  rabbitSlam: 'rabbit-slam', rabbitRecoil: 'rabbit-recoil',
  gloveFist: 'glove-fist', glovePoint: 'glove-point', glovePalm: 'glove-palm', gloveCue: 'glove-cue',
});
export const effect = Object.freeze({
  sprite: 'sprite', line: 'line', ring: 'ring', ray: 'ray',
  tile: 'tile', spot: 'spot', burst: 'burst', ribbon: 'ribbon',
});
export const rayStyle = Object.freeze({ tether: 'tether', rainbow: 'rainbow', constellation: 'constellation' });
export const effectLayer = Object.freeze({ guide: 'guide', behind: 'behind', front: 'front' });
export const spriteAnchor = Object.freeze({ register: 'register' });
export const signal = Object.freeze({ ready: 'ready', fire: 'fire', cool: 'cool' });
export const tints = Object.freeze({
  ink: '#4b323b', gold: '#eab36a', ivory: '#f8e2b9', rose: '#d68879',
  teal: '#8aaba9', purple: '#b29ab2', signal: '#abb684',
});
export const G = layout.ground;
export const X = layout.bossX;
export const pilot = Object.freeze({ x: X, y: G - 186 });
export const hitKind = Object.freeze({ area: 'area', segment: 'segment' });

export const progress = (time, start, end) => smooth(unit(time, start, end));
export const beat = (time, at, radius) => Math.max(0, 1 - Math.abs(time - at) / radius);
export const inTime = (time, from, to) => time >= from && time < to;

export const area = (x, y, w, h, extra = {}) => ({ kind: hitKind.area, x, y, w, h, ...extra });
export const hurt = (frame, x, y, w, h) => frame.hazards.push(area(x, y, w, h));

export function sprite(frame, source, x, y, w, h, look = {}) {
  frame.effects.push({ kind: effect.sprite, source, x, y, w, h, ...look });
}

export function line(frame, x, y, toX, toY, look = {}) {
  frame.effects.push({ kind: effect.line, x, y, toX, toY, guide: !look.solid, ...look });
}

export function ring(frame, x, y, radius, look = {}) {
  frame.effects.push({ kind: effect.ring, x, y, radius, ...look });
}

export function tile(frame, x, y, w, power, look = {}) {
  frame.effects.push({ kind: effect.tile, x, y, w, power, ...look });
}

export function spot(frame, x, y, w, fromY, look = {}) {
  frame.effects.push({ kind: effect.spot, x, y, w, fromY, guide: true, ...look });
}

/** 笔划从起点展开，从末端收回；判定随笔锋同步移动。 */
export function ray(frame, time, at, end, from, to, width, look = {}) {
  if (!inTime(time, at, end)) return null;
  const extension = Math.min(progress(time, at, at + 0.17), 1 - progress(time, end - 0.15, end));
  const toX = mix(from.x, to.x, extension);
  const toY = mix(from.y, to.y, extension);
  if (Math.hypot(toX - from.x, toY - from.y) < 4) return null;
  const segment = { x: from.x, y: from.y, toX, toY, width };
  frame.effects.push({ kind: effect.ray, ...segment, age: unit(time, at, end), extension, ...look });
  frame.hazards.push({ kind: hitKind.segment, ...segment });
  return segment;
}

export function ribbon(frame, x, y, toX, toY, power, color, age) {
  frame.effects.push({ kind: effect.ribbon, x, y, toX, toY, power, color, age });
}

export function burst(frame, time, at, x, y, look = {}) {
  const { length = 0.48, ...style } = look;
  if (inTime(time, at, at + length)) {
    frame.effects.push({ kind: effect.burst, x, y, age: (time - at) / length, ...style });
  }
}

export function route(frame, index, target, amount, charge = 0, tilt = 0, screen = null) {
  const origin = receiverHome(frame.performance, index);
  frame.fleet[receivers[index].id] = {
    x: mix(origin.x, target.x, amount),
    y: mix(origin.y, target.y, amount),
    charge, tilt, screen, facing: target.facing ?? 1,
  };
}

function rayTouchesCapsule(segment, body) {
  const halfMiddle = (body.h - body.w) / 2;
  const top = body.y - halfMiddle;
  const bottom = body.y + halfMiddle;
  const reach = ((segment.width + body.w) / 2) ** 2;
  const dx = segment.toX - segment.x;
  const dy = segment.toY - segment.y;
  const length = dx * dx + dy * dy;

  // 胶囊是纵向短线加圆角。如果两条线相交，最近距离为零，否则由端点求得。
  if (dx) {
    const cross = (body.x - segment.x) / dx;
    const y = segment.y + dy * cross;
    if (cross >= 0 && cross <= 1 && y >= top && y <= bottom) return true;
  }
  function toRay(y) {
    const amount = length ? clamp(((body.x - segment.x) * dx + (y - segment.y) * dy) / length, 0, 1) : 0;
    return (body.x - segment.x - dx * amount) ** 2 + (y - segment.y - dy * amount) ** 2;
  }
  const toCapsule = (x, y) => (x - body.x) ** 2 + (y - clamp(y, top, bottom)) ** 2;
  return Math.min(toRay(top), toRay(bottom), toCapsule(segment.x, segment.y),
    toCapsule(segment.toX, segment.toY)) < reach;
}

/** 射线和星座连线用可见线段判定；角色和实体台阶用同一套矩形接触。 */
export function touches(body, hazard) {
  if (hazard.kind === hitKind.segment) return rayTouchesCapsule(hazard, body);
  return Math.abs(body.x - hazard.x) * 2 < body.w + hazard.w
    && Math.abs(body.y - hazard.y) * 2 < body.h + hazard.h;
}

export function focusX(target, min = 120, max = X - 140) {
  return clamp(target, min, max);
}
