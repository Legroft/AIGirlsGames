import { mix, unit, phaseId } from './arena.js';
import { actorSocket, attachment } from './attack-rig.js';
import { beat, burst, effectLayer, focusX, G, hurt, inTime, line, progress, prop, ribbon, ring, spot, sprite, spriteAnchor, tile, tints, X } from './attack-stage.js';

const beats = [
  { time: 0.91, pads: [122, 414, 713, 1054], glyph: '♪' },
  { time: 1.79, pads: [253, 559, 878, 1174], glyph: '♫' },
  { time: 2.82, pads: [115, 281, 494, 812, 997, 1164], glyph: '♪' },
];
const giftDuration = 4.39;
const discDuration = 4.07;

/** 三次敲拍只点亮当拍的地砖，最后一拍加宽，中场留出转场空位。 */
function microphone(time, _target, frame) {
  const mic = actorSocket(frame.performance, attachment.microphone);
  for (const [index, { time: at, pads, glyph }] of beats.entries()) {
    const color = index === 2 ? tints.rose : tints.gold;
    const width = index === 2 ? 130 : 118;
    const tick = beat(time, at - 0.13, 0.16);
    if (tick) ring(frame, mic.x, mic.y, 20 + 38 * (1 - tick), { color, alpha: tick * 0.82, double: true });
    burst(frame, time, at, mic.x, mic.y, { color, radius: 43, count: 7, layer: effectLayer.front });

    for (const x of pads) {
      if (inTime(time, at - 0.48, at)) {
        const wind = unit(time, at - 0.48, at);
        tile(frame, x, G, width, wind, { color, guide: true, glyph });
      }
      if (inTime(time, at, at + 0.29)) {
        const force = 1 - unit(time, at, at + 0.29);
        tile(frame, x, G, width, force, { color, hot: true });
        hurt(frame, x, G - 28, width, 57);
      }
      burst(frame, time, at, x, G, { color, radius: 64, count: 7, fan: true });
    }
  }
}

/** 盒子落在预告点，兔子先钻出、再靠弹簧左右拍地。 */
function gift(time, target, frame) {
  const x = focusX(target, 190, X - 190);
  const launch = 0.74;
  const land = 1.36;
  if (time < land) {
    spot(frame, x, G, 128, G - 142, { alpha: 0.6, color: tints.purple });
    if (time < launch - 0.025) return;
    const event = time < launch ? frame.performance : { ...frame.performance, clock: launch / giftDuration };
    const hand = actorSocket(event, attachment.giftPalm);
    const u = unit(time, launch, land);
    const y = mix(hand.y, G, u) - Math.sin(u * Math.PI) * 138;
    sprite(frame, prop.gift, mix(hand.x, x, u), y, 88, 70, {
      anchor: true, tilt: -Math.sin(u * Math.PI) * 0.52, layer: effectLayer.front,
    });
    return;
  }

  burst(frame, time, land, x - 32, G, { color: tints.purple, radius: 57, count: 7, fan: true });
  burst(frame, time, land + 0.04, x + 31, G, { color: tints.purple, radius: 49, count: 6, fan: true });
  if (time < 1.90) {
    const press = beat(time, 1.55, 0.14) + beat(time, 1.81, 0.12);
    ring(frame, x, G, 44 + press * 20, { floor: true, color: tints.purple });
    if (time < 1.65) sprite(frame, prop.gift, x, G, 88, 70, { anchor: true, tilt: Math.sin(time * 47) * press * 0.13 });
    else sprite(frame, prop.rabbitCoil, x, G, 288, 248, { anchor: spriteAnchor.register });
    return;
  }

  const slams = [{ at: 2.48, direction: -1 }, { at: 3.44, direction: 1 }];
  for (const { at, direction } of slams) {
    const impactX = x + direction * 96;
    if (inTime(time, at - 0.40, at)) spot(frame, impactX, G, 156, G - 103, { color: tints.rose, alpha: 0.76 });
    if (inTime(time, at, at + 0.22)) {
      hurt(frame, impactX, G - 30, 151, 60);
      tile(frame, impactX, G, 148, 1 - unit(time, at, at + 0.22), { color: tints.rose, hot: true });
    }
    const whipAge = unit(time, at, at + 0.21);
    if (inTime(time, at, at + 0.21)) ribbon(frame, impactX, G - 16, x + direction * 42, G - 110, 1 - whipAge, tints.gold, whipAge);
    burst(frame, time, at, impactX, G, { color: tints.rose, radius: 111, count: 16, fan: true });
  }

  const second = time >= 2.96;
  const hit = second ? slams[1].at : slams[0].at;
  const pose = time < hit ? prop.rabbitUp : time < hit + 0.23 ? prop.rabbitSlam : prop.rabbitRecoil;
  if (time < 3.98) {
    sprite(frame, pose, x, G, 288, 248, {
      anchor: spriteAnchor.register, flip: second, alpha: 1 - progress(time, 3.76, 3.98),
    });
  }
  if (time >= 3.82) {
    sprite(frame, prop.gift, x, G, 88, 70, { anchor: true, alpha: 1 - progress(time, 4.07, 4.28) });
  }
}

function disc(time, _target, frame) {
  const throwAt = 0.67;
  const park = 1.81;
  const rewind = 2.40;
  const catchAt = 3.62;
  const low = G - 31;
  const high = G - 154;
  const outgoing = actorSocket({ ...frame.performance, clock: throwAt / discDuration }, attachment.discThrow);
  const incoming = actorSocket({ ...frame.performance, clock: catchAt / discDuration }, attachment.discCatch);
  const held = { layer: effectLayer.front, tilt: -0.28 };
  if (time < throwAt) {
    const hand = actorSocket(frame.performance, attachment.discThrow);
    if (time >= 0.28) sprite(frame, prop.disc, hand.x, hand.y, 54, 27, { ...held, alpha: unit(time, 0.28, 0.40) });
    line(frame, 116, low, outgoing.x, low, { alpha: 0.62, color: tints.gold });
    return;
  }

  function route(at) {
    if (at < park) return {
      x: mix(outgoing.x, 106, unit(at, throwAt, park)),
      y: mix(outgoing.y, low, progress(at, throwAt, throwAt + 0.33)),
    };
    if (at < rewind) {
      const u = progress(at, park, rewind);
      return { x: 106 - Math.sin(u * Math.PI) * 34, y: mix(low, high, u) };
    }
    const u = unit(at, rewind, catchAt);
    return { x: mix(106, incoming.x, u), y: mix(high, incoming.y, progress(u, 0.72, 1)) + 25 * Math.sin(u * Math.PI) };
  }

  if (time < catchAt) {
    const now = route(time);
    const prev = route(Math.max(throwAt, time - 0.16));
    const flight = Math.min(progress(time, throwAt, throwAt + 0.15), 1 - progress(time, catchAt - 0.18, catchAt));
    ribbon(frame, now.x, now.y, prev.x, prev.y, 0.85 * flight, tints.purple, (time * 5) % 1);
    sprite(frame, prop.disc, now.x, now.y, mix(54, 68, flight), mix(27, 53, flight), {
      tilt: mix(held.tilt, Math.sin((time - throwAt) * 15) * 0.92, flight),
      layer: flight < 0.96 ? effectLayer.front : effectLayer.behind,
    });
    ring(frame, now.x, now.y, 33 + 5 * Math.sin(time * 26), { color: tints.teal, alpha: 0.42 });
    hurt(frame, now.x, now.y, 53, 47);
    if (inTime(time, park, rewind)) {
      ring(frame, 107, G, 45, { color: tints.rose, floor: true });
      line(frame, 109, high, incoming.x, incoming.y, { color: tints.teal, alpha: 0.62 });
    }
  } else if (time < catchAt + 0.17) {
    const hand = actorSocket(frame.performance, attachment.discCatch);
    sprite(frame, prop.disc, hand.x, hand.y, 54, 27, { ...held, alpha: 1 - progress(time, catchAt + 0.045, catchAt + 0.17) });
  }
  burst(frame, time, park, 106, low, { color: tints.teal, radius: 75, count: 11 });
  burst(frame, time, catchAt, incoming.x - 12, incoming.y, { color: tints.gold, radius: 47, count: 9 });
}

export const hostAttacks = [
  { id: 'mic-wave', phase: phaseId.host, label: '麦克风音波', duration: 3.53, sample: microphone },
  { id: 'gift-surprise', phase: phaseId.host, label: '礼物惊喜', duration: giftDuration, sample: gift },
  { id: 'cd-boomerang', phase: phaseId.host, label: '光盘飞镖', duration: discDuration, sample: disc },
];
