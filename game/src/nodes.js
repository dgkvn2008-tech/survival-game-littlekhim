// Resource nodes: the trees, rocks, berry bushes and reeds the island grows, and a tile grid to find them fast.
import { MAP_H, MAP_W, TILE } from './config.js';
import { T_FOREST, T_GRASS, T_SAND, T_SHALLOW, T_STONE } from './terrain.js';

export const NODE_DEFS = {
  tree: { hp: 5, r: 12, yields: 'wood', blocks: true },
  rock: { hp: 6, r: 13, yields: 'stone', blocks: true },
  bush: { hp: 1, r: 10, yields: 'berries', blocks: false, regrow: 70, per: 3 },
  reeds: { hp: 2, r: 8, yields: 'fiber', blocks: false },
};

/** Chance per tile kind of each node: [kind, chance] in the order tried. */
const SCATTER = {
  [T_FOREST]: [['tree', 0.3], ['bush', 0.05], ['rock', 0.02]],
  [T_GRASS]: [['tree', 0.05], ['bush', 0.05], ['rock', 0.025], ['reeds', 0.04]],
  [T_SAND]: [['reeds', 0.12], ['rock', 0.02]],
  [T_STONE]: [['rock', 0.3], ['tree', 0.03]],
};

function nearShallow(terrain, tx, ty) {
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const x = tx + dx;
      const y = ty + dy;
      if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && terrain.tiles[y * MAP_W + x] === T_SHALLOW) return true;
    }
  }
  return false;
}

export function makeNode(kind, x, y) {
  const def = NODE_DEFS[kind];
  return { kind, x, y, hp: def.hp, r: def.r, berries: kind === 'bush' ? def.per : 0, regrow: 0, hitT: 0, gone: false, variant: 0 };
}

export function scatterNodes(terrain, rand, spawn) {
  const nodes = [];
  for (let ty = 0; ty < MAP_H; ty += 1) {
    for (let tx = 0; tx < MAP_W; tx += 1) {
      const kind = terrain.tiles[ty * MAP_W + tx];
      const table = SCATTER[kind];
      const roll = rand();
      const x = (tx + 0.25 + rand() * 0.5) * TILE;
      const y = (ty + 0.25 + rand() * 0.5) * TILE;
      const variant = rand();
      if (!table || Math.hypot(x - spawn.x, y - spawn.y) < TILE * 2.2) continue;
      let acc = 0;
      for (const [nodeKind, chance] of table) {
        acc += chance;
        if (roll < acc) {
          if (nodeKind === 'reeds' && kind === T_SAND && !nearShallow(terrain, tx, ty)) break;
          const node = makeNode(nodeKind, x, y);
          node.variant = variant;
          nodes.push(node);
          break;
        }
      }
    }
  }
  return nodes;
}

/** One list of nodes per tile, so collision and targeting look only at a 3 by 3 block. */
export function buildNodeGrid(nodes) {
  const grid = Array.from({ length: MAP_W * MAP_H }, () => []);
  for (const node of nodes) addToGrid(grid, node);
  return grid;
}

export function addToGrid(grid, node) {
  const tx = Math.max(0, Math.min(MAP_W - 1, Math.floor(node.x / TILE)));
  const ty = Math.max(0, Math.min(MAP_H - 1, Math.floor(node.y / TILE)));
  grid[ty * MAP_W + tx].push(node);
}

/** Calls `visit(node)` for every live node in the tiles within `radius` world units of (x, y). */
export function forNodesNear(grid, x, y, radius, visit) {
  const x0 = Math.max(0, Math.floor((x - radius) / TILE));
  const x1 = Math.min(MAP_W - 1, Math.floor((x + radius) / TILE));
  const y0 = Math.max(0, Math.floor((y - radius) / TILE));
  const y1 = Math.min(MAP_H - 1, Math.floor((y + radius) / TILE));
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) {
      for (const node of grid[ty * MAP_W + tx]) if (!node.gone) visit(node);
    }
  }
}

/** Bushes grow their berries back. */
export function updateNodes(world, dt) {
  for (const node of world.nodes) {
    if (node.hitT > 0) node.hitT -= dt;
    if (node.kind === 'bush' && node.berries === 0) {
      node.regrow -= dt;
      if (node.regrow <= 0) node.berries = NODE_DEFS.bush.per;
    }
  }
}
