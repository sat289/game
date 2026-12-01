const ENEMIES = {
  wasp: { sprite: 'enemy_wasp', hp: 50, score: 100, radius: 19, size: 48, fireRate: 0.34, weapon: 'orb' },
  beetle: { sprite: 'enemy_beetle', hp: 112, score: 200, radius: 22, size: 54, fireRate: 0.45, weapon: 'missile' },
  cyberfly: { sprite: 'enemy_cyberfly', hp: 86, score: 180, radius: 20, size: 52, fireRate: 0.58, weapon: 'needle' },
  swooper: { sprite: 'enemy_swooper', hp: 135, score: 280, radius: 24, size: 58, fireRate: 0.72, weapon: 'needle', agile: true },
  turret: { sprite: 'enemy_turret', hp: 165, score: 340, radius: 25, size: 58, fireRate: 0.78, weapon: 'missile' },
  boss_cryo: { name: 'FROST SENTINEL', sprite: 'boss_cryo', hp: 1700, score: 3200, radius: 58, size: 144, isBoss: true, fireRate: 1.7 },
  boss_inferno: { name: 'SOLAR TITAN', sprite: 'boss_inferno', hp: 2300, score: 4500, radius: 62, size: 156, isBoss: true, fireRate: 1.9 },
  boss_overlord: { name: 'BIO-MECH OVERLORD', sprite: 'boss_overlord', hp: 3100, score: 6500, radius: 68, size: 170, isBoss: true, fireRate: 2.2 }
};

function drawEnemySprite(ctx, e, t) {
  const def = ENEMIES[e.type];
  const img = ASSETS[def.sprite];
  ctx.save();
  ctx.translate(e.x, e.y);

  // Dynamic tilt & directional banking for agile / orbiting enemies
  let tilt = Math.sin(t * 0.0045 + e.phase) * (def.isBoss ? 0.04 : 0.08);
  if (e.mode === 'orbit_screen' || e.mode === 'perimeter_loop' || e.mode === 'figure8_roam' || def.agile) {
    tilt = Math.max(-0.45, Math.min(0.45, (e.vx || 0) / 380));
  }
  ctx.rotate(tilt);

  if (e.hitFlash > 0) ctx.globalCompositeOperation = 'lighter';
  if (img && img.complete && img.naturalWidth) {
    const s = def.size;
    ctx.drawImage(img, -s * 0.5, -s * 0.5, s, s);
  }

  if (def.isBoss && e.hp < e.maxHp * 0.5) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 + 0.35 * Math.sin(t * 0.015)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, def.radius * 1.06, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

  if (!def.isBoss && e.hp < e.maxHp) {
    const bw = 38;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(e.x - bw * 0.5, e.y - def.radius - 10, bw, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(e.x - bw * 0.5, e.y - def.radius - 10, bw * Math.max(0, e.hp / e.maxHp), 4);
  }
}
