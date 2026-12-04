import { clamp, mix, smooth } from '../arena.js';

export const field = Object.freeze({
  width: 1280, height: 720, left: 113, right: 1160, floor: 608,
  spawn: 309, playerWidth: 42, playerHeight: 62, maxLives: 6,
});

export const moveId = Object.freeze({
  bounce: 'bounce', railSweep: 'rail-sweep', railTear: 'rail-tear',
  slideDrop: 'slide-drop', armSweep: 'arm-sweep', towerFold: 'tower-fold',
  lastBreath: 'last-breath', lastRipple: 'last-ripple', closing: 'closing',
});

const moveList = [
  { id: moveId.bounce, name: '双掌起浪', duration: 3.6, previewTarget: 625 },
  { id: moveId.railSweep, name: '护栏扑合', duration: 3.4 },
  { id: moveId.railTear, name: '变身 · 护栏裂开', duration: 4.0, cut: true },
  { id: moveId.slideDrop, name: '滑梯压顶', duration: 3.7 },
  { id: moveId.armSweep, name: '贴地横扫', duration: 3.5, previewTarget: 405 },
  { id: moveId.towerFold, name: '变身 · 塔楼折倒', duration: 4.1, cut: true },
  { id: moveId.lastBreath, name: '最后一口气', duration: 3.85 },
  { id: moveId.lastRipple, name: '弹床余震', duration: 3.6 },
  { id: moveId.closing, name: '谢幕 · 门帘掀开', duration: 4.45, cut: true },
];

export const moves = Object.freeze(Object.fromEntries(moveList.map((move) => [move.id, Object.freeze(move)])));
export const phases = Object.freeze([
  Object.freeze({ name: '最后一轮', maxPressure: 100, threshold: 68, weakX: 430, loop: [moveId.bounce, moveId.railSweep], cut: moveId.railTear }),
  Object.freeze({ name: '滑梯压顶', maxPressure: 68, threshold: 34, weakX: 770, loop: [moveId.slideDrop, moveId.armSweep], cut: moveId.towerFold }),
  Object.freeze({ name: '最后一口气', maxPressure: 34, threshold: 0, weakX: 990, loop: [moveId.lastBreath, moveId.lastRipple], cut: moveId.closing }),
]);

export const groundShape = Object.freeze({ railCenter: 258, railWidth: 204, slopeStart: 873, slopeEnd: 1136 });
const grips = Object.freeze({
  left: { x: 238, y: 429, angle: 0.15 },
  right: { x: 1014, y: 414, angle: -0.24 },
});

const ramp = (time, start, stop) => smooth(clamp((time - start) / (stop - start), 0, 1));
const squeeze = (time, start, peak, release, end) => ramp(time, start, peak) * (1 - ramp(time, release, end));
const triangle = (x, center, width) => Math.max(0, 1 - Math.abs(x - center) / width);

/** 地面贴图、脚底位置和判定共用同一条曲线。 */
export function stageGround(x, frame) {
  const { railCenter, railWidth, slopeStart, slopeEnd } = groundShape;
  const dip = 23 * frame.railDamage * triangle(x, railCenter, railWidth);
  const slope = 75 * frame.towerDamage * clamp((x - slopeStart) / (slopeEnd - slopeStart), 0, 1);
  const stretch = frame.stretch * triangle(x, 477, 235);
  const ripple = frame.waves.reduce((height, wave) => height + wave.height * triangle(x, wave.x, wave.width), 0);
  return field.floor + dip - slope - stretch - ripple;
}

function arm(side, x, y, angle, amount) {
  const base = grips[side];
  return { x: mix(base.x, x, amount), y: mix(base.y, y, amount), angle: mix(base.angle, angle, amount) };
}

function zone(frame, x0, x1, top, bottom, kind) {
  frame.zones.push({ x0, x1, top, bottom, kind });
}

function tell(frame, x0, x1, force) {
  frame.tells.push({ x0, x1, force });
}

function wave(frame, time, from, to, start, duration, width, height) {
  const progress = (time - start) / duration;
  if (progress < 0 || progress >= 1) return;
  const strength = Math.min(progress * 11, 1, (1 - progress) * 8);
  const x = mix(from, to, progress);
  const h = height * strength;
  frame.waves.push({ x, width, height: h });
  if (strength > 0.28) {
    const ground = stageGround(x, frame);
    zone(frame, x - width * 0.67, x + width * 0.67, ground - 35, ground + h + 18, 'wave');
  }
}

function impact(frame, time, at, x, strength) {
  const progress = (time - at) / 0.38;
  if (progress < 0 || progress >= 1) return;
  frame.impact = { x, progress, strength };
  frame.shake = (1 - progress) ** 2 * strength;
}

function floorAttack(f, time, target) {
  const center = clamp(target, 385, 834);
  const charge = squeeze(time, 0.08, 0.85, 0.91, 1.15);
  const press = squeeze(time, 0.81, 1.16, 1.39, 2.1);
  f.left = arm('left', center - 120, 564 - 278 * charge, 1.1, Math.max(charge, press));
  f.right = arm('right', center + 120, 564 - 278 * charge, -1.1, Math.max(charge, press));
  f.faceLift = -22 * charge;
  f.railLift = -24 * press;
  if (time < 1.16) tell(f, center - 180, center + 180, time / 1.16);
  if (time >= 1.16 && time < 1.38) zone(f, center - 172, center + 172, 497, 650, 'palm');
  wave(f, time, center - 120, 114, 1.23, 0.86, 94, 45);
  wave(f, time, center + 120, 1160, 1.23, 0.86, 94, 45);
  impact(f, time, 1.16, center, 11);
  f.vulnerable = time >= 2.06;
  if (time < 0.72) f.line = '再跳一次！';
}

function railAttack(f, time, torn) {
  const wind = squeeze(time, 0.1, 0.9, 0.93, 1.22);
  const pull = squeeze(time, 0.9, 1.2, 1.57, torn ? 2.47 : 2.02);
  const drop = torn ? ramp(time, 1.7, 2.77) : 0;
  f.left = arm('left', 535 - 203 * wind - 200 * drop, 539 - 200 * wind + 23 * drop, 1.35, Math.max(wind, pull, drop * 0.56));
  f.railTilt = 0.84 * pull * (1 - drop);
  f.stretch = 52 * pull;
  f.railDamage = drop;
  f.faceLean = -0.15 * pull;
  if (time < 1.2) tell(f, 128, 534, time / 1.2);
  if (time >= 1.2 && time < 1.63) zone(f, 119, 538, 468, 648, 'palm');
  impact(f, time, 1.2, 406, torn ? 14 : 9);
  if (torn) {
    if (time >= 1.73 && time < 2.32) f.hiss = { x: 222, y: 544, progress: (time - 1.73) / 0.59 };
    if (time >= 2.48 && time < 3.66) f.line = '……还能再跳。';
  }
  f.vulnerable = !torn && time >= 1.88;
}

function slideAttack(f, time, broken) {
  const lift = squeeze(time, 0.08, 0.92, 1.06, 1.55);
  const snap = squeeze(time, 1.06, 1.52, 1.78, broken ? 2.97 : 2.25);
  const fold = broken ? ramp(time, 1.75, 2.89) : 0;
  f.slideLift = lift;
  f.slideSnap = snap;
  f.towerSag = 0.49 * Math.max(lift, snap);
  f.towerDamage = fold;
  f.right = arm('right', 761 + 187 * lift + 128 * fold, 499 - 222 * lift + 25 * fold, -1.12, Math.max(lift, snap, fold * 0.45));
  f.faceLean = 0.14 * snap;
  if (time < 1.5) tell(f, 593, 1043, time / 1.5);
  if (time >= 1.49 && time < 1.8) zone(f, 609, 1044, 399, 647, 'slide');
  impact(f, time, 1.49, 773, broken ? 16 : 11);
  if (broken && time > 1.83 && time < 2.6) f.hiss = { x: 1066, y: 430 + 110 * fold, progress: (time - 1.83) / 0.77 };
  f.vulnerable = !broken && time >= 2.18;
}

function armSweep(f, time, target) {
  const side = target <= 665 ? 'left' : 'right';
  const inward = side === 'left' ? 1 : -1;
  const start = side === 'left' ? 163 : 1119;
  const end = start + inward * 485;
  const travel = ramp(time, 0.98, 1.55);
  const reach = squeeze(time, 0.13, 0.98, 1.52, 2.23);
  const x = mix(start, end, travel);
  f[side] = arm(side, x, 558 - 126 * (1 - travel), inward * 1.48, reach);
  f.faceLean = 0.17 * inward * reach;
  if (time < 0.98) tell(f, Math.min(start, end), Math.max(start, end), time / 0.98);
  if (time >= 0.98 && time < 1.6) zone(f, x - 72, x + 72, 513 - 95 * (1 - travel), 630, 'palm');
  impact(f, time, 1.54, end, 8);
  f.vulnerable = time >= 1.99;
}

function finalAttack(f, time, ripple) {
  const press = squeeze(time, 0.08, 1.13, 1.68, 2.46);
  f.right = arm('right', 971, 523 - 129 * (1 - press), -1.2, press);
  f.slideSnap = 0.31 * press;
  f.faceLift = 19 * press;
  f.faceLean = 0.09 * press;
  if (time < 1.17) tell(f, ripple ? 479 : 252, 1064, time / 1.17);
  wave(f, time, 1038, ripple ? 438 : 125, 1.17, ripple ? 0.62 : 1.17, 96, ripple ? 36 : 61);
  if (ripple) wave(f, time, 860, 194, 1.64, 0.78, 74, 34);
  impact(f, time, 1.17, 986, 8);
  f.vulnerable = time >= 2.42;
  if (!ripple && time < 0.68) f.line = '再跳……';
}

function closing(f, time) {
  const lastPress = squeeze(time, 0.02, 0.87, 1.11, 1.86);
  const open = ramp(time, 1.68, 3.16);
  f.right = arm('right', 955, 530, -1.2, lastPress);
  f.left = arm('left', 169, 386 - 128 * open, -0.86, open);
  f.doorOpen = open;
  f.deflate = ramp(time, 1.92, 4.36);
  f.slideSnap = lastPress * 0.46;
  f.faceLift = 46 * f.deflate;
  if (time < 0.91) tell(f, 216, 1085, time / 0.91);
  wave(f, time, 964, 220, 0.91, 1.08, 85, 35);
  impact(f, time, 0.91, 948, 6);
  if (time >= 2.46) f.line = '这一轮……到点啦。';
}

const choreography = Object.freeze({
  [moveId.bounce]: (f, time, target) => floorAttack(f, time, target),
  [moveId.railSweep]: (f, time) => railAttack(f, time, false),
  [moveId.railTear]: (f, time) => railAttack(f, time, true),
  [moveId.slideDrop]: (f, time) => slideAttack(f, time, false),
  [moveId.armSweep]: (f, time, target) => armSweep(f, time, target),
  [moveId.towerFold]: (f, time) => slideAttack(f, time, true),
  [moveId.lastBreath]: (f, time) => finalAttack(f, time, false),
  [moveId.lastRipple]: (f, time) => finalAttack(f, time, true),
  [moveId.closing]: (f, time) => closing(f, time),
});

/** 同一份出招数据同时驱动动画、地形、受击判定和调试器逐帧回放。 */
export function frameAt(phaseIndex, active, elapsed, idleTime) {
  const f = {
    phaseIndex, idleTime, left: grips.left, right: grips.right, weakX: phases[phaseIndex].weakX,
    railDamage: Number(phaseIndex >= 1), towerDamage: Number(phaseIndex >= 2),
    railLift: 0, railTilt: 0, slideLift: 0, slideSnap: 0, towerSag: 0,
    stretch: 0, faceLift: 0, faceLean: 0, deflate: 0, doorOpen: 0, shake: 0,
    waves: [], tells: [], zones: [], vulnerable: false, line: '',
  };
  if (active) choreography[active.id](f, elapsed, active.target);
  return f;
}
