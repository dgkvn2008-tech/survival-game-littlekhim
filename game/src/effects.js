// Feedback the rules raise: sound events, particles, floating text, screen shake and the message log.

export const EV_HIT = 1;
export const EV_GATHER = 2;
export const EV_HURT = 4;
export const EV_CRAFT = 8;
export const EV_PLACE = 16;
export const EV_EAT = 32;
export const EV_DEATH = 64;
export const EV_NIGHT = 128;
export const EV_DAWN = 256;
export const EV_KILL = 512;
export const EV_FUEL = 1024;
export const EV_DENY = 2048;

export function burst(world, x, y, color, n, speed = 90) {
  for (let i = 0; i < n; i += 1) {
    const a = world.rand() * Math.PI * 2;
    const s = speed * (0.4 + world.rand() * 0.8);
    world.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.5 + world.rand() * 0.4, max: 0.9, color, size: 2 + world.rand() * 2.5 });
  }
}

export function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.1 });
}

export function message(world, text, color = '#f3e6c4') {
  world.messages.push({ text, color, life: 5 });
  if (world.messages.length > 5) world.messages.shift();
}

export function updateEffects(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.vx *= 1 - 2 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const m of world.messages) m.life -= dt;
  world.messages = world.messages.filter((m) => m.life > 0);
  world.shake = Math.max(0, world.shake - dt * 18);
  world.hurtFlash = Math.max(0, world.hurtFlash - dt * 2);
}
