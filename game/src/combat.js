// The survivor's swing: it strikes the nearest creature in the arc ahead, or else gathers from the node there.
import { PLAYER } from './config.js';
import { CREATURE_DEFS } from './creatures.js';
import { NODE_DEFS, forNodesNear } from './nodes.js';
import { ITEMS, addItem, bestPower } from './items.js';
import { EV_GATHER, EV_HIT, EV_KILL, burst, floater, message } from './effects.js';

const ARC = (75 * Math.PI) / 180;

function inArc(p, x, y, reach) {
  const dx = x - p.x;
  const dy = y - p.y;
  const d = Math.hypot(dx, dy);
  if (d > reach) return Infinity;
  let diff = Math.abs(Math.atan2(dy, dx) - p.facing);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  return diff <= ARC || d < 18 ? d : Infinity;
}

const NODE_COLORS = { tree: '#a8743f', rock: '#b9b5a8', bush: '#d2354a', reeds: '#c9c07a' };

function strikeCreature(world, c) {
  const p = world.player;
  const dmg = bestPower(world.inventory, 'damage');
  c.hp -= dmg;
  c.hurtT = 0.3;
  c.aggro = true;
  const d = Math.max(1, Math.hypot(c.x - p.x, c.y - p.y));
  c.x += ((c.x - p.x) / d) * 14;
  c.y += ((c.y - p.y) / d) * 14;
  world.events |= EV_HIT;
  world.shake = Math.max(world.shake, 3);
  floater(world, c.x, c.y - 18, `${dmg}`, '#ffe28a');
  burst(world, c.x, c.y, c.kind === 'gloom' ? '#8f6bff' : '#c9483c', 7);
  if (c.hp <= 0 && !c.dead) {
    c.dead = true;
    world.events |= EV_KILL;
    world.stats.kills += 1;
    const def = CREATURE_DEFS[c.kind];
    if (def.meat > 0) world.drops.push({ id: 'meat', count: def.meat, x: c.x, y: c.y, t: 0 });
    burst(world, c.x, c.y, c.kind === 'gloom' ? '#b9a6ff' : '#e8d2b0', 14, 140);
  }
}

function gatherNode(world, node) {
  const def = NODE_DEFS[node.kind];
  node.hitT = 0.18;
  world.events |= EV_GATHER;
  burst(world, node.x, node.y - 6, NODE_COLORS[node.kind], 5);
  let gained = 0;
  if (node.kind === 'bush') {
    if (node.berries === 0) return;
    gained = node.berries;
    node.berries = 0;
    node.regrow = def.regrow;
  } else {
    const power = Math.min(node.hp, bestPower(world.inventory, 'gather'));
    node.hp -= power;
    gained = power;
    if (node.hp <= 0) node.gone = true;
  }
  const kept = addItem(world.inventory, def.yields, gained);
  world.stats.gathered += kept;
  if (kept > 0) floater(world, node.x, node.y - 24, `+${kept} ${ITEMS[def.yields].name}`, '#d9f2a0');
  else message(world, 'Your pack is full.', '#ffb37a');
}

/** One swing. Returns true when it hit anything. */
export function playerAttack(world) {
  const p = world.player;
  let target = null;
  let best = Infinity;
  for (const c of world.creatures) {
    if (c.dead) continue;
    const d = inArc(p, c.x, c.y, PLAYER.reach + c.r);
    if (d < best) {
      best = d;
      target = c;
    }
  }
  if (target) {
    strikeCreature(world, target);
    return true;
  }
  let node = null;
  best = Infinity;
  forNodesNear(world.grid, p.x, p.y, PLAYER.reach + 16, (n) => {
    const d = inArc(p, n.x, n.y, PLAYER.reach + n.r);
    if (d < best) {
      best = d;
      node = n;
    }
  });
  if (node) {
    gatherNode(world, node);
    return true;
  }
  return false;
}
