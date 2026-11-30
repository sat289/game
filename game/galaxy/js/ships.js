const ASSETS = {};
[
  'cobra', 'emerald_wing', 'flame_cruiser', 'seraphim', 'azure', 'cryo', 'drone',
  'plasma_green', 'laser_bar_green', 'rocket_flame', 'laser_gold', 'bolt_cyan', 'shard_cryo',
  'orb_enemy', 'explosion_glow',
  'enemy_wasp', 'enemy_beetle', 'enemy_cyberfly', 'enemy_swooper',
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

// Live flickering shoulder flame wrap for Flame Cruiser (00:46-00:54!)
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

// 3D Translucent Energy Shield Bubble (exact look of video_1.mp4 00:14-00:16!)
function draw3DShieldBubble(ctx, x, y, r, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';

  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.12, 0, 0, r);
  g.addColorStop(0, 'rgba(186, 230, 253, 0.05)');
  g.addColorStop(0.68, 'rgba(56, 189, 248, 0.20)');
  g.addColorStop(0.92, 'rgba(125, 211, 252, 0.65)');
  g.addColorStop(1, 'rgba(224, 242, 254, 0.05)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

  // Crisp glowing rim
  ctx.strokeStyle = `rgba(147, 225, 255, ${0.7 + 0.25 * Math.sin(t * 0.008)})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2); ctx.stroke();

  // Rotating orbital shimmer arcs
  ctx.rotate(t * 0.0025);
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0.2, 1.3); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.84, Math.PI + 0.2, Math.PI + 1.3); ctx.stroke();
  ctx.restore();
}

// Universal 3D Roll/Tilt Renderer (banks ship cleanly when moving left/right!)
function renderShip3D(ctx, ship, x, y, scale, t, bank = 0) {
  ctx.save();
  ctx.translate(x, y);
  const clampedBank = Math.max(-1, Math.min(1, bank));
  // 3D foreshortening + banking rotation
  ctx.rotate(clampedBank * 0.14);
  ctx.scale(scale * (1 - Math.abs(clampedBank) * 0.16), scale);

  // Soft 3D drop glow underneath ship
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
    id: 'cobra',
    name: 'Cobra MK-V',
    baseAtk: 24,
    fireDelay: 170,
    special: 'Emerald Wing Orbs + Plasma',
    soundKind: 'plasma',
    color: '#4ade80',
    glowRgba: 'rgba(34, 215, 94, 0.28)',
    drawSize: 86,
    thrusters: [
      { dx: -12, dy: 28, w: 9, h: 24 },
      { dx: 0, dy: 30, w: 10, h: 28 },
      { dx: 12, dy: 28, w: 9, h: 24 }
    ],
    thrusterOuter: 'rgba(249, 115, 22, 0.85)',
    thrusterInner: '#dcfce7',
    customPreFX(ctx, t) {
      drawSwirlRing(ctx, -27, 5, 14, 'rgba(74, 255, 130, 0.88)', t, 1);
      drawSwirlRing(ctx, 27, 5, 14, 'rgba(74, 255, 130, 0.88)', t, -1);
    },
    draw(ctx, x, y, scale = 1, t = performance.now(), bank = 0) {
      renderShip3D(ctx, this, x, y, scale, t, bank);
    },
    fire(bullets, x, y, power, dmg) {
      const lanes = power >= 8 ? [-22, -11, 0, 11, 22] : power >= 5 ? [-16, -5, 5, 16] : power >= 3 ? [-14, 0, 14] : power >= 2 ? [-10, 10] : [0];
      lanes.forEach(dx => {
        bullets.push({ x: x + dx, y: y - 30, vx: 0, vy: -760, dmg, sprite: 'plasma_green', color: '#4ade80', w: 18, h: 36 });
      });
    }
  },

  emerald_wing: {
    id: 'emerald_wing',
    name: 'Emerald Laser Wing',
    baseAtk: 30,
    fireDelay: 145,
    special: 'Stacked Neon Laser Bars',
    soundKind: 'laser',
    color: '#22c55e',
    glowRgba: 'rgba(34, 245, 110, 0.34)',
    drawSize: 88,
    thrusters: [
      { dx: -15, dy: 27, w: 8, h: 24 },
      { dx: 0, dy: 30, w: 11, h: 30 },
      { dx: 15, dy: 27, w: 8, h: 24 }
    ],
    thrusterOuter: 'rgba(34, 245, 110, 0.92)',
    thrusterInner: '#ecfdf5',
    draw(ctx, x, y, scale = 1, t = performance.now(), bank = 0) {
      renderShip3D(ctx, this, x, y, scale, t, bank);
    },
    // Exact stacked neon-green tall laser bar pattern from video_1.mp4 00:26-00:44!
    fire(bullets, x, y, power, dmg) {
      const pattern = power >= 7
        ? [{ dx: -24, dy: -8, h: 68 }, { dx: -14, dy: -22, h: 86 }, { dx: -4, dy: -34, h: 98 }, { dx: 4, dy: -34, h: 98 }, { dx: 14, dy: -22, h: 86 }, { dx: 24, dy: -8, h: 68 }]
        : power >= 4
        ? [{ dx: -18, dy: -12, h: 66 }, { dx: -6, dy: -28, h: 88 }, { dx: 6, dy: -28, h: 88 }, { dx: 18, dy: -12, h: 66 }]
        : [{ dx: -10, dy: -18, h: 72 }, { dx: 10, dy: -18, h: 72 }];
      pattern.forEach(p => {
        bullets.push({ x: x + p.dx, y: y + p.dy - 24, vx: 0, vy: -960, dmg: dmg * 0.92, sprite: 'laser_bar_green', color: '#4ade80', w: 14, h: p.h });
      });
    }
  },

  flame_cruiser: {
    id: 'flame_cruiser',
    name: 'Flame Cruiser',
    baseAtk: 38,
    fireDelay: 175,
    special: 'Fiery Diamond Rocket Barrage',
    soundKind: 'rocket',
    color: '#fb923c',
    glowRgba: 'rgba(255, 115, 25, 0.36)',
    drawSize: 90,
    thrusters: [
      { dx: -17, dy: 28, w: 9, h: 26 },
      { dx: 0, dy: 30, w: 13, h: 34 },
      { dx: 17, dy: 28, w: 9, h: 26 }
    ],
    thrusterOuter: 'rgba(255, 95, 20, 0.95)',
    thrusterInner: '#fef9c3',
    customPostFX(ctx, t) { drawFlameAura(ctx, t); },
    draw(ctx, x, y, scale = 1, t = performance.now(), bank = 0) {
      renderShip3D(ctx, this, x, y, scale, t, bank);
    },
    // Exact staggered diamond fiery rocket volley from video_1.mp4 00:46-00:54!
    fire(bullets, x, y, power, dmg) {
      const volley = power >= 6
        ? [{ dx: 0, dy: -46, vx: 0 }, { dx: -16, dy: -28, vx: -12 }, { dx: 16, dy: -28, vx: 12 }, { dx: -28, dy: -10, vx: -28 }, { dx: 28, dy: -10, vx: 28 }]
        : power >= 3
        ? [{ dx: 0, dy: -42, vx: 0 }, { dx: -16, dy: -22, vx: -10 }, { dx: 16, dy: -22, vx: 10 }]
        : [{ dx: -12, dy: -28, vx: 0 }, { dx: 12, dy: -28, vx: 0 }];
      volley.forEach(v => {
        bullets.push({ x: x + v.dx, y: y + v.dy - 14, vx: v.vx, vy: -700, dmg: dmg * 1.18, sprite: 'rocket_flame', color: '#fb923c', w: 26, h: 42 });
      });
    }
  },

  seraphim: {
    id: 'seraphim',
    name: 'Seraphim Prime',
    baseAtk: 36,
    fireDelay: 130,
    special: 'Solar Flame Lasers',
    soundKind: 'laser',
    color: '#fbbf24',
    glowRgba: 'rgba(250, 204, 21, 0.34)',
    drawSize: 90,
    thrusters: [{ dx: 0, dy: 28, w: 14, h: 32 }],
    thrusterOuter: 'rgba(249, 115, 22, 0.92)',
    thrusterInner: '#fef08a',
    draw(ctx, x, y, scale = 1, t = performance.now(), bank = 0) {
      renderShip3D(ctx, this, x, y, scale, t, bank);
    },
    fire(bullets, x, y, power, dmg) {
      const lanes = power >= 6 ? [-24, -12, 0, 12, 24] : power >= 3 ? [-18, 0, 18] : [-12, 12];
      lanes.forEach(dx => {
        bullets.push({ x: x + dx, y: y - 30, vx: 0, vy: -880, dmg: dmg * 1.08, sprite: 'laser_gold', color: '#fbbf24', w: 20, h: 44 });
      });
    }
  },

  azure: {
    id: 'azure',
    name: 'Azure Striker',
    baseAtk: 31,
    fireDelay: 140,
    special: 'Supersonic Cyan Rail',
    soundKind: 'plasma',
    color: '#38bdf8',
    glowRgba: 'rgba(56, 189, 248, 0.32)',
    drawSize: 86,
    thrusters: [{ dx: -13, dy: 26, w: 8, h: 24 }, { dx: 13, dy: 26, w: 8, h: 24 }],
    thrusterOuter: 'rgba(56, 189, 248, 0.92)',
    thrusterInner: '#e0f2fe',
    draw(ctx, x, y, scale = 1, t = performance.now(), bank = 0) {
      renderShip3D(ctx, this, x, y, scale, t, bank);
    },
    fire(bullets, x, y, power, dmg) {
      const spread = power >= 5 ? [-22, -10, 0, 10, 22] : power >= 3 ? [-16, -6, 6, 16] : [-10, 10];
      spread.forEach(dx => {
        bullets.push({ x: x + dx, y: y - 28, vx: dx * 2.2, vy: -840, dmg, sprite: 'bolt_cyan', color: '#38bdf8', w: 18, h: 36 });
      });
    }
  },

  cryo: {
    id: 'cryo',
    name: 'Cryo Nova',
    baseAtk: 44,
    fireDelay: 160,
    special: 'Quantum Frost Shards',
    soundKind: 'plasma',
    color: '#60a5fa',
    glowRgba: 'rgba(96, 165, 250, 0.34)',
    drawSize: 88,
    thrusters: [{ dx: -9, dy: 28, w: 9, h: 24 }, { dx: 9, dy: 28, w: 9, h: 24 }],
    thrusterOuter: 'rgba(59, 130, 246, 0.92)',
    thrusterInner: '#e0f2fe',
    customPreFX(ctx, t) { drawSwirlRing(ctx, 0, -2, 18, 'rgba(147, 197, 253, 0.8)', t, 1); },
    draw(ctx, x, y, scale = 1, t = performance.now(), bank = 0) {
      renderShip3D(ctx, this, x, y, scale, t, bank);
    },
    fire(bullets, x, y, power, dmg) {
      const angles = power >= 5 ? [-140, -70, 0, 70, 140] : [-75, 0, 75];
      angles.forEach(vx => {
        bullets.push({ x, y: y - 28, vx, vy: -780, dmg: dmg * 1.15, sprite: 'shard_cryo', color: '#60a5fa', w: 20, h: 38 });
      });
    }
  }
};
