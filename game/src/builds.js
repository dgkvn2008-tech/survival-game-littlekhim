// Things the survivor builds: campfires that burn fuel and cast light, palisade stakes that hold beasts back.
import { FIRE, TORCH } from './config.js';
import { isLand, tileAt } from './terrain.js';
import { forObstaclesNear } from './physics.js';
import { selectedId } from './items.js';
import { rainAt } from './weather.js';

export const BUILD_DEFS = {
  campfire: { r: 14, hp: 40 },
  wall: { r: 15, hp: 30 },
};

/** Whether a build of `id` fits at (x, y): on land, clear of every solid thing and of the survivor. */
export function canPlace(world, id, x, y) {
  if (!isLand(tileAt(world.terrain, x, y))) return false;
  const r = BUILD_DEFS[id].r;
  let clear = true;
  forObstaclesNear(world, x, y, r + 20, (ox, oy, or) => {
    if (Math.hypot(x - ox, y - oy) < r + or - 4) clear = false;
  });
  const p = world.player;
  if (Math.hypot(x - p.x, y - p.y) < r + 12) clear = false;
  return clear;
}

export function placeBuild(world, id, x, y) {
  const def = BUILD_DEFS[id];
  const build = { id, x, y, r: def.r, hp: def.hp, maxHp: def.hp, fuel: id === 'campfire' ? FIRE.startFuel : 0, isBuild: true, hitT: 0 };
  world.builds.push(build);
  return build;
}

/** How far a campfire's light reaches now: it shrinks as the fuel runs low. */
export function fireRadius(build) {
  if (build.fuel <= 0) return 0;
  return FIRE.lightRadius * (0.45 + 0.55 * Math.min(1, build.fuel / 70));
}

export function updateBuilds(world, dt) {
  const rain = rainAt(world.seed, world.time);
  for (const build of world.builds) {
    if (build.hitT > 0) build.hitT -= dt;
    if (build.id === 'campfire' && build.fuel > 0) build.fuel = Math.max(0, build.fuel - dt * (1 + rain * (FIRE.rainBurn - 1)));
  }
  world.builds = world.builds.filter((b) => b.hp > 0);
}

export function nearestLitFire(world, x, y, range) {
  let best = null;
  let bestD = range;
  for (const build of world.builds) {
    if (build.id !== 'campfire' || build.fuel <= 0) continue;
    const d = Math.hypot(build.x - x, build.y - y);
    if (d < bestD) {
      bestD = d;
      best = build;
    }
  }
  return best;
}

/** Every light in the world: { x, y, r, fear } where fear is the share of r gloomlings will not cross. */
export function lightSources(world) {
  const lights = [];
  for (const build of world.builds) {
    if (build.id === 'campfire' && build.fuel > 0) lights.push({ x: build.x, y: build.y, r: fireRadius(build), fear: 0.85, warm: 1 });
  }
  const p = world.player;
  if (!world.over && selectedId(world.inventory) === 'torch') lights.push({ x: p.x, y: p.y, r: TORCH.lightRadius, fear: TORCH.fearShare, warm: 0.8 });
  return lights;
}
