// Rain streaks, splashes and low drifting mist, drawn in screen space from the clock alone (no state).
import { hash2 } from './random.js';
import { darkness } from './daynight.js';

export function drawRain(ctx, w, h, time, rain, wind) {
  if (rain < 0.02) return;
  const drops = Math.floor(rain * 420);
  const slant = 0.25 + wind * 0.35;
  ctx.strokeStyle = `rgba(190,210,230,${0.25 + rain * 0.25})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < drops; i += 1) {
    const speed = 700 + hash2(i, 1, 99) * 300;
    const x0 = hash2(i, 2, 99) * (w + 200) - 100;
    const y = ((hash2(i, 3, 99) * (h + 60) + time * speed) % (h + 60)) - 30;
    const x = x0 + y * slant;
    const len = 12 + hash2(i, 4, 99) * 10;
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * slant, y + len);
  }
  ctx.stroke();
  ctx.strokeStyle = `rgba(210,225,240,${0.3 * rain})`;
  ctx.beginPath();
  for (let i = 0; i < drops / 6; i += 1) {
    const k = (time * 3 + hash2(i, 5, 98)) % 1;
    const x = hash2(i, 6, 98) * w;
    const y = hash2(i, 7, 98) * h;
    ctx.moveTo(x + 4 * k + 1, y);
    ctx.ellipse(x, y, 4 * k + 1, 2 * k + 0.5, 0, 0, Math.PI * 2);
  }
  ctx.stroke();
}

/** Mist that gathers at dusk and dawn and in the rain. */
export function drawMist(ctx, w, h, worldTime, time, rain) {
  const d = darkness(worldTime);
  const amount = Math.min(0.5, rain * 0.25 + (d > 0.2 && d < 0.8 ? 0.18 : d >= 0.8 ? 0.1 : 0));
  if (amount < 0.02) return;
  for (let i = 0; i < 7; i += 1) {
    const x = ((hash2(i, 1, 77) * w + time * (8 + i * 3)) % (w + 600)) - 300;
    const y = hash2(i, 2, 77) * h;
    const r = 220 + hash2(i, 3, 77) * 200;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(200,210,225,${amount * 0.5})`);
    g.addColorStop(1, 'rgba(200,210,225,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
