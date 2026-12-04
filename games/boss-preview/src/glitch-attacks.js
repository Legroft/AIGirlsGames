import { clamp, mix, phaseId, unit } from './arena.js';
import { driftContactOffset } from './attack-rig.js';
import { area, burst, focusX, G, hurt, inTime, line, pilot, progress, prop, ribbon, ring, spot, sprite, tile, tints, X } from './attack-stage.js';

function drift(time, target, frame) {
  const impact = 2.11;
  const stop = focusX(target, 211, X - 245);
  const lift = progress(time, 0.18, 0.69);
  const travel = progress(time, 0.70, 1.58);
  const dive = progress(time, 1.67, impact);
  const settle = progress(time, 2.83, 3.86);
  const x = mix(mix(X, stop, travel), X, settle);
  const up = lift * (1 - dive) * 124;
  const suspension = Math.sin(settle * Math.PI) * 90;
  const drop = dive * (1 - settle) * driftContactOffset;
  frame.body = {
    x, y: pilot.y - up - suspension + drop,
    tilt: -0.16 * Math.sin(travel * Math.PI) + 0.21 * Math.sin(dive * Math.PI) - 0.10 * Math.sin(settle * Math.PI),
    flip: inTime(time, 2.74, 3.61),
  };

  if (time < impact) {
    spot(frame, stop, G, 236, G - 450, { color: tints.teal, alpha: 0.67 });
    ring(frame, stop, G - 2, 97, { floor: true, color: tints.teal, double: true, alpha: 0.7 });
  }

  if (inTime(time, 0.7, 1.59)) {
    ribbon(frame, x + 52, pilot.y - up, x + 213, pilot.y - up + 28, travel, tints.teal, unit(time, 0.7, 1.59));
  }
  if (inTime(time, impact, 2.34)) {
    hurt(frame, stop, G - 87, 217, 173);
    tile(frame, stop, G, 232, 1 - unit(time, impact, 2.34), { color: tints.teal, hot: true });
  }
  for (const side of [-1, 1]) {
    burst(frame, time, impact, stop + side * 74, G, { color: tints.teal, radius: 137, count: 12, fan: true });
  }

  const age = time - 2.16;
  if (inTime(age, 0, 0.61)) {
    for (const side of [-1, 1]) {
      const wave = stop + side * (79 + age * 490);
      ribbon(frame, wave, G - 16, wave - side * 64, G - 16, 1 - age / 0.61, tints.teal, age / 0.61);
      hurt(frame, wave, G - 17, 42, 30);
    }
  }
}

function popups(time, target, frame) {
  const mid = focusX(target, 305, 704);
  const windows = [
    { x: mid - 165, height: 60, rise: 0.65 },
    { x: mid, height: 104, rise: 1.12 },
    { x: mid + 167, height: 64, rise: 1.58 },
  ];
  const shut = 3.49;
  const swell = 2.64;
  for (const [index, { x, height, rise }] of windows.entries()) {
    const width = index === 1 ? 157 : 145;
    if (inTime(time, rise - 0.49, rise)) {
      line(frame, x - width / 2, G - 2, x + width / 2, G - 2, { color: tints.purple, alpha: 0.85 });
      sprite(frame, prop.popup, x, G - height / 2, width, height, { alpha: 0.25 });
    }
    if (time < rise) continue;
    const up = progress(time, rise, rise + 0.31);
    const down = progress(time, shut + index * 0.13, shut + index * 0.13 + 0.29);
    const h = height * up * (1 - down);
    if (h < 1.5) continue;
    const top = G - h;
    const y = top + h / 2;
    sprite(frame, prop.popup, x, top + height / 2, width, height, { alpha: 1 - down * 0.35, cutBelow: G });
    frame.walls.push(area(x, y, width - 6, h));
    burst(frame, time, rise + 0.15, x, top, { color: tints.purple, radius: 53, count: 8, fan: true });
    if (inTime(time, swell - 0.42, swell)) {
      line(frame, x - width / 2, top - 7, x + width / 2, top - 7, { color: tints.rose, alpha: 0.8 });
      sprite(frame, prop.glovePoint, x + width / 2 + 23, top - 19, 55, 29);
    }
    if (inTime(time, swell, swell + 0.21)) {
      line(frame, x - width / 2, top - 7, x + width / 2, top - 7, { color: tints.rose, solid: true, width: 11 });
      hurt(frame, x, top - 13, width, 43);
    }
    burst(frame, time, swell, x, top - 8, { color: tints.rose, radius: width * 0.55, count: 10 });
    const press = shut + index * 0.13;
    if (inTime(time, press - 0.16, press + 0.23)) {
      const reach = progress(time, press - 0.16, press) * (1 - progress(time, press + 0.045, press + 0.23));
      sprite(frame, prop.gloveFist, x, top - mix(84, 30, reach), 68, 49, {
        tilt: mix(-1.05, -1.57, reach), alpha: progress(time, press - 0.16, press - 0.10) * (1 - progress(time, press + 0.12, press + 0.23)),
      });
      burst(frame, time, press, x, top, { color: tints.rose, radius: 46, count: 7, length: 0.30 });
    }
  }
  const tap = time < 1.33 ? windows[0] : windows[2];
  if (inTime(time, tap.rise - 0.15, tap.rise + 0.18)) {
    sprite(frame, prop.glovePalm, tap.x, G - tap.height - 50, 85, 70, {
      alpha: clamp((tap.rise + 0.18 - time) * 6, 0, 1), tilt: -0.9,
    });
  }
}

export const glitchAttacks = [
  { id: 'signal-drift', phase: phaseId.glitch, label: '信号漂移', duration: 4.13, sample: drift },
  { id: 'error-flood', phase: phaseId.glitch, label: '弹窗狂潮', duration: 4.31, sample: popups },
];
