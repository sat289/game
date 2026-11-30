const ENEMIES = {
  wasp: {
    sprite: 'enemy_wasp',
    hp: 48,
    score: 100,
    radius: 19,
    size: 46,
    fireRate: 0.35
  },
  beetle: {
    sprite: 'enemy_beetle',
    hp: 105,
    score: 200,
    radius: 22,
    size: 52,
    fireRate: 0.50
  },
  cyberfly: {
    sprite: 'enemy_cyberfly',
    hp: 82,
    score: 180,
    radius: 20,
    size: 50,
    fireRate: 0.65
  },
  interceptor: {
    sprite: 'enemy_interceptor',
    hp: 135,
    score: 260,
    radius: 23,
    size: 54,
    fireRate: 0.80
  },
  boss_cryo: {
    name: 'FROST SENTINEL',
    sprite: 'boss_cryo',
    hp: 1400,
    score: 2500,
    radius: 56,
    size: 136,
    isBoss: true,
    fireRate: 1.65
  },
  boss_overlord: {
    name: 'BIO-MECH OVERLORD',
    sprite: 'boss_overlord',
    hp: 2600,
    score: 5000,
    radius: 66,
    size: 162,
    isBoss: true,
    fireRate: 2.1
  }
};

function drawEnemySprite(ctx, e, t) {
  const def = ENEMIES[e.type];
  const img = ASSETS[def.sprite];
  ctx.save();
  ctx.translate(e.x, e.y);

  // Subtle hover bank/wobble
  const tilt = Math.sin(t * 0.004 + e.phase) * (def.isBoss ? 0.04 : 0.09);
  ctx.rotate(tilt);

  if (e.hitFlash > 0) {
    ctx.globalCompositeOperation = 'lighter';
  }
  if (img && img.complete && img.naturalWidth) {
    const s = def.size;
    ctx.drawImage(img, -s * 0.5, -s * 0.5, s, s);
  }
  // Enraged red aura for Boss <50% HP
  if (def.isBoss && e.hp < e.maxHp * 0.5) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 + 0.35 * Math.sin(t * 0.015)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, def.radius * 1.05, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Mini HP bar for damaged non-boss enemies
  if (!def.isBoss && e.hp < e.maxHp) {
    const bw = 36;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(e.x - bw * 0.5, e.y - def.radius - 10, bw, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(e.x - bw * 0.5, e.y - def.radius - 10, bw * Math.max(0, e.hp / e.maxHp), 4);
  }
}
