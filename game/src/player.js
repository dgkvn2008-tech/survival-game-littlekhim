// The survivor: walking, hunger and health, eating, tending the fire, placing builds and burning torches.
import { FIRE, PLAYER, TORCH } from './config.js';
import { moveCircle, inShallows } from './physics.js';
import { EAT_ORDER, ITEMS, addItem, countItem, removeItem, selectedId } from './items.js';
import { BUILD_DEFS, canPlace, nearestLitFire, placeBuild } from './builds.js';
import { playerAttack } from './combat.js';
import { EV_DEATH, EV_DENY, EV_EAT, EV_FUEL, EV_PLACE, burst, floater, message } from './effects.js';

export function createPlayer(x, y) {
  return { x, y, facing: 0, health: PLAYER.maxHealth, hunger: PLAYER.maxHunger, attackT: 0, swingT: 0, hurtT: 0, walkT: 0, moving: false, torchBurn: TORCH.burnSeconds };
}

export function eatBest(world) {
  const p = world.player;
  for (const id of EAT_ORDER) {
    if (countItem(world.inventory, id) > 0) {
      removeItem(world.inventory, id, 1);
      const item = ITEMS[id];
      p.hunger = Math.min(PLAYER.maxHunger, p.hunger + item.food);
      p.health = Math.min(PLAYER.maxHealth, p.health + item.heal);
      floater(world, p.x, p.y - 26, `+${item.food} food`, '#ffcf6b');
      if (item.heal < 0) message(world, 'Raw meat turns your stomach. Roast it by a fire.', '#ffb37a');
      world.events |= EV_EAT;
      return true;
    }
  }
  message(world, 'Nothing to eat. Berry bushes grow in the grass.', '#ffb37a');
  world.events |= EV_DENY;
  return false;
}

export function feedFire(world) {
  const p = world.player;
  const fire = world.builds.find((b) => b.id === 'campfire' && Math.hypot(b.x - p.x, b.y - p.y) < 80);
  if (!fire) return false;
  if (!removeItem(world.inventory, 'wood', 1)) {
    message(world, 'The fire wants wood.', '#ffb37a');
    world.events |= EV_DENY;
    return false;
  }
  fire.fuel = Math.min(FIRE.maxFuel, fire.fuel + FIRE.fuelPerWood);
  burst(world, fire.x, fire.y - 8, '#ffb347', 10, 70);
  floater(world, fire.x, fire.y - 30, 'fire fed', '#ffcf6b');
  world.events |= EV_FUEL;
  return true;
}

/** Places the held build at the aim point, pulled in to the survivor's reach. */
export function placeHeld(world, aimX, aimY) {
  const p = world.player;
  const id = selectedId(world.inventory);
  if (!id || !BUILD_DEFS[id]) return false;
  let dx = aimX - p.x;
  let dy = aimY - p.y;
  const d = Math.hypot(dx, dy);
  if (d > PLAYER.placeReach) {
    dx = (dx / d) * PLAYER.placeReach;
    dy = (dy / d) * PLAYER.placeReach;
  }
  const x = p.x + dx;
  const y = p.y + dy;
  if (!canPlace(world, id, x, y)) {
    world.events |= EV_DENY;
    return false;
  }
  removeItem(world.inventory, id, 1);
  placeBuild(world, id, x, y);
  world.stats.built += 1;
  world.events |= EV_PLACE;
  burst(world, x, y, '#c8a06a', 8);
  return true;
}

export function updatePlayer(world, controls, dt) {
  const p = world.player;
  p.attackT = Math.max(0, p.attackT - dt);
  p.swingT = Math.max(0, p.swingT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);

  let mx = controls.moveX;
  let my = controls.moveY;
  const len = Math.hypot(mx, my);
  p.moving = len > 0;
  if (len > 0) {
    const speed = PLAYER.speed * (inShallows(world, p.x, p.y) ? 0.6 : 1);
    mx = (mx / len) * speed * dt;
    my = (my / len) * speed * dt;
    moveCircle(world, p, mx, my, PLAYER.radius);
    p.walkT += dt;
  }
  p.facing = Math.atan2(controls.aimY - p.y, controls.aimX - p.x);

  if (controls.select !== null && controls.select !== undefined) world.inventory.selected = controls.select;
  if (controls.attack && p.attackT === 0) {
    p.attackT = PLAYER.attackCooldown;
    p.swingT = 0.2;
    playerAttack(world);
  }
  if (controls.place) placeHeld(world, controls.aimX, controls.aimY);
  if (controls.eat) eatBest(world);
  if (controls.feed) feedFire(world);

  // A held torch burns down.
  if (selectedId(world.inventory) === 'torch') {
    p.torchBurn -= dt;
    if (p.torchBurn <= 0) {
      removeItem(world.inventory, 'torch', 1);
      p.torchBurn = TORCH.burnSeconds;
      message(world, 'Your torch gutters out.', '#ffb37a');
    }
  }

  // Hunger, starving and healing. Resting by a fire heals faster.
  p.hunger = Math.max(0, p.hunger - PLAYER.hungerPerSecond * dt);
  if (p.hunger === 0) p.health -= PLAYER.starveDamage * dt;
  else if (p.hunger > 35) {
    const byFire = nearestLitFire(world, p.x, p.y, 110) ? 2 : 1;
    p.health = Math.min(PLAYER.maxHealth, p.health + PLAYER.regen * byFire * dt);
  }

  // Pick up drops.
  for (const drop of world.drops) {
    drop.t += dt;
    if (Math.hypot(drop.x - p.x, drop.y - p.y) < PLAYER.pickupRadius) {
      const n = addDrop(world, drop);
      if (n > 0) floater(world, drop.x, drop.y - 16, `+${n} ${ITEMS[drop.id].name}`, '#ffd6c9');
    }
  }
  world.drops = world.drops.filter((d) => d.count > 0);

  if (p.health <= 0 && !world.over) {
    p.health = 0;
    world.over = true;
    world.events |= EV_DEATH;
    message(world, 'The wild takes you.', '#ff8a7a');
  }
}

function addDrop(world, drop) {
  const kept = addItem(world.inventory, drop.id, drop.count);
  drop.count -= kept;
  return kept;
}
