// The island: a height and moisture field on the map's tile corners, and each tile's ground kind.
import { MAP_H, MAP_W, TILE } from './config.js';
import { fbm } from './noise.js';

export const T_DEEP = 0;
export const T_SHALLOW = 1;
export const T_SAND = 2;
export const T_GRASS = 3;
export const T_FOREST = 4;
export const T_STONE = 5;

export const SEA_LEVEL = 0.34;
export const SHORE_LEVEL = 0.4;
export const BEACH_LEVEL = 0.44;
export const PEAK_LEVEL = 0.86;
export const FOREST_MOISTURE = 0.555;

/** The ground kind for a height and moisture. */
export function classify(h, m) {
  if (h < SEA_LEVEL) return T_DEEP;
  if (h < SHORE_LEVEL) return T_SHALLOW;
  if (h < BEACH_LEVEL) return T_SAND;
  if (h > PEAK_LEVEL) return T_STONE;
  if (m > FOREST_MOISTURE) return T_FOREST;
  return T_GRASS;
}

export function generateTerrain(seed) {
  const cols = MAP_W + 1;
  const height = new Float32Array(cols * (MAP_H + 1));
  const moisture = new Float32Array(cols * (MAP_H + 1));
  for (let y = 0; y <= MAP_H; y += 1) {
    for (let x = 0; x <= MAP_W; x += 1) {
      const nx = x / MAP_W - 0.5;
      const ny = y / MAP_H - 0.5;
      const d = Math.hypot(nx, ny) * 2;
      const i = y * cols + x;
      height[i] = fbm(x / 14, y / 14, seed, 5) * 0.75 + 0.45 - d * d * 0.9;
      moisture[i] = fbm(x / 10 + 50, y / 10, seed + 7, 3);
    }
  }
  const tiles = new Uint8Array(MAP_W * MAP_H);
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      const c = y * cols + x;
      const h = (height[c] + height[c + 1] + height[c + cols] + height[c + cols + 1]) / 4;
      const m = (moisture[c] + moisture[c + 1] + moisture[c + cols] + moisture[c + cols + 1]) / 4;
      tiles[y * MAP_W + x] = classify(h, m);
    }
  }
  return { seed, height, moisture, tiles };
}

/** Bilinear sample of a corner field at tile coordinates (u, v). */
export function sampleField(field, u, v) {
  const cols = MAP_W + 1;
  const x = Math.max(0, Math.min(MAP_W - 0.001, u));
  const y = Math.max(0, Math.min(MAP_H - 0.001, v));
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const i = iy * cols + ix;
  const top = field[i] + (field[i + 1] - field[i]) * fx;
  const bottom = field[i + cols] + (field[i + cols + 1] - field[i + cols]) * fx;
  return top + (bottom - top) * fy;
}

export function tileAt(terrain, wx, wy) {
  const tx = Math.floor(wx / TILE);
  const ty = Math.floor(wy / TILE);
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return T_DEEP;
  return terrain.tiles[ty * MAP_W + tx];
}

export function isLand(kind) {
  return kind >= T_SAND;
}

/** The grass tile nearest the island's middle, as a world point: where a new life begins. */
export function findSpawn(terrain) {
  const cx = MAP_W >> 1;
  const cy = MAP_H >> 1;
  for (let r = 0; r < MAP_W / 2; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const tx = cx + dx;
        const ty = cy + dy;
        if (terrain.tiles[ty * MAP_W + tx] === T_GRASS) return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
      }
    }
  }
  return { x: cx * TILE, y: cy * TILE };
}
