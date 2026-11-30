// Moving round bodies through the world: deep water stops them, trees, rocks and builds push them out.
import { T_DEEP, T_SHALLOW, tileAt } from './terrain.js';
import { NODE_DEFS, forNodesNear } from './nodes.js';

function blockedByWater(world, x, y) {
  return tileAt(world.terrain, x, y) === T_DEEP;
}

export function inShallows(world, x, y) {
  return tileAt(world.terrain, x, y) === T_SHALLOW;
}

/** Calls `visit(x, y, r, thing)` for each solid thing near (x, y). */
export function forObstaclesNear(world, x, y, radius, visit) {
  forNodesNear(world.grid, x, y, radius + 20, (node) => {
    if (NODE_DEFS[node.kind].blocks) visit(node.x, node.y, node.r, node);
  });
  for (const build of world.builds) {
    if (Math.abs(build.x - x) < radius + 40 && Math.abs(build.y - y) < radius + 40) visit(build.x, build.y, build.r, build);
  }
}

/**
 * Moves `body` (with x, y) of radius `r` by (dx, dy), one axis at a time against water, then out of every
 * obstacle it overlaps. Returns the last build it pushed against, or null.
 */
export function moveCircle(world, body, dx, dy, r) {
  if (!blockedByWater(world, body.x + dx, body.y)) body.x += dx;
  if (!blockedByWater(world, body.x, body.y + dy)) body.y += dy;
  let pushedBy = null;
  forObstaclesNear(world, body.x, body.y, r + 32, (ox, oy, or, thing) => {
    const ex = body.x - ox;
    const ey = body.y - oy;
    const d = Math.hypot(ex, ey);
    const min = r + or;
    if (d < min) {
      const nx = d > 0.001 ? ex / d : 1;
      const ny = d > 0.001 ? ey / d : 0;
      body.x = ox + nx * min;
      body.y = oy + ny * min;
      if (thing.isBuild) pushedBy = thing;
    }
  });
  return pushedBy;
}
