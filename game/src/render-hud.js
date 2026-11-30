// The HUD, in carved-wood panels to match the world: health and hunger, the day dial, the pack, the message log,
// arrows toward threats off screen, the crafting bench, the build ghost and the title and game-over cards.
import { DAY_LENGTH, PLAYER } from './config.js';
import { dayNumber, dayPhase, phaseName, isNight } from './daynight.js';
import { ITEMS, SLOTS, countItem, selectedId } from './items.js';
import { RECIPES, missingFor } from './recipes.js';
import { BUILD_DEFS, canPlace, nearestLitFire } from './builds.js';
import { drawIcon } from './icons.js';

export const UI_W = 1280;
export const UI_H = 720;
const SERIF = "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif";
const INK = '#f3e6c4';
const AMBER = '#e8b04a';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 10);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(52,38,26,0.88)');
  g.addColorStop(1, 'rgba(30,22,16,0.9)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#9a7442';
  ctx.lineWidth = 2;
  ctx.stroke();
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 7);
  ctx.strokeStyle = 'rgba(232,176,74,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Nail heads in the corners.
  ctx.fillStyle = '#c9a35a';
  for (const [nx, ny] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px ${SERIF}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(10,8,6,0.75)';
  ctx.fillText(str, x + 1, y + 1.5);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function heart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.7, y - s * 0.15, x - s * 0.35, y - s * 0.65, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 0.35, y - s * 0.65, x + s * 0.7, y - s * 0.15, x, y + s * 0.35);
  ctx.fill();
}

function bar(ctx, x, y, w, h, frac, color, dim, pulse) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(12,10,8,0.8)';
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 0) {
    roundRect(ctx, x + 2, y + 2, Math.max(h - 4, fw), h - 4, (h - 4) / 2);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, color);
    g.addColorStop(1, dim);
    ctx.fillStyle = g;
    ctx.globalAlpha = pulse;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = 'rgba(255,240,200,0.12)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + (w * i) / 10, y + 3);
    ctx.lineTo(x + (w * i) / 10, y + h - 3);
    ctx.stroke();
  }
}

function drawVitals(ctx, world, time) {
  const p = world.player;
  panel(ctx, 16, 16, 300, 92);
  const lowHp = p.health < 30 ? 0.65 + Math.sin(time * 8) * 0.35 : 1;
  heart(ctx, 40, 44, 22, '#e0503f');
  bar(ctx, 60, 33, 200, 20, p.health / PLAYER.maxHealth, '#ef6a52', '#a8302a', lowHp);
  text(ctx, `${Math.ceil(p.health)}`, 286, 43, 16, INK, 'center');
  drawIcon(ctx, 'roast', 40, 80, 24);
  const starving = p.hunger < 20 ? 0.65 + Math.sin(time * 8) * 0.35 : 1;
  bar(ctx, 60, 69, 200, 20, p.hunger / PLAYER.maxHunger, '#f0b84a', '#a86a1e', starving);
  text(ctx, `${Math.ceil(p.hunger)}`, 286, 79, 16, INK, 'center');
}

function drawDayDial(ctx, world, time) {
  const cx = UI_W / 2;
  panel(ctx, cx - 130, 12, 260, 78);
  const phase = dayPhase(world.time);
  // The sky arc: the sun crosses by day, the moon by night.
  ctx.save();
  roundRect(ctx, cx - 112, 22, 84, 56, 8);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 22, 0, 78);
  const night = isNight(world.time);
  sky.addColorStop(0, night ? '#151a3a' : phase > 0.5 ? '#c86a3a' : '#6fa8d8');
  sky.addColorStop(1, night ? '#2a2550' : phase > 0.5 ? '#f0b06a' : '#cfe6f0');
  ctx.fillStyle = sky;
  ctx.fillRect(cx - 112, 22, 84, 56);
  const dayT = Math.min(1, phase / 0.64);
  const nightT = (phase - 0.62) / 0.36;
  const t = night ? nightT : dayT;
  const ax = cx - 106 + t * 72;
  const ay = 72 - Math.sin(t * Math.PI) * 40;
  if (night) {
    ctx.fillStyle = '#e8ecf8';
    ctx.beginPath();
    ctx.arc(ax, ay, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#151a3a';
    ctx.beginPath();
    ctx.arc(ax + 4, ay - 3, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 8; i += 1) ctx.fillRect(cx - 108 + ((i * 37) % 80), 26 + ((i * 23) % 30), 1.5, 1.5);
  } else {
    ctx.fillStyle = 'rgba(255,230,120,0.35)';
    ctx.beginPath();
    ctx.arc(ax, ay, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(ax, ay, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2c3a22';
  ctx.fillRect(cx - 112, 70, 84, 8);
  ctx.restore();
  text(ctx, `Day ${dayNumber(world.time)}`, cx + 34, 38, 22, AMBER, 'center', '700');
  const left = night ? (0.95 - phase) * DAY_LENGTH : phase < 0.62 ? (0.62 - phase) * DAY_LENGTH : 0;
  const label = night ? `Night · dawn in ${Math.ceil(left)}s` : `${phaseName(world.time)} · dark in ${Math.ceil(left)}s`;
  text(ctx, label, cx + 34, 64, 14, INK, 'center');
}

function drawWeatherBadge(ctx, rain, time) {
  if (rain < 0.15) return;
  const x = UI_W / 2 + 146;
  panel(ctx, x, 12, 112, 40);
  ctx.fillStyle = '#9fb4c8';
  ctx.beginPath();
  ctx.arc(x + 22, 30, 8, Math.PI, 0);
  ctx.arc(x + 32, 30, 6, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x + 14, 30, 24, 4);
  ctx.strokeStyle = '#9fd0f0';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    const k = (time * 2 + i / 3) % 1;
    ctx.beginPath();
    ctx.moveTo(x + 18 + i * 7, 37 + k * 6);
    ctx.lineTo(x + 16 + i * 7, 41 + k * 6);
    ctx.stroke();
  }
  text(ctx, 'Rain', x + 72, 32, 15, '#cfe2f0', 'center');
}

function drawFireGauge(ctx, world) {
  const fire = nearestLitFire(world, world.player.x, world.player.y, 200) ?? world.builds.find((b) => b.id === 'campfire' && Math.hypot(b.x - world.player.x, b.y - world.player.y) < 200);
  if (!fire) return;
  const x = UI_W / 2 - 130;
  panel(ctx, x, 94, 260, 36);
  drawIcon(ctx, 'campfire', x + 22, 113, 22, fire.fuel > 0 ? 1 : 0);
  bar(ctx, x + 40, 104, 150, 16, fire.fuel / 160, '#ffb347', '#c0501e', 1);
  text(ctx, fire.fuel > 0 ? 'E: feed fire' : 'Fire is out', x + 226, 112, 13, fire.fuel < 25 ? '#ffb37a' : INK, 'center');
}

export const HOTBAR = { slot: 58, gap: 6, y: UI_H - 82 };

function hotbarX(i) {
  const total = SLOTS * HOTBAR.slot + (SLOTS - 1) * HOTBAR.gap;
  return UI_W / 2 - total / 2 + i * (HOTBAR.slot + HOTBAR.gap);
}

function drawHotbar(ctx, world, time) {
  const inv = world.inventory;
  const total = SLOTS * HOTBAR.slot + (SLOTS - 1) * HOTBAR.gap;
  panel(ctx, UI_W / 2 - total / 2 - 12, HOTBAR.y - 12, total + 24, HOTBAR.slot + 24);
  for (let i = 0; i < SLOTS; i += 1) {
    const x = hotbarX(i);
    const y = HOTBAR.y;
    const sel = i === inv.selected;
    roundRect(ctx, x, y, HOTBAR.slot, HOTBAR.slot, 7);
    ctx.fillStyle = sel ? 'rgba(232,176,74,0.28)' : 'rgba(14,11,8,0.6)';
    ctx.fill();
    ctx.strokeStyle = sel ? AMBER : 'rgba(154,116,66,0.7)';
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.stroke();
    text(ctx, `${i + 1}`, x + 8, y + 10, 11, 'rgba(243,230,196,0.6)', 'center');
    const slot = inv.slots[i];
    if (slot) {
      drawIcon(ctx, slot.id, x + HOTBAR.slot / 2, y + HOTBAR.slot / 2 - 2, 34, time);
      if (slot.count > 1) text(ctx, `${slot.count}`, x + HOTBAR.slot - 7, y + HOTBAR.slot - 11, 15, '#fff', 'right', '700');
    }
  }
  const held = selectedId(inv);
  if (held) {
    const item = ITEMS[held];
    const hint = item.kind === 'build' ? 'right-click to build' : item.kind === 'food' ? 'Q to eat' : held === 'torch' ? 'lights the dark, burns out' : 'swing with left-click';
    text(ctx, `${item.name} — ${hint}`, UI_W / 2, HOTBAR.y - 26, 15, INK, 'center');
  }
}

function drawControls(ctx) {
  const lines = ['WASD move · Mouse aim · Click gather/strike', 'Right-click build · C craft · Q eat · E feed fire · 1-8 pack'];
  panel(ctx, 16, UI_H - 70, 360, 54);
  text(ctx, lines[0], 30, UI_H - 51, 13, 'rgba(243,230,196,0.85)');
  text(ctx, lines[1], 30, UI_H - 31, 13, 'rgba(243,230,196,0.85)');
}

function drawMessages(ctx, world) {
  let y = 30;
  for (let i = world.messages.length - 1; i >= 0; i -= 1) {
    const m = world.messages[i];
    ctx.globalAlpha = Math.min(1, m.life);
    text(ctx, m.text, UI_W - 24, y, 16, m.color, 'right');
    y += 24;
  }
  ctx.globalAlpha = 1;
}

/** Red and violet chevrons at the screen's edge pointing to hunters still out of sight. */
function drawThreatArrows(ctx, world, toScreen, time) {
  const margin = 46;
  for (const c of world.creatures) {
    if (c.kind === 'boar' && !c.aggro) continue;
    const s = toScreen(c.x, c.y);
    if (s.x > 0 && s.x < UI_W && s.y > 0 && s.y < UI_H) continue;
    const d = Math.hypot(c.x - world.player.x, c.y - world.player.y);
    if (d > 760) continue;
    const cx = UI_W / 2;
    const cy = UI_H / 2;
    const a = Math.atan2(s.y - cy, s.x - cx);
    const k = Math.min((cx - margin) / Math.abs(Math.cos(a) || 1e-6), (cy - margin) / Math.abs(Math.sin(a) || 1e-6));
    const x = cx + Math.cos(a) * k;
    const y = cy + Math.sin(a) * k;
    const pulse = 0.6 + Math.sin(time * 6 + d) * 0.3;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.globalAlpha = pulse * Math.max(0.35, 1 - d / 900);
    ctx.fillStyle = c.kind === 'gloom' ? '#a58cff' : '#ff6a4a';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -11);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-8, 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** The crafting bench; returns each recipe row's rectangle so clicks can find it. */
function drawCraftPanel(ctx, world, ui, time) {
  const w = 380;
  const rowH = 62;
  const x = UI_W - w - 20;
  const y = 150;
  const h = 64 + RECIPES.length * rowH;
  panel(ctx, x, y, w, h);
  text(ctx, 'Crafting Bench', x + 22, y + 28, 22, AMBER, 'left', '700');
  text(ctx, 'click to craft · C to close', x + w - 22, y + 30, 12, 'rgba(243,230,196,0.6)', 'right');
  const rects = [];
  RECIPES.forEach((r, i) => {
    const ry = y + 52 + i * rowH;
    const missing = missingFor(world, r);
    const ok = missing.length === 0;
    const hover = ui.hover === i;
    roundRect(ctx, x + 12, ry, w - 24, rowH - 6, 7);
    ctx.fillStyle = hover ? 'rgba(232,176,74,0.22)' : ok ? 'rgba(80,110,50,0.22)' : 'rgba(10,8,6,0.45)';
    ctx.fill();
    if (hover) {
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    drawIcon(ctx, r.makes, x + 40, ry + 28, 36, time);
    text(ctx, `${ITEMS[r.makes].name}${r.count > 1 ? ` ×${r.count}` : ''}`, x + 66, ry + 17, 17, ok ? INK : 'rgba(243,230,196,0.55)', 'left', '700');
    text(ctx, r.note, x + 66, ry + 39, 12, 'rgba(243,230,196,0.62)');
    let cx = x + w - 28;
    const costs = Object.entries(r.cost).reverse();
    for (const [id, n] of costs) {
      const have = countItem(world.inventory, id);
      text(ctx, `${n}`, cx, ry + 28, 15, have >= n ? '#bfe58a' : '#ff8a7a', 'right', '700');
      drawIcon(ctx, id, cx - 24, ry + 27, 22, time);
      cx -= 54;
    }
    if (r.needsFire) {
      drawIcon(ctx, 'campfire', cx - 6, ry + 27, 20, missing.includes('fire') ? 0 : time);
      if (missing.includes('fire')) text(ctx, '!', cx + 6, ry + 18, 14, '#ff8a7a', 'center', '700');
    }
    rects.push({ x: x + 12, y: ry, w: w - 24, h: rowH - 6 });
  });
  return rects;
}

/** A see-through copy of the held build where it would go: green if it fits, red if not. World space. */
export function drawPlacementGhost(ctx, world, aimX, aimY) {
  const id = selectedId(world.inventory);
  if (!id || !BUILD_DEFS[id] || world.over) return;
  const p = world.player;
  let dx = aimX - p.x;
  let dy = aimY - p.y;
  const d = Math.hypot(dx, dy);
  if (d > PLAYER.placeReach) {
    dx = (dx / d) * PLAYER.placeReach;
    dy = (dy / d) * PLAYER.placeReach;
  }
  const x = p.x + dx;
  const y = p.y + dy;
  const ok = canPlace(world, id, x, y);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = ok ? 'rgba(140,230,120,0.35)' : 'rgba(255,90,70,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, BUILD_DEFS[id].r + 4, (BUILD_DEFS[id].r + 4) * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  drawIcon(ctx, id, x, id === 'wall' ? y - 10 : y, id === 'wall' ? 40 : 34);
  ctx.restore();
}

function drawVignette(ctx, world) {
  const p = world.player;
  const hurt = Math.max(world.hurtFlash, p.health < 30 ? 0.5 : 0);
  const g = ctx.createRadialGradient(UI_W / 2, UI_H / 2, UI_H * 0.35, UI_W / 2, UI_H / 2, UI_H * 0.85);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, hurt > 0 ? `rgba(150,20,10,${0.25 + hurt * 0.35})` : 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, UI_W, UI_H);
}

function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(8,10,16,0.45)';
  ctx.fillRect(0, 0, UI_W, UI_H);
  text(ctx, 'KINDLEWILD', UI_W / 2, 250, 84, AMBER, 'center', '700');
  text(ctx, 'Gather by day. Keep the fire by night. Live to see the dawn.', UI_W / 2, 320, 22, INK, 'center');
  const a = 0.6 + Math.sin(time * 3) * 0.4;
  ctx.globalAlpha = a;
  text(ctx, 'Click or press any key to wake', UI_W / 2, 420, 20, '#fff', 'center');
  ctx.globalAlpha = 1;
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(20,6,6,0.6)';
  ctx.fillRect(0, 0, UI_W, UI_H);
  panel(ctx, UI_W / 2 - 260, 200, 520, 260);
  text(ctx, 'The wild takes you', UI_W / 2, 250, 40, '#ff8a7a', 'center', '700');
  const days = dayNumber(world.time);
  text(ctx, `You lived ${days} ${days === 1 ? 'day' : 'days'}`, UI_W / 2, 310, 24, INK, 'center');
  text(ctx, `Gathered ${world.stats.gathered} · Built ${world.stats.built} · Felled ${world.stats.kills}`, UI_W / 2, 350, 18, 'rgba(243,230,196,0.8)', 'center');
  text(ctx, 'Press R to wake again', UI_W / 2, 410, 20, AMBER, 'center');
}

/** Draws the HUD in a 1280 by 720 virtual frame (the context is already scaled to it). Returns craft row rects. */
export function drawHud(ctx, world, ui, toScreen, time, rain) {
  drawVignette(ctx, world);
  if (ui.screen === 'title') {
    drawTitle(ctx, time);
    return [];
  }
  drawThreatArrows(ctx, world, toScreen, time);
  drawVitals(ctx, world, time);
  drawDayDial(ctx, world, time);
  drawWeatherBadge(ctx, rain, time);
  drawFireGauge(ctx, world);
  drawMessages(ctx, world);
  drawHotbar(ctx, world, time);
  drawControls(ctx);
  const rects = ui.craftOpen ? drawCraftPanel(ctx, world, ui, time) : [];
  if (world.over) drawGameOver(ctx, world);
  return rects;
}

/** World-space floating text: pickups, damage and notes, readable over the dark. */
export function drawFloaters(ctx, world) {
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 2);
    text(ctx, f.text, f.x, f.y, 13, f.color, 'center', '700');
  }
  ctx.globalAlpha = 1;
}

export function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

