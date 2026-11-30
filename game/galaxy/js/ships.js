const ASSETS = {};
[
  'cobra', 'seraphim', 'azure', 'crimson', 'cryo', 'drone',
  'plasma_green', 'laser_gold', 'bolt_cyan', 'missile_red', 'shard_cryo', 'orb_enemy',
  'enemy_wasp', 'enemy_beetle', 'enemy_cyberfly', 'enemy_interceptor',
  'boss_overlord', 'boss_cryo', 'asteroid'
].forEach(key => {
  const img = new Image();
  img.src = `assets/${key}.png`;
  ASSETS[key] = img;
});

function drawLiveThruster(ctx, x, y, w, h, outerCol, innerCol, t) {
  const flick = 0.8 + 0.22 * Math.sin(t * 0.05 + x) + Math.random() * 0.14;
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
  ctx.quadraticCurveTo(x, y + fh * 1.25, x + w * 0.5, y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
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
  ctx.rotate(t * 0.004 * dir);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 1.35);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, Math.PI * 0.5, Math.PI * 1.7);
  ctx.stroke();
  ctx.restore();
}

const SHIPS = {
  cobra: {
    id: 'cobra',
    name: 'Cobra MK-IV',
    baseAtk: 24,
    fireDelay: 165,
    special: 'Emerald Twin Plasma',
    bulletSprite: 'plasma_green',
    color: '#4ade80',
    thrusters: [{ dx: -12, dy: 28, w: 9, h: 24 }, { dx: 12, dy: 28, w: 9, h: 24 }],
    thrusterOuter: 'rgba(34, 215, 94, 0.85)',
    thrusterInner: '#dcfce7',
    draw(ctx, x, y, scale = 1, t = performance.now()) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      drawSwirlRing(ctx, -26, 6, 13, 'rgba(74, 222, 128, 0.8)', t, 1);
      drawSwirlRing(ctx, 26, 6, 13, 'rgba(74, 222, 128, 0.8)', t, -1);
      this.thrusters.forEach(tr => drawLiveThruster(ctx, tr.dx, tr.dy, tr.w, tr.h, this.thrusterOuter, this.thrusterInner, t));
      const img = ASSETS.cobra;
      if (img && img.complete && img.naturalWidth) ctx.drawImage(img, -42, -42, 84, 84);
      ctx.restore();
    },
    fire(bullets, x, y, power, dmg) {
      const lanes = power >= 5 ? [-18, -6, 6, 18] : power >= 3 ? [-14, 0, 14] : power >= 2 ? [-10, 10] : [0];
      lanes.forEach(dx => {
        bullets.push({ x: x + dx, y: y - 30, vx: 0, vy: -720, dmg, sprite: 'plasma_green', color: '#4ade80', w: 18, h: 34 });
      });
    }
  },

  seraphim: {
    id: 'seraphim',
    name: 'Seraphim Prime',
    baseAtk: 34,
    fireDelay: 130,
    special: 'Solar Flame Lasers',
    bulletSprite: 'laser_gold',
    color: '#fbbf24',
    thrusters: [{ dx: 0, dy: 28, w: 14, h: 30 }],
    thrusterOuter: 'rgba(249, 115, 22, 0.9)',
    thrusterInner: '#fef08a',
    draw(ctx, x, y, scale = 1, t = performance.now()) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      this.thrusters.forEach(tr => drawLiveThruster(ctx, tr.dx, tr.dy, tr.w, tr.h, this.thrusterOuter, this.thrusterInner, t));
      const img = ASSETS.seraphim;
      if (img && img.complete && img.naturalWidth) ctx.drawImage(img, -44, -44, 88, 88);
      ctx.restore();
    },
    fire(bullets, x, y, power, dmg) {
      const lanes = power >= 4 ? [-20, 0, 20] : [-12, 12];
      lanes.forEach(dx => {
        bullets.push({ x: x + dx, y: y - 30, vx: 0, vy: -860, dmg: dmg * 1.15, sprite: 'laser_gold', color: '#fbbf24', w: 20, h: 42 });
      });
    }
  },

  azure: {
    id: 'azure',
    name: 'Azure Striker',
    baseAtk: 29,
    fireDelay: 145,
    special: 'Supersonic Cyan Rail',
    bulletSprite: 'bolt_cyan',
    color: '#38bdf8',
    thrusters: [{ dx: -13, dy: 26, w: 8, h: 24 }, { dx: 13, dy: 26, w: 8, h: 24 }],
    thrusterOuter: 'rgba(56, 189, 248, 0.9)',
    thrusterInner: '#e0f2fe',
    draw(ctx, x, y, scale = 1, t = performance.now()) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      this.thrusters.forEach(tr => drawLiveThruster(ctx, tr.dx, tr.dy, tr.w, tr.h, this.thrusterOuter, this.thrusterInner, t));
      const img = ASSETS.azure;
      if (img && img.complete && img.naturalWidth) ctx.drawImage(img, -42, -42, 84, 84);
      ctx.restore();
    },
    fire(bullets, x, y, power, dmg) {
      const spread = power >= 4 ? [-18, -6, 6, 18] : [-10, 10];
      spread.forEach(dx => {
        bullets.push({ x: x + dx, y: y - 28, vx: dx * 1.5, vy: -800, dmg, sprite: 'bolt_cyan', color: '#38bdf8', w: 18, h: 36 });
      });
    }
  },

  crimson: {
    id: 'crimson',
    name: 'Crimson Rocket',
    baseAtk: 40,
    fireDelay: 195,
    special: 'Heavy Warhead Barrage',
    bulletSprite: 'missile_red',
    color: '#f97316',
    thrusters: [{ dx: -16, dy: 28, w: 8, h: 22 }, { dx: 0, dy: 29, w: 12, h: 28 }, { dx: 16, dy: 28, w: 8, h: 22 }],
    thrusterOuter: 'rgba(239, 68, 68, 0.9)',
    thrusterInner: '#fef08a',
    draw(ctx, x, y, scale = 1, t = performance.now()) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      this.thrusters.forEach(tr => drawLiveThruster(ctx, tr.dx, tr.dy, tr.w, tr.h, this.thrusterOuter, this.thrusterInner, t));
      const img = ASSETS.crimson;
      if (img && img.complete && img.naturalWidth) ctx.drawImage(img, -42, -42, 84, 84);
      ctx.restore();
    },
    fire(bullets, x, y, power, dmg) {
      const offsets = power >= 4 ? [-20, -7, 7, 20] : [-14, 0, 14];
      offsets.forEach(dx => {
        bullets.push({ x: x + dx, y: y - 28, vx: dx * 2.2, vy: -640, dmg: dmg * 1.25, sprite: 'missile_red', color: '#fb923c', w: 22, h: 34 });
      });
    }
  },

  cryo: {
    id: 'cryo',
    name: 'Cryo Nova',
    baseAtk: 44,
    fireDelay: 165,
    special: 'Quantum Frost Shards',
    bulletSprite: 'shard_cryo',
    color: '#60a5fa',
    thrusters: [{ dx: -9, dy: 28, w: 9, h: 24 }, { dx: 9, dy: 28, w: 9, h: 24 }],
    thrusterOuter: 'rgba(59, 130, 246, 0.9)',
    thrusterInner: '#e0f2fe',
    draw(ctx, x, y, scale = 1, t = performance.now()) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      drawSwirlRing(ctx, 0, -2, 16, 'rgba(147, 197, 253, 0.75)', t, 1);
      this.thrusters.forEach(tr => drawLiveThruster(ctx, tr.dx, tr.dy, tr.w, tr.h, this.thrusterOuter, this.thrusterInner, t));
      const img = ASSETS.cryo;
      if (img && img.complete && img.naturalWidth) ctx.drawImage(img, -44, -44, 88, 88);
      ctx.restore();
    },
    fire(bullets, x, y, power, dmg) {
      const angles = power >= 4 ? [-110, -35, 35, 110] : [-65, 0, 65];
      angles.forEach(vx => {
        bullets.push({ x, y: y - 28, vx, vy: -760, dmg: dmg * 1.2, sprite: 'shard_cryo', color: '#60a5fa', w: 20, h: 36 });
      });
    }
  }
};
