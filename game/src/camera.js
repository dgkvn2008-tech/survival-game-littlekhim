// The camera: follows the survivor, leans toward where they aim and toward the nearest threat, so danger shows early.
import { TILE, VIEW_TILES_HIGH } from './config.js';

export function createCamera(x, y) {
  return { x, y, zoom: 1.5 };
}

/** The creature closest to the survivor that is hunting them, within `range`; null if none. */
export function nearestThreat(world, range) {
  const p = world.player;
  let best = null;
  let bestD = range;
  for (const c of world.creatures) {
    if (c.kind === 'boar' && !c.aggro) continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

export function updateCamera(cam, world, aimX, aimY, viewH, dt) {
  cam.zoom = viewH / (VIEW_TILES_HIGH * TILE);
  const p = world.player;
  let tx = p.x + Math.max(-90, Math.min(90, (aimX - p.x) * 0.2));
  let ty = p.y + Math.max(-60, Math.min(60, (aimY - p.y) * 0.2));
  const threat = nearestThreat(world, 520);
  if (threat) {
    tx += (threat.x - p.x) * 0.18;
    ty += (threat.y - p.y) * 0.18;
  }
  const k = dt >= 1 ? 1 : Math.min(1, dt * 5);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
}

export function worldToScreen(cam, x, y, w, h) {
  return { x: (x - cam.x) * cam.zoom + w / 2, y: (y - cam.y) * cam.zoom + h / 2 };
}

export function screenToWorld(cam, sx, sy, w, h) {
  return { x: (sx - w / 2) / cam.zoom + cam.x, y: (sy - h / 2) / cam.zoom + cam.y };
}
