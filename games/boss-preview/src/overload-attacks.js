import { mix, phaseId, unit } from './arena.js';
import { receiverSocket } from './attack-rig.js';
import { beat, burst, G, inTime, line, progress, prop, ray, rayStyle, ring, route, signal, spot, sprite, tints } from './attack-stage.js';

function broadcast(time, _target, frame) {
  const pairs = [
    { head: 0, foot: 2, first: 166, last: 566, at: 0.96, end: 2.50, color: tints.teal },
    { head: 1, foot: 3, first: 1124, last: 731, at: 1.33, end: 2.78, color: tints.rose },
  ];
  for (const { head, foot, first, last, at, end, color } of pairs) {
    const wind = progress(time, 0.16 + head * 0.17, at);
    const back = 1 - progress(time, end + 0.26, end + 1.00);
    const travel = progress(time, at, end);
    const headX = mix(first, last, travel);
    const footX = headX + Math.sin(travel * Math.PI * 2) * 71;
    const high = 184, low = G - 32;
    const mode = time < at ? signal.ready : time < end ? signal.fire : signal.cool;
    const screen = { mode, color, tick: time * 10, power: wind * back };
    route(frame, head, { x: headX, y: high }, wind * back, wind * back, -0.13 * back, screen);
    route(frame, foot, { x: footX, y: low }, wind * back, wind * back, 0.13 * back, { ...screen, tick: screen.tick + 3 });
    const send = receiverSocket(frame, head);
    const receive = receiverSocket(frame, foot);
    if (inTime(time, at - 0.40, at)) {
      spot(frame, first, G, 85, high, { color, alpha: 0.64 });
      line(frame, send.x, send.y, receive.x, receive.y, { color, alpha: 0.7 });
      sprite(frame, prop.gloveCue, first + (head ? -66 : 66), high + 10, 58, 43, {
        flip: !head, alpha: unit(time, at - 0.40, at - 0.21),
      });
    }
    if (ray(frame, time, at, end, send, receive, 27, { color, wave: time * 8, style: rayStyle.tether })) {
      ring(frame, footX, G - 1, 26, { color, floor: true, double: true });
    }
    burst(frame, time, at, send.x, send.y, { color, radius: 96, count: 11 });
    burst(frame, time, end, send.x, send.y, { color, radius: 92, count: 14 });
  }
}

function rainbow(time, _target, frame) {
  const reads = [
    { index: 1, at: 1.05, ends: 2.03, x: 1121, y: 280, edge: 39, reverse: false },
    { index: 0, at: 2.63, ends: 3.53, x: 173, y: 330, edge: 1241, reverse: true },
  ];
  for (const { index, at, ends, x, y, edge, reverse } of reads) {
    const warm = progress(time, at - 0.68, at);
    const exit = progress(time, ends + 0.15, ends + 0.62);
    const dir = reverse ? 1 : -1;
    const startY = reverse ? G + 53 : 338;
    const endY = reverse ? 364 : G + 54;
    const live = inTime(time, at, ends);
    const mode = time < at ? signal.ready : live ? signal.fire : signal.cool;
    const recoil = progress(time, at, at + 0.08) * (1 - progress(time, ends - 0.18, ends));
    const turn = reverse ? progress(warm, 0.18, 0.85) * (1 - progress(exit, 0.12, 0.86)) : 0;
    const facing = Math.cos(turn * Math.PI);
    route(frame, index, { x: x - dir * 11 * recoil, y, facing },
      warm * (1 - exit), (0.4 + 0.6 * beat(time, at, 0.60)) * warm * (1 - exit), dir * 0.13 * recoil,
      { mode, color: index === 0 ? tints.purple : tints.gold, tick: time * 8, power: warm * (1 - exit) });
    const from = receiverSocket(frame, index);
    if (inTime(time, at - 0.60, at)) {
      line(frame, from.x, from.y, edge, startY, { alpha: 0.5 + 0.3 * warm, color: tints.rose });
      line(frame, from.x, from.y, edge, endY, { alpha: 0.45, color: tints.teal });
      ring(frame, from.x, from.y, 18 + warm * 28, { color: tints.gold, double: true });
    }
    const sweepY = mix(startY, endY, progress(time, at, ends));
    const floorX = (G - from.y) / (sweepY - from.y);
    const finish = sweepY > G ? { x: mix(from.x, edge, floorX), y: G } : { x: edge, y: sweepY };
    const painted = ray(frame, time, at, ends, from, finish, 45, { style: rayStyle.rainbow, wave: time * 11 });
    if (painted && painted.toY >= G) {
      const floor = (G - from.y) / (painted.toY - from.y);
      ring(frame, mix(from.x, painted.toX, floor), G - 2, 53, { floor: true, color: tints.gold });
    }
    burst(frame, time, at, from.x, from.y, { color: tints.gold, radius: 93, count: 15 });
    burst(frame, time, ends, from.x, from.y, { color: tints.rose, radius: 82, count: 12 });
  }
}

const networks = [
  {
    at: 1.41, end: 2.20, ledge: 490, color: tints.gold,
    groups: [[[35, G - 26], [174, G - 151], [294, G - 21], [381, G - 143]], [[587, G - 21], [717, G - 147], [844, G - 28], [974, G - 161], [1138, G - 26]]],
  },
  {
    at: 3.09, end: 3.94, ledge: 821, color: tints.purple,
    groups: [[[53, G - 123], [234, G - 19], [391, G - 154], [551, G - 22], [700, G - 146]], [[950, G - 24], [1056, G - 162], [1207, G - 24]]],
  },
];

function starfield(time, _target, frame) {
  const move = progress(time, 0.07, 0.72) * (1 - progress(time, 4.01, 4.68));
  for (const [i, x] of [163, 429, 736, 1073].entries()) {
    const pulse = Math.max(beat(time, 1.41 + i * 0.04, 0.34), beat(time, 3.09 + i * 0.04, 0.34));
    const sparks = networks.some(({ at, end }) => inTime(time, at + i * 0.04, end));
    route(frame, i, { x, y: 171 - (i % 2) * 22 }, move, pulse, pulse * (i % 2 ? -0.17 : 0.17),
      { mode: sparks ? signal.fire : signal.ready, color: time < 2.4 ? tints.gold : tints.purple, tick: time * 7 + 2 * i, power: move });
  }

  for (const { at, end, ledge, color, groups } of networks) {
    if (!inTime(time, at - 0.74, end + 0.35)) continue;
    const warm = unit(time, at - 0.74, at);
    const fade = 1 - unit(time, end, end + 0.35);
    if (time < end) spot(frame, ledge, G, 159, G - 127, { color: tints.signal, alpha: 0.5 });
    for (const group of groups) {
      for (let index = 1; index < group.length; index++) {
        const [px, py] = group[index - 1];
        const [x, y] = group[index];
        const hotAt = at + (index - 1) * 0.085;
        if (time < hotAt || time >= end) line(frame, px, py, x, y, { color, alpha: 0.75 * warm * fade });
        ray(frame, time, hotAt, end, { x: px, y: py }, { x, y }, 25,
          { style: rayStyle.constellation, color, wave: time * 9 });
      }
      for (const [index, [x, y]] of group.entries()) {
        const power = 0.54 + 0.46 * Math.max(0, Math.cos(time * 14 - index));
        sprite(frame, prop.star, x, y, 24 + 13 * power, 24 + 13 * power, {
          tilt: time * 1.5 * (index % 2 ? -1 : 1), alpha: Math.max(0.35, warm) * fade,
        });
        burst(frame, time, at + index * 0.036, x, y, { color, radius: 48, count: 6 });
      }
    }
  }
}

export const overloadAttacks = [
  { id: 'tv-broadcast', phase: phaseId.overload, label: '节目串播', duration: 4.05, sample: broadcast },
  { id: 'rainbow-ray', phase: phaseId.overload, label: '彩虹射线', duration: 4.36, sample: rainbow },
  { id: 'starfield', phase: phaseId.overload, label: '满天星', duration: 4.84, sample: starfield },
];
