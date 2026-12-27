/* =========================================================
   ARCHERY BATTLE - Core 3D-Perspective Game Engine
   - Automatic Landscape Mode with exact touch delta mapping
   - Realistic Human Hand Sway (2.6 - 4.4 ring widths + fatigue)
   - Wind Physics, Moving Targets, 10-Ring Hit Detection
   - Impact Zoom Camera, Stuck Arrows, Zero Timer Leaks
   ========================================================= */

(function () {
  'use strict';

  const STORAGE_KEY = 'archery_battle_save_v2';
  const LEVELS = window.ARCHERY_LEVELS || [];
  const AudioFX = window.ArcheryAudio;
  const AdMgr = window.ArcheryAdManager;

  // Logical internal 16:9 canvas resolution
  const LOGICAL_W = 1280;
  const LOGICAL_H = 720;

  // DOM References
  const stageEl = document.getElementById('game-stage');
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const screens = {
    loading: document.getElementById('loading-screen'),
    menu: document.getElementById('menu-screen'),
    levels: document.getElementById('levels-screen'),
    hud: document.getElementById('hud-layer'),
    pause: document.getElementById('pause-modal'),
    result: document.getElementById('result-modal')
  };

  // Loading UI
  const loaderFill = document.getElementById('loader-fill');
  const loaderPercent = document.getElementById('loader-percent');
  const loaderStatus = document.getElementById('loader-status');

  // Menu UI
  const menuTotalStars = document.getElementById('menu-total-stars');
  const menuUnlockedLvl = document.getElementById('menu-unlocked-lvl');
  const btnPlay = document.getElementById('btn-play');
  const btnPlaySub = document.getElementById('btn-play-sub');
  const btnLevels = document.getElementById('btn-levels');
  const btnSoundMenu = document.getElementById('btn-sound-menu');

  // Levels UI
  const btnLevelsBack = document.getElementById('btn-levels-back');
  const levelsGrid = document.getElementById('levels-grid');
  const levelsTotalStars = document.getElementById('levels-total-stars');

  // HUD UI
  const hudLevel = document.getElementById('hud-level');
  const hudWindArrow = document.getElementById('hud-wind-arrow');
  const hudWindVal = document.getElementById('hud-wind-val');
  const hudDistVal = document.getElementById('hud-dist-val');
  const hudScore = document.getElementById('hud-score');
  const hudTarget = document.getElementById('hud-target');
  const hudScoreFill = document.getElementById('hud-score-fill');
  const markerStar1 = document.getElementById('marker-star-1');
  const markerStar2 = document.getElementById('marker-star-2');
  const markerStar3 = document.getElementById('marker-star-3');
  const hudArrows = document.getElementById('hud-arrows');
  const btnSoundHud = document.getElementById('btn-sound-hud');
  const btnPause = document.getElementById('btn-pause');
  const btnCancelShot = document.getElementById('btn-cancel-shot');
  const hudHint = document.getElementById('hud-hint');
  const hudMovingBadge = document.getElementById('hud-moving-badge');
  const hitBanner = document.getElementById('hit-banner');
  const hitPointsEl = document.getElementById('hit-points');
  const hitLabelEl = document.getElementById('hit-label');

  // Pause UI
  const pauseLevelInfo = document.getElementById('pause-level-info');
  const btnResume = document.getElementById('btn-resume');
  const btnPauseRestart = document.getElementById('btn-pause-restart');
  const btnPauseLevels = document.getElementById('btn-pause-levels');
  const btnPauseHome = document.getElementById('btn-pause-home');

  // Result UI
  const resultBadge = document.getElementById('result-badge');
  const resultTitle = document.getElementById('result-title');
  const resultStarsWrap = document.getElementById('result-stars');
  const resultScore = document.getElementById('result-score');
  const resultGoal = document.getElementById('result-goal');
  const resultBullseyes = document.getElementById('result-bullseyes');
  const btnResultHome = document.getElementById('btn-result-home');
  const btnResultRetry = document.getElementById('btn-result-retry');
  const btnResultNext = document.getElementById('btn-result-next');

  // Persistent Progress
  const save = loadSave();

  function loadSave() {
    const fallback = { unlocked: 1, stars: {} };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        unlocked: Math.max(1, Math.min(LEVELS.length, Number(parsed.unlocked) || 1)),
        stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {}
      };
    } catch (e) {
      return fallback;
    }
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {}
  }

  function getTotalStars() {
    let total = 0;
    for (const k in save.stars) {
      if (Object.prototype.hasOwnProperty.call(save.stars, k)) {
        total += Number(save.stars[k]) || 0;
      }
    }
    return total;
  }

  // Managed Timer Registry (prevents any ghost callbacks after restart/pause/home)
  const activeTimers = new Set();
  function schedule(fn, delayMs) {
    const id = setTimeout(function () {
      activeTimers.delete(id);
      fn();
    }, delayMs);
    activeTimers.add(id);
    return id;
  }
  function cancelAllTimers() {
    activeTimers.forEach(function (id) {
      clearTimeout(id);
    });
    activeTimers.clear();
  }

  // ================= ORIENTATION & COORDINATE MAPPING =================
  let isPortraitRotated = false;

  function updateStageLayout() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    isPortraitRotated = vh > vw;
    stageEl.classList.toggle('portrait-rotated', isPortraitRotated);
    canvas.width = LOGICAL_W;
    canvas.height = LOGICAL_H;
  }

  /**
   * Maps raw screen pointer delta (dx, dy) into logical canvas delta,
   * accounting for automatic 90deg clockwise rotation in portrait mode.
   */
  function getStageDelta(dx, dy) {
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const stageCssW = isPortraitRotated ? vh : vw;
    const stageCssH = isPortraitRotated ? vw : vh;

    const rawStageDx = isPortraitRotated ? dy : dx;
    const rawStageDy = isPortraitRotated ? -dx : dy;

    return {
      x: rawStageDx * (LOGICAL_W / stageCssW),
      y: rawStageDy * (LOGICAL_H / stageCssH)
    };
  }

  // ================= GAME STATE =================
  const state = {
    mode: 'LOADING', // LOADING | MENU | LEVELS | PLAYING | PAUSED | RESULT
    levelIndex: 0,
    level: LEVELS[0],
    score: 0,
    arrowsLeft: 5,
    bullseyes: 0,

    // Wind vector (horizontal & slight vertical)
    windX: 0,
    windY: 0,
    windSpeed: 0,
    windAngle: 0,

    // Target geometry & movement
    targetBaseX: LOGICAL_W * 0.5,
    targetBaseY: LOGICAL_H * 0.44,
    targetX: LOGICAL_W * 0.5,
    targetY: LOGICAL_H * 0.44,
    targetRadius: 118,
    movePhase: 0,

    // Aiming & Realistic Human Hand Sway
    phase: 'READY', // READY | AIMING | FLYING | IMPACT_ZOOM | ROUND_END
    pointerId: null,
    lastClientX: 0,
    lastClientY: 0,
    drawProgress: 0,
    holdTime: 0,
    swayClock: 0,
    swaySeed: Math.random() * 100,

    aimBaseX: LOGICAL_W * 0.5,
    aimBaseY: LOGICAL_H * 0.44,
    aimFinalX: LOGICAL_W * 0.5,
    aimFinalY: LOGICAL_H * 0.44,
    swayOffsetX: 0,
    swayOffsetY: 0,

    // Camera zoom & shake
    camZoom: 1,
    camTargetZoom: 1,
    camFocusX: LOGICAL_W * 0.5,
    camFocusY: LOGICAL_H * 0.44,
    camTargetFocusX: LOGICAL_W * 0.5,
    camTargetFocusY: LOGICAL_H * 0.44,
    shakeTime: 0,
    shakePower: 0,

    // Flying arrow & stuck arrows
    flyingArrow: null,
    stuckArrows: [], // { relX, relY, angle, points }
    particles: [],
    clouds: [
      { x: 180, y: 88, s: 1.0, v: 9 },
      { x: 560, y: 62, s: 1.25, v: 6 },
      { x: 980, y: 102, s: 0.9, v: 11 }
    ],
    ambientTime: 0
  };

  // ================= SCREEN NAVIGATION =================
  function showScreen(targetMode) {
    state.mode = targetMode;

    screens.loading.classList.toggle('active', targetMode === 'LOADING');
    screens.menu.classList.toggle('active', targetMode === 'MENU');
    screens.levels.classList.toggle('active', targetMode === 'LEVELS');
    screens.hud.classList.toggle('active', targetMode === 'PLAYING' || targetMode === 'PAUSED' || targetMode === 'RESULT');
    screens.pause.classList.toggle('active', targetMode === 'PAUSED');
    screens.result.classList.toggle('active', targetMode === 'RESULT');

    // STRICT AD VISIBILITY RULE: Show ads ONLY on Start Menu (Play / Levels)
    if (AdMgr) {
      AdMgr.setMenuVisibility(targetMode === 'MENU');
    }

    if (targetMode === 'MENU') {
      refreshMenuUI();
    } else if (targetMode === 'LEVELS') {
      renderLevelsGrid();
    }
  }

  function syncSoundIcons() {
    const icon = AudioFX && AudioFX.muted ? '🔇' : '🔊';
    btnSoundMenu.textContent = icon;
    btnSoundHud.textContent = icon;
  }

  function refreshMenuUI() {
    const totalStars = getTotalStars();
    menuTotalStars.textContent = totalStars + ' / ' + (LEVELS.length * 3);
    menuUnlockedLvl.textContent = save.unlocked + ' / ' + LEVELS.length;
    btnPlaySub.textContent = 'LEVEL ' + save.unlocked;
    syncSoundIcons();
  }

  function renderLevelsGrid() {
    const totalStars = getTotalStars();
    levelsTotalStars.textContent = totalStars + ' / ' + (LEVELS.length * 3);
    levelsGrid.innerHTML = '';

    LEVELS.forEach(function (lvl, idx) {
      const unlocked = lvl.id <= save.unlocked;
      const earned = Number(save.stars[lvl.id]) || 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'lvl-card' + (!unlocked ? ' locked' : '') + (lvl.id === save.unlocked ? ' current' : '');

      let starsHtml = '';
      for (let s = 1; s <= 3; s++) {
        starsHtml += '<span class="' + (s <= earned ? 's-on' : 's-off') + '">★</span>';
      }

      card.innerHTML =
        '<span class="lvl-num">' + (unlocked ? lvl.id : '🔒') + '</span>' +
        '<span class="lvl-meta">' + lvl.arrows + '🏹 • ' + lvl.targetScore + 'pts</span>' +
        '<span class="lvl-stars">' + starsHtml + '</span>';

      if (unlocked) {
        card.addEventListener('click', function () {
          if (AudioFX) AudioFX.playClick();
          startLevel(idx);
        });
      }
      levelsGrid.appendChild(card);
    });
  }

  // ================= LEVEL SETUP =================
  function rollWindForLevel(lvl) {
    if (!lvl.windMax || lvl.windMax <= 0) {
      state.windX = 0;
      state.windY = 0;
      state.windSpeed = 0;
      state.windAngle = 0;
      return;
    }
    const minSpeed = lvl.windMax * 0.4;
    const speed = minSpeed + Math.random() * (lvl.windMax - minSpeed);
    const angle = Math.random() * Math.PI * 2;
    state.windSpeed = Math.round(speed * 10) / 10;
    state.windAngle = angle;
    state.windX = Math.cos(angle) * state.windSpeed;
    state.windY = Math.sin(angle) * state.windSpeed * 0.45;
  }

  function startLevel(index) {
    cancelAllTimers();
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    const lvl = LEVELS[safeIdx];

    state.levelIndex = safeIdx;
    state.level = lvl;
    state.score = 0;
    state.arrowsLeft = lvl.arrows;
    state.bullseyes = 0;

    // Target radius scales naturally with distance (20m -> 122px, 85m -> 76px)
    const distNorm = Math.max(0, Math.min(1, (lvl.distance - 20) / 65));
    state.targetRadius = Math.round(122 - distNorm * 46);
    state.targetBaseX = LOGICAL_W * 0.5;
    state.targetBaseY = LOGICAL_H * 0.43;
    state.targetX = state.targetBaseX;
    state.targetY = state.targetBaseY;
    state.movePhase = 0;

    rollWindForLevel(lvl);

    state.phase = 'READY';
    state.pointerId = null;
    state.drawProgress = 0;
    state.holdTime = 0;
    state.swayClock = 0;
    state.swaySeed = Math.random() * 100;
    state.aimBaseX = state.targetBaseX;
    state.aimBaseY = state.targetBaseY;
    state.aimFinalX = state.targetBaseX;
    state.aimFinalY = state.targetBaseY;
    state.swayOffsetX = 0;
    state.swayOffsetY = 0;

    state.camZoom = 1;
    state.camTargetZoom = 1;
    state.camFocusX = LOGICAL_W * 0.5;
    state.camFocusY = LOGICAL_H * 0.45;
    state.camTargetFocusX = LOGICAL_W * 0.5;
    state.camTargetFocusY = LOGICAL_H * 0.45;
    state.shakeTime = 0;

    state.flyingArrow = null;
    state.stuckArrows = [];
    state.particles = [];

    btnCancelShot.classList.add('hidden');
    hitBanner.classList.add('hidden');
    hudHint.classList.remove('hidden');
    hudMovingBadge.classList.toggle('hidden', lvl.moveType === 'none');

    updateHUD();
    showScreen('PLAYING');
  }

  function updateHUD() {
    const lvl = state.level;
    hudLevel.textContent = lvl.id;
    hudDistVal.textContent = lvl.distance + 'm';
    hudArrows.textContent = state.arrowsLeft;
    hudScore.textContent = state.score;
    hudTarget.textContent = lvl.targetScore;

    // Wind display
    if (state.windSpeed <= 0.05) {
      hudWindVal.textContent = 'CALM';
      hudWindArrow.textContent = '•';
      hudWindArrow.style.transform = 'rotate(0deg)';
    } else {
      hudWindVal.textContent = state.windSpeed.toFixed(1);
      hudWindArrow.textContent = '→';
      const deg = (state.windAngle * 180) / Math.PI;
      hudWindArrow.style.transform = 'rotate(' + deg.toFixed(1) + 'deg)';
    }

    // Score bar scaled against star3 (or max possible)
    const barMax = Math.max(lvl.star3, lvl.targetScore + 10);
    const pct = Math.min(100, (state.score / barMax) * 100);
    hudScoreFill.style.width = pct.toFixed(1) + '%';

    const p1 = Math.min(96, (lvl.targetScore / barMax) * 100);
    const p2 = Math.min(97, (lvl.star2 / barMax) * 100);
    const p3 = Math.min(98, (lvl.star3 / barMax) * 100);

    markerStar1.style.left = p1 + '%';
    markerStar2.style.left = p2 + '%';
    markerStar3.style.left = p3 + '%';

    markerStar1.classList.toggle('earned', state.score >= lvl.targetScore);
    markerStar2.classList.toggle('earned', state.score >= lvl.star2);
    markerStar3.classList.toggle('earned', state.score >= lvl.star3);
  }

  function showHitBanner(points) {
    hitBanner.classList.add('hidden');
    // Force reflow to restart CSS keyframe animation cleanly
    void hitBanner.offsetWidth;

    hitPointsEl.classList.toggle('miss', points === 0);
    if (points === 10) {
      hitPointsEl.textContent = '+10';
      hitLabelEl.textContent = 'BULLSEYE!';
    } else if (points === 9) {
      hitPointsEl.textContent = '+9';
      hitLabelEl.textContent = 'GOLD HIT!';
    } else if (points >= 7) {
      hitPointsEl.textContent = '+' + points;
      hitLabelEl.textContent = 'GREAT SHOT!';
    } else if (points >= 4) {
      hitPointsEl.textContent = '+' + points;
      hitLabelEl.textContent = 'GOOD HIT';
    } else if (points >= 1) {
      hitPointsEl.textContent = '+' + points;
      hitLabelEl.textContent = 'OUTER RING';
    } else {
      hitPointsEl.textContent = 'MISS';
      hitLabelEl.textContent = 'TRY AGAIN';
    }

    hitBanner.classList.remove('hidden');
    schedule(function () {
      hitBanner.classList.add('hidden');
    }, 980);
  }

  // ================= AIMING, SWAY & SHOOTING =================
  function computeHumanSway(dt) {
    state.swayClock += dt;
    state.holdTime += dt;

    // Ring width = targetRadius / 10.
    // Realistic human sway moves visibly across 2.6 to 4.4 ring widths,
    // plus subtle fatigue if held past 2.5s.
    const ringW = state.targetRadius / 10;
    const fatigue = 1 + Math.min(0.65, Math.max(0, state.holdTime - 2.2) * 0.16);
    const amp = ringW * 3.35 * state.level.swayMult * fatigue;

    const t = state.swayClock + state.swaySeed;
    const sx =
      Math.sin(t * 1.95) * 0.56 +
      Math.cos(t * 3.35 + 1.1) * 0.30 +
      Math.sin(t * 5.8 + 2.4) * 0.14;

    const sy =
      Math.cos(t * 1.65 + 0.6) * 0.54 +
      Math.sin(t * 2.95 + 1.9) * 0.32 +
      Math.cos(t * 5.2 + 0.4) * 0.14;

    state.swayOffsetX = sx * amp;
    state.swayOffsetY = sy * amp * 0.92;

    state.aimFinalX = state.aimBaseX + state.swayOffsetX;
    state.aimFinalY = state.aimBaseY + state.swayOffsetY;
  }

  function cancelCurrentAim() {
    if (state.phase !== 'AIMING') return;
    state.phase = 'READY';
    state.pointerId = null;
    state.drawProgress = 0;
    state.holdTime = 0;
    state.camTargetZoom = 1;
    state.camTargetFocusX = LOGICAL_W * 0.5;
    state.camTargetFocusY = LOGICAL_H * 0.45;
    btnCancelShot.classList.add('hidden');
    if (AudioFX) AudioFX.playClick();
  }

  function fireArrow() {
    if (state.phase !== 'AIMING' || state.arrowsLeft <= 0) return;

    state.phase = 'FLYING';
    state.pointerId = null;
    state.arrowsLeft -= 1;
    btnCancelShot.classList.add('hidden');
    hudHint.classList.add('hidden');
    updateHUD();

    if (AudioFX) AudioFX.playRelease();

    // Calculate wind drift at target distance
    const windPixelScale = (state.level.distance / 28) * 6.8;
    const driftX = state.windX * windPixelScale;
    const driftY = state.windY * windPixelScale;

    // Slight drop if released before full draw
    const underDrawDrop = (1 - state.drawProgress) * 52;

    const landX = state.aimFinalX + driftX;
    const landY = state.aimFinalY + driftY + underDrawDrop;

    const startX = LOGICAL_W * 0.5 + 34;
    const startY = LOGICAL_H * 0.88;
    const flightDuration = 0.32 + (state.level.distance / 85) * 0.24;

    state.flyingArrow = {
      startX: startX,
      startY: startY,
      endX: landX,
      endY: landY,
      t: 0,
      duration: flightDuration,
      arcHeight: 36 + (state.level.distance / 85) * 34
    };

    // Start zooming smoothly toward target during arrow flight
    state.camTargetZoom = 1.65;
    state.camTargetFocusX = (state.targetX + landX) * 0.5;
    state.camTargetFocusY = (state.targetY + landY) * 0.5;
  }

  function resolveArrowImpact(impactX, impactY) {
    const dx = impactX - state.targetX;
    const dy = impactY - state.targetY;
    const dist = Math.hypot(dx, dy);
    const normDist = dist / state.targetRadius;

    let points = 0;
    if (normDist <= 1.02) {
      // Exact 10-ring archery scoring (0..0.1 -> 10, 0.1..0.2 -> 9, ..., 0.9..1.0 -> 1)
      points = Math.max(1, Math.min(10, 10 - Math.floor(normDist * 10)));
    }

    if (points > 0) {
      state.score += points;
      if (points === 10) state.bullseyes += 1;

      // Embed arrow onto the target board (relative to target center so it moves with moving targets!)
      state.stuckArrows.push({
        relX: dx,
        relY: dy,
        angle: -0.35 + (dx / state.targetRadius) * 0.15,
        points: points
      });

      // Spawn celebration sparks on 8+ hits
      if (points >= 8) {
        spawnImpactParticles(impactX, impactY, points === 10 ? '#facc15' : '#f87171', points === 10 ? 22 : 12);
      }
    } else {
      // Arrow hit turf/background dust
      spawnImpactParticles(impactX, impactY, '#cbd5e1', 8);
    }

    state.shakeTime = points >= 9 ? 0.22 : 0.12;
    state.shakePower = points >= 9 ? 7 : 3.5;

    if (AudioFX) AudioFX.playHit(points);
    updateHUD();
    showHitBanner(points);

    // Impact Zoom Hold
    state.phase = 'IMPACT_ZOOM';
    state.camTargetZoom = 2.05;
    state.camTargetFocusX = state.targetX + dx * 0.35;
    state.camTargetFocusY = state.targetY + dy * 0.35;

    schedule(function () {
      if (state.mode !== 'PLAYING') return;

      if (state.arrowsLeft <= 0) {
        finishLevel();
      } else {
        // Slightly vary wind on higher levels (>= 15) between shots for extra realism
        if (state.level.id >= 15 && state.level.windMax > 0) {
          const jitter = (Math.random() - 0.5) * 0.5;
          state.windAngle += jitter * 0.25;
          state.windSpeed = Math.max(0.5, Math.min(state.level.windMax, state.windSpeed + jitter));
          state.windX = Math.cos(state.windAngle) * state.windSpeed;
          state.windY = Math.sin(state.windAngle) * state.windSpeed * 0.45;
          updateHUD();
        }

        state.phase = 'READY';
        state.drawProgress = 0;
        state.holdTime = 0;
        state.camTargetZoom = 1;
        state.camTargetFocusX = LOGICAL_W * 0.5;
        state.camTargetFocusY = LOGICAL_H * 0.45;
      }
    }, 950);
  }

  function finishLevel() {
    state.phase = 'ROUND_END';
    const lvl = state.level;
    const won = state.score >= lvl.targetScore;
    let earnedStars = 0;

    if (won) {
      earnedStars = 1;
      if (state.score >= lvl.star2) earnedStars = 2;
      if (state.score >= lvl.star3) earnedStars = 3;

      const prevBest = Number(save.stars[lvl.id]) || 0;
      if (earnedStars > prevBest) save.stars[lvl.id] = earnedStars;
      if (lvl.id >= save.unlocked && lvl.id < LEVELS.length) {
        save.unlocked = lvl.id + 1;
      }
      persistSave();
      if (AudioFX) AudioFX.playWin();
    } else {
      if (AudioFX) AudioFX.playFail();
    }

    resultBadge.textContent = won ? 'LEVEL ' + lvl.id + ' COMPLETE' : 'LEVEL ' + lvl.id + ' FAILED';
    resultBadge.className = 'result-badge ' + (won ? 'win' : 'fail');
    resultTitle.textContent = won ? (earnedStars === 3 ? 'MASTER ARCHER!' : 'VICTORY!') : 'SO CLOSE!';

    const starEls = resultStarsWrap.querySelectorAll('.r-star');
    starEls.forEach(function (el, i) {
      el.classList.toggle('lit', i < earnedStars);
    });

    resultScore.textContent = state.score;
    resultGoal.textContent = lvl.targetScore;
    resultBullseyes.textContent = state.bullseyes;

    const hasNext = won && state.levelIndex < LEVELS.length - 1;
    btnResultNext.classList.toggle('hidden', !hasNext);

    showScreen('RESULT');
  }

  function spawnImpactParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 190;
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 3 + Math.random() * 4,
        color: color
      });
    }
  }

  // ================= POINTER CONTROLS =================
  canvas.addEventListener('pointerdown', function (e) {
    if (state.mode !== 'PLAYING') return;
    if (state.phase !== 'READY' || state.arrowsLeft <= 0) return;

    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {}

    state.pointerId = e.pointerId;
    state.lastClientX = e.clientX;
    state.lastClientY = e.clientY;
    state.phase = 'AIMING';
    state.drawProgress = 0;
    state.holdTime = 0;

    // Start aim near target with slight natural offset so player actively aims
    state.aimBaseX = state.targetX + (Math.random() - 0.5) * 44;
    state.aimBaseY = state.targetY + (Math.random() - 0.5) * 34;

    state.camTargetZoom = 1.28;
    state.camTargetFocusX = state.targetBaseX;
    state.camTargetFocusY = state.targetBaseY;

    btnCancelShot.classList.remove('hidden');
    if (AudioFX) AudioFX.playDraw();
  });

  canvas.addEventListener('pointermove', function (e) {
    if (state.mode !== 'PLAYING') return;
    if (state.phase !== 'AIMING' || e.pointerId !== state.pointerId) return;

    e.preventDefault();
    const dx = e.clientX - state.lastClientX;
    const dy = e.clientY - state.lastClientY;
    state.lastClientX = e.clientX;
    state.lastClientY = e.clientY;

    const delta = getStageDelta(dx, dy);
    const sensitivity = 0.88;
    state.aimBaseX = Math.max(140, Math.min(LOGICAL_W - 140, state.aimBaseX + delta.x * sensitivity));
    state.aimBaseY = Math.max(95, Math.min(LOGICAL_H - 135, state.aimBaseY + delta.y * sensitivity));
  });

  function handlePointerRelease(e) {
    if (state.mode !== 'PLAYING') return;
    if (state.phase !== 'AIMING' || e.pointerId !== state.pointerId) return;
    e.preventDefault();
    fireArrow();
  }

  canvas.addEventListener('pointerup', handlePointerRelease);
  canvas.addEventListener('pointercancel', function (e) {
    if (e.pointerId === state.pointerId) {
      cancelCurrentAim();
    }
  });

  // Cancel button stops propagation cleanly
  btnCancelShot.addEventListener('pointerdown', function (e) {
    e.stopPropagation();
    cancelCurrentAim();
  });

  // ================= BUTTON HANDLERS =================
  btnPlay.addEventListener('click', function () {
    if (AudioFX) AudioFX.playClick();
    startLevel(save.unlocked - 1);
  });

  btnLevels.addEventListener('click', function () {
    if (AudioFX) AudioFX.playClick();
    showScreen('LEVELS');
  });

  btnLevelsBack.addEventListener('click', function () {
    if (AudioFX) AudioFX.playClick();
    showScreen('MENU');
  });

  function onToggleSound() {
    if (AudioFX) AudioFX.toggleMute();
    syncSoundIcons();
  }
  btnSoundMenu.addEventListener('click', onToggleSound);
  btnSoundHud.addEventListener('click', onToggleSound);

  btnPause.addEventListener('click', function () {
    if (state.mode !== 'PLAYING') return;
    if (AudioFX) AudioFX.playClick();
    cancelCurrentAim();
    pauseLevelInfo.textContent =
      'Level ' + state.level.id + ' • Goal: ' + state.level.targetScore + ' pts • Arrows Left: ' + state.arrowsLeft;
    showScreen('PAUSED');
  });

  btnResume.addEventListener('click', function () {
    if (AudioFX) AudioFX.playClick();
    showScreen('PLAYING');
  });

  btnPauseRestart.addEventListener('click', function () {
    if (AudioFX) AudioFX.playClick();
    startLevel(state.levelIndex);
  });

  btnPauseLevels.addEventListener('click', function () {
    if (AudioFX) AudioFX.playClick();
    cancelAllTimers();
    showScreen('LEVELS');
  });

  btnPauseHome.addEventListener('click', function () {
    if (AudioFX) AudioFX.playClick();
    cancelAllTimers();
    showScreen('MENU');
  });

  btnResultHome.addEventListener('click', function () {
    if (AudioFX) AudioFX.playClick();
    cancelAllTimers();
    showScreen('MENU');
  });

  btnResultRetry.addEventListener('click', function () {
    if (AudioFX) AudioFX.playClick();
    startLevel(state.levelIndex);
  });

  btnResultNext.addEventListener('click', function () {
    if (AudioFX) AudioFX.playClick();
    startLevel(state.levelIndex + 1);
  });

  // ================= UPDATE LOOP =================
  function update(dt) {
    state.ambientTime += dt;

    // Move drifting clouds
    for (let i = 0; i < state.clouds.length; i++) {
      const c = state.clouds[i];
      c.x += (c.v + state.windX * 3.2) * dt;
      if (c.x > LOGICAL_W + 180) c.x = -180;
      if (c.x < -180) c.x = LOGICAL_W + 180;
    }

    // Pause freezes gameplay physics
    if (state.mode !== 'PLAYING') return;

    // Target motion for moving-target levels
    const lvl = state.level;
    if (lvl.moveType !== 'none' && state.phase !== 'IMPACT_ZOOM') {
      state.movePhase += dt * lvl.moveSpeed;
      const ampX = LOGICAL_W * lvl.moveAmp;
      const ampY = LOGICAL_H * (lvl.moveAmp * 0.55);

      if (lvl.moveType === 'horiz') {
        state.targetX = state.targetBaseX + Math.sin(state.movePhase) * ampX;
        state.targetY = state.targetBaseY;
      } else if (lvl.moveType === 'vert') {
        state.targetX = state.targetBaseX;
        state.targetY = state.targetBaseY + Math.sin(state.movePhase) * ampY;
      } else if (lvl.moveType === 'figure8') {
        state.targetX = state.targetBaseX + Math.sin(state.movePhase) * ampX;
        state.targetY = state.targetBaseY + Math.sin(state.movePhase * 2) * (ampY * 0.65);
      }
    }

    // Aiming & realistic sway update
    if (state.phase === 'AIMING') {
      state.drawProgress = Math.min(1, state.drawProgress + dt * 2.8);
      computeHumanSway(dt);
      // Camera gently follows aim
      state.camTargetFocusX = LOGICAL_W * 0.5 + (state.aimFinalX - LOGICAL_W * 0.5) * 0.35;
      state.camTargetFocusY = LOGICAL_H * 0.44 + (state.aimFinalY - LOGICAL_H * 0.44) * 0.35;
    }

    // Arrow flight physics
    if (state.phase === 'FLYING' && state.flyingArrow) {
      const a = state.flyingArrow;
      a.t += dt / a.duration;
      if (a.t >= 1) {
        const ix = a.endX;
        const iy = a.endY;
        state.flyingArrow = null;
        resolveArrowImpact(ix, iy);
      }
    }

    // Smooth camera interpolation
    const camLerp = 1 - Math.exp(-dt * 7.5);
    state.camZoom += (state.camTargetZoom - state.camZoom) * camLerp;
    state.camFocusX += (state.camTargetFocusX - state.camFocusX) * camLerp;
    state.camFocusY += (state.camTargetFocusY - state.camFocusY) * camLerp;

    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
      }
    }
  }

  // ================= 3D-PERSPECTIVE RENDERER =================
  function drawStadiumBackdrop() {
    // Sunny sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_H * 0.56);
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(0.55, '#38bdf8');
    sky.addColorStop(1, '#bae6fd');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H * 0.58);

    // Warm sun glow
    const sunGrad = ctx.createRadialGradient(1040, 110, 12, 1040, 110, 190);
    sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
    sunGrad.addColorStop(0.35, 'rgba(253, 224, 71, 0.35)');
    sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(820, 0, 460, 320);

    // Drifting clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (let i = 0; i < state.clouds.length; i++) {
      const c = state.clouds[i];
      ctx.beginPath();
      ctx.arc(c.x, c.y, 26 * c.s, 0, Math.PI * 2);
      ctx.arc(c.x + 24 * c.s, c.y - 10 * c.s, 30 * c.s, 0, Math.PI * 2);
      ctx.arc(c.x + 54 * c.s, c.y, 24 * c.s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant hills
    ctx.fillStyle = '#1e6b52';
    ctx.beginPath();
    ctx.moveTo(0, 370);
    ctx.quadraticCurveTo(220, 290, 460, 355);
    ctx.quadraticCurveTo(760, 275, 1020, 345);
    ctx.quadraticCurveTo(1160, 315, LOGICAL_W, 355);
    ctx.lineTo(LOGICAL_W, 430);
    ctx.lineTo(0, 430);
    ctx.closePath();
    ctx.fill();

    // Stadium stands silhouette & roof
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 325, LOGICAL_W, 70);

    // Stadium tiered seats stripes
    for (let row = 0; row < 4; row++) {
      ctx.fillStyle = row % 2 === 0 ? '#334155' : '#475569';
      ctx.fillRect(0, 338 + row * 12, LOGICAL_W, 7);
    }

    // Stadium banners
    const bannerColors = ['#ef4444', '#facc15', '#0ea5e9', '#22c55e'];
    for (let b = 0; b < 8; b++) {
      ctx.fillStyle = bannerColors[b % bannerColors.length];
      ctx.fillRect(b * 160, 386, 156, 14);
    }

    // Stadium floodlight towers
    const towers = [140, 1140];
    towers.forEach(function (tx) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(tx - 6, 175, 12, 165);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(tx - 28, 162, 56, 20);
      ctx.fillStyle = '#fef08a';
      for (let l = 0; l < 4; l++) {
        ctx.fillRect(tx - 23 + l * 13, 166, 8, 12);
      }
    });

    // Grass field with perspective stripes
    const turf = ctx.createLinearGradient(0, 400, 0, LOGICAL_H);
    turf.addColorStop(0, '#15803d');
    turf.addColorStop(0.5, '#16a34a');
    turf.addColorStop(1, '#14532d');
    ctx.fillStyle = turf;
    ctx.fillRect(0, 400, LOGICAL_W, LOGICAL_H - 400);

    // Perspective mowing bands
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let i = 0; i < 6; i++) {
      const y1 = 408 + i * 52;
      ctx.fillRect(0, y1, LOGICAL_W, 24);
    }

    // Perspective archery lane lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(LOGICAL_W * 0.42, 400);
    ctx.lineTo(LOGICAL_W * 0.14, LOGICAL_H);
    ctx.moveTo(LOGICAL_W * 0.58, 400);
    ctx.lineTo(LOGICAL_W * 0.86, LOGICAL_H);
    ctx.stroke();

    // Animated stadium wind flags
    drawWindFlag(265, 392);
    drawWindFlag(1015, 392);
  }

  function drawWindFlag(x, y) {
    ctx.save();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 62);
    ctx.stroke();

    const dir = state.windX >= 0 ? 1 : -1;
    const strength = Math.min(1, state.windSpeed / 6);
    const wave = Math.sin(state.ambientTime * (5 + strength * 8)) * (4 + strength * 5);
    const flagLen = 20 + strength * 24;

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(x, y - 60);
    ctx.quadraticCurveTo(x + dir * flagLen * 0.5, y - 58 + wave, x + dir * flagLen, y - 52 + wave * 0.8);
    ctx.lineTo(x, y - 42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTargetStandAndBoard() {
    const tx = state.targetX;
    const ty = state.targetY;
    const r = state.targetRadius;

    ctx.save();

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(tx, ty + r * 1.62, r * 1.05, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden Tripod Stand Legs
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = Math.max(8, r * 0.11);
    ctx.lineCap = 'round';
    ctx.beginPath();
    // Back leg
    ctx.moveTo(tx, ty + r * 0.35);
    ctx.lineTo(tx, ty + r * 1.52);
    // Left leg
    ctx.moveTo(tx - r * 0.35, ty + r * 0.55);
    ctx.lineTo(tx - r * 0.78, ty + r * 1.62);
    // Right leg
    ctx.moveTo(tx + r * 0.35, ty + r * 0.55);
    ctx.lineTo(tx + r * 0.78, ty + r * 1.62);
    ctx.stroke();

    // Straw bale backing behind target
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(tx, ty + 4, r * 1.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Official 10-Ring Archery Target Face
    const ringColors = [
      '#f8fafc', // 1 - white
      '#f1f5f9', // 2 - white
      '#1e293b', // 3 - black
      '#0f172a', // 4 - black
      '#38bdf8', // 5 - blue
      '#0284c7', // 6 - blue
      '#ef4444', // 7 - red
      '#dc2626', // 8 - red
      '#facc15', // 9 - gold
      '#eab308'  // 10 - gold bullseye
    ];

    for (let ring = 0; ring < 10; ring++) {
      const frac = 1 - ring * 0.1;
      ctx.fillStyle = ringColors[ring];
      ctx.beginPath();
      ctx.arc(tx, ty, r * frac, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ring === 2 || ring === 3 ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.38)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // Center X crosshair dot
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(tx - 4, ty);
    ctx.lineTo(tx + 4, ty);
    ctx.moveTo(tx, ty - 4);
    ctx.lineTo(tx, ty + 4);
    ctx.stroke();

    // Draw arrows stuck in the target board
    for (let i = 0; i < state.stuckArrows.length; i++) {
      const sa = state.stuckArrows[i];
      const ax = tx + sa.relX;
      const ay = ty + sa.relY;
      drawStuckArrow(ax, ay, sa.angle);
    }

    ctx.restore();
  }

  function drawStuckArrow(x, y, angle) {
    ctx.save();
    ctx.translate(x, y);

    // Impact pinhole shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Shaft sticking out toward player in 3D perspective
    const len = 34;
    const endX = Math.sin(angle) * len + 10;
    const endY = -Math.cos(angle) * len * 0.35 + 16;

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Fletching feathers
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX + 7, endY - 5);
    ctx.lineTo(endX + 2, endY + 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(endX, endY, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFlyingArrow() {
    const a = state.flyingArrow;
    if (!a) return;

    const t = Math.max(0, Math.min(1, a.t));
    const x = a.startX + (a.endX - a.startX) * t;
    const linearY = a.startY + (a.endY - a.startY) * t;
    const arcY = -4 * a.arcHeight * t * (1 - t);
    const y = linearY + arcY;

    // Perspective scale shrinks as arrow flies toward target
    const scale = 1.45 - t * 1.1;

    ctx.save();
    ctx.translate(x, y);

    // Subtle motion trail
    const trailGrad = ctx.createLinearGradient(0, 0, 0, 48 * scale);
    trailGrad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
    trailGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = 5 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(12 * scale, 48 * scale);
    ctx.stroke();

    // Arrow body
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Bright feathers
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10 * scale, 16 * scale);
    ctx.lineTo(10 * scale, 16 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawParticles() {
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawAimReticleAndBow() {
    if (state.mode !== 'PLAYING') return;
    if (state.phase !== 'READY' && state.phase !== 'AIMING') return;

    // 1. Circular Sight Reticle (drawn in world-projected coordinates while aiming)
    if (state.phase === 'AIMING') {
      const rx = state.aimFinalX;
      const ry = state.aimFinalY;
      const sightR = Math.max(24, 42 - state.drawProgress * 12);

      ctx.save();
      // Transform world point to screen point matching camera zoom
      const sx = LOGICAL_W * 0.5 + (rx - state.camFocusX) * state.camZoom;
      const sy = LOGICAL_H * 0.5 + (ry - state.camFocusY) * state.camZoom;

      // Outer sight ring
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx, sy, sightR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = state.drawProgress >= 0.95 ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(sx, sy, sightR, 0, Math.PI * 2);
      ctx.stroke();

      // Crosshair ticks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - sightR - 8, sy);
      ctx.lineTo(sx - sightR + 6, sy);
      ctx.moveTo(sx + sightR - 6, sy);
      ctx.lineTo(sx + sightR + 8, sy);
      ctx.moveTo(sx, sy - sightR - 8);
      ctx.lineTo(sx, sy - sightR + 6);
      ctx.moveTo(sx, sy + sightR - 6);
      ctx.lineTo(sx, sy + sightR + 8);
      ctx.stroke();

      // Glowing red aiming pin center
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Draw tension arc around reticle
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, sightR + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.drawProgress);
      ctx.stroke();

      ctx.restore();
    }

    // 2. First-Person Recurve Bow Overlay (sways naturally with hand!)
    ctx.save();
    const swayVisX = state.phase === 'AIMING' ? state.swayOffsetX * 0.55 : Math.sin(state.ambientTime * 1.6) * 5;
    const swayVisY = state.phase === 'AIMING' ? state.swayOffsetY * 0.55 : Math.cos(state.ambientTime * 1.3) * 4;
    const aimShiftX = state.phase === 'AIMING' ? (state.aimBaseX - LOGICAL_W * 0.5) * 0.25 : 0;
    const aimShiftY = state.phase === 'AIMING' ? (state.aimBaseY - LOGICAL_H * 0.44) * 0.2 : 0;

    const bowX = LOGICAL_W * 0.68 + aimShiftX + swayVisX;
    const bowY = LOGICAL_H * 0.60 + aimShiftY + swayVisY;
    const pull = state.drawProgress;

    // Bow limbs flexing with draw tension
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bowX - 18 + pull * 16, bowY - 225 + pull * 14);
    ctx.quadraticCurveTo(bowX + 46, bowY, bowX - 18 + pull * 16, bowY + 225 - pull * 14);
    ctx.stroke();

    // Metallic riser accent
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(bowX + 12, bowY - 85);
    ctx.quadraticCurveTo(bowX + 36, bowY, bowX + 12, bowY + 85);
    ctx.stroke();

    // Bowstring pulling back
    const topTipX = bowX - 18 + pull * 16;
    const topTipY = bowY - 222 + pull * 14;
    const botTipX = bowX - 18 + pull * 16;
    const botTipY = bowY + 222 - pull * 14;
    const nockX = bowX - 14 - pull * 96;
    const nockY = bowY + 12 + pull * 14;

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(topTipX, topTipY);
    ctx.lineTo(nockX, nockY);
    ctx.lineTo(botTipX, botTipY);
    ctx.stroke();

    // Nocked arrow on rest
    if (state.arrowsLeft > 0) {
      const tipX = bowX + 54 - pull * 42;
      const tipY = bowY - 38 - pull * 10;

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(nockX, nockY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Broadhead arrow tip
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(tipX + 14, tipY - 9);
      ctx.lineTo(tipX - 4, tipY - 5);
      ctx.lineTo(tipX + 2, tipY + 6);
      ctx.closePath();
      ctx.fill();

      // Orange fletching
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(nockX, nockY);
      ctx.lineTo(nockX + 24, nockY - 16);
      ctx.lineTo(nockX + 16, nockY - 2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    ctx.save();

    // Camera zoom + impact shake transform
    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTime > 0) {
      shakeX = (Math.random() - 0.5) * 2 * state.shakePower;
      shakeY = (Math.random() - 0.5) * 2 * state.shakePower;
    }

    ctx.translate(LOGICAL_W * 0.5 + shakeX, LOGICAL_H * 0.5 + shakeY);
    ctx.scale(state.camZoom, state.camZoom);
    ctx.translate(-state.camFocusX, -state.camFocusY);

    drawStadiumBackdrop();
    drawTargetStandAndBoard();
    drawFlyingArrow();
    drawParticles();

    ctx.restore();

    // Foreground bow & aim sight rendered crisp in screen space
    drawAimReticleAndBow();
  }

  // ================= MAIN LOOP =================
  let lastTs = performance.now();
  function gameLoop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  // ================= 0% to 100% LOADING SEQUENCE =================
  function runLoadingSequence() {
    showScreen('LOADING');
    const statuses = [
      { p: 0, text: 'Preparing Archery Stadium...' },
      { p: 28, text: 'Tuning Recurve Bow Tension...' },
      { p: 58, text: 'Calibrating Wind & Sway Physics...' },
      { p: 84, text: 'Loading 30 Championship Stages...' },
      { p: 100, text: 'Ready to Shoot!' }
    ];

    const durationMs = 2400;
    const startTs = performance.now();

    function step(now) {
      const elapsed = now - startTs;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));

      loaderFill.style.width = pct + '%';
      loaderPercent.textContent = pct + '%';

      let currentText = statuses[0].text;
      for (let i = 0; i < statuses.length; i++) {
        if (pct >= statuses[i].p) currentText = statuses[i].text;
      }
      loaderStatus.textContent = currentText;

      if (pct < 100) {
        requestAnimationFrame(step);
      } else {
        setTimeout(function () {
          showScreen('MENU');
        }, 280);
      }
    }

    requestAnimationFrame(step);
  }

  // ================= BOOTSTRAP =================
  window.addEventListener('resize', updateStageLayout);
  window.addEventListener('orientationchange', function () {
    setTimeout(updateStageLayout, 80);
  });

  if (AdMgr) AdMgr.init();
  updateStageLayout();
  syncSoundIcons();
  requestAnimationFrame(gameLoop);
  runLoadingSequence();
})();
