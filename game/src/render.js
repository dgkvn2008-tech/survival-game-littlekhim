// Composes one frame: ground, things, particles, the dark, weather, floating text, then the HUD on top.
import { bakeTerrain, drawTerrain, visibleTiles } from './render-terrain.js';
import { drawEmissive, drawSprites } from './render-sprites.js';
import { drawLighting } from './render-light.js';
import { drawMist, drawRain } from './render-weather.js';
import { UI_H, UI_W, drawFloaters, drawHud, drawParticles, drawPlacementGhost } from './render-hud.js';
import { worldToScreen } from './camera.js';
import { rainAt, windAt } from './weather.js';

export function createRenderer(canvas, world) {
  return { canvas, ctx: canvas.getContext('2d'), baked: bakeTerrain(world.terrain), craftRects: [], hud: { s: 1, ox: 0, oy: 0 } };
}

/** Draws `world` through `cam`; `time` is the animation clock, `aim` the mouse in world space. */
export function drawFrame(renderer, world, cam, ui, aim, time) {
  const { canvas, ctx } = renderer;
  const w = canvas.width;
  const h = canvas.height;
  const rain = rainAt(world.seed, world.time);
  const wind = windAt(world.seed, world.time);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#16304a';
  ctx.fillRect(0, 0, w, h);

  const shakeX = world.shake > 0 ? Math.sin(time * 70) * world.shake : 0;
  const shakeY = world.shake > 0 ? Math.cos(time * 53) * world.shake : 0;
  const view = visibleTiles(cam, w, h);
  ctx.setTransform(cam.zoom, 0, 0, cam.zoom, w / 2 - cam.x * cam.zoom + shakeX, h / 2 - cam.y * cam.zoom + shakeY);
  drawTerrain(ctx, world, renderer.baked, view, time, wind);
  if (ui.screen === 'play') drawPlacementGhost(ctx, world, aim.x, aim.y);
  drawSprites(ctx, world, view, time, wind);
  drawParticles(ctx, world);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const toScreen = (x, y) => worldToScreen(cam, x, y, w, h);
  drawLighting(ctx, world, toScreen, cam.zoom, w, h, time, rain);
  ctx.setTransform(cam.zoom, 0, 0, cam.zoom, w / 2 - cam.x * cam.zoom + shakeX, h / 2 - cam.y * cam.zoom + shakeY);
  drawEmissive(ctx, world, view, time);
  drawFloaters(ctx, world);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawRain(ctx, w, h, time, rain, wind);
  drawMist(ctx, w, h, world.time, time, rain);

  // The HUD lives in a 1280 by 720 frame, scaled to fit and centred.
  const s = Math.min(w / UI_W, h / UI_H);
  const ox = (w - UI_W * s) / 2;
  const oy = (h - UI_H * s) / 2;
  renderer.hud = { s, ox, oy };
  ctx.setTransform(s, 0, 0, s, ox, oy);
  const hudToScreen = (x, y) => {
    const p = toScreen(x, y);
    return { x: (p.x - ox) / s, y: (p.y - oy) / s };
  };
  renderer.craftRects = drawHud(ctx, world, ui, hudToScreen, time, rain);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
