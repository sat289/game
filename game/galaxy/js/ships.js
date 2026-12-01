const ASSETS = {};
[
  'cobra', 'emerald_wing', 'flame_cruiser', 'thunderbolt', 'cryo_pulse',
  'seraphim', 'azure', 'nova_phantom', 'drone',
  'plasma_green', 'laser_bar_green', 'rocket_flame', 'cryo_teardrop',
  'laser_gold', 'bolt_cyan', 'homing_violet',
  'enemy_orb', 'enemy_missile', 'enemy_plasma_needle', 'enemy_bomb_orb',
  'explosion_glow', 'pickup_upgrade', 'pickup_shield',
  'enemy_wasp', 'enemy_beetle', 'enemy_cyberfly', 'enemy_swooper', 'enemy_turret',
  'boss_overlord', 'boss_cryo', 'boss_inferno', 'asteroid',
  'planet_earth', 'planet_mars', 'planet_mercury', 'planet_venus'
].forEach(key => {
  const img = new Image();
  img.src = `assets/${key}.png`;
  ASSETS[key] = img;
});

function drawLiveThruster(ctx, x, y, w, h, outerCol, innerCol, t) {
  const flick = 0.8 + 0.22 * Math.sin(t * 0.055 + x) + Math.random() * 0.16;
  const fh = h * flick;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x, y, x, y + fh);
  g.addColorStop(0, innerCol);
  g.addColorStop(0.55, outerCol);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y);
  ctx.quadraticCurveTo(x, y + fh * 1.3, x + w * 0.5, y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.24, y);
  ctx.quadraticCurveTo(x, y + fh * 0.58, x + w * 0.24, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSwirlRing(ctx, x, y, r, color, t, dir = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.005 * dir);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 1.4); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.68, Math.PI * 0.5, Math.PI * 1.75); ctx.stroke();
  ctx.restore();
}

function drawFlameAura(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  [-24, 24].forEach((sx, idx) => {
    const f = 0.85 + Math.sin(t * 0.03 + idx * 2) * 0.22;
    const g = ctx.createRadialGradient(sx, -8, 2, sx, -14, 22 * f);
    g.addColorStop(0, 'rgba(255, 245, 160, 0.9)');
    g.addColorStop(0.45, 'rgba(255, 110, 25, 0.65)');
    g.addColorStop(1, 'rgba(255, 50, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(sx, -12, 12 * f, 24 * f, sx < 0 ? -0.25 : 0.25, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
}

function draw3DShieldBubble(ctx, x, y, r, t, color = '56, 189, 248') {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.12, 0, 0, r);
  g.addColorStop(0, `rgba(${color}, 0.04)`);
  g.addColorStop(0.68, `rgba(${color}, 0.18)`);
  g.addColorStop(0.92, `rgba(${color}, 0.68)`);
  g.addColorStop(1, `rgba(${color}, 0.05)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = `rgba(${color}, ${0.72 + 0.24 * Math.sin(t * 0.008)})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2); ctx.stroke();

  ctx.rotate(t * 0.0028);
  ctx.strokeStyle = 'rgba(230, 248, 255, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0.2, 1.3); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.84, Math.PI + 0.2, Math.PI + 1.3); ctx.stroke();
  ctx.restore();
}

// Crackling jagged Chain-Lightning renderer (video_1.mp4 00:37-01:00!)
function drawLightningArc(ctx, x1, y1, x2, y2, thickness = 3.5) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const segs = Math.max(5, Math.min(18, Math.floor(dist / 26)));
  const pts = [{ x: x1, y: y1 }];
  const nx = -(y2 - y1) / (dist || 1);
  const ny = (x2 - x1) / (dist || 1);

  for (let i = 1; i < segs; i++) {
    const f = i / segs;
    const jitter = (Math.random() - 0.5) * 32;
    pts.push({ x: x1 + (x2 - x1) * f + nx * jitter, y: y1 + (y2 - y1) * f + ny * jitter });
  }
  pts.push({ x: x2, y: y2 });

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer electric blue glow
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = thickness * 3.8;
  ctx.beginPath();
  pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.stroke();

  // Mid cyan arc
  ctx.strokeStyle = 'rgba(125, 225, 255, 0.9)';
  ctx.lineWidth = thickness * 1.8;
  ctx.stroke();

  // White-hot inner core
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, thickness * 0.8);
  ctx.stroke();

  // Bright impact plasma flash at endpoint
  const fg = ctx.createRadialGradient(x2, y2, 2, x2, y2, 26);
  fg.addColorStop(0, 'rgba(255,255,255,0.95)');
  fg.addColorStop(0.45, 'rgba(56,189,248,0.65)');
  fg.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.arc(x2, y2, 26, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function renderShip3D(ctx, ship, x, y, scale, t, bank = 0) {
  ctx.save();
  ctx.translate(x, y);
  const cb = Math.max(-1, Math.min(1, bank));
  ctx.rotate(cb * 0.14);
  ctx.scale(scale * (1 - Math.abs(cb) * 0.16), scale);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const ug = ctx.createRadialGradient(0, 4, 4, 0, 4, 46);
  ug.addColorStop(0, ship.glowRgba);
  ug.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ug;
  ctx.beginPath(); ctx.arc(0, 4, 46, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (ship.customPreFX) ship.customPreFX(ctx, t);
  ship.thrusters.forEach(tr => drawLiveThruster(ctx, tr.dx, tr.dy, tr.w, tr.h, ship.thrusterOuter, ship.thrusterInner, t));

  const img = ASSETS[ship.id];
  if (img && img.complete && img.naturalWidth) {
    const s = ship.drawSize || 86;
    ctx.drawImage(img, -s * 0.5, -s * 0.5, s, s);
  }
  if (ship.customPostFX) ship.customPostFX(ctx, t);
  ctx.restore();
}

const SHIPS = {
  cobra: {
    id: 'cobra', name: 'Cobra MK-V', powerTag: 'Plasma',
    baseAtk: 24, fireDelay: 165, special: 'Emerald Wing Orbs + Multi-Plasma',
    soundKind: 'plasma', color: '#4ade80', glowRgba: 'rgba(34, 215, 94, 0.28)', drawSize: 86,
    thrusters: [{ dx: -12, dy: 28, w: 9, h: 24 }, { dx: 0, dy: 30, w: 10, h: 28 }, { dx: 12, dy: 28, w: 9, h: 24 }],
    thrusterOuter: 'rgba(249, 115, 22, 0.85)', thrusterInner: '#dcfce7',
    customPreFX(ctx, t) {
      drawSwirlRing(ctx, -27, 5, 14, 'rgba(74, 255, 130, 0.88)', t, 1);
      drawSwirlRing(ctx, 27, 5, 14, 'rgba(74, 255, 130, 0.88)', t, -1);
    },
    draw(ctx, x, y, s = 1, t = performance.now(), b = 0) { renderShip3D(ctx, this, x, y, s, t, b); },
    fire(bullets, x, y, power, dmg) {
      const lanes = power >= 8 ? [-24, -12, 0, 12, 24] : power >= 5 ? [-18, -6, 6, 18] : power >= 3 ? [-14, 0, 14] : power >= 2 ? [-10, 10] : [0];
      lanes.forEach(dx => bullets.push({ x: x + dx, y: y - 30, vx: 0, vy: -780, dmg, sprite: 'plasma_green', color: '#4ade80', w: 18, h: 36 }));
    }
  },

  emerald_wing: {
    id: 'emerald_wing', name: 'Emerald Laser', powerTag: 'Laser Bars',
    baseAtk: 30, fireDelay: 145, special: 'Stacked Neon Laser Bars (Up to 6x)',
    soundKind: 'laser', color: '#22c55e', glowRgba: 'rgba(34, 245, 110, 0.34)', drawSize: 88,
    thrusters: [{ dx: -15, dy: 27, w: 8, h: 24 }, { dx: 0, dy: 30, w: 11, h: 30 }, { dx: 15, dy: 27, w: 8, h: 24 }],
    thrusterOuter: 'rgba(34, 245, 110, 0.92)', thrusterInner: '#ecfdf5',
    draw(ctx, x, y, s = 1, t = performance.now(), b = 0) { renderShip3D(ctx, this, x, y, s, t, b); },
    fire(bullets, x, y, power, dmg) {
      const pattern = power >= 7
        ? [{ dx: -24, dy: -8, h: 72 }, { dx: -14, dy: -24, h: 92 }, { dx: -4, dy: -36, h: 106 }, { dx: 4, dy: -36, h: 106 }, { dx: 14, dy: -24, h: 92 }, { dx: 24, dy: -8, h: 72 }]
        : power >= 4
        ? [{ dx: -18, dy: -12, h: 70 }, { dx: -6, dy: -28, h: 94 }, { dx: 6, dy: -28, h: 94 }, { dx: 18, dy: -12, h: 70 }]
        : [{ dx: -10, dy: -18, h: 76 }, { dx: 10, dy: -18, h: 76 }];
      pattern.forEach(p => bullets.push({ x: x + p.dx, y: y + p.dy - 24, vx: 0, vy: -980, dmg: dmg * 0.92, sprite: 'laser_bar_green', color: '#4ade80', w: 15, h: p.h }));
    }
  },

  flame_cruiser: {
    id: 'flame_cruiser', name: 'Flame Cruiser', powerTag: 'Rockets',
    baseAtk: 38, fireDelay: 175, special: 'Fiery 3D Rocket Warhead Barrage',
    soundKind: 'rocket', color: '#fb923c', glowRgba: 'rgba(255, 115, 25, 0.36)', drawSize: 90,
    thrusters: [{ dx: -17, dy: 28, w: 9, h: 26 }, { dx: 0, dy: 30, w: 13, h: 34 }, { dx: 17, dy: 28, w: 9, h: 26 }],
    thrusterOuter: 'rgba(255, 95, 20, 0.95)', thrusterInner: '#fef9c3',
    customPostFX(ctx, t) { drawFlameAura(ctx, t); },
    draw(ctx, x, y, s = 1, t = performance.now(), b = 0) { renderShip3D(ctx, this, x, y, s, t, b); },
    fire(bullets, x, y, power, dmg) {
      const volley = power >= 6
        ? [{ dx: 0, dy: -46, vx: 0 }, { dx: -16, dy: -28, vx: -14 }, { dx: 16, dy: -28, vx: 14 }, { dx: -30, dy: -10, vx: -30 }, { dx: 30, dy: -10, vx: 30 }]
        : power >= 3
        ? [{ dx: 0, dy: -42, vx: 0 }, { dx: -16, dy: -22, vx: -10 }, { dx: 16, dy: -22, vx: 10 }]
        : [{ dx: -12, dy: -28, vx: 0 }, { dx: 12, dy: -28, vx: 0 }];
      volley.forEach(v => bullets.push({ x: x + v.dx, y: y + v.dy - 14, vx: v.vx, vy: -720, dmg: dmg * 1.18, sprite: 'rocket_flame', color: '#fb923c', w: 26, h: 42 }));
    }
  },

  thunderbolt: {
    id: 'thunderbolt', name: 'Thunderbolt X', powerTag: 'Lightning',
    baseAtk: 34, fireDelay: 115, special: 'Auto-Lock Chain Lightning Arcs',
    soundKind: 'lightning', color: '#38bdf8', glowRgba: 'rgba(56, 189, 248, 0.38)', drawSize: 90,
    isLightning: true,
    thrusters: [{ dx: -14, dy: 28, w: 9, h: 26 }, { dx: 14, dy: 28, w: 9, h: 26 }],
    thrusterOuter: 'rgba(56, 215, 255, 0.95)', thrusterInner: '#ffffff',
    customPreFX(ctx, t) { drawSwirlRing(ctx, 0, -4, 16, 'rgba(125, 230, 255, 0.85)', t, 1); },
    draw(ctx, x, y, s = 1, t = performance.now(), b = 0) { renderShip3D(ctx, this, x, y, s, t, b); },
    fire(bullets, x, y, power, dmg) {
      // Fallback plasma sparks for lobby preview; live combat uses Chain Lightning in game.js!
      [-14, 14].forEach(dx => bullets.push({ x: x + dx, y: y - 34, vx: 0, vy: -860, dmg, sprite: 'bolt_cyan', color: '#38bdf8', w: 16, h: 36 }));
    }
  },

  cryo_pulse: {
    id: 'cryo_pulse', name: 'Cryo Pulse', powerTag: 'Frost AoE',
    baseAtk: 42, fireDelay: 185, special: 'Sapphire Teardrops + AoE Splash',
    soundKind: 'cryo', color: '#60a5fa', glowRgba: 'rgba(59, 130, 246, 0.36)', drawSize: 90,
    thrusters: [{ dx: -20, dy: 26, w: 7, h: 20 }, { dx: -7, dy: 28, w: 8, h: 24 }, { dx: 7, dy: 28, w: 8, h: 24 }, { dx: 20, dy: 26, w: 7, h: 20 }],
    thrusterOuter: 'rgba(59, 130, 246, 0.95)', thrusterInner: '#e0f2fe',
    draw(ctx, x, y, s = 1, t = performance.now(), b = 0) { renderShip3D(ctx, this, x, y, s, t, b); },
    fire(bullets, x, y, power, dmg) {
      const lanes = power >= 6
        ? [{ dx: -22, vx: -40 }, { dx: -8, vx: -10 }, { dx: 8, vx: 10 }, { dx: 22, vx: 40 }]
        : power >= 3
        ? [{ dx: -16, vx: -25 }, { dx: 0, vx: 0 }, { dx: 16, vx: 25 }]
        : [{ dx: -12, vx: 0 }, { dx: 12, vx: 0 }];
      lanes.forEach(l => bullets.push({ x: x + l.dx, y: y - 28, vx: l.vx, vy: -690, dmg: dmg * 1.12, sprite: 'cryo_teardrop', color: '#60a5fa', w: 26, h: 40, splashR: 78 }));
    }
  },

  seraphim: {
    id: 'seraphim', name: 'Seraphim Prime', powerTag: 'Solar Beam',
    baseAtk: 36, fireDelay: 130, special: 'Radiant Solar Wing Beams',
    soundKind: 'laser', color: '#fbbf24', glowRgba: 'rgba(250, 204, 21, 0.34)', drawSize: 90,
    thrusters: [{ dx: 0, dy: 28, w: 14, h: 32 }],
    thrusterOuter: 'rgba(249, 115, 22, 0.92)', thrusterInner: '#fef08a',
    draw(ctx, x, y, s = 1, t = performance.now(), b = 0) { renderShip3D(ctx, this, x, y, s, t, b); },
    fire(bullets, x, y, power, dmg) {
      const lanes = power >= 6 ? [-24, -12, 0, 12, 24] : power >= 3 ? [-18, 0, 18] : [-12, 12];
      lanes.forEach(dx => bullets.push({ x: x + dx, y: y - 30, vx: 0, vy: -890, dmg: dmg * 1.08, sprite: 'laser_gold', color: '#fbbf24', w: 20, h: 44 }));
    }
  },

  azure: {
    id: 'azure', name: 'Azure Striker', powerTag: 'Piercing',
    baseAtk: 32, fireDelay: 140, special: 'Piercing Supersonic Railguns',
    soundKind: 'plasma', color: '#22d3ee', glowRgba: 'rgba(34, 211, 238, 0.34)', drawSize: 86,
    thrusters: [{ dx: -13, dy: 26, w: 8, h: 24 }, { dx: 13, dy: 26, w: 8, h: 24 }],
    thrusterOuter: 'rgba(56, 189, 248, 0.92)', thrusterInner: '#e0f2fe',
    draw(ctx, x, y, s = 1, t = performance.now(), b = 0) { renderShip3D(ctx, this, x, y, s, t, b); },
    fire(bullets, x, y, power, dmg) {
      const spread = power >= 5 ? [-22, -10, 0, 10, 22] : power >= 3 ? [-16, -6, 6, 16] : [-10, 10];
      spread.forEach(dx => bullets.push({ x: x + dx, y: y - 28, vx: dx * 1.8, vy: -900, dmg: dmg * 0.95, sprite: 'bolt_cyan', color: '#22d3ee', w: 18, h: 38, pierce: 2 }));
    }
  },

  nova_phantom: {
    id: 'nova_phantom', name: 'Nova Phantom', powerTag: 'Homing',
    baseAtk: 38, fireDelay: 175, special: 'Violet Auto-Homing Missiles',
    soundKind: 'rocket', color: '#c084fc', glowRgba: 'rgba(192, 132, 252, 0.36)', drawSize: 88,
    thrusters: [{ dx: -12, dy: 28, w: 9, h: 24 }, { dx: 12, dy: 28, w: 9, h: 24 }],
    thrusterOuter: 'rgba(192, 85, 255, 0.92)', thrusterInner: '#fae8ff',
    draw(ctx, x, y, s = 1, t = performance.now(), b = 0) { renderShip3D(ctx, this, x, y, s, t, b); },
    fire(bullets, x, y, power, dmg) {
      const offs = power >= 6 ? [-28, -14, 0, 14, 28] : power >= 3 ? [-20, 0, 20] : [-14, 14];
      offs.forEach(dx => bullets.push({ x: x + dx, y: y - 26, vx: dx * 4.5, vy: -580, dmg: dmg * 1.1, sprite: 'homing_violet', color: '#c084fc', w: 22, h: 36, homing: true }));
    }
  }
};
