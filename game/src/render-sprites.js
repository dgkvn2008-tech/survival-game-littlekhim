// Draws everything standing on the ground, sorted by depth: trees, rocks, bushes, reeds, builds, drops,
// creatures and the survivor; then the glowing parts (flames, gloomling eyes) after the dark is laid on.
import { TILE } from './config.js';
import { drawIcon } from './icons.js';
import { selectedId } from './items.js';
import { fireRadius } from './builds.js';

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,24,18,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function blob(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawTree(ctx, n, time, wind, player) {
  const shake = n.hitT > 0 ? Math.sin(n.hitT * 80) * 2.5 : 0;
  const sway = Math.sin(time * 1.3 + n.x * 0.02) * 1.5 + wind * 2.5 + shake;
  const scale = 0.85 + n.variant * 0.35;
  const dark = n.variant < 0.5;
  shadow(ctx, n.x + 6, n.y + 6, 20 * scale, 10 * scale);
  // See-through when the survivor stands behind the canopy.
  const behind = player.y < n.y && player.y > n.y - 52 * scale && Math.abs(player.x - n.x) < 26 * scale;
  ctx.globalAlpha = behind ? 0.45 : 1;
  ctx.fillStyle = '#5a3a20';
  ctx.fillRect(n.x - 3.5, n.y - 10, 7, 14);
  const base = dark ? ['#244a2c', '#2f5e34', '#3f7a3e'] : ['#2f5a2a', '#43763a', '#5c9446'];
  blob(ctx, n.x + sway * 0.4, n.y - 16 * scale, 19 * scale, base[0]);
  blob(ctx, n.x - 7 * scale + sway * 0.6, n.y - 22 * scale, 13 * scale, base[1]);
  blob(ctx, n.x + 8 * scale + sway * 0.6, n.y - 24 * scale, 12 * scale, base[1]);
  blob(ctx, n.x + sway, n.y - 30 * scale, 11 * scale, base[2]);
  blob(ctx, n.x - 4 * scale + sway, n.y - 33 * scale, 4.5 * scale, 'rgba(200,230,150,0.35)');
  ctx.globalAlpha = 1;
}

function drawRock(ctx, n) {
  const s = 0.85 + n.variant * 0.4;
  const shake = n.hitT > 0 ? Math.sin(n.hitT * 90) * 1.5 : 0;
  const x = n.x + shake;
  shadow(ctx, x + 3, n.y + 6, 16 * s, 7 * s);
  ctx.fillStyle = '#6f6c64';
  ctx.beginPath();
  ctx.moveTo(x - 15 * s, n.y + 5 * s);
  ctx.lineTo(x - 11 * s, n.y - 9 * s);
  ctx.lineTo(x + 2 * s, n.y - 15 * s);
  ctx.lineTo(x + 14 * s, n.y - 6 * s);
  ctx.lineTo(x + 15 * s, n.y + 6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9a968a';
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, n.y - 8 * s);
  ctx.lineTo(x + 2 * s, n.y - 14 * s);
  ctx.lineTo(x + 6 * s, n.y - 3 * s);
  ctx.lineTo(x - 6 * s, n.y);
  ctx.closePath();
  ctx.fill();
  if (n.hp < 6) {
    ctx.strokeStyle = 'rgba(40,36,30,0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 2 * s, n.y - 12 * s);
    ctx.lineTo(x + 2 * s, n.y - 4 * s);
    ctx.lineTo(x - 1 * s, n.y + 3 * s);
    ctx.stroke();
  }
}

function drawBush(ctx, n) {
  const shake = n.hitT > 0 ? Math.sin(n.hitT * 80) * 2 : 0;
  shadow(ctx, n.x + 2, n.y + 4, 13, 6);
  blob(ctx, n.x - 6 + shake, n.y - 4, 8, '#3c6e34');
  blob(ctx, n.x + 6 + shake, n.y - 4, 8, '#3c6e34');
  blob(ctx, n.x + shake, n.y - 9, 9, '#4e8640');
  if (n.berries > 0) {
    const spots = [[-6, -6], [4, -11], [7, -3], [-1, -2], [-3, -12]];
    for (let i = 0; i < Math.min(spots.length, n.berries + 2); i += 1) {
      blob(ctx, n.x + spots[i][0] + shake, n.y + spots[i][1], 2.6, '#d2354a');
      blob(ctx, n.x + spots[i][0] - 0.8 + shake, n.y + spots[i][1] - 0.8, 0.9, '#ffd0d8');
    }
  }
}

function drawReeds(ctx, n, time, wind) {
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    const sway = Math.sin(time * 2.2 + i + n.x) * 2 + wind * 3;
    ctx.strokeStyle = i % 2 ? '#8fa85a' : '#b7b06a';
    ctx.beginPath();
    ctx.moveTo(n.x + i * 3, n.y + 4);
    ctx.quadraticCurveTo(n.x + i * 3, n.y - 8, n.x + i * 4 + sway, n.y - 18 - Math.abs(i) * -2);
    ctx.stroke();
    if (i === 0 || i === 2) {
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(n.x + i * 4 + sway - 1.5, n.y - 22, 3, 7);
    }
  }
}

function drawFire(ctx, b, time) {
  shadow(ctx, b.x, b.y + 4, 18, 8);
  drawIcon(ctx, 'campfire', b.x, b.y, 34, b.fuel > 0 ? time : 0);
  if (b.fuel <= 0) {
    blob(ctx, b.x, b.y - 2, 6, '#3a3430');
  }
}

function drawWall(ctx, b, time) {
  const shake = b.hitT > 0 ? Math.sin(time * 90) * 1.5 : 0;
  shadow(ctx, b.x + 4, b.y + 6, 18, 7);
  ctx.save();
  ctx.translate(shake, 0);
  drawIcon(ctx, 'wall', b.x, b.y - 10, 40);
  ctx.restore();
  if (b.hp < b.maxHp) hpBar(ctx, b.x, b.y - 36, 26, b.hp / b.maxHp, '#c9a35a');
}

function hpBar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = 'rgba(16,14,12,0.7)';
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y, w * Math.max(0, frac), 3);
}

function drawBoar(ctx, c, time) {
  const moving = Math.hypot(c.vx, c.vy) > 1;
  const bob = moving ? Math.sin(time * 16 + c.seed * 9) * 1.5 : 0;
  shadow(ctx, c.x, c.y + 8, 17, 7);
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  const flip = Math.cos(c.facing) < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  // Legs.
  ctx.fillStyle = '#3a2618';
  const step = moving ? Math.sin(time * 16 + c.seed * 9) * 3 : 0;
  ctx.fillRect(-10 + step, 4, 4, 8);
  ctx.fillRect(6 - step, 4, 4, 8);
  // Body and the thorny ridge it is named for.
  ctx.fillStyle = c.hurtT > 0 ? '#f4e2d0' : '#6d4429';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hurtT > 0 ? '#fff' : '#d8c08a';
  for (let i = -3; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 5 - 2, -8);
    ctx.lineTo(i * 5 + 1, -17 - (i % 2 ? 2 : 0));
    ctx.lineTo(i * 5 + 4, -8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = c.hurtT > 0 ? '#f4e2d0' : '#5a3620';
  ctx.beginPath();
  ctx.ellipse(15, 2, 8, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#efe6d2';
  ctx.beginPath();
  ctx.moveTo(19, 5);
  ctx.lineTo(25, -2);
  ctx.lineTo(21, 6);
  ctx.closePath();
  ctx.fill();
  blob(ctx, 22, 3, 2.2, '#3a2618');
  blob(ctx, 16, -1, 1.8, c.aggro ? '#ff4a3a' : '#1a1210');
  ctx.restore();
  if (c.hp < c.maxHp) hpBar(ctx, c.x, c.y - 28, 28, c.hp / c.maxHp, '#e0503f');
}

function drawGloom(ctx, c, time) {
  const wob = Math.sin(time * 5 + c.seed * 20);
  shadow(ctx, c.x, c.y + 10, 13, 5);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.globalAlpha = c.hp < c.maxHp * 0.3 ? 0.65 : 0.92;
  // Trailing tendrils.
  ctx.strokeStyle = '#2a1d4a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    const a = c.facing + Math.PI + (i - 1.5) * 0.45;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(Math.cos(a) * 12 + wob * 3, Math.sin(a) * 12 + 6, Math.cos(a) * 20, Math.sin(a) * 16 + 8 + wob * 2);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(-3, -6, 2, 0, -2, 16);
  g.addColorStop(0, c.hurtT > 0 ? '#ffffff' : '#5a3f9a');
  g.addColorStop(1, '#170f2e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-13, 6);
  ctx.quadraticCurveTo(-16, -16 + wob * 2, 0, -18 - wob);
  ctx.quadraticCurveTo(16, -16 - wob * 2, 13, 6);
  ctx.quadraticCurveTo(0, 12, -13, 6);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  if (c.hp < c.maxHp) hpBar(ctx, c.x, c.y - 30, 24, c.hp / c.maxHp, '#9f86ff');
}

function drawPlayer(ctx, world, time) {
  const p = world.player;
  const bob = p.moving ? Math.abs(Math.sin(p.walkT * 11)) * 2 : 0;
  shadow(ctx, p.x, p.y + 9, 12, 5);
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  const hurt = p.hurtT > 0;
  // Feet.
  const step = p.moving ? Math.sin(p.walkT * 11) * 3 : 0;
  blob(ctx, -4 + step, 9, 3.2, '#3a2a1c');
  blob(ctx, 4 - step, 9, 3.2, '#3a2a1c');
  // Cloak and body.
  ctx.fillStyle = hurt ? '#ffd6c9' : '#2f6f6a';
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.quadraticCurveTo(-12, -6, 0, -8);
  ctx.quadraticCurveTo(12, -6, 10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c98a3a';
  ctx.fillRect(-9, 0, 18, 3);
  // Head with a hood.
  blob(ctx, 0, -13, 7.5, hurt ? '#fff' : '#e8b98a');
  ctx.fillStyle = hurt ? '#ffd6c9' : '#24564f';
  ctx.beginPath();
  ctx.arc(0, -14, 8.5, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(7, -10);
  ctx.lineTo(-7, -10);
  ctx.fill();
  const lookX = Math.cos(p.facing) * 2.5;
  const lookY = Math.sin(p.facing) * 1.5;
  blob(ctx, -2.5 + lookX, -12 + lookY, 1.2, '#1a1210');
  blob(ctx, 2.5 + lookX, -12 + lookY, 1.2, '#1a1210');
  ctx.restore();
  // The held thing swings around the facing.
  const held = selectedId(world.inventory);
  const swing = p.swingT > 0 ? (p.swingT / 0.2 - 0.5) * 1.8 : 0;
  const a = p.facing + swing;
  const hx = p.x + Math.cos(a) * 15;
  const hy = p.y - bob - 2 + Math.sin(a) * 12;
  if (held && held !== 'campfire' && held !== 'wall') drawIcon(ctx, held, hx, hy, 20, time);
  else blob(ctx, hx, hy, 3.5, '#e8b98a');
  if (p.swingT > 0) {
    ctx.strokeStyle = `rgba(255,248,220,${p.swingT * 3})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 2, 30, p.facing - 0.9, p.facing + 0.9);
    ctx.stroke();
  }
}

function drawDrop(ctx, d, time) {
  const bob = Math.sin(time * 4 + d.x) * 2;
  shadow(ctx, d.x, d.y + 6, 8, 3);
  drawIcon(ctx, d.id, d.x, d.y - 4 + bob, 18, time);
}

function inView(view, x, y) {
  return x > view.x0 * TILE - 60 && x < (view.x1 + 1) * TILE + 60 && y > view.y0 * TILE - 60 && y < (view.y1 + 1) * TILE + 80;
}

/** Draws every standing thing in view, lowest on screen last. */
export function drawSprites(ctx, world, view, time, wind) {
  const list = [];
  for (const n of world.nodes) if (!n.gone && inView(view, n.x, n.y)) list.push(n);
  for (const b of world.builds) if (inView(view, b.x, b.y)) list.push(b);
  for (const c of world.creatures) if (inView(view, c.x, c.y)) list.push(c);
  for (const d of world.drops) if (inView(view, d.x, d.y)) list.push(d);
  if (!world.over) list.push(world.player);
  list.sort((a, b) => a.y - b.y);
  for (const e of list) {
    if (e === world.player) drawPlayer(ctx, world, time);
    else if (e.isBuild) e.id === 'campfire' ? drawFire(ctx, e, time) : drawWall(ctx, e, time);
    else if (e.kind === 'tree') drawTree(ctx, e, time, wind, world.player);
    else if (e.kind === 'rock') drawRock(ctx, e);
    else if (e.kind === 'bush') drawBush(ctx, e);
    else if (e.kind === 'reeds') drawReeds(ctx, e, time, wind);
    else if (e.kind === 'boar') drawBoar(ctx, e, time);
    else if (e.kind === 'gloom') drawGloom(ctx, e, time);
    else if (e.id) drawDrop(ctx, e, time);
  }
}

/** The parts that glow through the dark: flames, embers and gloomling eyes. */
export function drawEmissive(ctx, world, view, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of world.builds) {
    if (b.id !== 'campfire' || b.fuel <= 0 || !inView(view, b.x, b.y)) continue;
    const r = fireRadius(b);
    const g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, r * 0.7);
    g.addColorStop(0, 'rgba(255,150,60,0.35)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - r, b.y - r, r * 2, r * 2);
    for (let i = 0; i < 3; i += 1) {
      const f = Math.sin(time * (9 + i * 3) + i) * 2.5;
      blob(ctx, b.x + (i - 1) * 4, b.y - 6 - i * 4 + f, 7 - i * 1.5, i === 2 ? 'rgba(255,240,180,0.8)' : 'rgba(255,140,40,0.7)');
    }
    // Rising embers.
    for (let i = 0; i < 6; i += 1) {
      const k = (time * 0.7 + i / 6) % 1;
      blob(ctx, b.x + Math.sin(i * 7 + time * 2) * 10 * k, b.y - 10 - k * 46, 1.6 * (1 - k), `rgba(255,200,90,${1 - k})`);
    }
  }
  const p = world.player;
  if (!world.over && selectedId(world.inventory) === 'torch') {
    const hx = p.x + Math.cos(p.facing) * 15;
    const hy = p.y - 2 + Math.sin(p.facing) * 12;
    blob(ctx, hx + 1, hy - 6, 5 + Math.sin(time * 15) * 1, 'rgba(255,150,50,0.5)');
  }
  for (const c of world.creatures) {
    if (c.kind !== 'gloom' || !inView(view, c.x, c.y)) continue;
    const ex = Math.cos(c.facing) * 3;
    const blink = Math.sin(time * 1.7 + c.seed * 40) > 0.96 ? 0.2 : 1;
    for (const side of [-1, 1]) {
      blob(ctx, c.x + side * 4.5 + ex, c.y - 7, 4.5, 'rgba(120,255,230,0.25)');
      ctx.fillStyle = `rgba(190,255,240,${blink})`;
      ctx.beginPath();
      ctx.ellipse(c.x + side * 4.5 + ex, c.y - 7, 2.2, 2.2 * blink + 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
