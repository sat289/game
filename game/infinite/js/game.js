/* Castle Cannon Infinity — Painterly 2D Canvas Game Engine & UI Controller */
(function () {
  'use strict';

  const CFG = window.CCI_CONFIG;
  const COLS = CFG.COLS;
  const ROWS = CFG.ROWS;

  // ---------- Persistent State & Audio ----------
  let save = CFG.loadSave();
  const audio = new window.SoundEngine(save.soundOn);

  // ---------- DOM Refs ----------
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const loadingScreen = document.getElementById('loading-screen');
  const loadingLogo = document.getElementById('loading-logo');
  const loadingFill = document.getElementById('loading-fill');
  const loadingPercent = document.getElementById('loading-percent');
  const loadingMeter = document.querySelector('.loading-meter');

  const startScreen = document.getElementById('start-screen');
  const btnPlay = document.getElementById('btn-play');
  const playLevelTag = document.getElementById('play-level-tag');
  const btnLevels = document.getElementById('btn-levels');
  const btnStore = document.getElementById('btn-store');

  const gameHud = document.getElementById('game-hud');
  const hudScore = document.getElementById('hud-score');
  const hudCoins = document.getElementById('hud-coins');
  const hudBest = document.getElementById('hud-best');
  const btnRestart = document.getElementById('btn-restart');
  const btnPause = document.getElementById('btn-pause');

  const stageChip = document.getElementById('stage-chip');
  const stageText = document.getElementById('stage-text');
  const shieldBadge = document.getElementById('shield-badge');
  const toastBanner = document.getElementById('toast-banner');
  const hintBanner = document.getElementById('hint-banner');

  const powerupDock = document.getElementById('powerup-dock');
  const puPush = document.getElementById('pu-push');
  const puBalls = document.getElementById('pu-balls');
  const puFire = document.getElementById('pu-fire');
  const puBomb = document.getElementById('pu-bomb');
  const puPushBadge = document.getElementById('pu-push-badge');
  const puBallsBadge = document.getElementById('pu-balls-badge');
  const puFireBadge = document.getElementById('pu-fire-badge');
  const puBombBadge = document.getElementById('pu-bomb-badge');

  const speedDock = document.getElementById('speed-dock');
  const btnRecall = document.getElementById('btn-recall');
  const btnSpeed = document.getElementById('btn-speed');
  const speedLabel = document.getElementById('speed-label');

  const levelsModal = document.getElementById('levels-modal');
  const levelsGrid = document.getElementById('levels-grid');
  const storeModal = document.getElementById('store-modal');
  const storeGrid = document.getElementById('store-grid');
  const storeCoins = document.getElementById('store-coins');

  const pauseModal = document.getElementById('pause-modal');
  const pauseLevel = document.getElementById('pause-level');
  const pauseScore = document.getElementById('pause-score');
  const pauseBest = document.getElementById('pause-best');
  const btnResume = document.getElementById('btn-resume');
  const btnPauseRestart = document.getElementById('btn-pause-restart');
  const btnPauseLevels = document.getElementById('btn-pause-levels');
  const btnPauseStore = document.getElementById('btn-pause-store');
  const btnSoundToggle = document.getElementById('btn-sound-toggle');
  const btnPauseHome = document.getElementById('btn-pause-home');

  const gameoverModal = document.getElementById('gameover-modal');
  const goLevel = document.getElementById('go-level');
  const goScore = document.getElementById('go-score');
  const goBest = document.getElementById('go-best');
  const goCoins = document.getElementById('go-coins');
  const btnGoRetry = document.getElementById('btn-go-retry');
  const btnGoLevels = document.getElementById('btn-go-levels');
  const btnGoStore = document.getElementById('btn-go-store');
  const btnGoHome = document.getElementById('btn-go-home');

  // ---------- Viewport / Layout Metrics ----------
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(2, window.devicePixelRatio || 1);

  let headerH = 66;
  let bottomFloorH = 114;
  let arenaW = 400;
  let arenaX = 0;
  let arenaTop = 74;
  let floorY = 600;
  let dangerY = 560;
  let gridTopY = 92;
  let cellGap = 5;
  let cellW = 60;
  let cellH = 48;
  let ballRadius = 8.5;
  let baseBallSpeed = 760;

  function computeLayout() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    canvas.style.width = vw + 'px';
    canvas.style.height = vh + 'px';

    headerH = vw <= 420 ? 60 : 66;
    bottomFloorH = Math.max(98, Math.min(124, vh * 0.145));
    arenaW = Math.min(vw, Math.max(300, Math.min(520, vh * 0.56)));
    arenaX = (vw - arenaW) * 0.5;
    arenaTop = headerH + 6;
    floorY = vh - bottomFloorH;
    const merlonH = Math.max(18, Math.min(24, vh * 0.028));
    dangerY = floorY - merlonH - 6;
    gridTopY = arenaTop + Math.max(16, vh * 0.024);

    cellGap = Math.max(4, Math.floor(arenaW * 0.015));
    cellW = (arenaW - cellGap * (COLS + 1)) / COLS;
    const maxGridH = Math.max(240, dangerY - gridTopY - 8);
    cellH = Math.max(26, Math.min(cellW * 0.78, (maxGridH - cellGap * (ROWS - 1)) / ROWS));

    ballRadius = Math.max(6.5, Math.min(10, arenaW * 0.0215));
    baseBallSpeed = Math.max(640, (arenaW / 400) * 780);

    // Clamp cannon position smoothly on resize
    const pad = Math.max(28, cellW * 0.45);
    if (!cannonX) cannonX = arenaX + arenaW * 0.5;
    cannonX = clamp(cannonX, arenaX + pad, arenaX + arenaW - pad);
    nextCannonX = clamp(nextCannonX || cannonX, arenaX + pad, arenaX + arenaW - pad);

    // Resnap brick visual bounds cleanly
    bricks.forEach((b) => {
      b.x = colLeft(b.col);
      b.w = cellW;
      b.h = cellH;
      b.targetY = rowTop(b.row);
      if (Math.abs(b.y - b.targetY) > cellH * 2) b.y = b.targetY;
    });
    pickups.forEach((p) => {
      p.x = colLeft(p.col) + cellW * 0.5;
      p.targetY = rowTop(p.row) + cellH * 0.5;
      if (Math.abs(p.y - p.targetY) > cellH * 2) p.y = p.targetY;
    });
  }

  function colLeft(col) { return arenaX + cellGap + col * (cellW + cellGap); }
  function rowTop(row) { return gridTopY + row * (cellH + cellGap); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // ---------- Game State ----------
  let mode = 'loading'; // 'loading' | 'start' | 'playing' | 'paused' | 'gameover'
  let phase = 'aiming'; // 'aiming' | 'firing' | 'advancing'
  let prevContext = 'start'; // 'start' | 'playing' | 'pause-modal' | 'gameover-modal'

  let currentLevel = save.selectedLevel || 1;
  let wave = 1;
  let levelStartWave = 1;
  let levelTargetWaves = 10;
  let score = 0;
  let runCoins = 0;
  let ballCount = 1;
  let remainingToFire = 0;
  let fireTimer = 0;
  let launchAngle = -Math.PI / 2;
  let pendingExtraBalls = 0;
  let volleyCombo = 0;
  let fireShotActive = false;
  let shieldActive = true;
  let speedIndex = 0; // index into CFG.SPEED_STEPS
  let speedMult = 1;
  let recalling = false;

  let freePowerups = { push: 1, balls: 1, fire: 1, bomb: 1 };

  let cannonX = 0;
  let nextCannonX = 0;
  let firstLanded = false;
  let cannonRecoil = 0;
  let aimAngle = -Math.PI / 2;
  let isAiming = false;
  let aimCancelled = false;
  let activePointerId = null;

  let catSide = 'left';
  let catX = 0;
  let catHappyTimer = 0;
  let catWorried = false;

  let shakeTimer = 0;
  let shakeMag = 0;
  let shieldFlash = 0;
  let advanceTimer = 0;
  let toastTimer = null;
  let storePreviewRaf = null;
  let storePreviewCanvases = [];

  let bricks = [];      // { col, row, hp, maxHp, isChest, x, y, targetY, w, h, hitFlash, scaleBounce, spawnAnim }
  let pickups = [];     // { col, row, type: 'ball'|'coin'|'zap', x, y, targetY, r, pulse }
  let balls = [];       // { x, y, vx, vy, r, active, returning, trail, stuckTime, spin }
  let particles = [];   // { x, y, vx, vy, size, color, life, maxLife, shape, gravity }
  let floatTexts = [];  // { x, y, text, color, life, maxLife, scale }
  let flyingCoins = []; // { x, y, sx, sy, tx, ty, t, dur }
  let zapBeams = [];    // { y, life, maxLife }

  // Background ambient clouds & pines
  const clouds = [
    { x: 0.08, y: 0.14, s: 1.05, spd: 0.008 },
    { x: 0.42, y: 0.09, s: 0.85, spd: 0.006 },
    { x: 0.78, y: 0.18, s: 1.15, spd: 0.007 },
    { x: 0.24, y: 0.28, s: 0.65, spd: 0.005 },
    { x: 0.64, y: 0.30, s: 0.75, spd: 0.004 }
  ];

  // ---------- Toast & Hint ----------
  function showToast(msg, duration = 2200) {
    toastBanner.textContent = msg;
    toastBanner.classList.remove('hidden');
    // Force reflow to replay pop animation
    void toastBanner.offsetWidth;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.classList.add('hidden');
    }, duration);
  }

  function updateHint() {
    if (mode !== 'playing' || phase !== 'aiming') {
      hintBanner.classList.add('hidden');
      return;
    }
    if (currentLevel === 1 && wave === 1) {
      hintBanner.textContent = isAiming ? (aimCancelled ? 'Cancel shot' : 'Release to fire') : 'Aim at the brick';
      hintBanner.classList.remove('hidden');
    } else if (currentLevel === 1 && wave === 2) {
      hintBanner.textContent = 'Collect the +1 ball';
      hintBanner.classList.remove('hidden');
    } else {
      hintBanner.classList.add('hidden');
    }
  }

  // ---------- UI Sync ----------
  function syncHud() {
    hudScore.textContent = score.toLocaleString();
    hudCoins.textContent = save.coins.toLocaleString();
    hudBest.textContent = save.bestScore.toLocaleString();
    storeCoins.textContent = save.coins.toLocaleString();
    playLevelTag.textContent = 'LEVEL ' + save.selectedLevel;

    const wavesInLevel = Math.max(1, wave - levelStartWave + 1);
    if (currentLevel <= CFG.LEVELS.length) {
      stageText.textContent = `LV ${currentLevel} • W ${wavesInLevel}/${levelTargetWaves}`;
    } else {
      stageText.textContent = `INFINITY • W ${wave}`;
    }
    shieldBadge.classList.toggle('used', !shieldActive);

    // Power-up badges
    const entries = [
      ['push', puPush, puPushBadge],
      ['balls', puBalls, puBallsBadge],
      ['fire', puFire, puFireBadge],
      ['bomb', puBomb, puBombBadge]
    ];
    for (const [key, btn, badge] of entries) {
      const free = freePowerups[key];
      const cost = CFG.POWERUP_COSTS[key];
      if (free > 0) {
        badge.textContent = String(free);
        badge.classList.remove('cost');
      } else {
        badge.textContent = String(cost);
        badge.classList.add('cost');
      }
      const canUse = mode === 'playing' && (free > 0 || save.coins >= cost);
      btn.classList.toggle('disabled', !canUse || (key === 'push' && bricks.length === 0) || (key === 'bomb' && bricks.length === 0));
    }
    puFire.classList.toggle('active', fireShotActive);

    speedLabel.textContent = speedMult + '×';
    btnSpeed.classList.toggle('boosted', speedMult > 1);
    btnRecall.classList.toggle('hidden', !(mode === 'playing' && phase === 'firing'));
    btnSoundToggle.textContent = save.soundOn ? 'SOUND: ON' : 'SOUND: OFF';
  }

  function persist() {
    if (score > save.bestScore) save.bestScore = score;
    CFG.persistSave(save);
  }

  function setScreens(activeMode) {
    mode = activeMode;
    startScreen.classList.toggle('hidden', activeMode !== 'start');
    const inGame = activeMode === 'playing' || activeMode === 'paused' || activeMode === 'gameover';
    gameHud.classList.toggle('hidden', !inGame);
    stageChip.classList.toggle('hidden', !inGame);
    powerupDock.classList.toggle('hidden', !inGame);
    speedDock.classList.toggle('hidden', !inGame);
    updateHint();
    syncHud();
  }

  // ---------- Game Flow ----------
  function startNewRun(levelNum) {
    audio.unlock();
    const lv = Math.max(1, Math.min(CFG.LEVELS.length, levelNum || save.selectedLevel || 1));
    save.selectedLevel = lv;
    currentLevel = lv;
    const cfg = CFG.getLevelConfig(lv);

    wave = 1;
    levelStartWave = 1;
    levelTargetWaves = cfg.wavesToClear;
    score = 0;
    runCoins = 0;
    ballCount = cfg.startBalls;
    remainingToFire = 0;
    pendingExtraBalls = 0;
    volleyCombo = 0;
    fireShotActive = false;
    shieldActive = true;
    speedIndex = 0;
    speedMult = 1;
    recalling = false;
    freePowerups = { push: 1, balls: 1, fire: 1, bomb: 1 };

    bricks = [];
    pickups = [];
    balls = [];
    particles = [];
    floatTexts = [];
    flyingCoins = [];
    zapBeams = [];
    phase = 'aiming';
    isAiming = false;
    aimCancelled = false;
    activePointerId = null;
    aimAngle = -Math.PI / 2;
    catHappyTimer = 0;
    catWorried = false;

    computeLayout();
    cannonX = arenaX + arenaW * 0.5;
    nextCannonX = cannonX;
    catSide = 'left';
    catX = getCatTargetX();

    spawnInitialWave(lv);
    closeAllModals();
    persist();
    setScreens('playing');
  }

  function spawnInitialWave(lv) {
    if (lv === 1) {
      // Friendly video-accurate opening wave: 1 golden chest + 1 extra ball nearby
      addBrick(2, 2, 1, true);
      addPickup(4, 3, 'ball');
    } else {
      spawnWaveRow(1, 0);
      spawnWaveRow(2, 1);
      addPickup(Math.floor(Math.random() * COLS), 2, 'ball');
    }
    updateCatMood();
  }

  function addBrick(col, row, hp, isChest = false) {
    if (bricks.some((b) => b.col === col && b.row === row)) return;
    bricks.push({
      col,
      row,
      hp,
      maxHp: hp,
      isChest,
      x: colLeft(col),
      y: rowTop(row) - cellH * 0.55,
      targetY: rowTop(row),
      w: cellW,
      h: cellH,
      hitFlash: 0,
      scaleBounce: 0
    });
  }

  function addPickup(col, row, type = 'ball') {
    if (bricks.some((b) => b.col === col && b.row === row)) return;
    if (pickups.some((p) => p.col === col && p.row === row)) return;
    pickups.push({
      col,
      row,
      type,
      x: colLeft(col) + cellW * 0.5,
      y: rowTop(row) - cellH * 0.35,
      targetY: rowTop(row) + cellH * 0.5,
      r: Math.max(10, Math.min(14, cellW * 0.22)),
      pulse: Math.random() * Math.PI * 2
    });
  }

  function getThreatRow() {
    let maxRow = -1;
    for (const b of bricks) {
      if (b.row > maxRow) maxRow = b.row;
    }
    return maxRow;
  }

  function spawnWaveRow(waveNum, targetRow = 0) {
    const cfg = CFG.getLevelConfig(currentLevel);
    const threatRow = getThreatRow();
    // Adaptive Relief: gently ease HP and guarantee extra ball/chest if bricks get close to danger line
    const relief = threatRow >= ROWS - 3 ? 0.68 : (threatRow >= ROWS - 4 ? 0.85 : 1.0);

    const localWave = Math.max(1, waveNum - levelStartWave + 1);
    const rawHp = cfg.hpBase + Math.floor((localWave - 1) * cfg.hpSlope) + Math.floor((waveNum - 1) * 0.15);
    const baseHp = Math.max(1, Math.round(rawHp * relief));

    // Gentle density: wave 2 starts with 2 blocks, slowly growing up to 4-5 on higher waves
    let count;
    if (currentLevel === 1 && waveNum === 2) {
      count = 2;
    } else if (currentLevel === 1 && waveNum <= 5) {
      count = Math.min(3, 2 + (Math.random() < 0.45 ? 1 : 0));
    } else {
      const maxC = Math.min(5, 3 + Math.floor((currentLevel + localWave * 0.35) / 5));
      count = 2 + Math.floor(Math.random() * (maxC - 1));
    }
    if (relief < 0.8) count = Math.max(2, count - 1);

    const cols = [0, 1, 2, 3, 4, 5];
    // Shuffle columns
    for (let i = cols.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cols[i], cols[j]] = [cols[j], cols[i]];
    }

    const usedCols = cols.slice(0, count);
    const freeCols = cols.slice(count);

    // Guarantee a +1 ball pickup frequently so player volley feels rewarding
    if (freeCols.length > 0 && (waveNum <= 6 || Math.random() < 0.8 || relief < 0.9)) {
      addPickup(freeCols[0], targetRow, 'ball');
    }
    // Occasional bonus Zap orb or Coin orb
    if (freeCols.length > 1) {
      const roll = Math.random();
      if (roll < 0.18) {
        addPickup(freeCols[1], targetRow, 'zap');
      } else if (roll < 0.34) {
        addPickup(freeCols[1], targetRow, 'coin');
      }
    }

    usedCols.forEach((c, idx) => {
      const isChest = idx === 0 && (Math.random() < (relief < 0.9 ? 0.5 : 0.35));
      const variance = Math.random() < 0.3 ? Math.max(1, Math.round(baseHp * 0.65)) : baseHp;
      const hp = isChest ? Math.max(1, Math.round(variance * 0.85)) : variance;
      addBrick(c, targetRow, hp, isChest);
    });
  }

  function advanceWave() {
    phase = 'advancing';
    advanceTimer = 0.22;

    if (pendingExtraBalls > 0) {
      ballCount += pendingExtraBalls;
      pendingExtraBalls = 0;
    }

    // Shift existing bricks and pickups down 1 row
    for (const b of bricks) {
      b.row += 1;
      b.targetY = rowTop(b.row);
    }
    for (const p of pickups) {
      p.row += 1;
      p.targetY = rowTop(p.row) + cellH * 0.5;
    }

    // Remove pickups that rolled off the bottom parapet
    pickups = pickups.filter((p) => p.row < ROWS);

    // Check if level milestone reached -> seamless celebratory unlock & continue endlessly!
    const wavesInLevel = wave - levelStartWave + 1;
    if (currentLevel <= CFG.LEVELS.length && wavesInLevel >= levelTargetWaves) {
      const clearedCfg = CFG.getLevelConfig(currentLevel);
      const reward = clearedCfg.clearBonus;
      save.coins += reward;
      runCoins += reward;
      if (!save.clearedLevels.includes(currentLevel)) {
        save.clearedLevels.push(currentLevel);
      }
      if (currentLevel < CFG.LEVELS.length && save.unlockedLevel < currentLevel + 1) {
        save.unlockedLevel = currentLevel + 1;
      }
      save.selectedLevel = Math.min(CFG.LEVELS.length, currentLevel + 1);
      catHappyTimer = 2.0;
      audio.playLevelClear();
      spawnConfetti(arenaX + arenaW * 0.5, arenaTop + (floorY - arenaTop) * 0.38, 34);
      showToast(`LEVEL ${currentLevel} CLEARED! +${reward} COINS`, 2600);

      currentLevel += 1;
      levelStartWave = wave + 1;
      if (currentLevel <= CFG.LEVELS.length) {
        levelTargetWaves = CFG.getLevelConfig(currentLevel).wavesToClear;
      }
      persist();
    }

    wave += 1;
    spawnWaveRow(wave, 0);

    // Check danger breach
    const breached = bricks.some((b) => b.row >= ROWS);
    if (breached) {
      if (shieldActive) {
        triggerEmergencyShield();
      } else {
        triggerGameOver();
        return;
      }
    }

    fireShotActive = false;
    recalling = false;
    // Flip cat knight gracefully to the opposite side of cannon
    catSide = cannonX < arenaX + arenaW * 0.5 ? 'right' : 'left';
    updateCatMood();
    syncHud();
  }

  function triggerEmergencyShield() {
    shieldActive = false;
    shieldFlash = 1.0;
    shakeTimer = 0.45;
    shakeMag = 9;
    audio.playShield();
    catHappyTimer = 1.5;

    const removed = bricks.filter((b) => b.row >= ROWS - 2);
    bricks = bricks.filter((b) => b.row < ROWS - 2);
    for (const b of removed) {
      spawnShards(b.x + b.w * 0.5, b.y + b.h * 0.5, '#ffd44d', 12);
      addFloatText(b.x + b.w * 0.5, b.y + b.h * 0.5, 'SAVED!', '#fff176', 1.15);
    }
    showToast('CASTLE SHIELD SAVED YOU!', 2400);
    updateCatMood();
    syncHud();
  }

  function triggerGameOver() {
    audio.playGameOver();
    persist();
    goLevel.textContent = String(Math.min(currentLevel, CFG.LEVELS.length));
    goScore.textContent = score.toLocaleString();
    goBest.textContent = save.bestScore.toLocaleString();
    goCoins.textContent = '+' + runCoins.toLocaleString();
    setScreens('gameover');
    gameoverModal.classList.remove('hidden');
  }

  function updateCatMood() {
    catWorried = getThreatRow() >= ROWS - 2;
  }

  function getCatTargetX() {
    const margin = Math.max(32, Math.min(54, arenaW * 0.1));
    if (catSide === 'left') {
      return Math.max(36, arenaX + margin);
    }
    return Math.min(vw - 36, arenaX + arenaW - margin);
  }

  // ---------- Shooting & Aiming ----------
  function getMuzzlePivotY() {
    return floorY - 10;
  }

  function pointerToPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function updateAimFromPoint(px, py) {
    const ox = cannonX;
    const oy = getMuzzlePivotY();
    aimCancelled = py < headerH;

    let dx = px - ox;
    let dy = py - oy;
    if (dy > -18) {
      // Gently keep upward angle even if pointer dips near parapet
      dy = -18;
      if (Math.abs(dx) < 8) dx = 0;
    }
    let ang = Math.atan2(dy, dx);
    // Clamp strictly upward between -PI + 0.16 and -0.16 so balls never bounce endlessly flat
    ang = clamp(ang, -Math.PI + 0.16, -0.16);
    aimAngle = ang;
    updateHint();
  }

  function fireVolley() {
    if (phase !== 'aiming' || mode !== 'playing') return;
    audio.unlock();
    phase = 'firing';
    remainingToFire = ballCount;
    launchAngle = aimAngle;
    fireTimer = 0;
    firstLanded = false;
    nextCannonX = cannonX;
    volleyCombo = 0;
    recalling = false;
    balls = [];
    updateHint();
    syncHud();
  }

  function spawnOneBall() {
    const muzzleDist = 30;
    const sx = cannonX + Math.cos(launchAngle) * muzzleDist;
    const sy = getMuzzlePivotY() + Math.sin(launchAngle) * muzzleDist;
    const spd = baseBallSpeed;
    balls.push({
      x: sx,
      y: sy,
      vx: Math.cos(launchAngle) * spd,
      vy: Math.sin(launchAngle) * spd,
      r: ballRadius,
      active: true,
      returning: false,
      trail: [],
      stuckTime: 0,
      spin: 0
    });
    cannonRecoil = 1.0;
    audio.playShoot();

    // Small muzzle smoke puff
    const skin = CFG.getSkin(save.equippedSkin);
    for (let i = 0; i < 4; i++) {
      const spread = (Math.random() - 0.5) * 0.7;
      const spdP = 45 + Math.random() * 85;
      particles.push({
        x: sx,
        y: sy,
        vx: Math.cos(launchAngle + spread) * spdP,
        vy: Math.sin(launchAngle + spread) * spdP,
        size: 3 + Math.random() * 4,
        color: fireShotActive ? '#ffb300' : (skin.special === 'ember' ? '#ff9933' : '#f1f5f9'),
        life: 0,
        maxLife: 0.24 + Math.random() * 0.14,
        shape: 'circle',
        gravity: -20
      });
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'playing' || phase !== 'aiming') return;
    if (!areAllModalsClosed()) return;
    audio.unlock();
    const pos = pointerToPos(e);
    if (pos.y < headerH) return;
    isAiming = true;
    activePointerId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    updateAimFromPoint(pos.x, pos.y);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isAiming || e.pointerId !== activePointerId) return;
    const pos = pointerToPos(e);
    updateAimFromPoint(pos.x, pos.y);
  });

  function endAim(e) {
    if (!isAiming || (e && e.pointerId !== activePointerId)) return;
    try { canvas.releasePointerCapture(activePointerId); } catch (_) {}
    isAiming = false;
    activePointerId = null;
    if (!aimCancelled && mode === 'playing' && phase === 'aiming') {
      fireVolley();
    }
    aimCancelled = false;
    updateHint();
  }

  canvas.addEventListener('pointerup', endAim);
  canvas.addEventListener('pointercancel', () => {
    isAiming = false;
    activePointerId = null;
    aimCancelled = false;
    updateHint();
  });

  // ---------- Particles & Floating Juice ----------
  function spawnShards(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 90 + Math.random() * 210;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 90,
        size: 4 + Math.random() * 5,
        color,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.28,
        shape: 'rect',
        gravity: 560
      });
    }
  }

  function spawnConfetti(x, y, count = 28) {
    const palette = ['#ffd44d', '#6be329', '#4db8ff', '#ff5c8a', '#ffffff', '#ff922b'];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
      const s = 140 + Math.random() * 280;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: 5 + Math.random() * 5,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 0.9 + Math.random() * 0.6,
        shape: 'rect',
        gravity: 340
      });
    }
  }

  function spawnFlyingCoins(x, y, count = 6) {
    const tx = Math.min(vw * 0.45, 220);
    const ty = headerH * 0.5;
    for (let i = 0; i < count; i++) {
      flyingCoins.push({
        x,
        y,
        sx: x + (Math.random() - 0.5) * 44,
        sy: y + (Math.random() - 0.5) * 28,
        tx,
        ty,
        t: -i * 0.055,
        dur: 0.62
      });
    }
  }

  function addFloatText(x, y, text, color = '#ffffff', scale = 1) {
    floatTexts.push({ x, y, text, color, life: 0, maxLife: 0.85, scale });
  }

  // ---------- Brick Damage & Destruction ----------
  function damageBrick(b, dmg) {
    if (b.hp <= 0) return;
    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlash = 1.0;
    b.scaleBounce = 1.0;
    volleyCombo += 1;

    if (b.hp <= 0) {
      const cx = b.x + b.w * 0.5;
      const cy = b.y + b.h * 0.5;
      if (b.isChest) {
        const reward = CFG.getLevelConfig(currentLevel).chestReward;
        score += 80;
        save.coins += reward;
        runCoins += reward;
        persist();
        audio.playChest();
        spawnShards(cx, cy, '#f5b82e', 16);
        spawnShards(cx, cy, '#8c5319', 8);
        spawnFlyingCoins(cx, cy, 7);
        addFloatText(cx, cy, `+${reward} Coins`, '#ffe66d', 1.15);
        catHappyTimer = 1.1;
        shakeTimer = 0.14;
        shakeMag = 4;
      } else {
        score += 20;
        audio.playBreak();
        const col = getBrickPalette(Math.max(1, b.maxHp)).mid;
        spawnShards(cx, cy, col, 10);
        addFloatText(cx, cy, '+20', '#ffffff', 0.9);
      }
      if (score > save.bestScore) save.bestScore = score;
      syncHud();
    } else {
      score += 5;
      if (score > save.bestScore) save.bestScore = score;
      audio.playHit(volleyCombo);
    }
  }

  function triggerZapRow(row) {
    const cy = rowTop(row) + cellH * 0.5;
    zapBeams.push({ y: cy, life: 0, maxLife: 0.35 });
    audio.playPowerup();
    shakeTimer = 0.14;
    shakeMag = 3.5;
    const targets = bricks.filter((b) => b.row === row && b.hp > 0);
    for (const b of targets) {
      damageBrick(b, Math.max(1, Math.ceil(b.hp * 0.5)));
    }
    bricks = bricks.filter((b) => b.hp > 0);
    updateCatMood();
  }

  // ---------- Power-Ups ----------
  function consumePowerup(key) {
    const free = freePowerups[key];
    const cost = CFG.POWERUP_COSTS[key];
    if (free > 0) {
      freePowerups[key] -= 1;
      return true;
    }
    if (save.coins >= cost) {
      save.coins -= cost;
      persist();
      return true;
    }
    return false;
  }

  puPush.addEventListener('click', () => {
    if (mode !== 'playing' || bricks.length === 0) return;
    audio.unlock();
    if (!consumePowerup('push')) return;
    audio.playPowerup();
    bricks.forEach((b) => {
      b.row = Math.max(0, b.row - 1);
      b.targetY = rowTop(b.row);
    });
    pickups.forEach((p) => {
      p.row = Math.max(0, p.row - 1);
      p.targetY = rowTop(p.row) + cellH * 0.5;
    });
    showToast('BRICKS PUSHED UP!', 1300);
    updateCatMood();
    syncHud();
  });

  puBalls.addEventListener('click', () => {
    if (mode !== 'playing') return;
    audio.unlock();
    if (!consumePowerup('balls')) return;
    audio.playPickup();
    if (phase === 'firing') {
      pendingExtraBalls += 5;
      addFloatText(cannonX, floorY - 38, '+5 NEXT VOLLEY', '#a5ff59', 1.05);
    } else {
      ballCount += 5;
      addFloatText(cannonX, floorY - 38, '+5 BALLS!', '#a5ff59', 1.15);
    }
    syncHud();
  });

  puFire.addEventListener('click', () => {
    if (mode !== 'playing' || fireShotActive) return;
    audio.unlock();
    if (!consumePowerup('fire')) return;
    fireShotActive = true;
    audio.playPowerup();
    showToast('FIRE SHOT: 2× DAMAGE!', 1400);
    syncHud();
  });

  puBomb.addEventListener('click', () => {
    if (mode !== 'playing' || bricks.length === 0) return;
    audio.unlock();
    if (!consumePowerup('bomb')) return;
    const maxR = getThreatRow();
    const doomed = bricks.filter((b) => b.row === maxR);
    bricks = bricks.filter((b) => b.row !== maxR);
    for (const b of doomed) {
      const cx = b.x + b.w * 0.5;
      const cy = b.y + b.h * 0.5;
      spawnShards(cx, cy, '#ff7b00', 14);
      score += b.isChest ? 80 : 25;
      if (b.isChest) {
        const reward = CFG.getLevelConfig(currentLevel).chestReward;
        save.coins += reward;
        runCoins += reward;
        spawnFlyingCoins(cx, cy, 5);
      }
    }
    if (score > save.bestScore) save.bestScore = score;
    shakeTimer = 0.25;
    shakeMag = 7;
    audio.playBreak();
    showToast('ROW CLEARED!', 1300);
    updateCatMood();
    syncHud();
  });

  // ---------- Speed & Recall ----------
  btnSpeed.addEventListener('click', () => {
    audio.unlock();
    audio.playButton();
    speedIndex = (speedIndex + 1) % CFG.SPEED_STEPS.length;
    speedMult = CFG.SPEED_STEPS[speedIndex];
    syncHud();
  });

  btnRecall.addEventListener('click', () => {
    if (mode !== 'playing' || phase !== 'firing') return;
    audio.unlock();
    audio.playButton();
    recalling = true;
    remainingToFire = 0;
    for (const b of balls) {
      if (!b.returning) {
        b.vx = 0;
        b.vy = Math.max(780, baseBallSpeed * 1.45);
      }
    }
    syncHud();
  });

  // ---------- Simulation Step ----------
  function step(rawDt) {
    const dt = Math.min(0.035, rawDt);

    // Ambient clouds always glide
    for (const c of clouds) {
      c.x += c.spd * dt;
      if (c.x > 1.25) c.x = -0.25;
    }

    if (mode === 'paused' || mode === 'gameover') return;

    // Smooth cat slide
    const targetCatX = getCatTargetX();
    catX += (targetCatX - catX) * Math.min(1, dt * 6);
    if (catHappyTimer > 0) catHappyTimer = Math.max(0, catHappyTimer - dt);
    if (cannonRecoil > 0) cannonRecoil = Math.max(0, cannonRecoil - dt * 8);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (shieldFlash > 0) shieldFlash = Math.max(0, shieldFlash - dt * 2.2);

    // Smooth brick / pickup slide
    for (const b of bricks) {
      b.y += (b.targetY - b.y) * Math.min(1, dt * 11);
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 6);
      if (b.scaleBounce > 0) b.scaleBounce = Math.max(0, b.scaleBounce - dt * 7);
    }
    for (const p of pickups) {
      p.y += (p.targetY - p.y) * Math.min(1, dt * 11);
      p.pulse += dt * 4.5;
    }

    // Smooth cannon slide toward landing spot
    cannonX += (nextCannonX - cannonX) * Math.min(1, dt * 10);

    // Particles & floating texts
    for (const pt of particles) {
      pt.life += dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    particles = particles.filter((pt) => pt.life < pt.maxLife);

    for (const ft of floatTexts) {
      ft.life += dt;
      ft.y -= 42 * dt;
    }
    floatTexts = floatTexts.filter((ft) => ft.life < ft.maxLife);

    for (const zb of zapBeams) {
      zb.life += dt;
    }
    zapBeams = zapBeams.filter((zb) => zb.life < zb.maxLife);

    for (const fc of flyingCoins) {
      fc.t += dt;
      const u = clamp(fc.t / fc.dur, 0, 1);
      const ease = 1 - Math.pow(1 - u, 3);
      fc.x = fc.sx + (fc.tx - fc.sx) * ease;
      fc.y = fc.sy + (fc.ty - fc.sy) * ease - Math.sin(u * Math.PI) * 38;
    }
    flyingCoins = flyingCoins.filter((fc) => fc.t < fc.dur);

    if (mode !== 'playing') return;

    if (phase === 'advancing') {
      advanceTimer -= dt;
      if (advanceTimer <= 0) {
        phase = 'aiming';
        updateHint();
        syncHud();
      }
      return;
    }

    if (phase === 'firing') {
      // Emit remaining balls smoothly
      if (remainingToFire > 0) {
        fireTimer -= dt * speedMult;
        while (fireTimer <= 0 && remainingToFire > 0) {
          spawnOneBall();
          remainingToFire -= 1;
          fireTimer += 0.068;
          syncHud();
        }
      }

      const effDt = dt * speedMult;
      const maxMove = effDt * baseBallSpeed * (recalling ? 1.8 : 1);
      const subSteps = Math.max(1, Math.min(28, Math.ceil(maxMove / Math.max(2.5, ballRadius * 0.42))));
      const subDt = effDt / subSteps;

      const leftWall = arenaX + ballRadius;
      const rightWall = arenaX + arenaW - ballRadius;
      const topWall = arenaTop + ballRadius;
      const dmg = fireShotActive ? 2 : 1;

      for (let s = 0; s < subSteps; s++) {
        for (const ball of balls) {
          if (!ball.active) continue;

          if (ball.returning) {
            const rollSpd = 680 * subDt;
            const diff = nextCannonX - ball.x;
            if (Math.abs(diff) <= rollSpd + 2) {
              ball.active = false;
            } else {
              ball.x += Math.sign(diff) * rollSpd;
              ball.spin += Math.sign(diff) * rollSpd * 0.14;
            }
            continue;
          }

          ball.x += ball.vx * subDt;
          ball.y += ball.vy * subDt;
          ball.spin += 0.25;

          // Walls
          if (ball.x <= leftWall) {
            ball.x = leftWall;
            ball.vx = Math.abs(ball.vx);
          } else if (ball.x >= rightWall) {
            ball.x = rightWall;
            ball.vx = -Math.abs(ball.vx);
          }

          // Ceiling
          if (ball.y <= topWall) {
            ball.y = topWall;
            ball.vy = Math.abs(ball.vy);
          }

          // Parapet floor landing & rolling return
          if (ball.y + ball.r >= floorY) {
            ball.y = floorY - ball.r;
            ball.returning = true;
            ball.vx = 0;
            ball.vy = 0;
            if (!firstLanded) {
              firstLanded = true;
              const pad = Math.max(28, cellW * 0.45);
              nextCannonX = clamp(ball.x, arenaX + pad, arenaX + arenaW - pad);
              ball.active = false;
            }
            continue;
          }

          if (recalling) continue;

          // Anti-horizontal-stall guard
          if (Math.abs(ball.vy) < baseBallSpeed * 0.085) {
            ball.stuckTime += subDt;
            if (ball.stuckTime > 0.85) {
              ball.vy += (ball.vy >= 0 ? 1 : -1) * baseBallSpeed * 0.18;
              const len = Math.hypot(ball.vx, ball.vy) || 1;
              ball.vx = (ball.vx / len) * baseBallSpeed;
              ball.vy = (ball.vy / len) * baseBallSpeed;
              ball.stuckTime = 0;
            }
          } else {
            ball.stuckTime = 0;
          }

          // Pickups
          for (let i = pickups.length - 1; i >= 0; i--) {
            const p = pickups[i];
            const dist = Math.hypot(ball.x - p.x, ball.y - p.y);
            if (dist < ball.r + p.r) {
              if (p.type === 'ball') {
                pendingExtraBalls += 1;
                audio.playPickup();
                addFloatText(p.x, p.y, '+1', '#9aff4f', 1.1);
                spawnShards(p.x, p.y, '#a4ff5e', 6);
              } else if (p.type === 'coin') {
                save.coins += 15;
                runCoins += 15;
                persist();
                audio.playPickup();
                spawnFlyingCoins(p.x, p.y, 3);
                addFloatText(p.x, p.y, '+15', '#ffd44d', 1.05);
                syncHud();
              } else if (p.type === 'zap') {
                triggerZapRow(p.row);
                addFloatText(p.x, p.y, 'ZAP!', '#67e8f9', 1.15);
              }
              pickups.splice(i, 1);
            }
          }

          // Brick / Chest Circle-AABB collision
          for (let i = bricks.length - 1; i >= 0; i--) {
            const b = bricks[i];
            if (b.hp <= 0) continue;
            const cx = clamp(ball.x, b.x, b.x + b.w);
            const cy = clamp(ball.y, b.y, b.y + b.h);
            const dx = ball.x - cx;
            const dy = ball.y - cy;
            const distSq = dx * dx + dy * dy;

            if (distSq < ball.r * ball.r) {
              const dist = Math.sqrt(distSq);
              let nx = 0;
              let ny = 0;
              if (dist > 0.0001) {
                nx = dx / dist;
                ny = dy / dist;
                const pen = ball.r - dist;
                ball.x += nx * pen;
                ball.y += ny * pen;
              } else {
                // Inside fallback: push out along nearest edge
                const dL = Math.abs(ball.x - b.x);
                const dR = Math.abs(b.x + b.w - ball.x);
                const dT = Math.abs(ball.y - b.y);
                const dB = Math.abs(b.y + b.h - ball.y);
                const m = Math.min(dL, dR, dT, dB);
                if (m === dL) { nx = -1; ball.x = b.x - ball.r; }
                else if (m === dR) { nx = 1; ball.x = b.x + b.w + ball.r; }
                else if (m === dT) { ny = -1; ball.y = b.y - ball.r; }
                else { ny = 1; ball.y = b.y + b.h + ball.r; }
              }

              const dot = ball.vx * nx + ball.vy * ny;
              if (dot < 0) {
                ball.vx -= 2 * dot * nx;
                ball.vy -= 2 * dot * ny;
              }
              damageBrick(b, dmg);
              if (b.hp <= 0) {
                bricks.splice(i, 1);
                updateCatMood();
              }
              break;
            }
          }
        }
      }

      // Record light comet trails
      for (const ball of balls) {
        if (ball.active && !ball.returning) {
          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 7) ball.trail.shift();
        } else {
          ball.trail.length = 0;
        }
      }

      balls = balls.filter((b) => b.active);
      if (remainingToFire === 0 && balls.length === 0) {
        persist();
        advanceWave();
      }
    }
  }

  // ---------- Brick Color Palette matching 7805.mp4 ----------
  function getBrickPalette(hp) {
    if (hp <= 3) return { top: '#68e346', mid: '#3bb51d', bot: '#247d0d', stroke: '#175206' };
    if (hp <= 6) return { top: '#ffd24d', mid: '#e5a410', bot: '#ab7405', stroke: '#694400' };
    if (hp <= 10) return { top: '#ff9640', mid: '#e06414', bot: '#a63e05', stroke: '#662400' };
    if (hp <= 20) return { top: '#f24b4b', mid: '#c91c1c', bot: '#8f0e0e', stroke: '#590505' };
    if (hp <= 35) return { top: '#c464f5', mid: '#8e2bc4', bot: '#5c1485', stroke: '#3a0857' };
    return { top: '#5e88ff', mid: '#2f52cf', bot: '#1b318a', stroke: '#0f1c54' };
  }

  // ---------- Drawing Helpers ----------
  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function drawSkyAndValley(t) {
    // Crisp bright daytime sky
    const sky = ctx.createLinearGradient(0, 0, 0, floorY);
    sky.addColorStop(0, '#5fb5e8');
    sky.addColorStop(0.36, '#9cd7f5');
    sky.addColorStop(0.62, '#d8f1fb');
    sky.addColorStop(1, '#eaf7dc');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, floorY);

    // Soft drifting white clouds
    for (const cl of clouds) {
      const cx = cl.x * vw;
      const cy = headerH + cl.y * (floorY - headerH);
      const s = cl.s * Math.max(40, Math.min(68, vw * 0.08));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.45, 0, Math.PI * 2);
      ctx.arc(cx + s * 0.42, cy - s * 0.08, s * 0.36, 0, Math.PI * 2);
      ctx.arc(cx - s * 0.4, cy + s * 0.05, s * 0.33, 0, Math.PI * 2);
      ctx.arc(cx + s * 0.14, cy - s * 0.22, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    const horizonY = floorY - Math.max(120, (floorY - headerH) * 0.34);

    // Distant misty mountains
    ctx.fillStyle = '#9ac8c9';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 18);
    ctx.lineTo(vw * 0.18, horizonY - 34);
    ctx.lineTo(vw * 0.36, horizonY + 6);
    ctx.lineTo(vw * 0.56, horizonY - 46);
    ctx.lineTo(vw * 0.78, horizonY - 8);
    ctx.lineTo(vw * 0.94, horizonY - 38);
    ctx.lineTo(vw, horizonY + 12);
    ctx.lineTo(vw, floorY);
    ctx.lineTo(0, floorY);
    ctx.closePath();
    ctx.fill();

    // Sunny chartreuse meadow valley
    const meadow = ctx.createLinearGradient(0, horizonY, 0, floorY);
    meadow.addColorStop(0, '#c8e64c');
    meadow.addColorStop(0.45, '#9ed130');
    meadow.addColorStop(1, '#5ea125');
    ctx.fillStyle = meadow;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 10);
    ctx.quadraticCurveTo(vw * 0.28, horizonY - 10, vw * 0.5, horizonY + 26);
    ctx.quadraticCurveTo(vw * 0.76, horizonY + 52, vw, horizonY - 6);
    ctx.lineTo(vw, floorY);
    ctx.lineTo(0, floorY);
    ctx.closePath();
    ctx.fill();

    // Winding sunny path across valley
    ctx.fillStyle = 'rgba(232, 238, 128, 0.55)';
    ctx.beginPath();
    ctx.moveTo(vw * 0.38, floorY);
    ctx.quadraticCurveTo(vw * 0.48, horizonY + 75, vw * 0.52, horizonY + 24);
    ctx.lineTo(vw * 0.58, horizonY + 24);
    ctx.quadraticCurveTo(vw * 0.56, horizonY + 80, vw * 0.62, floorY);
    ctx.closePath();
    ctx.fill();

    // Left hillside ruined stone watchtower with waving red banner
    const ltX = Math.max(24, arenaX + arenaW * 0.12);
    const ltY = horizonY + 40;
    ctx.fillStyle = '#9aa88c';
    ctx.beginPath();
    ctx.moveTo(0, ltY - 22);
    ctx.quadraticCurveTo(ltX + 26, ltY - 12, ltX + 110, floorY);
    ctx.lineTo(0, floorY);
    ctx.closePath();
    ctx.fill();

    // Watchtower structure
    ctx.fillStyle = '#c4a98f';
    ctx.strokeStyle = '#6b5340';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, ltX - 18, ltY - 68, 34, 62, 3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b09178';
    ctx.fillRect(ltX - 22, ltY - 78, 42, 12);
    // Merlons on ruin tower
    for (let m = 0; m < 3; m++) {
      ctx.fillRect(ltX - 21 + m * 14, ltY - 86, 10, 9);
    }
    drawFlag(ltX - 1, ltY - 86, t, '#d62828', 18, 1);

    // Right hillside cliff + fairy-tale castle with red spires
    const rcX = Math.min(vw - 26, arenaX + arenaW * 0.87);
    const rcY = horizonY + 12;
    ctx.fillStyle = '#d9cfa6';
    ctx.beginPath();
    ctx.moveTo(rcX - 58, floorY);
    ctx.lineTo(rcX - 38, rcY - 20);
    ctx.lineTo(vw, rcY - 56);
    ctx.lineTo(vw, floorY);
    ctx.closePath();
    ctx.fill();

    // Castle towers
    ctx.fillStyle = '#efe6d5';
    ctx.strokeStyle = '#8b7b63';
    ctx.lineWidth = 1.2;
    ctx.fillRect(rcX - 24, rcY - 52, 22, 46);
    ctx.strokeRect(rcX - 24, rcY - 52, 22, 46);
    ctx.fillRect(rcX + 2, rcY - 70, 26, 62);
    ctx.strokeRect(rcX + 2, rcY - 70, 26, 62);
    ctx.fillStyle = '#d62828';
    ctx.beginPath();
    ctx.moveTo(rcX - 28, rcY - 52); ctx.lineTo(rcX - 13, rcY - 78); ctx.lineTo(rcX + 2, rcY - 52); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rcX - 2, rcY - 70); ctx.lineTo(rcX + 15, rcY - 104); ctx.lineTo(rcX + 32, rcY - 70); ctx.closePath(); ctx.fill();
    drawFlag(rcX + 15, rcY - 104, t + 1.1, '#e63946', 18, 1);

    // Layered pine forests flanking left and right edges
    drawPineCluster(0, floorY, arenaX + arenaW * 0.25, '#2b6e35', '#3d8f44', true);
    drawPineCluster(vw, floorY, vw - (arenaX + arenaW * 0.75), '#256130', '#38853f', false);

    // Subtle vertical side bounce walls on wide screens so arena boundaries read crystal clear
    if (vw > arenaW + 8) {
      ctx.fillStyle = 'rgba(28, 42, 34, 0.14)';
      ctx.fillRect(0, headerH, arenaX, floorY - headerH);
      ctx.fillRect(arenaX + arenaW, headerH, vw - (arenaX + arenaW), floorY - headerH);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(arenaX, headerH); ctx.lineTo(arenaX, floorY);
      ctx.moveTo(arenaX + arenaW, headerH); ctx.lineTo(arenaX + arenaW, floorY);
      ctx.stroke();
    }
  }

  function drawFlag(x, y, t, color, len, dir) {
    ctx.strokeStyle = '#4a3520';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 22);
    ctx.stroke();

    const wave = Math.sin(t * 4.2) * 3.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 22);
    ctx.quadraticCurveTo(x + dir * len * 0.5, y - 25 + wave, x + dir * len, y - 19 - wave * 0.4);
    ctx.lineTo(x + dir * len * 0.78, y - 14);
    ctx.quadraticCurveTo(x + dir * len * 0.45, y - 11 + wave * 0.6, x, y - 12);
    ctx.closePath();
    ctx.fill();
  }

  function drawPineCluster(edgeX, baseY, spanW, darkCol, lightCol, fromLeft) {
    const trees = 7;
    for (let i = 0; i < trees; i++) {
      const frac = i / trees;
      const h = (1 - frac * 0.55) * Math.max(85, Math.min(160, baseY * 0.24)) + ((i % 2) * 18);
      const w = h * 0.48;
      const tx = fromLeft ? edgeX + frac * spanW : edgeX - frac * spanW;
      const ty = baseY - 10;
      ctx.fillStyle = i % 2 === 0 ? darkCol : lightCol;
      for (let layer = 0; layer < 3; layer++) {
        const ly = ty - layer * h * 0.24;
        const lw = w * (1 - layer * 0.22);
        const lh = h * 0.44;
        ctx.beginPath();
        ctx.moveTo(tx, ly - lh);
        ctx.lineTo(tx - lw * 0.5, ly);
        ctx.lineTo(tx + lw * 0.5, ly);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawParapetAndFloor(t) {
    const merlonH = Math.max(18, Math.min(24, vh * 0.028));
    const wallTop = floorY - merlonH;

    // Red horizontal danger line above parapet (pulses when brick gets close)
    const dangerPulse = catWorried ? (0.65 + 0.35 * Math.sin(t * 9)) : 0.92;
    ctx.save();
    ctx.strokeStyle = `rgba(235, 18, 18, ${dangerPulse})`;
    ctx.lineWidth = catWorried ? 4 : 2.8;
    ctx.shadowColor = 'rgba(255, 20, 20, 0.75)';
    ctx.shadowBlur = catWorried ? 12 : 5;
    ctx.beginPath();
    ctx.moveTo(arenaX, dangerY);
    ctx.lineTo(arenaX + arenaW, dangerY);
    ctx.stroke();
    ctx.restore();

    // Emergency Shield flash aura along parapet
    if (shieldFlash > 0) {
      const grad = ctx.createLinearGradient(0, dangerY - 90, 0, floorY);
      grad.addColorStop(0, 'rgba(255, 224, 102, 0)');
      grad.addColorStop(1, `rgba(255, 215, 64, ${shieldFlash * 0.8})`);
      ctx.fillStyle = grad;
      ctx.fillRect(arenaX, dangerY - 90, arenaW, floorY - (dangerY - 90));
    }

    // Castle parapet merlons across entire width
    const merlonW = 36;
    const gapW = 16;
    const step = merlonW + gapW;
    ctx.fillStyle = '#99927f';
    ctx.fillRect(0, wallTop + merlonH * 0.65, vw, merlonH * 0.45);
    for (let x = -10; x < vw + step; x += step) {
      // Dark stone shadow side
      ctx.fillStyle = '#706a5a';
      roundRectPath(ctx, x, wallTop, merlonW, merlonH, 3);
      ctx.fill();
      // Lit stone top face
      ctx.fillStyle = '#b9b29e';
      roundRectPath(ctx, x + 2, wallTop + 2, merlonW - 4, merlonH - 6, 2);
      ctx.fill();
      // Cream highlight lip
      ctx.fillStyle = '#d6d0be';
      ctx.fillRect(x + 3, wallTop + 2, merlonW - 6, 4);
    }

    // Smooth dark stone gutter rolling track where cannonballs return
    ctx.fillStyle = '#473e34';
    ctx.fillRect(0, floorY - 3, vw, 10);
    ctx.fillStyle = '#2d2620';
    ctx.fillRect(0, floorY - 3, vw, 3);

    // Lower warm brown stone parapet deck
    const deck = ctx.createLinearGradient(0, floorY + 7, 0, vh);
    deck.addColorStop(0, '#78624f');
    deck.addColorStop(0.28, '#665242');
    deck.addColorStop(1, '#4c3c30');
    ctx.fillStyle = deck;
    ctx.fillRect(0, floorY + 7, vw, vh - (floorY + 7));

    // Soft bevel rim below gutter
    ctx.fillStyle = 'rgba(255, 240, 215, 0.16)';
    ctx.fillRect(0, floorY + 7, vw, 4);
  }

  function drawTrajectory() {
    if (mode !== 'playing' || phase !== 'aiming' || !isAiming || aimCancelled) return;

    const ox = cannonX;
    const oy = getMuzzlePivotY();
    const dx = Math.cos(aimAngle);
    const dy = Math.sin(aimAngle);

    let x = ox + dx * 30;
    let y = oy + dy * 30;
    let vx = dx;
    let vy = dy;

    const leftWall = arenaX + ballRadius;
    const rightWall = arenaX + arenaW - ballRadius;
    const topWall = arenaTop + ballRadius;
    const stepLen = 8;
    const maxLen = Math.max(vw, vh) * 0.9;
    let distTraveled = 0;
    let bounces = 0;
    let dotCounter = 0;
    let hitPoint = null;

    ctx.save();
    while (distTraveled < maxLen && bounces < 2) {
      x += vx * stepLen;
      y += vy * stepLen;
      distTraveled += stepLen;

      if (x <= leftWall) { x = leftWall; vx = Math.abs(vx); bounces++; }
      else if (x >= rightWall) { x = rightWall; vx = -Math.abs(vx); bounces++; }
      if (y <= topWall) { y = topWall; vy = Math.abs(vy); bounces++; }
      if (y >= floorY) break;

      // Check contact with bricks/chests
      let hit = false;
      for (const b of bricks) {
        if (x + ballRadius > b.x && x - ballRadius < b.x + b.w && y + ballRadius > b.y && y - ballRadius < b.y + b.h) {
          hitPoint = { x, y };
          hit = true;
          break;
        }
      }
      if (hit) break;

      dotCounter++;
      if (dotCounter % 3 === 0) {
        const alpha = Math.max(0.28, 0.92 - (distTraveled / maxLen) * 0.6);
        ctx.fillStyle = fireShotActive ? `rgba(255, 224, 102, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, fireShotActive ? 3.8 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (hitPoint) {
      ctx.strokeStyle = fireShotActive ? 'rgba(255, 196, 0, 0.9)' : 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hitPoint.x, hitPoint.y, ballRadius + 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCannon() {
    const cx = cannonX;
    const cy = getMuzzlePivotY();
    const rot = aimAngle + Math.PI / 2; // 0 = straight up

    ctx.save();
    ctx.translate(cx, floorY + 8);

    // Contact shadow on stone ledge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden carriage base & wheels
    ctx.fillStyle = '#33241a';
    ctx.strokeStyle = '#18110c';
    ctx.lineWidth = 2;
    roundRectPath(ctx, -26, -6, 52, 14, 5);
    ctx.fill(); ctx.stroke();

    // Rotating bulbous purple-slate mortar pot barrel
    ctx.translate(0, -18);
    ctx.rotate(rot);
    const recoilY = cannonRecoil * 8;

    const barrelGrad = ctx.createLinearGradient(-22, 0, 22, 0);
    barrelGrad.addColorStop(0, '#3e3352');
    barrelGrad.addColorStop(0.32, '#8673a3');
    barrelGrad.addColorStop(0.65, '#594870');
    barrelGrad.addColorStop(1, '#2a2038');

    ctx.fillStyle = barrelGrad;
    ctx.strokeStyle = '#1b1426';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, -2 + recoilY, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass decorative collar ring
    ctx.fillStyle = fireShotActive ? '#ffb300' : '#4f4063';
    roundRectPath(ctx, -17, -28 + recoilY, 34, 14, 4);
    ctx.fill(); ctx.stroke();

    // Thick flared muzzle lip
    const lipGrad = ctx.createLinearGradient(-20, 0, 20, 0);
    lipGrad.addColorStop(0, '#322645');
    lipGrad.addColorStop(0.35, '#9d8abc');
    lipGrad.addColorStop(1, '#231a30');
    ctx.fillStyle = lipGrad;
    roundRectPath(ctx, -21, -33 + recoilY, 42, 10, 5);
    ctx.fill(); ctx.stroke();

    // Inner dark bore
    ctx.fillStyle = '#0d0912';
    ctx.beginPath();
    ctx.ellipse(0, -29 + recoilY, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy lime-green belly badge displaying active ball count (matches video!)
    ctx.rotate(-rot); // Keep number upright!
    const badgeY = 0 + recoilY * 0.4;
    const badgeGrad = ctx.createLinearGradient(0, badgeY - 12, 0, badgeY + 12);
    badgeGrad.addColorStop(0, '#dcff5e');
    badgeGrad.addColorStop(0.55, '#8ee012');
    badgeGrad.addColorStop(1, '#4ca607');
    ctx.fillStyle = badgeGrad;
    ctx.strokeStyle = '#1c3b04';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, badgeY, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    const showCount = phase === 'aiming' ? ballCount : remainingToFire;
    ctx.fillStyle = '#122602';
    ctx.font = '900 14px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(showCount), 0, badgeY + 1);

    ctx.restore();
  }

  function drawCatKnight(t) {
    const x = catX;
    const hop = catHappyTimer > 0 ? Math.abs(Math.sin(t * 14)) * 18 : Math.sin(t * 3.2) * 2.2;
    const y = floorY + 26 - hop;
    const facing = cannonX >= x ? 1 : -1;

    ctx.save();
    ctx.translate(x, y);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 26 + hop, 20 - hop * 0.3, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(facing, 1);

    // Wagging tail
    ctx.strokeStyle = '#75685d';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 12);
    ctx.quadraticCurveTo(-24, 6 + Math.sin(t * 5) * 6, -26, -6 + Math.sin(t * 5) * 7);
    ctx.stroke();

    // Boots
    ctx.fillStyle = '#4a4e57';
    ctx.strokeStyle = '#202226';
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, -11, 16, 9, 10, 4); ctx.fill(); ctx.stroke();
    roundRectPath(ctx, 2, 16, 9, 10, 4); ctx.fill(); ctx.stroke();

    // Blue tunic body + gold trim
    ctx.fillStyle = '#2563c7';
    roundRectPath(ctx, -13, -1, 26, 20, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f5c02b';
    ctx.fillRect(-11, 12, 22, 3.5);
    ctx.beginPath(); ctx.arc(0, 6, 3.5, 0, Math.PI * 2); ctx.fill();

    // Cute paws/gauntlets
    ctx.fillStyle = '#8b95a5';
    ctx.beginPath(); ctx.arc(-14, 6, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(14, 6, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Cat head
    ctx.fillStyle = '#9e8f81';
    ctx.beginPath();
    ctx.arc(0, -14, 17, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Pointed cat ears peeking beside helmet
    ctx.beginPath();
    ctx.moveTo(-16, -22); ctx.lineTo(-19, -35); ctx.lineTo(-6, -27); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, -27); ctx.lineTo(19, -35); ctx.lineTo(16, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8a8a8';
    ctx.beginPath(); ctx.moveTo(-14, -24); ctx.lineTo(-16, -31); ctx.lineTo(-9, -27); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, -27); ctx.lineTo(16, -31); ctx.lineTo(14, -24); ctx.closePath(); ctx.fill();

    // Cute face patch
    ctx.fillStyle = '#e6ddd1';
    ctx.beginPath();
    ctx.ellipse(2, -9, 11, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Blinking expressive eyes
    const blinking = Math.sin(t * 1.4) > 0.96;
    if (blinking) {
      ctx.strokeStyle = '#1f2329';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-6, -13); ctx.lineTo(-1, -13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, -13); ctx.lineTo(9, -13); ctx.stroke();
    } else {
      ctx.fillStyle = '#18181b';
      ctx.beginPath(); ctx.arc(-4, -13, catWorried ? 3.5 : 3.0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(7, -13, catWorried ? 3.5 : 3.0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-3.2, -14.1, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(7.8, -14.1, 1.2, 0, Math.PI * 2); ctx.fill();
    }

    // Pink nose & mouth
    ctx.fillStyle = '#e86f8c';
    ctx.beginPath(); ctx.arc(2.2, -9.2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a3c32';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (catWorried) {
      ctx.arc(2.2, -4.5, 3, Math.PI * 1.15, Math.PI * 1.85);
    } else {
      ctx.arc(0.4, -7.4, 2, 0, Math.PI);
      ctx.arc(4, -7.4, 2, 0, Math.PI);
    }
    ctx.stroke();

    // Steel knight helmet dome
    const helmGrad = ctx.createLinearGradient(-18, -32, 18, -12);
    helmGrad.addColorStop(0, '#c2cad6');
    helmGrad.addColorStop(0.45, '#8994a6');
    helmGrad.addColorStop(1, '#525b6b');
    ctx.fillStyle = helmGrad;
    ctx.strokeStyle = '#252a33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -18, 17.5, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(18, -15);
    ctx.quadraticCurveTo(0, -21, -18, -15);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Helmet rim rivets
    ctx.fillStyle = '#dce2eb';
    [-12, -5, 2, 9].forEach((rx) => {
      ctx.beginPath(); ctx.arc(rx, -19, 1.4, 0, Math.PI * 2); ctx.fill();
    });

    // Sweat drop if worried
    if (catWorried) {
      ctx.fillStyle = '#5bd2ff';
      ctx.beginPath();
      ctx.arc(17, -23 + Math.sin(t * 7) * 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawBrick(b) {
    const bounce = b.scaleBounce * 0.08;
    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1 + bounce, 1 - bounce * 0.65);

    const x = -b.w * 0.5;
    const y = -b.h * 0.5;
    const w = b.w;
    const h = b.h;

    if (b.isChest) {
      // Wooden & Gold Treasure Chest matching 7805.mp4
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      roundRectPath(ctx, x + 2, y + 4, w - 2, h - 1, 7);
      ctx.fill();

      const wood = ctx.createLinearGradient(0, y, 0, y + h);
      wood.addColorStop(0, '#c87e2e');
      wood.addColorStop(0.55, '#a15a16');
      wood.addColorStop(1, '#6f3808');
      ctx.fillStyle = wood;
      ctx.strokeStyle = '#3b1c03';
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, x, y, w, h, 8);
      ctx.fill(); ctx.stroke();

      // Horizontal wood seam
      ctx.strokeStyle = '#4e2706';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + 2, y + h * 0.42);
      ctx.lineTo(x + w - 2, y + h * 0.42);
      ctx.stroke();

      // Golden metallic corner bands
      const gold = ctx.createLinearGradient(0, y, 0, y + h);
      gold.addColorStop(0, '#fff08a');
      gold.addColorStop(0.5, '#f5b822');
      gold.addColorStop(1, '#b87600');
      ctx.fillStyle = gold;
      ctx.fillRect(x + w * 0.14, y + 1.5, 6, h - 3);
      ctx.fillRect(x + w * 0.86 - 6, y + 1.5, 6, h - 3);
      ctx.fillRect(x + 2, y + 1.5, w - 4, 5);
      ctx.fillRect(x + 2, y + h - 6.5, w - 4, 5);

      // Center brass clasp plate
      roundRectPath(ctx, -11, -9, 22, 18, 4);
      ctx.fill();
      ctx.strokeStyle = '#5c3600';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else {
      const pal = getBrickPalette(b.hp);
      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      roundRectPath(ctx, x + 2, y + 4, w - 2, h - 1, 8);
      ctx.fill();

      // Brick beveled gradient fill
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, pal.top);
      g.addColorStop(0.55, pal.mid);
      g.addColorStop(1, pal.bot);
      ctx.fillStyle = g;
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, x, y, w, h, 8);
      ctx.fill(); ctx.stroke();

      // Glossy top bevel strip
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      roundRectPath(ctx, x + 4, y + 3, w - 8, h * 0.3, 5);
      ctx.fill();
    }

    // Hit white flash overlay
    if (b.hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${b.hitFlash * 0.55})`;
      roundRectPath(ctx, x, y, w, h, 8);
      ctx.fill();
    }

    // Crisp HP number
    const fontSize = Math.max(15, Math.min(24, b.h * 0.46));
    ctx.font = `900 ${fontSize}px "Trebuchet MS", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = b.isChest ? '#472700' : '#1b1d24';
    ctx.strokeText(String(b.hp), 0, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(b.hp), 0, 1);

    ctx.restore();
  }

  function drawPickup(p, t) {
    const pulseScale = 1 + Math.sin(p.pulse) * 0.1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(pulseScale, pulseScale);

    if (p.type === 'ball') {
      const skin = CFG.getSkin(save.equippedSkin);
      // Outer soft white ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 3.5, 0, Math.PI * 2);
      ctx.stroke();

      drawBallSprite(ctx, 0, 0, p.r * 0.85, skin, t);

      ctx.font = '900 12px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 3;
      ctx.strokeText('+1', 0, p.r + 12);
      ctx.fillStyle = '#d4ff63';
      ctx.fillText('+1', 0, p.r + 12);
    } else if (p.type === 'coin') {
      const g = ctx.createRadialGradient(-3, -4, 2, 0, 0, p.r);
      g.addColorStop(0, '#fff7a8');
      g.addColorStop(0.55, '#ffc107');
      g.addColorStop(1, '#c27900');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#6e4100';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5c3600';
      ctx.font = '900 11px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+15', 0, 1);
    } else if (p.type === 'zap') {
      const g = ctx.createRadialGradient(-2, -3, 2, 0, 0, p.r + 1);
      g.addColorStop(0, '#e0fcff');
      g.addColorStop(0.55, '#06b6d4');
      g.addColorStop(1, '#0e4c6b');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 15px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('↔', 0, 0);
    }
    ctx.restore();
  }

  function drawBallSprite(c, x, y, r, skin, t) {
    let mid = skin.mid;
    let core = skin.core;
    let dark = skin.dark;
    if (skin.special === 'rainbow') {
      const h = (t * 140) % 360;
      core = `hsl(${(h + 40) % 360}, 100%, 88%)`;
      mid = `hsl(${h}, 88%, 52%)`;
      dark = `hsl(${(h + 210) % 360}, 70%, 22%)`;
    }
    const grad = c.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.12, x, y, r);
    grad.addColorStop(0, core);
    grad.addColorStop(0.52, mid);
    grad.addColorStop(1, dark);

    c.fillStyle = grad;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();

    // Rim stroke
    c.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    c.lineWidth = Math.max(1.2, r * 0.16);
    c.stroke();

    // Crisp specular dot
    c.fillStyle = 'rgba(255, 255, 255, 0.78)';
    c.beginPath();
    c.arc(x - r * 0.3, y - r * 0.32, r * 0.24, 0, Math.PI * 2);
    c.fill();
  }

  function render(t) {
    ctx.save();
    ctx.scale(dpr, dpr);

    // Subtle impact shake
    if (shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * shakeMag * 2;
      const sy = (Math.random() - 0.5) * shakeMag * 2;
      ctx.translate(sx, sy);
    }

    drawSkyAndValley(t);
    drawParapetAndFloor(t);

    if (mode !== 'start' && mode !== 'loading') {
      // Zap laser beams
      for (const zb of zapBeams) {
        const a = 1 - zb.life / zb.maxLife;
        ctx.fillStyle = `rgba(103, 232, 249, ${a * 0.85})`;
        ctx.fillRect(arenaX, zb.y - 9 * a, arenaW, 18 * a);
        ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
        ctx.fillRect(arenaX, zb.y - 3 * a, arenaW, 6 * a);
      }

      drawTrajectory();

      for (const b of bricks) drawBrick(b);
      for (const p of pickups) drawPickup(p, t);

      // Cannonballs & trails
      const skin = CFG.getSkin(save.equippedSkin);
      for (const ball of balls) {
        if (ball.trail.length > 1 && !ball.returning) {
          for (let i = 0; i < ball.trail.length; i++) {
            const pt = ball.trail[i];
            const frac = (i + 1) / ball.trail.length;
            ctx.fillStyle = skin.special === 'rainbow'
              ? `hsla(${(t * 180 + i * 28) % 360}, 95%, 65%, ${frac * 0.45})`
              : (fireShotActive ? `rgba(255, 160, 0, ${frac * 0.5})` : skin.trail);
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, ball.r * frac * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (fireShotActive && !ball.returning) {
          ctx.fillStyle = 'rgba(255, 120, 0, 0.35)';
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, ball.r + 4, 0, Math.PI * 2);
          ctx.fill();
        }
        drawBallSprite(ctx, ball.x, ball.y, ball.r, skin, t);
      }
    }

    drawCannon();
    drawCatKnight(t);

    // Particles
    for (const pt of particles) {
      const a = 1 - pt.life / pt.maxLife;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = pt.color;
      if (pt.shape === 'rect') {
        ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size * 0.78);
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Flying coin rewards arcing into header coin pill
    for (const fc of flyingCoins) {
      if (fc.t < 0) continue;
      const g = ctx.createRadialGradient(fc.x - 2, fc.y - 2, 1, fc.x, fc.y, 7);
      g.addColorStop(0, '#fff7a8');
      g.addColorStop(1, '#e69f00');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#6e4100';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(fc.x, fc.y, 7, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // Floating score / coin text popups
    for (const ft of floatTexts) {
      const a = 1 - ft.life / ft.maxLife;
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = `900 ${Math.round(16 * ft.scale)}px "Trebuchet MS", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  // ---------- Modals: Levels, Store, Pause ----------
  function areAllModalsClosed() {
    return (
      levelsModal.classList.contains('hidden') &&
      storeModal.classList.contains('hidden') &&
      pauseModal.classList.contains('hidden') &&
      gameoverModal.classList.contains('hidden')
    );
  }

  function closeAllModals() {
    levelsModal.classList.add('hidden');
    storeModal.classList.add('hidden');
    pauseModal.classList.add('hidden');
    gameoverModal.classList.add('hidden');
    stopStorePreviewLoop();
  }

  function capturePrevContext() {
    if (!pauseModal.classList.contains('hidden')) return 'pause-modal';
    if (!gameoverModal.classList.contains('hidden')) return 'gameover-modal';
    if (mode === 'playing') return 'playing';
    return 'start';
  }

  function openLevelsModal() {
    audio.unlock();
    audio.playButton();
    if (levelsModal.classList.contains('hidden') && storeModal.classList.contains('hidden')) {
      prevContext = capturePrevContext();
    }
    if (mode === 'playing') mode = 'paused';
    pauseModal.classList.add('hidden');
    gameoverModal.classList.add('hidden');
    storeModal.classList.add('hidden');
    stopStorePreviewLoop();

    levelsGrid.innerHTML = '';
    for (const lv of CFG.LEVELS) {
      const unlocked = lv.level <= save.unlockedLevel;
      const cleared = save.clearedLevels.includes(lv.level);
      const isCurrent = lv.level === save.selectedLevel;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-tile' + (cleared ? ' cleared' : isCurrent ? ' current' : (!unlocked ? ' locked' : ''));
      btn.innerHTML = `
        <span class="level-num">${unlocked ? lv.level : '🔒'}</span>
        <span class="level-meta">${cleared ? '★ DONE' : (unlocked ? lv.tier : 'LV ' + lv.level)}</span>
      `;
      if (unlocked) {
        btn.addEventListener('click', () => {
          audio.playButton();
          save.selectedLevel = lv.level;
          persist();
          startNewRun(lv.level);
        });
      }
      levelsGrid.appendChild(btn);
    }
    levelsModal.classList.remove('hidden');
  }

  function openStoreModal() {
    audio.unlock();
    audio.playButton();
    if (levelsModal.classList.contains('hidden') && storeModal.classList.contains('hidden')) {
      prevContext = capturePrevContext();
    }
    if (mode === 'playing') mode = 'paused';
    pauseModal.classList.add('hidden');
    gameoverModal.classList.add('hidden');
    levelsModal.classList.add('hidden');
    renderStoreGrid();
    storeModal.classList.remove('hidden');
    startStorePreviewLoop();
  }

  function renderStoreGrid() {
    storeCoins.textContent = save.coins.toLocaleString();
    storeGrid.innerHTML = '';
    storePreviewCanvases = [];

    for (const skin of CFG.BALL_SKINS) {
      const owned = save.ownedSkins.includes(skin.id);
      const equipped = save.equippedSkin === skin.id;
      const canAfford = save.coins >= skin.price;

      const card = document.createElement('div');
      card.className = 'store-card' + (equipped ? ' equipped' : '');

      const preview = document.createElement('canvas');
      preview.className = 'ball-preview-canvas';
      preview.width = 144;
      preview.height = 108;
      storePreviewCanvases.push({ canvas: preview, skin });

      const nameEl = document.createElement('div');
      nameEl.className = 'store-name';
      nameEl.textContent = skin.name;

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      if (equipped) {
        actionBtn.className = 'store-btn equipped';
        actionBtn.textContent = 'EQUIPPED';
      } else if (owned) {
        actionBtn.className = 'store-btn equip';
        actionBtn.textContent = 'EQUIP';
        actionBtn.addEventListener('click', () => {
          audio.playPickup();
          save.equippedSkin = skin.id;
          persist();
          renderStoreGrid();
          syncHud();
        });
      } else {
        actionBtn.className = 'store-btn buy' + (canAfford ? '' : ' cant-afford');
        actionBtn.textContent = `${skin.price} COINS`;
        if (canAfford) {
          actionBtn.addEventListener('click', () => {
            save.coins -= skin.price;
            save.ownedSkins.push(skin.id);
            save.equippedSkin = skin.id;
            audio.playChest();
            persist();
            renderStoreGrid();
            syncHud();
          });
        }
      }

      card.appendChild(preview);
      card.appendChild(nameEl);
      card.appendChild(actionBtn);
      storeGrid.appendChild(card);
    }
  }

  function startStorePreviewLoop() {
    stopStorePreviewLoop();
    const tick = (now) => {
      const t = now * 0.001;
      for (let i = 0; i < storePreviewCanvases.length; i++) {
        const entry = storePreviewCanvases[i];
        const pc = entry.canvas;
        const pctx = pc.getContext('2d');
        pctx.clearRect(0, 0, pc.width, pc.height);

        const bx = 72 + Math.sin(t * 2.2 + i) * 18;
        const by = 52 + Math.abs(Math.sin(t * 3.8 + i * 0.7)) * -18;
        // Shadow
        pctx.fillStyle = 'rgba(0,0,0,0.14)';
        pctx.beginPath();
        pctx.ellipse(bx, 86, 18, 5, 0, 0, Math.PI * 2);
        pctx.fill();
        // Trail
        pctx.fillStyle = entry.skin.special === 'rainbow'
          ? `hsla(${(t * 180) % 360}, 90%, 60%, 0.45)`
          : entry.skin.trail;
        pctx.beginPath();
        pctx.arc(bx - Math.cos(t * 2.2 + i) * 16, by + 6, 14, 0, Math.PI * 2);
        pctx.fill();

        drawBallSprite(pctx, bx, by, 21, entry.skin, t);
      }
      storePreviewRaf = requestAnimationFrame(tick);
    };
    storePreviewRaf = requestAnimationFrame(tick);
  }

  function stopStorePreviewLoop() {
    if (storePreviewRaf) {
      cancelAnimationFrame(storePreviewRaf);
      storePreviewRaf = null;
    }
  }

  function openPauseModal() {
    if (mode !== 'playing') return;
    audio.unlock();
    audio.playButton();
    mode = 'paused';
    pauseLevel.textContent = String(Math.min(currentLevel, CFG.LEVELS.length));
    pauseScore.textContent = score.toLocaleString();
    pauseBest.textContent = save.bestScore.toLocaleString();
    btnSoundToggle.textContent = save.soundOn ? 'SOUND: ON' : 'SOUND: OFF';
    pauseModal.classList.remove('hidden');
  }

  function resumeFromModal() {
    closeAllModals();
    if (mode === 'paused') {
      mode = 'playing';
      prevContext = 'playing';
      updateHint();
      syncHud();
    }
  }

  // ---------- Event Wiring ----------
  btnPlay.addEventListener('click', () => startNewRun(save.selectedLevel));
  btnLevels.addEventListener('click', openLevelsModal);
  btnStore.addEventListener('click', openStoreModal);

  btnRestart.addEventListener('click', () => {
    audio.unlock();
    audio.playButton();
    startNewRun(currentLevel);
  });
  btnPause.addEventListener('click', openPauseModal);

  document.querySelectorAll('.modal-close').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playButton();
      const target = btn.getAttribute('data-close');
      document.getElementById(target).classList.add('hidden');
      if (target === 'store-modal') stopStorePreviewLoop();
      if (target === 'pause-modal') {
        if (mode === 'paused') {
          mode = 'playing';
          updateHint();
          syncHud();
        }
      } else if (prevContext === 'pause-modal') {
        pauseModal.classList.remove('hidden');
      } else if (prevContext === 'gameover-modal') {
        gameoverModal.classList.remove('hidden');
      } else if (prevContext === 'playing') {
        mode = 'playing';
        updateHint();
        syncHud();
      }
    });
  });

  btnResume.addEventListener('click', () => {
    audio.playButton();
    resumeFromModal();
  });
  btnPauseRestart.addEventListener('click', () => {
    audio.playButton();
    startNewRun(currentLevel);
  });
  btnPauseLevels.addEventListener('click', openLevelsModal);
  btnPauseStore.addEventListener('click', openStoreModal);
  btnSoundToggle.addEventListener('click', () => {
    save.soundOn = !save.soundOn;
    audio.setEnabled(save.soundOn);
    if (save.soundOn) audio.playButton();
    persist();
    syncHud();
  });
  btnPauseHome.addEventListener('click', () => {
    audio.playButton();
    closeAllModals();
    setScreens('start');
  });

  btnGoRetry.addEventListener('click', () => {
    audio.playButton();
    startNewRun(Math.min(currentLevel, CFG.LEVELS.length));
  });
  btnGoLevels.addEventListener('click', openLevelsModal);
  btnGoStore.addEventListener('click', openStoreModal);
  btnGoHome.addEventListener('click', () => {
    audio.playButton();
    closeAllModals();
    setScreens('start');
  });

  window.addEventListener('resize', computeLayout);

  // ---------- Main Animation Loop ----------
  let lastFrame = performance.now();
  function loop(now) {
    const dt = (now - lastFrame) / 1000;
    lastFrame = now;
    step(dt);
    render(now * 0.001);
    requestAnimationFrame(loop);
  }

  // ---------- 0% → 100% Animated Logo Loading Sequence ----------
  function runLoadingSequence() {
    let pct = 0;
    let logoReady = loadingLogo.complete && loadingLogo.naturalWidth > 0;
    if (!logoReady) {
      loadingLogo.addEventListener('load', () => { logoReady = true; }, { once: true });
      loadingLogo.addEventListener('error', () => { logoReady = true; }, { once: true });
      setTimeout(() => { logoReady = true; }, 2200);
    }

    const startTime = performance.now();
    const minDuration = 2200;

    function tickLoad(now) {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / minDuration);
      // Smooth ease-out curve that pauses naturally near 94% if image is still decoding
      const eased = 1 - Math.pow(1 - ratio, 2.1);
      const cap = logoReady ? 100 : 94;
      pct = Math.max(pct, Math.min(cap, Math.round(eased * 100)));

      loadingFill.style.width = pct + '%';
      loadingPercent.textContent = pct + '%';
      loadingMeter.setAttribute('aria-valuenow', String(pct));

      if (pct >= 100) {
        setTimeout(() => {
          loadingScreen.classList.add('fade-out');
          setScreens('start');
          setTimeout(() => {
            loadingScreen.classList.add('hidden');
          }, 500);
        }, 240);
        return;
      }
      requestAnimationFrame(tickLoad);
    }

    requestAnimationFrame(tickLoad);
  }

  // Boot
  computeLayout();
  cannonX = arenaX + arenaW * 0.5;
  nextCannonX = cannonX;
  catX = getCatTargetX();
  syncHud();
  requestAnimationFrame(loop);
  runLoadingSequence();
})();
