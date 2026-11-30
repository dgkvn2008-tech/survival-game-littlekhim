// The island's threats: Thornback boars that charge by day, and Gloomlings that rise at night and fear the light.
import { DAY_LENGTH, SPAWN } from './config.js';
import { dayNumber, isNight } from './daynight.js';
import { isLand, tileAt } from './terrain.js';
import { moveCircle } from './physics.js';
import { lightSources } from './builds.js';
import { EV_HURT, burst, floater } from './effects.js';

export const CREATURE_DEFS = {
  boar: { name: 'Thornback', hp: 9, speed: 96, wanderSpeed: 32, damage: 12, r: 14, sight: 190, meat: 2, wallDamage: 6 },
  gloom: { name: 'Gloomling', hp: 5, speed: 82, damage: 9, r: 12, sight: 1200, meat: 0, wallDamage: 3 },
};

export function makeCreature(world, kind, x, y) {
  const def = CREATURE_DEFS[kind];
  return { kind, x, y, hp: def.hp, maxHp: def.hp, r: def.r, facing: world.rand() * Math.PI * 2, attackT: 0, hurtT: 0, wanderT: 0, aggro: false, seed: world.rand(), dead: false, vx: 0, vy: 0 };
}

/** A land point on a ring around (x, y), out of every light; null after a few misses. */
function ringPoint(world, x, y, near, far, lights) {
  for (let tries = 0; tries < 12; tries += 1) {
    const a = world.rand() * Math.PI * 2;
    const d = near + world.rand() * (far - near);
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d;
    if (!isLand(tileAt(world.terrain, px, py))) continue;
    if (lights.some((l) => Math.hypot(px - l.x, py - l.y) < l.r)) continue;
    return { x: px, y: py };
  }
  return null;
}

export function updateSpawns(world, dt) {
  const p = world.player;
  const day = dayNumber(world.time);
  const lights = lightSources(world);
  const boars = world.creatures.filter((c) => c.kind === 'boar').length;
  const glooms = world.creatures.filter((c) => c.kind === 'gloom').length;
  world.spawnT -= dt;
  if (world.spawnT > 0) return;
  world.spawnT = SPAWN.gloomEvery;
  if (isNight(world.time)) {
    const want = Math.min(SPAWN.gloomsMax, SPAWN.gloomsBase + SPAWN.gloomsPerDay * (day - 1) + (world.time % DAY_LENGTH > DAY_LENGTH * 0.75 ? 2 : 0));
    if (glooms < want) {
      const at = ringPoint(world, p.x, p.y, SPAWN.ringNear, SPAWN.ringFar, lights);
      if (at) world.creatures.push(makeCreature(world, 'gloom', at.x, at.y));
    }
  } else if (boars < SPAWN.boarsBase + SPAWN.boarsPerDay * (day - 1) && world.rand() < 0.25) {
    const at = ringPoint(world, p.x, p.y, SPAWN.ringFar, SPAWN.ringFar * 1.6, []);
    if (at) world.creatures.push(makeCreature(world, 'boar', at.x, at.y));
  }
}

/** Where a gloomling must not go: the light it is inside, if any, scaled by that light's fear share. */
function lightRepelling(lights, x, y) {
  for (const l of lights) if (Math.hypot(x - l.x, y - l.y) < l.r * l.fear) return l;
  return null;
}

export function updateCreature(world, c, dt, lights) {
  const def = CREATURE_DEFS[c.kind];
  const p = world.player;
  c.attackT = Math.max(0, c.attackT - dt);
  c.hurtT = Math.max(0, c.hurtT - dt);
  const night = isNight(world.time);
  const toP = Math.hypot(p.x - c.x, p.y - c.y);
  let mx = 0;
  let my = 0;
  let speed = def.speed;

  if (c.kind === 'gloom') {
    if (!night) {
      // Daylight unmakes them.
      c.hp -= dt * 2.5;
      if (world.rand() < dt * 8) burst(world, c.x, c.y, '#7d5cff', 2, 40);
    }
    // Every so often one gathers its nerve and darts through the light to bite, then flees.
    c.dartT = (c.dartT ?? 4 + c.seed * 8) - dt;
    if (c.dartT <= 0 && toP < 280 && !world.over) {
      c.darting = 1.6;
      c.dartT = 7 + world.rand() * 7;
    }
    c.darting = Math.max(0, (c.darting ?? 0) - dt);
    if (c.attackT > 0.5) c.darting = 0;
    const light = c.darting > 0 ? null : lightRepelling(lights, c.x, c.y);
    const side = c.seed < 0.5 ? 1 : -1;
    if (light) {
      // Pushed out of the light, it circles the edge.
      const d = Math.max(1, Math.hypot(c.x - light.x, c.y - light.y));
      const ox = (c.x - light.x) / d;
      const oy = (c.y - light.y) / d;
      mx = ox * 0.7 - oy * side * 0.7;
      my = oy * 0.7 + ox * side * 0.7;
      speed *= 1.2;
    } else if (!world.over) {
      mx = (p.x - c.x) / Math.max(1, toP);
      my = (p.y - c.y) / Math.max(1, toP);
      if (c.darting > 0) speed *= 1.35;
      else {
        // Stalk along the edge of a light instead of walking into it.
        const ahead = lightRepelling(lights, c.x + mx * 24, c.y + my * 24);
        if (ahead) {
          const tx = -my * side;
          const ty = mx * side;
          mx = tx;
          my = ty;
          speed *= 0.6;
        }
      }
    }
  } else {
    if (!c.aggro && !night && toP < def.sight && !world.over) c.aggro = true;
    if (c.aggro && (toP > def.sight * 2.2 || world.over)) c.aggro = false;
    if (c.aggro) {
      mx = (p.x - c.x) / Math.max(1, toP);
      my = (p.y - c.y) / Math.max(1, toP);
    } else {
      c.wanderT -= dt;
      if (c.wanderT <= 0) {
        c.wanderT = 2 + world.rand() * 3;
        c.facing = world.rand() * Math.PI * 2;
        c.resting = world.rand() < 0.4;
      }
      if (!c.resting) {
        mx = Math.cos(c.facing);
        my = Math.sin(c.facing);
      }
      speed = def.wanderSpeed;
    }
  }

  if (c.hurtT > 0.15) speed *= 0.3;
  const len = Math.hypot(mx, my);
  if (len > 0) {
    c.facing = Math.atan2(my, mx);
    c.vx = (mx / len) * speed;
    c.vy = (my / len) * speed;
  } else {
    c.vx = 0;
    c.vy = 0;
  }
  const pushed = moveCircle(world, c, c.vx * dt, c.vy * dt, c.r);
  if (pushed && pushed.id === 'wall' && (c.aggro || c.kind === 'gloom')) {
    pushed.hp -= def.wallDamage * dt;
    pushed.hitT = 0.1;
  }

  // Bite on contact.
  if (!world.over && c.attackT === 0 && toP < c.r + 11 + 6 && (c.kind === 'gloom' || c.aggro)) {
    c.attackT = 1.1;
    p.health -= def.damage;
    p.hurtT = 0.35;
    const kx = (p.x - c.x) / Math.max(1, toP);
    const ky = (p.y - c.y) / Math.max(1, toP);
    moveCircle(world, p, kx * 18, ky * 18, 11);
    world.shake = Math.max(world.shake, 7);
    world.hurtFlash = 1;
    world.events |= EV_HURT;
    floater(world, p.x, p.y - 20, `-${def.damage}`, '#ff6b5a');
    burst(world, p.x, p.y, '#e0503f', 6);
  }
}
