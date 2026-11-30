// Draws the ground: the island baked once to an image, then animated water glints and grass, flower and pebble detail.
import { MAP_H, MAP_W, TILE } from './config.js';
import { hash2 } from './random.js';
import { BEACH_LEVEL, FOREST_MOISTURE, PEAK_LEVEL, SEA_LEVEL, SHORE_LEVEL, T_FOREST, T_GRASS, T_SAND, T_SHALLOW, T_STONE, sampleField } from './terrain.js';

const PX = 16; // baked pixels per tile

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const band = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));

const DEEP = [22, 48, 74];
const SHALLOW = [46, 112, 122];
const SAND = [214, 194, 140];
const WET_SAND = [168, 150, 106];
const GRASS = [104, 140, 62];
const GRASS_DRY = [138, 150, 74];
const FOREST = [56, 96, 52];
const STONE = [116, 110, 98];

function groundColor(h, m, grain) {
  if (h < SEA_LEVEL) return mix(DEEP, SHALLOW, band(h, SEA_LEVEL - 0.12, SEA_LEVEL) * 0.6);
  if (h < SHORE_LEVEL) return mix(mix(DEEP, SHALLOW, 0.6), SHALLOW, band(h, SEA_LEVEL, SHORE_LEVEL));
  if (h < BEACH_LEVEL) return mix(WET_SAND, SAND, band(h, SHORE_LEVEL, SHORE_LEVEL + 0.015));
  let c = mix(GRASS_DRY, GRASS, band(m, 0.4, 0.52));
  c = mix(c, FOREST, band(m, FOREST_MOISTURE - 0.02, FOREST_MOISTURE + 0.03));
  c = mix(SAND, c, band(h, BEACH_LEVEL, BEACH_LEVEL + 0.02));
  c = mix(c, STONE, band(h, PEAK_LEVEL - 0.03, PEAK_LEVEL + 0.01));
  const g = 0.92 + grain * 0.16;
  return [c[0] * g, c[1] * g, c[2] * g];
}

/** Bakes the island to a canvas once: one smooth colour per baked pixel, with a foam line at the shore. */
export function bakeTerrain(terrain) {
  const canvas = document.createElement('canvas');
  canvas.width = MAP_W * PX;
  canvas.height = MAP_H * PX;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(canvas.width, canvas.height);
  for (let py = 0; py < canvas.height; py += 1) {
    for (let px = 0; px < canvas.width; px += 1) {
      const u = (px + 0.5) / PX;
      const v = (py + 0.5) / PX;
      const h = sampleField(terrain.height, u, v);
      const m = sampleField(terrain.moisture, u, v);
      const grain = hash2(px >> 1, py >> 1, terrain.seed) * 0.6 + hash2(px >> 3, py >> 3, terrain.seed + 1) * 0.4;
      let c = groundColor(h, m, grain);
      const foam = 1 - Math.min(1, Math.abs(h - SHORE_LEVEL) / 0.004);
      if (foam > 0) c = mix(c, [236, 240, 226], foam * 0.75);
      const i = (py * canvas.width + px) * 4;
      img.data[i] = c[0];
      img.data[i + 1] = c[1];
      img.data[i + 2] = c[2];
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** The visible tile rectangle for a camera, clamped to the map. */
export function visibleTiles(cam, viewW, viewH) {
  const halfW = viewW / 2 / cam.zoom;
  const halfH = viewH / 2 / cam.zoom;
  return {
    x0: Math.max(0, Math.floor((cam.x - halfW) / TILE) - 1),
    y0: Math.max(0, Math.floor((cam.y - halfH) / TILE) - 1),
    x1: Math.min(MAP_W - 1, Math.floor((cam.x + halfW) / TILE) + 1),
    y1: Math.min(MAP_H - 1, Math.floor((cam.y + halfH) / TILE) + 1),
  };
}

/** Draws the baked ground, then per-tile detail, in world space (the context already carries the camera). */
export function drawTerrain(ctx, world, baked, view, time, wind) {
  ctx.imageSmoothingEnabled = true;
  const sx = view.x0 * PX;
  const sy = view.y0 * PX;
  const sw = (view.x1 - view.x0 + 1) * PX;
  const sh = (view.y1 - view.y0 + 1) * PX;
  ctx.drawImage(baked, sx, sy, sw, sh, view.x0 * TILE, view.y0 * TILE, (sw / PX) * TILE, (sh / PX) * TILE);

  const seed = world.seed;
  for (let ty = view.y0; ty <= view.y1; ty += 1) {
    for (let tx = view.x0; tx <= view.x1; tx += 1) {
      const kind = world.terrain.tiles[ty * MAP_W + tx];
      const r = hash2(tx, ty, seed + 5);
      const bx = tx * TILE;
      const by = ty * TILE;
      if (kind <= T_SHALLOW) {
        // Glints that drift across open water.
        const phase = (time * 0.6 + r * 6.28) % 6.28;
        const a = Math.max(0, Math.sin(phase)) * (kind === T_SHALLOW ? 0.35 : 0.22);
        if (a > 0.02) {
          ctx.strokeStyle = `rgba(210,235,240,${a})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const gx = bx + 6 + r * 18;
          const gy = by + 8 + hash2(tx, ty, seed + 6) * 16;
          ctx.moveTo(gx, gy);
          ctx.quadraticCurveTo(gx + 4, gy - 2, gx + 9, gy);
          ctx.stroke();
        }
        continue;
      }
      if (kind === T_GRASS || kind === T_FOREST) {
        const tufts = kind === T_FOREST ? 2 : 3;
        for (let i = 0; i < tufts; i += 1) {
          const h1 = hash2(tx * 7 + i, ty * 13, seed + 9);
          const h2 = hash2(tx * 11, ty * 5 + i, seed + 10);
          const gx = bx + h1 * TILE;
          const gy = by + h2 * TILE;
          const sway = Math.sin(time * 2 + gx * 0.05) * 1.5 + wind * 2;
          ctx.strokeStyle = kind === T_FOREST ? 'rgba(30,60,30,0.55)' : 'rgba(60,96,38,0.7)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(gx - 3, gy);
          ctx.lineTo(gx - 3 + sway * 0.6, gy - 6);
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx + sway, gy - 8);
          ctx.moveTo(gx + 3, gy);
          ctx.lineTo(gx + 3 + sway * 0.6, gy - 5);
          ctx.stroke();
        }
        if (r < 0.12 && kind === T_GRASS) {
          const colors = ['#f2e8a0', '#e9a7c4', '#c9d8ff'];
          ctx.fillStyle = colors[Math.floor(r * 25) % 3];
          const fx = bx + hash2(tx, ty, seed + 11) * TILE;
          const fy = by + hash2(ty, tx, seed + 12) * TILE;
          for (let k = 0; k < 4; k += 1) {
            ctx.beginPath();
            ctx.arc(fx + Math.cos(k * 1.57) * 2.2, fy + Math.sin(k * 1.57) * 2.2, 1.8, 0, 6.28);
            ctx.fill();
          }
          ctx.fillStyle = '#f7c948';
          ctx.beginPath();
          ctx.arc(fx, fy, 1.4, 0, 6.28);
          ctx.fill();
        }
      } else if (kind === T_STONE) {
        // Cracks and loose scree on the bare stone.
        ctx.strokeStyle = 'rgba(58,52,44,0.55)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        const cx = bx + r * TILE;
        const cy = by + hash2(tx, ty, seed + 14) * TILE;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 6, cy + 4 - r * 8);
        ctx.lineTo(cx + 11, cy + 2);
        ctx.lineTo(cx + 15, cy + 7);
        ctx.stroke();
        for (let i = 0; i < 3; i += 1) {
          const px = bx + hash2(tx * 3 + i, ty, seed + 15) * TILE;
          const py = by + hash2(tx, ty * 3 + i, seed + 16) * TILE;
          ctx.fillStyle = i === 0 ? 'rgba(170,164,150,0.8)' : 'rgba(84,78,68,0.7)';
          ctx.beginPath();
          ctx.ellipse(px, py, 2.6 - i * 0.5, 1.8, r * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === T_SAND && r < 0.3) {
        ctx.fillStyle = 'rgba(120,104,80,0.45)';
        ctx.beginPath();
        ctx.ellipse(bx + r * 90 % TILE, by + hash2(tx, ty, seed + 13) * TILE, 2.5, 1.8, 0, 0, 6.28);
        ctx.fill();
      }
    }
  }
}
