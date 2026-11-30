// The ?shot= scenes: each plays the real rules forward from a fresh world, steered by the autopilot, and stops at
// the first moment that shows what the scene is for. The same seed always gives the same frame.
import { STEP } from './config.js';
import { stepWorld } from './world.js';
import { createPilot, pilotControls } from './autopilot.js';
import { dayPhase } from './daynight.js';
import { RECIPES } from './recipes.js';

const MAX_STEPS = 60 * 60 * 6;

/** The camp: a fire at the spawn point and an arc of palisade stakes on its wild side. */
export function campPlan() {
  return [
    { type: 'gather', item: 'wood', until: 3 },
    { type: 'gather', item: 'stone', until: 2 },
    { type: 'craft', recipe: 'axe' },
    { type: 'select', item: 'axe' },
    { type: 'gather', item: 'wood', until: 26 },
    { type: 'gather', item: 'stone', until: 6 },
    { type: 'gather', item: 'fiber', until: 4 },
    { type: 'gather', item: 'berries', until: 6 },
    { type: 'mark', name: 'gathered' },
    { type: 'craft', recipe: 'campfire' },
    { type: 'place', build: 'campfire', dx: 0, dy: 0 },
    { type: 'craft', recipe: 'wall' },
    { type: 'craft', recipe: 'wall' },
    { type: 'craft', recipe: 'wall' },
    { type: 'place', build: 'wall', dx: -62, dy: -40 },
    { type: 'place', build: 'wall', dx: -30, dy: -64 },
    { type: 'place', build: 'wall', dx: 4, dy: -72 },
    { type: 'place', build: 'wall', dx: 38, dy: -64 },
    { type: 'place', build: 'wall', dx: 66, dy: -40 },
    { type: 'mark', name: 'walled' },
    { type: 'craft', recipe: 'spear' },
    { type: 'craft', recipe: 'torch' },
    { type: 'gather', item: 'berries', until: 8 },
    { type: 'guard', until: 0.6, minFuel: 40, standY: 40 },
    { type: 'select', item: 'torch' },
    { type: 'guard', until: 0.7, minFuel: 70, standY: 40 },
    { type: 'select', item: 'spear' },
    { type: 'guard', until: 0.9, minFuel: 80, hunt: true, standY: 40 },
  ];
}

const p = (world) => world.player;
const near = (world, kind, r) => world.creatures.some((c) => c.kind === kind && Math.hypot(c.x - p(world).x, c.y - p(world).y) < r);

/** Each scene: when to stop, and the UI to show. */
const SCENES = {
  // The cover: the camp at dusk, the first gloomlings at the edge of the firelight.
  dusk: { stop: (w) => dayPhase(w.time) > 0.632 && near(w, 'gloom', 250) },
  // Daytime work: chopping with the axe while a Thornback charges in.
  day: { stop: (w, pilot) => pilot.marks.has('gathered') || (pilot.marks.has('axe') && near(w, 'boar', 300)) },
  // Deep night: spear out, gloomlings closing in around the fire.
  night: { stop: (w) => dayPhase(w.time) > 0.75 && w.creatures.filter((c) => c.kind === 'gloom' && Math.hypot(c.x - p(w).x, c.y - p(w).y) < 300).length >= 3 && p(w).swingT > 0.1 },
  // The crafting bench, mid-build.
  craft: { stop: (w, pilot) => pilot.marks.has('walled'), ui: { craftOpen: true, hover: RECIPES.findIndex((r) => r.id === 'spear') } },
};

/** Plays scene `name` into `world`; sets `ui` and returns the aim point to frame. */
export function stageShot(name, world, ui) {
  const scene = SCENES[name] ?? SCENES.dusk;
  const pilot = createPilot(world);
  pilot.tasks = campPlan();
  pilot.marks = new Set();
  let controls = null;
  for (let i = 0; i < MAX_STEPS && !world.over; i += 1) {
    while (pilot.tasks[0] && pilot.tasks[0].type === 'mark') pilot.marks.add(pilot.tasks.shift().name);
    controls = pilotControls(world, pilot, STEP);
    if (controls.craft === 'axe') pilot.marks.add('axe');
    stepWorld(world, controls, STEP);
    if (scene.stop(world, pilot)) break;
  }
  Object.assign(ui, { screen: 'play', craftOpen: false, hover: -1 }, scene.ui ?? {});
  return { x: controls ? controls.aimX : world.player.x, y: controls ? controls.aimY : world.player.y };
}
