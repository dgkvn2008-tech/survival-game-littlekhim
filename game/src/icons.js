// Item icons, drawn with canvas paths in the same hand-cut style as the world, for the pack, drops and crafting.

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const DRAW = {
  wood(ctx, s) {
    ctx.rotate(-0.5);
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(-s * 0.42, -s * 0.16, s * 0.84, s * 0.32);
    ctx.fillStyle = '#5e381c';
    ctx.fillRect(-s * 0.42, -s * 0.04, s * 0.84, s * 0.05);
    circle(ctx, s * 0.42, 0, s * 0.16, '#d9a865');
    circle(ctx, s * 0.42, 0, s * 0.07, '#a8743f');
  },
  stone(ctx, s) {
    ctx.fillStyle = '#8d8a80';
    ctx.beginPath();
    ctx.moveTo(-s * 0.36, s * 0.2);
    ctx.lineTo(-s * 0.26, -s * 0.18);
    ctx.lineTo(s * 0.08, -s * 0.32);
    ctx.lineTo(s * 0.38, -s * 0.06);
    ctx.lineTo(s * 0.3, s * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b8b4a6';
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, -s * 0.12);
    ctx.lineTo(s * 0.08, -s * 0.26);
    ctx.lineTo(s * 0.04, -s * 0.04);
    ctx.closePath();
    ctx.fill();
  },
  fiber(ctx, s) {
    ctx.strokeStyle = '#a9c46a';
    ctx.lineWidth = s * 0.07;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.06, s * 0.36);
      ctx.quadraticCurveTo(i * s * 0.2, 0, i * s * 0.12 + s * 0.1, -s * 0.36);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a5c2e';
    ctx.fillRect(-s * 0.16, s * 0.04, s * 0.32, s * 0.08);
  },
  berries(ctx, s) {
    circle(ctx, -s * 0.12, s * 0.06, s * 0.17, '#b3203a');
    circle(ctx, s * 0.14, s * 0.1, s * 0.17, '#d2354a');
    circle(ctx, 0, -s * 0.14, s * 0.17, '#e0465c');
    circle(ctx, -s * 0.04, -s * 0.2, s * 0.05, '#ffd0d8');
    ctx.fillStyle = '#4f8a3a';
    ctx.beginPath();
    ctx.ellipse(s * 0.16, -s * 0.3, s * 0.16, s * 0.07, -0.5, 0, Math.PI * 2);
    ctx.fill();
  },
  meat(ctx, s) {
    ctx.rotate(0.6);
    circle(ctx, -s * 0.08, 0, s * 0.27, '#c8505a');
    circle(ctx, -s * 0.12, -s * 0.06, s * 0.12, '#e8828a');
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(s * 0.14, -s * 0.05, s * 0.24, s * 0.1);
    circle(ctx, s * 0.4, -s * 0.06, s * 0.07, '#efe6d2');
    circle(ctx, s * 0.4, s * 0.06, s * 0.07, '#efe6d2');
  },
  roast(ctx, s) {
    ctx.rotate(0.6);
    circle(ctx, -s * 0.08, 0, s * 0.27, '#8a4a22');
    circle(ctx, -s * 0.14, -s * 0.08, s * 0.11, '#c27a3a');
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(s * 0.14, -s * 0.05, s * 0.24, s * 0.1);
    circle(ctx, s * 0.4, -s * 0.06, s * 0.07, '#efe6d2');
    circle(ctx, s * 0.4, s * 0.06, s * 0.07, '#efe6d2');
  },
  axe(ctx, s) {
    ctx.rotate(-0.7);
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(-s * 0.05, -s * 0.42, s * 0.1, s * 0.84);
    ctx.fillStyle = '#6f6c66';
    ctx.beginPath();
    ctx.moveTo(s * 0.04, -s * 0.36);
    ctx.quadraticCurveTo(s * 0.42, -s * 0.36, s * 0.38, -s * 0.06);
    ctx.lineTo(s * 0.04, -s * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9c4b4';
    ctx.fillRect(s * 0.3, -s * 0.32, s * 0.06, s * 0.24);
  },
  spear(ctx, s) {
    ctx.rotate(-0.8);
    ctx.fillStyle = '#9a6a3a';
    ctx.fillRect(-s * 0.04, -s * 0.3, s * 0.08, s * 0.76);
    ctx.fillStyle = '#e8e0c8';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(s * 0.11, -s * 0.26);
    ctx.lineTo(-s * 0.11, -s * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a9c46a';
    ctx.fillRect(-s * 0.07, -s * 0.26, s * 0.14, s * 0.06);
  },
  torch(ctx, s, t = 0) {
    ctx.rotate(0.25);
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(-s * 0.06, -s * 0.12, s * 0.12, s * 0.52);
    ctx.fillStyle = '#a9c46a';
    ctx.fillRect(-s * 0.09, -s * 0.16, s * 0.18, s * 0.08);
    const f = Math.sin(t * 14) * s * 0.03;
    circle(ctx, 0, -s * 0.28 + f, s * 0.16, '#ff8a2a');
    circle(ctx, 0, -s * 0.26, s * 0.09, '#ffe28a');
  },
  campfire(ctx, s, t = 0) {
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      circle(ctx, Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.22 + s * 0.12, s * 0.08, '#8d8a80');
    }
    ctx.fillStyle = '#6b3f1f';
    ctx.save();
    ctx.rotate(0.5);
    ctx.fillRect(-s * 0.3, -s * 0.04, s * 0.6, s * 0.1);
    ctx.rotate(-1);
    ctx.fillRect(-s * 0.3, -s * 0.04, s * 0.6, s * 0.1);
    ctx.restore();
    const f = Math.sin(t * 12) * s * 0.03;
    circle(ctx, 0, -s * 0.06 + f, s * 0.18, '#ff7a1a');
    circle(ctx, 0, -s * 0.02, s * 0.1, '#ffe28a');
  },
  wall(ctx, s) {
    for (let i = -1; i <= 1; i += 1) {
      const x = i * s * 0.22;
      ctx.fillStyle = i === 0 ? '#9a6a3a' : '#7f5430';
      ctx.beginPath();
      ctx.moveTo(x - s * 0.1, s * 0.38);
      ctx.lineTo(x - s * 0.1, -s * 0.2);
      ctx.lineTo(x, -s * 0.4);
      ctx.lineTo(x + s * 0.1, -s * 0.2);
      ctx.lineTo(x + s * 0.1, s * 0.38);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#c9b07a';
    ctx.fillRect(-s * 0.36, s * 0.02, s * 0.72, s * 0.06);
  },
};

/** Draws item `id`'s icon centred at (x, y), `size` across. */
export function drawIcon(ctx, id, x, y, size, time = 0) {
  const draw = DRAW[id];
  if (!draw) return;
  ctx.save();
  ctx.translate(x, y);
  draw(ctx, size, time);
  ctx.restore();
}
