// What can be carried: materials, food, tools and things to build, and the eight-slot pack that holds them.

export const ITEMS = {
  wood: { name: 'Wood', kind: 'material', stack: 60 },
  stone: { name: 'Stone', kind: 'material', stack: 60 },
  fiber: { name: 'Fiber', kind: 'material', stack: 60 },
  berries: { name: 'Berries', kind: 'food', stack: 40, food: 12, heal: 0 },
  meat: { name: 'Raw meat', kind: 'food', stack: 20, food: 10, heal: -6 },
  roast: { name: 'Roast', kind: 'food', stack: 20, food: 38, heal: 12 },
  axe: { name: 'Flint axe', kind: 'tool', stack: 1, gather: 2, damage: 2 },
  spear: { name: 'Bone spear', kind: 'tool', stack: 1, gather: 1, damage: 4 },
  torch: { name: 'Torch', kind: 'tool', stack: 5, gather: 1, damage: 1 },
  campfire: { name: 'Campfire', kind: 'build', stack: 5 },
  wall: { name: 'Palisade', kind: 'build', stack: 20 },
};

/** The order a hungry survivor eats in: the best meal first. */
export const EAT_ORDER = ['roast', 'berries', 'meat'];

export const SLOTS = 8;

export function createInventory() {
  return { slots: Array.from({ length: SLOTS }, () => null), selected: 0 };
}

export function countItem(inv, id) {
  let n = 0;
  for (const slot of inv.slots) if (slot && slot.id === id) n += slot.count;
  return n;
}

/** Adds up to `n` of `id`, filling stacks then empty slots; returns how many fit. */
export function addItem(inv, id, n) {
  const stack = ITEMS[id].stack;
  let left = n;
  for (const slot of inv.slots) {
    if (left > 0 && slot && slot.id === id && slot.count < stack) {
      const put = Math.min(left, stack - slot.count);
      slot.count += put;
      left -= put;
    }
  }
  for (let i = 0; i < inv.slots.length && left > 0; i += 1) {
    if (inv.slots[i] === null) {
      const put = Math.min(left, stack);
      inv.slots[i] = { id, count: put };
      left -= put;
    }
  }
  return n - left;
}

/** Takes `n` of `id` if the pack holds that many; returns whether it did. */
export function removeItem(inv, id, n) {
  if (countItem(inv, id) < n) return false;
  let left = n;
  for (let i = inv.slots.length - 1; i >= 0 && left > 0; i -= 1) {
    const slot = inv.slots[i];
    if (slot && slot.id === id) {
      const take = Math.min(left, slot.count);
      slot.count -= take;
      left -= take;
      if (slot.count === 0) inv.slots[i] = null;
    }
  }
  return true;
}

export function selectedId(inv) {
  const slot = inv.slots[inv.selected];
  return slot ? slot.id : null;
}

/** The best tool the pack holds for a job: 'gather' or 'damage'; 1 bare-handed. */
export function bestPower(inv, job) {
  const held = selectedId(inv);
  if (held && ITEMS[held][job]) return ITEMS[held][job];
  let best = 1;
  for (const slot of inv.slots) if (slot && ITEMS[slot.id][job] && slot.id !== 'torch') best = Math.max(best, ITEMS[slot.id][job]);
  return best;
}
