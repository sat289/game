const ENEMIES = {
  wasp: { sprite: 'enemy_wasp', hp: 46, score: 100, radius: 19, size: 46, fireRate: 0.34 },
  beetle: { sprite: 'enemy_beetle', hp: 105, score: 200, radius: 22, size: 52, fireRate: 0.48 },
  cyberfly: { sprite: 'enemy_cyberfly', hp: 82, score: 180, radius: 20, size: 50, fireRate: 0.62 },
  swooper: { sprite: 'enemy_swooper', hp: 130, score: 260, radius: 24, size: 56, fireRate: 0.78, agile: true },
  boss_cryo: { name: 'FROST SENTINEL', sprite: 'boss_cryo', hp: 1550, score: 3000, radius: 58, size: 142, isBoss: true, fireRate: 1.7 },
  boss_inferno: { name: 'SOLAR TITAN', sprite: 'boss_inferno', hp: 2100, score: 4200, radius: 62, size: 154, isBoss: true, fireRate: 1.9 },
  boss_overlord: { name: 'BIO-MECH OVERLORD', sprite: 'boss_overlord', hp: 2900, score: 6000, radius: 68, size: 168, isBoss: true, fireRate: 2.2 }
};

function drawEnemySprite(ctx, e, t) {
  const def = ENEMIES[e.type];
  const img = ASSETS[def.sprite];
  ctx.save();
  ctx.translate(e.x, e.y);

  // Dynamic tilt & wing flutter
  const tilt = def.agile ? Math.atan2(e.vy || 100, e.vx || 0) - Math.PI * 0.5 : Math.sin(t * 0.0045 + e.phase) * (def.isBoss ? 0.04 : 0.09);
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
    const bw = 36;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(e.x - bw * 0.5, e.y - def.radius - 10, bw, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(e.x - bw * 0.5, e.y - def.radius - 10, bw * Math.max(0, e.hp / e.maxHp), 4);
  }
}
