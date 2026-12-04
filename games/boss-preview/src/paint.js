/** 用稳定的纸纹变化画笔触。以形状为种子，暂停、重播和拖帧时纹理不会随机闪烁。 */
export function paperNoise(index, seed = 0) {
  const value = Math.sin(index * 41.237 + seed * 19.131) * 39185.563;
  return (value - Math.floor(value)) * 2 - 1;
}

export function chalkStroke(ctx, x, y, toX, toY, { color, width = 2, broken = false, seed = 0 }) {
  const dx = toX - x;
  const dy = toY - y;
  const length = Math.hypot(dx, dy);
  if (length < 0.1) return;
  const steps = Math.max(2, Math.ceil(length / (broken ? 17 : 32)));
  const nx = -dy / length;
  const ny = dx / length;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const n = i === steps ? 0 : paperNoise(i, seed) * Math.min(width * 0.47, 2.2);
    const px = x + dx * t + nx * n;
    const py = y + dy * t + ny * n;
    if (broken && i % 2 === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

/** 在笔触坐标系里描边。色带共用边缘的摆动，叠色时各层仍能扣齐。 */
export function tracePaintBand(ctx, length, mid, width, seed = 0) {
  const steps = Math.min(40, Math.max(4, Math.ceil(length / 25)));
  const edge = (i, sign) => {
    const taper = i === 0 || i === steps ? 0.76 : 1;
    const drift = paperNoise(i, 21) * Math.min(2.1, width * 0.19);
    const rough = paperNoise(i, seed + sign * 2) * Math.min(2.9, width * 0.14);
    return mid + drift + sign * (width * taper / 2 + rough);
  };
  ctx.beginPath();
  ctx.moveTo(0, edge(0, -1));
  for (let i = 1; i <= steps; i++) ctx.lineTo(length * i / steps, edge(i, -1));
  ctx.lineTo(length + Math.min(4.1, width * 0.15), mid + width * 0.14);
  for (let i = steps; i >= 0; i--) ctx.lineTo(length * i / steps, edge(i, 1));
  ctx.lineTo(-Math.min(3.6, width * 0.1), mid - width * 0.08);
  ctx.closePath();
}

export function paintBand(ctx, length, mid, width, color, seed = 0) {
  ctx.fillStyle = color;
  tracePaintBand(ctx, length, mid, width, seed);
  ctx.fill();
}

export function paperStar(ctx, x, y, radius, color, ink) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const t = i * Math.PI / 5 - Math.PI / 2;
    const r = radius * (i % 2 === 0 ? 1 + 0.085 * Math.sin(i) : 0.47);
    const px = x + Math.cos(t) * r;
    const py = y + Math.sin(t) * r;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (ink) {
    ctx.strokeStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1, radius * 0.17);
    ctx.stroke();
  }
}
