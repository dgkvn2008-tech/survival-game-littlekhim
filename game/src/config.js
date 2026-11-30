// Kindlewild's tuning: every number the rules read lives here.

export const TILE = 32; // world units per map tile
export const MAP_W = 96;
export const MAP_H = 96;
export const STEP = 1 / 60; // fixed simulation step, seconds
export const VIEW_TILES_HIGH = 15; // how many tiles tall the camera shows

export const DAY_LENGTH = 300; // seconds in one day and night
export const START_PHASE = 0.08; // the first morning
export const NIGHT_START = 0.62;
export const NIGHT_END = 0.95;

export const PLAYER = {
  radius: 11,
  speed: 150,
  maxHealth: 100,
  maxHunger: 100,
  hungerPerSecond: 0.5,
  starveDamage: 4, // health per second at zero hunger
  regen: 1.0, // health per second while fed
  attackCooldown: 0.38,
  reach: 48,
  pickupRadius: 30,
  placeReach: 80,
};

export const FIRE = {
  startFuel: 90,
  maxFuel: 160,
  fuelPerWood: 35,
  lightRadius: 200,
  rainBurn: 1.8, // rain makes a fire eat fuel this much faster
};

export const TORCH = { burnSeconds: 50, lightRadius: 130, fearShare: 0.45 };

export const SPAWN = {
  boarsBase: 4,
  boarsPerDay: 1,
  gloomsBase: 3,
  gloomsPerDay: 2,
  gloomsMax: 18,
  gloomEvery: 2.2, // seconds between gloomling arrivals at night
  ringNear: 470,
  ringFar: 620,
};
