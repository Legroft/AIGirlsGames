export const layout = Object.freeze({
  width: 1280,
  height: 720,
  ground: 623,
  spawnX: 268,
  bossX: 936,
  bossSize: 468,
  capsuleWidth: 40,
  capsuleHeight: 78,
});

export const phaseId = Object.freeze({ host: 'phase-01', glitch: 'phase-02', overload: 'phase-03' });
export const partId = Object.freeze({
  cabinet: 'cabinet',
  pedestal: 'pedestal',
  upperLeft: 'upper-left',
  upperRight: 'upper-right',
  lowerLeft: 'lower-left',
  lowerRight: 'lower-right',
});

export const receivers = Object.freeze([
  { id: partId.upperLeft, offset: 0 },
  { id: partId.upperRight, offset: 8 },
  { id: partId.lowerLeft, offset: 16 },
  { id: partId.lowerRight, offset: 24 },
]);

export const field = Object.freeze({ left: 55, right: layout.width - 55 });
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const mix = (from, to, t) => from + (to - from) * t;
export const unit = (value, from, to) => clamp((value - from) / (to - from), 0, 1);
export const smooth = (t) => t * t * (3 - 2 * t);
