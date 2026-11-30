// A simple survivor that plays by the same controls a person does: it works through a list of tasks (gather,
// craft, place, guard the fire), eats when hungry and strikes whatever hunts it. The ?shot= scenes use it.
import { PLAYER } from './config.js';
import { NODE_DEFS } from './nodes.js';
import { countItem } from './items.js';
import { NO_CONTROLS } from './world.js';
import { dayPhase } from './daynight.js';

export function createPilot(world) {
  return { tasks: [], stuckT: 0, lastX: world.player.x, lastY: world.player.y, sideT: 0, side: 1, skip: new Set(), target: null, tries: 0, builds: 0 };
}

function slotOf(world, id) {
  return world.inventory.slots.findIndex((s) => s && s.id === id);
}

function nearestNode(world, pilot, item) {
  const p = world.player;
  let best = null;
  let bestD = Infinity;
  for (const n of world.nodes) {
    if (n.gone || NODE_DEFS[n.kind].yields !== item || pilot.skip.has(n)) continue;
    if (n.kind === 'bush' && n.berries === 0) continue;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

function hunter(world, range) {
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

/** Steers toward (x, y), side-stepping when it has been stuck against something. */
function steer(world, pilot, c, x, y, dt) {
  const p = world.player;
  let mx = x - p.x;
  let my = y - p.y;
  const len = Math.hypot(mx, my) || 1;
  mx /= len;
  my /= len;
  if (pilot.sideT > 0) {
    pilot.sideT -= dt;
    const sx = -my * pilot.side;
    const sy = mx * pilot.side;
    mx = sx * 0.9 + mx * 0.3;
    my = sy * 0.9 + my * 0.3;
  }
  c.moveX = mx;
  c.moveY = my;
}

function trackStuck(world, pilot, dt, moving) {
  const p = world.player;
  const moved = Math.hypot(p.x - pilot.lastX, p.y - pilot.lastY);
  pilot.lastX = p.x;
  pilot.lastY = p.y;
  if (moving && moved < 0.5) pilot.stuckT += dt;
  else pilot.stuckT = Math.max(0, pilot.stuckT - dt);
  if (pilot.stuckT > 0.4) {
    pilot.stuckT = 0;
    pilot.sideT = 0.6;
    pilot.side = -pilot.side;
    pilot.tries += 1;
  }
}

/** The controls for the next step, advancing the task list as tasks finish. */
export function pilotControls(world, pilot, dt) {
  const p = world.player;
  const c = { ...NO_CONTROLS, aimX: p.x + Math.cos(p.facing) * 40, aimY: p.y + Math.sin(p.facing) * 40 };
  const task = pilot.tasks[0];

  if (p.hunger < 35 && (countItem(world.inventory, 'roast') + countItem(world.inventory, 'berries') > 0)) c.eat = true;

  // Reflex: strike whatever hunts it.
  const huntRange = task && task.type === 'guard' && task.hunt ? 170 : 80;
  const foe = hunter(world, huntRange);
  if (foe) {
    c.aimX = foe.x;
    c.aimY = foe.y;
    c.attack = true;
    const d = Math.hypot(foe.x - p.x, foe.y - p.y);
    if (d > PLAYER.reach * 0.8) steer(world, pilot, c, foe.x, foe.y, dt);
    trackStuck(world, pilot, dt, true);
    return c;
  }
  if (!task) return c;

  if (task.type === 'select') {
    const i = slotOf(world, task.item);
    if (i >= 0) c.select = i;
    pilot.tasks.shift();
  } else if (task.type === 'craft') {
    c.craft = task.recipe;
    pilot.tasks.shift();
  } else if (task.type === 'gather') {
    if (countItem(world.inventory, task.item) >= task.until) {
      pilot.tasks.shift();
      pilot.target = null;
      return c;
    }
    if (!pilot.target || pilot.target.gone || (pilot.target.kind === 'bush' && pilot.target.berries === 0)) {
      pilot.target = nearestNode(world, pilot, task.item);
      pilot.tries = 0;
    }
    const n = pilot.target;
    if (!n) {
      pilot.tasks.shift();
      return c;
    }
    if (pilot.tries > 6) {
      pilot.skip.add(n);
      pilot.target = null;
      return c;
    }
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    c.aimX = n.x;
    c.aimY = n.y;
    if (d > n.r + PLAYER.radius + 14) {
      steer(world, pilot, c, n.x, n.y, dt);
      trackStuck(world, pilot, dt, true);
    } else c.attack = true;
  } else if (task.type === 'place') {
    const tx = world.spawn.x + task.dx;
    const ty = world.spawn.y + task.dy;
    if (pilot.builds !== world.builds.length) {
      pilot.builds = world.builds.length;
      pilot.tasks.shift();
      pilot.tries = 0;
      return c;
    }
    const i = slotOf(world, task.build);
    if (i < 0) {
      pilot.tasks.shift();
      return c;
    }
    c.select = i;
    const d = Math.hypot(tx - p.x, ty - p.y);
    c.aimX = tx;
    c.aimY = ty;
    if (d > 60) {
      steer(world, pilot, c, tx, ty, dt);
      trackStuck(world, pilot, dt, true);
    } else if (d < 32) {
      steer(world, pilot, c, p.x * 2 - tx, p.y * 2 - ty, dt);
    } else {
      c.place = true;
      task.attempts = (task.attempts ?? 0) + 1;
      if (task.attempts > 30) {
        // Nudge the spot around until it fits.
        task.dx += Math.cos(task.attempts) * 6;
        task.dy += Math.sin(task.attempts) * 6;
      }
    }
  } else if (task.type === 'guard') {
    if (dayPhase(world.time) >= task.until) {
      pilot.tasks.shift();
      return c;
    }
    const fire = world.builds.find((b) => b.id === 'campfire');
    const hx = (fire ? fire.x : world.spawn.x) + (task.standX ?? 0);
    const hy = (fire ? fire.y : world.spawn.y) + (task.standY ?? 34);
    const d = Math.hypot(hx - p.x, hy - p.y);
    if (fire && fire.fuel < (task.minFuel ?? 60) && countItem(world.inventory, 'wood') > 0) {
      if (Math.hypot(fire.x - p.x, fire.y - p.y) > 60) steer(world, pilot, c, fire.x, fire.y, dt);
      else c.feed = true;
    } else if (d > 12) steer(world, pilot, c, hx, hy, dt);
    c.aimX = p.x + (task.lookX ?? 0);
    c.aimY = p.y + (task.lookY ?? -60);
    trackStuck(world, pilot, dt, d > 12);
  }
  return c;
}

