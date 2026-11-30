// Crafting: what each recipe costs and makes. Some need a lit campfire close by.
import { addItem, countItem, removeItem } from './items.js';
import { nearestLitFire } from './builds.js';

export const RECIPES = [
  { id: 'axe', makes: 'axe', count: 1, cost: { wood: 2, stone: 2 }, note: 'Chops and mines twice as fast' },
  { id: 'spear', makes: 'spear', count: 1, cost: { wood: 3, stone: 1, fiber: 1 }, note: 'Hits four times as hard' },
  { id: 'campfire', makes: 'campfire', count: 1, cost: { wood: 4, stone: 3 }, note: 'Light that gloomlings fear' },
  { id: 'wall', makes: 'wall', count: 2, cost: { wood: 3 }, note: 'Stakes that hold back beasts' },
  { id: 'torch', makes: 'torch', count: 1, cost: { wood: 1, fiber: 2 }, note: 'Carried light, burns out' },
  { id: 'roast', makes: 'roast', count: 1, cost: { meat: 1, berries: 1 }, needsFire: true, note: 'A real meal, by a fire' },
];

export const FIRE_CRAFT_RANGE = 90;

export function missingFor(world, recipe) {
  const missing = [];
  for (const [id, n] of Object.entries(recipe.cost)) if (countItem(world.inventory, id) < n) missing.push(id);
  if (recipe.needsFire && !nearestLitFire(world, world.player.x, world.player.y, FIRE_CRAFT_RANGE)) missing.push('fire');
  return missing;
}

/** Crafts `recipe` if it can: spends the cost and adds what it makes. Returns whether it did. */
export function craft(world, recipe) {
  if (missingFor(world, recipe).length > 0) return false;
  for (const [id, n] of Object.entries(recipe.cost)) removeItem(world.inventory, id, n);
  addItem(world.inventory, recipe.makes, recipe.count);
  return true;
}
