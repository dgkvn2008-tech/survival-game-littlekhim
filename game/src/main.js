// Kindlewild's entry point: sets up the canvas, runs the fixed-step loop, turns input into controls,
// and stages a ?shot= scene instead when one is asked for.
import { STEP } from './config.js';
import { NO_CONTROLS, createWorld, stepWorld } from './world.js';
import { createRenderer, drawFrame } from './render.js';
import { createCamera, screenToWorld, updateCamera } from './camera.js';
import { createInput, drainEvents, moveAxes } from './input.js';
import { playEvents, startAudio } from './audio.js';
import { stageShot } from './shots.js';
import { darkness } from './daynight.js';
import { rainAt } from './weather.js';
import { SLOTS } from './items.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed'));
const canvas = document.getElementById('game');
const status = document.getElementById('status');

function resize() {
  const dpr = shot ? 1 : Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
resize();
window.addEventListener('resize', resize);

let world = createWorld(seedParam || (shot ? 7 : (Date.now() % 1000000) + 1));
const renderer = createRenderer(canvas, world);
const cam = createCamera(world.player.x, world.player.y);
const ui = { screen: shot ? 'play' : 'title', craftOpen: false, hover: -1 };

if (shot) {
  const aim = stageShot(shot, world, ui);
  updateCamera(cam, world, aim.x, aim.y, canvas.height, 1);
  const frozen = world.time;
  const draw = () => {
    drawFrame(renderer, world, cam, ui, aim, frozen);
    requestAnimationFrame(draw);
  };
  draw();
  status.textContent = `Scene ${shot} staged`;
} else {
  const input = createInput(canvas);
  let last = performance.now();
  let acc = 0;
  let clock = 0;

  const hudPoint = (x, y) => {
    const { s, ox, oy } = renderer.hud;
    return { x: (x - ox) / s, y: (y - oy) / s };
  };
  const craftRowAt = (x, y) => {
    const h = hudPoint(x, y);
    return renderer.craftRects.findIndex((r) => h.x >= r.x && h.x <= r.x + r.w && h.y >= r.y && h.y <= r.y + r.h);
  };

  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += dt;
    const { presses, clicks, wheel } = drainEvents(input);
    const aim = screenToWorld(cam, input.mouseX, input.mouseY, canvas.width, canvas.height);

    if (ui.screen === 'title') {
      if (presses.length > 0 || clicks.length > 0) {
        ui.screen = 'play';
        startAudio();
        input.mouseDown = false;
      }
      world.time += dt * 4; // the title shows the day passing
    } else {
      const once = { ...NO_CONTROLS };
      for (const code of presses) {
        if (code === 'KeyC') ui.craftOpen = !ui.craftOpen;
        if (code === 'Escape') ui.craftOpen = false;
        if (code === 'KeyQ') once.eat = true;
        if (code === 'KeyE') once.feed = true;
        if (code.startsWith('Digit')) {
          const n = Number(code.slice(5)) - 1;
          if (n >= 0 && n < SLOTS) once.select = n;
        }
        if (code === 'KeyR' && world.over) {
          world = createWorld((Date.now() % 1000000) + 1);
          renderer.baked = createRenderer(canvas, world).baked;
        }
      }
      if (wheel !== 0) once.select = (world.inventory.selected + wheel + SLOTS) % SLOTS;
      for (const click of clicks) {
        const row = ui.craftOpen ? craftRowAt(click.x, click.y) : -1;
        if (row >= 0) {
          once.craft = ['axe', 'spear', 'campfire', 'wall', 'torch', 'roast'][row];
          input.mouseDown = false;
        } else if (click.button === 2) once.place = true;
      }
      ui.hover = ui.craftOpen ? craftRowAt(input.mouseX, input.mouseY) : -1;

      acc += dt;
      let first = true;
      while (acc >= STEP) {
        const move = moveAxes(input);
        const controls = {
          ...(first ? once : NO_CONTROLS),
          moveX: move.x,
          moveY: move.y,
          aimX: aim.x,
          aimY: aim.y,
          attack: input.mouseDown && ui.hover < 0,
        };
        first = false;
        const events = stepWorld(world, controls, STEP);
        playEvents(events, rainAt(world.seed, world.time), darkness(world.time));
        acc -= STEP;
      }
      if (first && (once.craft || once.select !== null || once.eat || once.feed || once.place)) stepWorld(world, { ...once, aimX: aim.x, aimY: aim.y }, 0);
    }
    updateCamera(cam, world, aim.x, aim.y, canvas.height, dt);
    drawFrame(renderer, world, cam, ui, aim, clock);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  status.textContent = 'Kindlewild: click or press any key to begin';
}
