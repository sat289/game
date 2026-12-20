/* Light Wars AR — Solo Mode Rules, Immediate Forward Near/Far Spawner & Tactical Roles (rules.js) */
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

  // Grounded tactical roles with fixed realistic flight speeds (no powers/teleporting)
  const DRONE_TYPES = {
    scout: {
      name: 'Scout Drone', role: 'scout', imgKey: 'scout',
      hp: 70, speed: 0.42, distSpeed: 1.4, baseSize: 165, dmg: 18, fireInterval: 2.9,
      score: 100, coins: 15, radarColor: '#38bdf8'
    },
    recon: {
      name: 'Recon Sniper', role: 'recon', imgKey: 'scout',
      hp: 85, speed: 0.28, distSpeed: 1.0, baseSize: 175, dmg: 30, fireInterval: 3.4,
      score: 160, coins: 22, radarColor: '#c084fc'
    },
    assault: {
      name: 'Assault Drone', role: 'assault', imgKey: 'assault',
      hp: 130, speed: 0.32, distSpeed: 1.2, baseSize: 195, dmg: 28, fireInterval: 2.4,
      score: 180, coins: 25, radarColor: '#fb923c'
    },
    boss: {
      name: 'VALKYRIE TITAN', role: 'boss', imgKey: 'boss',
      hp: 620, speed: 0.22, distSpeed: 0.85, baseSize: 280, dmg: 45, fireInterval: 1.8,
      score: 1200, coins: 120, radarColor: '#f43f5e'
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

    // Guarantee drones are IMMEDIATELY visible in front of the user on spawn:
    // Index 0 = NEAR right in front-left (4m), Index 1 = FAR right in front-right (12.5m),
    // remaining drones spread across the 360° perimeter so panning reveals more!
    let anchorYaw;
    let dist;
    let anchorPitch;

    if (isBoss) {
      anchorYaw = normalizeAngle(cameraYaw);
      dist = 9.5;
      anchorPitch = -0.02;
    } else if (index === 0) {
      anchorYaw = normalizeAngle(cameraYaw - 0.22);
      dist = 4.0; // Crystal-clear NEAR drone right in front of camera
      anchorPitch = 0.02;
    } else if (index === 1) {
      anchorYaw = normalizeAngle(cameraYaw + 0.26);
      dist = 12.5; // Distinct FAR Recon drone right in front of camera
      anchorPitch = -0.05;
    } else {
      const sector = ((index - 1) / Math.max(1, total - 1)) * Math.PI * 1.6 - Math.PI * 0.8;
      anchorYaw = normalizeAngle(cameraYaw + sector);
      dist = cfg.role === 'recon'
        ? (12.0 + Math.random() * 3.0)
        : (index % 2 === 0 ? 4.4 + Math.random() * 1.4 : 8.0 + Math.random() * 2.2);
      anchorPitch = (Math.random() - 0.5) * 0.18;
    }

    return {
      id: 'd_' + Math.random().toString(36).slice(2, 8),
      type: typeKey,
      role: cfg.role,
      isBoss,
      name: cfg.name,
      imgKey: cfg.imgKey,
      hp: maxHp,
      maxHp,
      anchorYaw,
      worldYaw: anchorYaw,
      patrolSpan: isBoss ? 0.45 : (0.28 + Math.random() * 0.34),
      patrolPhase: Math.random() * Math.PI * 2,
      worldPitch: anchorPitch,
      dist,
      baseSize: cfg.baseSize,
      speed: cfg.speed,
      distSpeed: cfg.distSpeed,
      dmg: cfg.dmg,
      fireInterval: cfg.fireInterval,
      fireCooldown: 2.0 + Math.random() * 1.6,
      score: cfg.score,
      coins: cfg.coins,
      radarColor: cfg.radarColor,
      hitFlash: 0,
      laserCharge: 0,
      // Tactical AI state
      aiState: 'PATROL',
      aiTimer: 0,
      aimedAtTime: 0,
      justHit: false,
      coverHideAmount: 0,
      hideSide: 'left',
      coverTargetYaw: anchorYaw,
      coverTargetPitch: 0.08,
      coverTargetDist: dist,
      flankTargetDist: dist,
      relocateYaw: anchorYaw,
      relocatePitch: 0,
      relocateDist: dist,
      coverLabel: 'OBJECT',
      // Screen projection cache
      screenX: -999,
      screenY: -999,
      screenRadius: 0,
      visible: false
    };
  }

  function spawnWaveDrones(waveNum, cameraYaw) {
    const list = [];
    const isBossWave = waveNum % 3 === 0;
    if (isBossWave) {
      list.push(createWorldDrone('boss', waveNum, cameraYaw, 0, 3));
      list.push(createWorldDrone('recon', waveNum, cameraYaw, 1, 3));
      list.push(createWorldDrone('assault', waveNum, cameraYaw, 2, 3));
    } else {
      const count = Math.min(8, 3 + waveNum);
      for (let i = 0; i < count; i++) {
        let t = 'scout';
        if (i === 1) t = 'recon'; // Always a far-range Recon drone right in front for depth contrast!
        else if (waveNum >= 2 && i % 3 === 2) t = 'assault';
        list.push(createWorldDrone(t, waveNum, cameraYaw, i, count));
      }
    }
    return list;
  }

  return {
    RANKS,
    DRONE_TYPES,
    getRank,
    normalizeAngle,
    spawnWaveDrones
  };
})();
