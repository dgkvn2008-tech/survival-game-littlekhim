// The whole simulation: builds a world from a seed and advances it one fixed step at a time.
import { DAY_LENGTH, START_PHASE } from './config.js';
import { makeRandom } from './random.js';
import { T_GRASS, findSpawn, generateTerrain, tileAt } from './terrain.js';
import { buildNodeGrid, scatterNodes, updateNodes } from './nodes.js';
import { createInventory } from './items.js';
import { createPlayer, updatePlayer } from './player.js';
import { lightSources, updateBuilds } from './builds.js';
import { makeCreature, updateCreature, updateSpawns } from './creatures.js';
import { RECIPES, craft } from './recipes.js';
import { isNight, dayNumber } from './daynight.js';
import { EV_CRAFT, EV_DAWN, EV_DENY, EV_NIGHT, message, updateEffects } from './effects.js';
import { ITEMS } from './items.js';

export const NO_CONTROLS = { moveX: 0, moveY: 0, aimX: 0, aimY: 0, attack: false, place: false, eat: false, feed: false, select: null, craft: null };

export function createWorld(seed) {
  const rand = makeRandom(seed);
  const terrain = generateTerrain(seed);
  const spawn = findSpawn(terrain);
  const nodes = scatterNodes(terrain, rand, spawn);
  const world = {
    seed,
    rand,
    terrain,
    spawn,
    nodes,
    grid: buildNodeGrid(nodes),
    builds: [],
    creatures: [],
    drops: [],
    particles: [],
    floaters: [],
    messages: [],
    time: START_PHASE * DAY_LENGTH,
    player: createPlayer(spawn.x, spawn.y),
    inventory: createInventory(),
    shake: 0,
    hurtFlash: 0,
    over: false,
    spawnT: 0,
    events: 0,
    night: false,
    stats: { gathered: 0, kills: 0, built: 0 },
  };
  // A few boars already roam the island.
  for (let i = 0; i < 4; i += 1) {
    const a = rand() * Math.PI * 2;
    const d = 300 + rand() * 500;
    const x = spawn.x + Math.cos(a) * d;
    const y = spawn.y + Math.sin(a) * d;
    if (tileAt(terrain, x, y) >= T_GRASS) world.creatures.push(makeCreature(world, 'boar', x, y));
  }
  message(world, 'You wake on the shore of Kindlewild. Gather before dark.');
  return world;
}

/** Advances the world by `dt` seconds under `controls`; returns the EV_ flags raised this step. */
export function stepWorld(world, controls, dt) {
  world.events = 0;
  if (!world.over) {
    world.time += dt;
    if (controls.craft) {
      const recipe = RECIPES.find((r) => r.id === controls.craft);
      if (recipe && craft(world, recipe)) {
        world.events |= EV_CRAFT;
        message(world, `Crafted ${ITEMS[recipe.makes].name}.`, '#d9f2a0');
      } else world.events |= EV_DENY;
    }
    updatePlayer(world, controls, dt);
  }
  updateNodes(world, dt);
  updateBuilds(world, dt);
  updateSpawns(world, dt);
  const lights = lightSources(world);
  for (const c of world.creatures) updateCreature(world, c, dt, lights);
  world.creatures = world.creatures.filter((c) => !c.dead && c.hp > 0);

  const night = isNight(world.time);
  if (night && !world.night) {
    world.events |= EV_NIGHT;
    message(world, 'Night falls. Gloomlings stir beyond the light.', '#b9a6ff');
  } else if (!night && world.night) {
    world.events |= EV_DAWN;
    message(world, `Dawn of day ${dayNumber(world.time)}. The gloom burns away.`, '#ffe28a');
  }
  world.night = night;
  updateEffects(world, dt);
  return world.events;
}
