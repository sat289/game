/* Light Wars AR — Upgraded Solo Mode Rules, 5 Drone Classes, Shields & Immediate Forward Spawner (rules.js) */
window.LWAR_RULES = (function () {
  'use strict';

  const RANKS = [
    { xp: 0, title: 'Recruit' },
    { xp: 400, title: 'Scout' },
    { xp: 1000, title: 'Vanguard' },
    { xp: 2200, title: 'Striker' },
    { xp: 3800, title: 'Phantom' },
    { xp: 6000, title: 'Apex' },
    { xp: 9000, title: 'Legend' }
  ];

  const DRONE_TYPES = {
    scout: {
      name: 'Scout Drone', role: 'scout', imgKey: 'scout',
      hp: 75, shield: 0, speed: 0.44, distSpeed: 1.45, baseSize: 165, dmg: 16, fireInterval: 2.8,
      score: 100, coins: 18, radarColor: '#38bdf8'
    },
    recon: {
      name: 'Recon Sniper', role: 'recon', imgKey: 'scout',
      hp: 90, shield: 0, speed: 0.28, distSpeed: 1.0, baseSize: 175, dmg: 28, fireInterval: 3.3,
      score: 160, coins: 25, radarColor: '#c084fc'
    },
    assault: {
      name: 'Assault Drone', role: 'assault', imgKey: 'assault',
      hp: 140, shield: 0, speed: 0.33, distSpeed: 1.2, baseSize: 195, dmg: 26, fireInterval: 2.3,
      score: 190, coins: 28, radarColor: '#fb923c'
    },
    shield: {
      name: 'Aegis Shield Drone', role: 'shield', imgKey: 'assault',
      hp: 120, shield: 95, speed: 0.26, distSpeed: 0.95, baseSize: 205, dmg: 24, fireInterval: 2.5,
      score: 260, coins: 38, radarColor: '#22d3ee'
    },
    boss: {
      name: 'VALKYRIE TITAN', role: 'boss', imgKey: 'boss',
      hp: 680, shield: 220, speed: 0.22, distSpeed: 0.85, baseSize: 285, dmg: 42, fireInterval: 1.8,
      score: 1400, coins: 150, radarColor: '#f43f5e'
    }
  };

  function getRank(xp) {
    let idx = 0;
    for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i].xp) idx = i;
    return { level: idx + 1, title: RANKS[idx].title, tier: Math.min(5, Math.floor(xp / 500) + 1) };
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function createWorldDrone(typeKey, waveNum, cameraYaw, index, total) {
    const cfg = DRONE_TYPES[typeKey] || DRONE_TYPES.scout;
    const isBoss = typeKey === 'boss';
    const mult = 1 + (waveNum - 1) * 0.14;
    const maxHp = isBoss
      ? Math.round(cfg.hp * (1 + Math.floor((waveNum - 1) / 3) * 0.45))
      : Math.round(cfg.hp * mult);
    const maxShield = cfg.shield ? Math.round(cfg.shield * mult) : 0;

    let anchorYaw;
    let dist;
    let anchorPitch;

    if (isBoss) {
      anchorYaw = normalizeAngle(cameraYaw);
      dist = 9.5;
      anchorPitch = -0.02;
    } else if (index === 0) {
      anchorYaw = normalizeAngle(cameraYaw - 0.22);
      dist = 4.2;
      anchorPitch = 0.02;
    } else if (index === 1) {
      anchorYaw = normalizeAngle(cameraYaw + 0.26);
      dist = 11.8;
      anchorPitch = -0.05;
    } else {
      const sector = ((index - 1) / Math.max(1, total - 1)) * Math.PI * 1.6 - Math.PI * 0.8;
      anchorYaw = normalizeAngle(cameraYaw + sector);
      dist = 5.5 + (index % 3) * 2.8;
      anchorPitch = (Math.random() - 0.5) * 0.14;
    }

    return {
      id: Math.random().toString(36).slice(2, 9),
      type: typeKey,
      name: cfg.name,
      role: cfg.role,
      imgKey: cfg.imgKey,
      isBoss,
      hp: maxHp,
      maxHp,
      shield: maxShield,
      maxShield,
      stunTimer: 0,
      speed: cfg.speed,
      distSpeed: cfg.distSpeed,
      baseSize: cfg.baseSize,
      dmg: Math.round(cfg.dmg * (1 + (waveNum - 1) * 0.08)),
      fireInterval: cfg.fireInterval,
      fireTimer: 1.4 + Math.random() * 1.8,
      score: cfg.score,
      coins: cfg.coins,
      radarColor: cfg.radarColor,
      worldYaw: anchorYaw,
      anchorYaw,
      worldPitch: anchorPitch,
      anchorPitch,
      dist,
      targetDist: dist,
      phase: Math.random() * Math.PI * 2,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      hitFlash: 0,
      visible: false,
      screenX: 0,
      screenY: 0,
      screenRadius: 40,
      coverState: 'exposed',
      coverTimer: 0
    };
  }

  function spawnWaveDrones(waveNum, cameraYaw) {
    const drones = [];
    const isBossWave = waveNum % 3 === 0;
    const count = Math.min(8, 3 + Math.floor(waveNum * 0.8));

    if (isBossWave) {
      drones.push(createWorldDrone('boss', waveNum, cameraYaw, 0, count + 1));
    }

    for (let i = 0; i < count; i++) {
      let type = 'scout';
      if (waveNum >= 2 && i % 3 === 1) type = 'recon';
      if (waveNum >= 2 && i % 3 === 2) type = 'assault';
      if (waveNum >= 3 && i === count - 1) type = 'shield';
      drones.push(createWorldDrone(type, waveNum, cameraYaw, isBossWave ? i + 1 : i, count));
    }
    return drones;
  }

  return {
    RANKS,
    DRONE_TYPES,
    getRank,
    normalizeAngle,
    spawnWaveDrones
  };
})();
