// Lays the dark over the world: a screen-sized shade in the colour of the hour, with every light cut out of it.
import { darkness, shadeColor } from './daynight.js';
import { lightSources } from './builds.js';

let shade = null;

/** Draws the night onto `ctx` (screen space). `toScreen(x, y)` maps world points; `zoom` scales radii. */
export function drawLighting(ctx, world, toScreen, zoom, w, h, time, rain) {
  const dark = Math.min(0.94, darkness(world.time) + rain * 0.12);
  if (dark < 0.01) return;
  if (!shade || shade.width !== w || shade.height !== h) {
    shade = document.createElement('canvas');
    shade.width = w;
    shade.height = h;
  }
  const s = shade.getContext('2d');
  const [r, g, b] = shadeColor(world.time);
  s.globalCompositeOperation = 'source-over';
  s.clearRect(0, 0, w, h);
  s.fillStyle = `rgba(${r},${g},${b},${dark})`;
  s.fillRect(0, 0, w, h);
  s.globalCompositeOperation = 'destination-out';
  for (const light of lightSources(world)) {
    const at = toScreen(light.x, light.y);
    const flicker = 1 + Math.sin(time * 11 + light.x) * 0.025 + Math.sin(time * 23) * 0.015;
    const radius = light.r * zoom * flicker;
    const grad = s.createRadialGradient(at.x, at.y, radius * 0.12, at.x, at.y, radius);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.85)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    s.fillStyle = grad;
    s.fillRect(at.x - radius, at.y - radius, radius * 2, radius * 2);
  }
  // The survivor always sees a little around themself.
  const p = toScreen(world.player.x, world.player.y);
  const near = 70 * zoom;
  const grad = s.createRadialGradient(p.x, p.y, 0, p.x, p.y, near);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  s.fillStyle = grad;
  s.fillRect(p.x - near, p.y - near, near * 2, near * 2);
  ctx.drawImage(shade, 0, 0);
}
