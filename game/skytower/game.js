/* Sky Tower Builder — Complete 50-Level HTML5 Canvas Engine
 * Features:
 *  - 0% to 100% animated loading screen
 *  - Start screen (PLAY & LEVELS)
 *  - 50 levels: targetBlocks = 4 + (level - 1) * 2 (L1=4, L2=6, L3=8, ..., L50=102)
 *  - 5 distinct sky & city themes (10 levels per theme)
 *  - Swept Y-axis collision detection & exact visual-to-hitbox alignment
 *  - Two-stage physical crash animation: TIPPING -> FALLING -> CRASH_WAIT -> FAILED
 *  - Downward camera pan tracking falling block to ground + bouncing brick debris
 *  - Manual-only RESTART LEVEL button (zero auto-restart timer, R shortcut)
 *  - Synthesized Web Audio API SFX (toggleable)
 *  - Persistent localStorage progress ('sky_tower_builder_v1')
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'sky_tower_builder_v1';
  const MAX_LEVEL = 50;

  // Logical coordinate system (width scaled cleanly to fit container)
  const LOGICAL_W = 420;
  let viewH = 740; // Updated dynamically on resize

  const BLOCK_W = 104;
  const BLOCK_H = 48;
  const BASE_W = 132;
  const BASE_H = 66;
  const GROUND_Y = 0; // Tower grows upward toward negative Y
  const GRAVITY = 1380;

  // Game states
  const STATE = {
    LOADING: 'LOADING',
    HOME: 'HOME',
    LEVELS: 'LEVELS',
    PLAYING: 'PLAYING',
    TIPPING: 'TIPPING',
    FALLING: 'FALLING',
    CRASH_WAIT: 'CRASH_WAIT',
    FAILED: 'FAILED',
    VICTORY_WAIT: 'VICTORY_WAIT',
    VICTORY: 'VICTORY'
  };

  // 5 Distinct Sky & City Themes (10 levels each)
  const THEMES = [
    {
      name: 'Sunny Metro',
      skyTop: '#2196F3',
      skyMid: '#64B5F6',
      skyBot: '#E3F2FD',
      cityFar: '#90CAF9',
      cityMid: '#5C9CE6',
      cityNear: '#3974B8',
      winGlow: 'rgba(255,255,255,0.22)',
      hillBack: '#81C784',
      hillFront: '#66BB6A',
      grassTop: '#7CB342',
      road: '#546E7A',
      celestial: 'sun',
      cloudColor: '#FFFFFF',
      starAlpha: 0
    },
    {
      name: 'Golden Sunset',
      skyTop: '#4A2B7C',
      skyMid: '#D85E6B',
      skyBot: '#FFCC80',
      cityFar: '#B06A85',
      cityMid: '#7D4B6C',
      cityNear: '#4F2F52',
      winGlow: 'rgba(255,224,130,0.45)',
      hillBack: '#689F38',
      hillFront: '#558B2F',
      grassTop: '#7B8A32',
      road: '#3E3B4A',
      celestial: 'sunset',
      cloudColor: '#FFE0B2',
      starAlpha: 0.25
    },
    {
      name: 'Neon Twilight',
      skyTop: '#161B40',
      skyMid: '#312E81',
      skyBot: '#8B3A62',
      cityFar: '#3B366B',
      cityMid: '#262352',
      cityNear: '#19173A',
      winGlow: 'rgba(128,222,234,0.6)',
      hillBack: '#2E6A5C',
      hillFront: '#1F5246',
      grassTop: '#2C6B4E',
      road: '#1B1F30',
      celestial: 'moon',
      cloudColor: '#8E83B8',
      starAlpha: 0.75
    },
    {
      name: 'Cherry Dawn',
      skyTop: '#5E8EDB',
      skyMid: '#E8A7C1',
      skyBot: '#FFE4C7',
      cityFar: '#D8A2BE',
      cityMid: '#AC7FA3',
      cityNear: '#7B5C87',
      winGlow: 'rgba(255,245,220,0.42)',
      hillBack: '#8AC28C',
      hillFront: '#6DA872',
      grassTop: '#7FBA74',
      road: '#4A4E5D',
      celestial: 'sun',
      cloudColor: '#FFF5F8',
      starAlpha: 0.1
    },
    {
      name: 'Starlight Skyline',
      skyTop: '#071429',
      skyMid: '#122C54',
      skyBot: '#1E4E79',
      cityFar: '#1B3A5E',
      cityMid: '#132B47',
      cityNear: '#0B1D33',
      winGlow: 'rgba(255,235,130,0.78)',
      hillBack: '#1B4B40',
      hillFront: '#143830',
      grassTop: '#1F543F',
      road: '#101824',
      celestial: 'moon',
      cloudColor: '#4A6E94',
      starAlpha: 1.0
    }
  ];

  // Colorful Cartoon Block Palettes (matching video inspiration)
  const BLOCK_PALETTES = [
    { body: '#FFCA28', shade: '#F5A623', trim: '#81C784', sill: '#FFF8E1', winA: '#B3E5FC', winB: '#0288D1' },
    { body: '#EF5350', shade: '#D32F2F', trim: '#B3E5FC', sill: '#FFEBEE', winA: '#E1F5FE', winB: '#039BE5' },
    { body: '#66BB6A', shade: '#388E3C', trim: '#C8E6C9', sill: '#E8F5E9', winA: '#B3E5FC', winB: '#0288D1' },
    { body: '#AB47BC', shade: '#7B1FA2', trim: '#80DEEA', sill: '#F3E5F5', winA: '#B3E5FC', winB: '#0288D1' },
    { body: '#42A5F5', shade: '#1E88E5', trim: '#FFE082', sill: '#E3F2FD', winA: '#FFF9C4', winB: '#29B6F6' }
  ];

  // Sound Engine (Web Audio API — zero external MP3 dependencies)
  const SFX = {
    ctx: null,
    enabled: true,
    ensure() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },
    tone(freqStart, freqEnd, dur, type, vol) {
      if (!this.enabled) return;
      this.ensure();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
      }
      gain.gain.setValueAtTime(vol || 0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    click() { this.tone(520, 680, 0.06, 'triangle', 0.12); },
    drop() { this.tone(360, 190, 0.11, 'sine', 0.14); },
    land() { this.tone(180, 75, 0.13, 'triangle', 0.22); },
    perfect(streak) {
      const base = 520 + Math.min(streak, 6) * 55;
      this.tone(base, base * 1.25, 0.16, 'triangle', 0.18);
      setTimeout(() => this.tone(base * 1.5, base * 1.5, 0.2, 'sine', 0.13), 55);
    },
    tip() {
      this.tone(240, 130, 0.28, 'sawtooth', 0.09);
      setTimeout(() => this.tone(190, 100, 0.22, 'sawtooth', 0.08), 140);
    },
    whistle() {
      this.tone(680, 180, 0.52, 'sine', 0.14);
    },
    crash() {
      this.tone(140, 42, 0.34, 'sawtooth', 0.26);
      this.tone(95, 36, 0.38, 'square', 0.12);
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        setTimeout(() => this.tone(n, n, 0.28, 'triangle', 0.18), i * 110);
      });
    }
  };

  // Persistent Progress
  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.unlocked === 'number') {
          return {
            unlocked: Math.max(1, Math.min(MAX_LEVEL, parsed.unlocked)),
            stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
            sound: parsed.sound !== false
          };
        }
      }
    } catch (_) {}
    return { unlocked: 1, stars: {}, sound: true };
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (_) {}
  }

  let progress = loadProgress();
  SFX.enabled = progress.sound;

  // Level Configuration (L1=4, L2=6, L3=8, ..., L50=102)
  function getLevelConfig(lvl) {
    const t = (lvl - 1) / (MAX_LEVEL - 1); // 0..1
    return {
      level: lvl,
      targetBlocks: 4 + (lvl - 1) * 2,
      theme: THEMES[Math.min(THEMES.length - 1, Math.floor((lvl - 1) / 10))],
      swingSpeed: 1.48 + t * 1.85,
      swingAmp: 100 + t * 52,
      ropeLen: 96 + Math.sin(lvl * 0.65) * 14,
      safeHalfWidth: BLOCK_W * (0.58 - t * 0.20), // Forgiving early, tight later
      swayBase: 4 + t * 14,
      swayGrowth: 0.7 + t * 1.2
    };
  }

  // DOM Elements
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const shell = document.getElementById('game-shell');

  const elLoading = document.getElementById('loading-screen');
  const elLoadPercent = document.getElementById('load-percent');
  const elLoadFill = document.getElementById('load-fill');

  const elHome = document.getElementById('home-screen');
  const elHomeProgress = document.getElementById('home-progress-pill');
  const elHomeSoundBtn = document.getElementById('home-sound-btn');
  const elPlayBtn = document.getElementById('play-btn');
  const elLevelsBtn = document.getElementById('levels-btn');

  const elLevels = document.getElementById('levels-screen');
  const elLevelsBack = document.getElementById('levels-back-btn');
  const elLevelsReset = document.getElementById('levels-reset-btn');
  const elLevelsGrid = document.getElementById('levels-grid');

  const elHud = document.getElementById('hud');
  const elHudHome = document.getElementById('hud-home-btn');
  const elHudSound = document.getElementById('hud-sound-btn');
  const elHudLevel = document.getElementById('hud-level');
  const elHudTheme = document.getElementById('hud-theme');
  const elHudBlocks = document.getElementById('hud-blocks');
  const elHudFill = document.getElementById('hud-progress-fill');

  const elBottomControls = document.getElementById('bottom-controls');
  const elDropBtn = document.getElementById('drop-btn');

  const elVictoryModal = document.getElementById('victory-modal');
  const elVictoryTitle = document.getElementById('victory-title');
  const elVictoryStars = document.getElementById('victory-stars');
  const elVictorySub = document.getElementById('victory-sub');
  const elVictoryBlocks = document.getElementById('victory-blocks');
  const elVictoryPerfect = document.getElementById('victory-perfect');
  const elNextLevelBtn = document.getElementById('next-level-btn');
  const elVictoryReplayBtn = document.getElementById('victory-replay-btn');
  const elVictoryLevelsBtn = document.getElementById('victory-levels-btn');

  const elFailModal = document.getElementById('fail-modal');
  const elFailSub = document.getElementById('fail-sub');
  const elFailLevel = document.getElementById('fail-level');
  const elFailPlaced = document.getElementById('fail-placed');
  const elRestartLevelBtn = document.getElementById('restart-level-btn');
  const elFailLevelsBtn = document.getElementById('fail-levels-btn');

  // Game Runtime State
  let gameState = STATE.LOADING;
  let currentLevel = 1;
  let cfg = getLevelConfig(1);

  let tower = [];           // tower[0] = base house, tower[1..N] = placed blocks
  let placedCount = 0;      // Player-placed blocks only (0 .. targetBlocks)
  let perfectCount = 0;
  let perfectStreak = 0;
  let offCenterSum = 0;

  let cranePhase = 0;
  let swayPhase = 0;
  let extraWobble = 0;
  let dropCooldown = 0;
  let nextPaletteIdx = 0;

  let activeBlock = null;   // Falling from crane OR tipping OR tumbling
  let cameraY = 0;          // World Y positioned near bottom ground baseline
  let targetCameraY = 0;
  let shakeMag = 0;
  let stateTimer = 0;

  let clouds = [];
  let stars = [];
  let buildingsFar = [];
  let buildingsMid = [];
  let buildingsNear = [];
  let particles = [];
  let debris = [];
  let impactRings = [];
  let floatingTexts = [];
  let confetti = [];

  // Initialize decorative skyline & sky objects once
  function initScenery() {
    clouds = [];
    for (let i = 0; i < 7; i++) {
      clouds.push({
        x: Math.random() * LOGICAL_W,
        y: 45 + Math.random() * 260,
        scale: 0.65 + Math.random() * 0.75,
        speed: 8 + Math.random() * 14
      });
    }
    stars = [];
    for (let i = 0; i < 42; i++) {
      stars.push({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * 440,
        r: 1 + Math.random() * 2.1,
        tw: Math.random() * Math.PI * 2
      });
    }
    buildingsFar = makeCityRow(14, 160, 320, 42, 70);
    buildingsMid = makeCityRow(11, 120, 260, 48, 80);
    buildingsNear = makeCityRow(8, 80, 190, 56, 88);
  }

  function makeCityRow(count, minH, maxH, minW, maxW) {
    const arr = [];
    let x = -20;
    for (let i = 0; i < count; i++) {
      const w = minW + Math.random() * (maxW - minW);
      const h = minH + Math.random() * (maxH - minH);
      const hasSpire = Math.random() < 0.25;
      const winSeed = Math.floor(Math.random() * 9999);
      arr.push({ x, w, h, hasSpire, winSeed });
      x += w * (0.7 + Math.random() * 0.28);
    }
    return arr;
  }

  // Exact resize handling with DPR
  function resizeCanvas() {
    const rect = shell.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const scale = rect.width / LOGICAL_W;
    viewH = rect.height / scale;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }

  window.addEventListener('resize', resizeCanvas);

  // Convert world Y to screen Y.
  // When cameraY == 0, GROUND_Y (0) sits comfortably at 80% down screen.
  function worldToScreenY(wy) {
    return (viewH * 0.78) + (wy - cameraY);
  }

  // Exact Sway X computation shared by rendering AND collision detection!
  function getCurrentSwayAmplitude() {
    if (tower.length <= 1) return 0;
    return Math.min(48, cfg.swayBase + (tower.length - 1) * cfg.swayGrowth + extraWobble);
  }

  function getBlockWorldX(idx) {
    const b = tower[idx];
    if (!b) return LOGICAL_W / 2;
    if (idx === 0) return LOGICAL_W / 2;
    const amp = getCurrentSwayAmplitude();
    const ratio = idx / Math.max(1, tower.length - 1);
    const sway = Math.sin(swayPhase) * amp * Math.pow(ratio, 1.35);
    return b.baseX + sway;
  }

  function getTopBlock() {
    return tower[tower.length - 1];
  }

  function getTopWorldX() {
    return getBlockWorldX(tower.length - 1);
  }

  function getCraneAnchorY() {
    const top = getTopBlock();
    return top.y - top.h / 2 - 220;
  }

  function getCraneHookPos() {
    const anchorX = LOGICAL_W / 2;
    const anchorY = getCraneAnchorY();
    const x = anchorX + Math.sin(cranePhase) * cfg.swingAmp;
    const y = anchorY + cfg.ropeLen + Math.cos(cranePhase) * 10;
    return { anchorX, anchorY, x, y };
  }

  // Level Reset & Start
  function startLevel(lvl) {
    currentLevel = Math.max(1, Math.min(MAX_LEVEL, lvl));
    cfg = getLevelConfig(currentLevel);

    tower = [{
      baseX: LOGICAL_W / 2,
      y: GROUND_Y - BASE_H / 2,
      w: BASE_W,
      h: BASE_H,
      isBase: true,
      palette: null
    }];

    placedCount = 0;
    perfectCount = 0;
    perfectStreak = 0;
    offCenterSum = 0;
    cranePhase = (Math.random() - 0.5) * 0.8;
    swayPhase = 0;
    extraWobble = 0;
    dropCooldown = 0.35; // Prevent accidental drop from button tap!
    nextPaletteIdx = (currentLevel - 1) % BLOCK_PALETTES.length;

    activeBlock = null;
    cameraY = 0;
    targetCameraY = 0;
    shakeMag = 0;
    stateTimer = 0;
    particles = [];
    debris = [];
    impactRings = [];
    floatingTexts = [];
    confetti = [];

    hideAllScreens();
    elHud.classList.remove('hidden');
    elBottomControls.classList.remove('hidden');
    updateHud();

    gameState = STATE.PLAYING;
  }

  function restartCurrentLevel(e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    SFX.click();
    startLevel(currentLevel);
  }

  function updateHud() {
    elHudLevel.textContent = 'LV ' + currentLevel;
    elHudTheme.textContent = cfg.theme.name;
    elHudBlocks.textContent = placedCount + ' / ' + cfg.targetBlocks;
    const pct = Math.min(100, (placedCount / cfg.targetBlocks) * 100);
    elHudFill.style.width = pct + '%';
  }

  function hideAllScreens() {
    elLoading.classList.add('hidden');
    elHome.classList.add('hidden');
    elLevels.classList.add('hidden');
    elHud.classList.add('hidden');
    elBottomControls.classList.add('hidden');
    elVictoryModal.classList.add('hidden');
    elFailModal.classList.add('hidden');
  }

  function showHome() {
    hideAllScreens();
    elHome.classList.remove('hidden');
    elHomeProgress.textContent = '50 Levels • Unlocked: ' + progress.unlocked + ' / 50';
    // Reset preview tower on canvas behind home screen
    currentLevel = progress.unlocked;
    cfg = getLevelConfig(currentLevel);
    tower = [{
      baseX: LOGICAL_W / 2,
      y: GROUND_Y - BASE_H / 2,
      w: BASE_W,
      h: BASE_H,
      isBase: true,
      palette: null
    }];
    cameraY = 0;
    targetCameraY = 0;
    activeBlock = null;
    gameState = STATE.HOME;
  }

  function showLevels() {
    hideAllScreens();
    elLevels.classList.remove('hidden');
    renderLevelsGrid();
    gameState = STATE.LEVELS;
  }

  function renderLevelsGrid() {
    elLevelsGrid.innerHTML = '';
    for (let i = 1; i <= MAX_LEVEL; i++) {
      const tile = document.createElement('button');
      const lCfg = getLevelConfig(i);
      const locked = i > progress.unlocked;
      const starsEarned = progress.stars[i] || 0;

      tile.className = 'level-tile';
      if (locked) tile.classList.add('locked');
      else if (starsEarned > 0) tile.classList.add('completed');
      else if (i === progress.unlocked) tile.classList.add('current');

      const starsStr = locked ? '🔒' : ('★'.repeat(starsEarned) + '☆'.repeat(Math.max(0, 3 - starsEarned)));
      tile.innerHTML =
        '<div class="lvl-num">' + i + '</div>' +
        '<div class="lvl-blocks">' + lCfg.targetBlocks + ' blk</div>' +
        '<div class="lvl-stars">' + (locked ? '' : starsStr) + '</div>';

      if (!locked) {
        tile.addEventListener('click', () => {
          SFX.click();
          startLevel(i);
        });
      }
      elLevelsGrid.appendChild(tile);
    }
  }

  function syncSoundIcons() {
    const icon = SFX.enabled ? '🔊' : '🔇';
    elHomeSoundBtn.textContent = icon;
    elHudSound.textContent = icon;
  }

  function toggleSound(e) {
    if (e) e.stopPropagation();
    SFX.enabled = !SFX.enabled;
    progress.sound = SFX.enabled;
    saveProgress();
    syncSoundIcons();
    if (SFX.enabled) SFX.click();
  }

  // Drop Trigger
  function triggerDrop() {
    if (gameState !== STATE.PLAYING) return;
    if (dropCooldown > 0 || activeBlock !== null) return;
    const hook = getCraneHookPos();
    const pal = BLOCK_PALETTES[nextPaletteIdx % BLOCK_PALETTES.length];
    nextPaletteIdx++;

    activeBlock = {
      phase: 'DROP',
      x: hook.x,
      y: hook.y + BLOCK_H / 2 + 12,
      w: BLOCK_W,
      h: BLOCK_H,
      vx: 0,
      vy: 60,
      angle: 0,
      vAngle: 0,
      palette: pal,
      pivotX: 0,
      pivotY: 0,
      tipDir: 1,
      tipTimer: 0
    };
    dropCooldown = 0.25;
    SFX.drop();
  }

  // Particles & Effects
  function spawnStackDust(cx, surfaceY, isPerfect) {
    const count = isPerfect ? 18 : 10;
    for (let i = 0; i < count; i++) {
      const dir = (Math.random() - 0.5) * 2;
      particles.push({
        x: cx + (Math.random() - 0.5) * BLOCK_W,
        y: surfaceY,
        vx: dir * (35 + Math.random() * 90),
        vy: -25 - Math.random() * 75,
        r: isPerfect ? (3 + Math.random() * 5) : (4 + Math.random() * 6),
        color: isPerfect ? (Math.random() < 0.5 ? '#FFD54F' : '#FFFFFF') : 'rgba(255,255,255,0.85)',
        life: 0.45 + Math.random() * 0.28,
        maxLife: 0.72,
        gravity: isPerfect ? 160 : 60
      });
    }
  }

  function spawnCrashDebris(x, y, pal) {
    const colors = [pal.body, pal.shade, pal.trim, '#CFD8DC', '#90A4AE'];
    for (let i = 0; i < 16; i++) {
      const ang = -Math.PI * (0.1 + Math.random() * 0.8);
      const spd = 110 + Math.random() * 230;
      debris.push({
        x: x + (Math.random() - 0.5) * 52,
        y: y - 4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 7 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        color: colors[i % colors.length],
        life: 1.5
      });
    }
    for (let i = 0; i < 14; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 80,
        y: y - 2,
        vx: (Math.random() - 0.5) * 170,
        vy: -30 - Math.random() * 110,
        r: 9 + Math.random() * 12,
        color: 'rgba(240,240,240,0.88)',
        life: 0.7 + Math.random() * 0.35,
        maxLife: 1.05,
        gravity: 40
      });
    }
    impactRings.push({ x, y: GROUND_Y, r: 12, maxR: 125, life: 0.55, maxLife: 0.55 });
  }

  function spawnConfetti() {
    const cols = ['#FFCA28', '#EF5350', '#66BB6A', '#42A5F5', '#AB47BC', '#FF7043', '#FFFFFF'];
    for (let i = 0; i < 75; i++) {
      confetti.push({
        x: Math.random() * LOGICAL_W,
        y: cameraY - viewH * 0.2 - Math.random() * 180,
        vx: (Math.random() - 0.5) * 140,
        vy: -140 - Math.random() * 200,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        color: cols[i % cols.length]
      });
    }
  }

  function addFloatingText(text, x, y, color) {
    floatingTexts.push({ text, x, y, color, life: 0.95, maxLife: 0.95 });
  }

  // Update Loop (clamped dt prevents tunneling!)
  let lastTime = 0;
  function loop(now) {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.04);

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function update(dt) {
    // Animate clouds smoothly everywhere
    for (const c of clouds) {
      c.x += c.speed * dt;
      if (c.x > LOGICAL_W + 90) c.x = -90;
    }

    if (shakeMag > 0) {
      shakeMag = Math.max(0, shakeMag - dt * 36);
    }

    if (gameState === STATE.PLAYING) {
      cranePhase += cfg.swingSpeed * dt;
      swayPhase += (1.1 + cfg.swingSpeed * 0.25) * dt;
      if (extraWobble > 0) extraWobble = Math.max(0, extraWobble - dt * 10);
      if (dropCooldown > 0) dropCooldown = Math.max(0, dropCooldown - dt);

      // Keep top of tower framed cleanly
      const top = getTopBlock();
      const desiredTopScreen = -240;
      targetCameraY = Math.min(0, top.y - desiredTopScreen);

      if (activeBlock && activeBlock.phase === 'DROP') {
        const b = activeBlock;
        const prevBottom = b.y + b.h / 2;
        b.vy += GRAVITY * dt;
        b.y += b.vy * dt;
        const currBottom = b.y + b.h / 2;

        const topBlk = getTopBlock();
        const topWorldX = getTopWorldX();
        const surfaceY = topBlk.y - topBlk.h / 2;

        // Swept Y-axis collision check against exact visual top center
        if (prevBottom <= surfaceY + 6 && currBottom >= surfaceY) {
          const dx = b.x - topWorldX;
          const absDx = Math.abs(dx);
          const safeHalf = topBlk.isBase ? (cfg.safeHalfWidth + 10) : cfg.safeHalfWidth;

          if (absDx <= safeHalf) {
            // SAFE LANDING!
            b.y = surfaceY - b.h / 2;
            const isPerfect = absDx <= 11;
            const landWorldX = isPerfect ? topWorldX : b.x;
            const nextAmp = Math.min(48, cfg.swayBase + tower.length * cfg.swayGrowth + extraWobble);
            const nextSway = Math.sin(swayPhase) * nextAmp;
            tower.push({
              baseX: landWorldX - nextSway,
              y: b.y,
              w: b.w,
              h: b.h,
              isBase: false,
              palette: b.palette,
              perfect: isPerfect
            });
            activeBlock = null;
            placedCount++;
            offCenterSum += absDx;

            if (isPerfect) {
              perfectCount++;
              perfectStreak++;
              SFX.perfect(perfectStreak);
              addFloatingText(perfectStreak >= 2 ? ('PERFECT x' + perfectStreak + '!') : 'PERFECT!', landWorldX, b.y - 30, '#FFD54F');
            } else {
              perfectStreak = 0;
              extraWobble = Math.min(22, extraWobble + absDx * 0.22);
              SFX.land();
            }

            shakeMag = Math.max(shakeMag, isPerfect ? 5 : 3.5);
            spawnStackDust(landWorldX, surfaceY, isPerfect);
            updateHud();

            // Check Level Complete
            if (placedCount >= cfg.targetBlocks) {
              stateTimer = 0.72;
              gameState = STATE.VICTORY_WAIT;
              SFX.win();
              spawnConfetti();
            }
          } else if (absDx <= b.w * 0.96) {
            // STAGE 1: PHYSICAL EDGE TIPPING (no premature fail modal!)
            const dir = dx >= 0 ? 1 : -1;
            b.y = surfaceY - b.h / 2;
            b.tipDir = dir;
            b.pivotX = topWorldX + dir * (topBlk.w * 0.5);
            b.pivotY = surfaceY;
            b.tipTimer = 0;
            b.phase = 'TIPPING';
            gameState = STATE.TIPPING;
            SFX.tip();
            spawnStackDust(b.pivotX, surfaceY, false);
          } else {
            // COMPLETE MISS: Go straight to FALLING down to the ground!
            b.tipDir = dx >= 0 ? 1 : -1;
            b.vx = b.tipDir * (35 + Math.min(70, absDx * 0.25));
            b.vAngle = b.tipDir * (2.6 + Math.random() * 1.1);
            b.phase = 'FALLING';
            gameState = STATE.FALLING;
            SFX.whistle();
          }
        } else if (currBottom >= GROUND_Y) {
          // Hit ground directly without hitting tower
          b.y = GROUND_Y - b.h / 2;
          onBlockHitGround(b);
        }
      }
    } else if (gameState === STATE.TIPPING) {
      // Teeter visibly on the corner edge before slipping off!
      swayPhase += 1.4 * dt;
      const b = activeBlock;
      b.tipTimer += dt;
      const p = Math.min(1, b.tipTimer / 0.54);
      // Ease-in tip angle with slight initial wobble
      const wobble = p < 0.35 ? Math.sin(p * 32) * 0.08 * (1 - p) : 0;
      b.angle = b.tipDir * (Math.pow(p, 1.85) * 0.92 + wobble);
      b.x += b.tipDir * (40 + p * 85) * dt;
      b.y += p * 45 * dt;

      if (b.tipTimer >= 0.54) {
        // STAGE 2: Release off edge into full FALLING drop!
        b.vx = b.tipDir * 115;
        b.vy = 110;
        b.vAngle = b.tipDir * 3.8;
        b.phase = 'FALLING';
        gameState = STATE.FALLING;
        SFX.whistle();
      }
    } else if (gameState === STATE.FALLING) {
      // Smoothly pan camera DOWNWARD to track the falling block all the way to the ground!
      const b = activeBlock;
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.vAngle * dt;

      targetCameraY = Math.min(0, Math.max(targetCameraY, b.y - 120));

      if (b.y + b.h / 2 >= GROUND_Y) {
        b.y = GROUND_Y - b.h / 2;
        onBlockHitGround(b);
      }
    } else if (gameState === STATE.CRASH_WAIT) {
      // Stay focused on the ground impact debris before showing manual fail card
      targetCameraY = 0;
      stateTimer -= dt;
      if (stateTimer <= 0) {
        showFailModal();
      }
    } else if (gameState === STATE.VICTORY_WAIT) {
      swayPhase += 0.9 * dt;
      stateTimer -= dt;
      if (stateTimer <= 0) {
        showVictoryModal();
      }
    } else if (gameState === STATE.HOME) {
      cranePhase += 1.0 * dt;
    }

    // Smooth camera lerp
    const camLerp = gameState === STATE.FALLING ? 8.5 : 5.5;
    cameraY += (targetCameraY - cameraY) * Math.min(1, camLerp * dt);

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Update bouncing brick debris
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.life -= dt;
      if (d.life <= 0) { debris.splice(i, 1); continue; }
      d.vy += GRAVITY * 0.85 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.vRot * dt;
      if (d.y + d.size * 0.5 >= GROUND_Y) {
        d.y = GROUND_Y - d.size * 0.5;
        d.vy = -Math.abs(d.vy) * 0.42;
        d.vx *= 0.72;
        d.vRot *= 0.65;
      }
    }

    // Update impact rings
    for (let i = impactRings.length - 1; i >= 0; i--) {
      const r = impactRings[i];
      r.life -= dt;
      if (r.life <= 0) { impactRings.splice(i, 1); continue; }
      const k = 1 - r.life / r.maxLife;
      r.r = 12 + k * (r.maxR - 12);
    }

    // Update floating texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
      ft.y -= 55 * dt;
    }

    // Update confetti
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.vy += 420 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vRot * dt;
      if (c.y > cameraY + viewH * 0.6) confetti.splice(i, 1);
    }
  }

  function onBlockHitGround(b) {
    SFX.crash();
    shakeMag = 14;
    spawnCrashDebris(b.x, GROUND_Y, b.palette);
    activeBlock = null;
    targetCameraY = 0;
    stateTimer = 0.95; // Let player watch full impact & bouncing debris!
    gameState = STATE.CRASH_WAIT;
  }

  function showFailModal() {
    gameState = STATE.FAILED;
    elBottomControls.classList.add('hidden');
    elFailLevel.textContent = currentLevel;
    elFailPlaced.textContent = placedCount + ' / ' + cfg.targetBlocks;
    elFailSub.textContent =
      placedCount === 0
        ? 'Your block missed the house base! Tap Restart Level to try again.'
        : 'After placing ' + placedCount + ' block' + (placedCount === 1 ? '' : 's') + ', a block fell and broke! Restart Level ' + currentLevel + '.';
    elFailModal.classList.remove('hidden');
  }

  function showVictoryModal() {
    gameState = STATE.VICTORY;
    elBottomControls.classList.add('hidden');

    const avgOff = offCenterSum / Math.max(1, placedCount);
    const starsEarned = avgOff < 15 || perfectCount >= Math.ceil(placedCount * 0.45) ? 3 : avgOff < 28 ? 2 : 1;

    if (!progress.stars[currentLevel] || starsEarned > progress.stars[currentLevel]) {
      progress.stars[currentLevel] = starsEarned;
    }
    if (currentLevel >= progress.unlocked && currentLevel < MAX_LEVEL) {
      progress.unlocked = currentLevel + 1;
    }
    saveProgress();

    elVictoryTitle.textContent = currentLevel === MAX_LEVEL ? 'CHAMPION! 🏆' : 'Congratulations!';
    elVictoryStars.textContent = '⭐'.repeat(starsEarned) + '☆'.repeat(3 - starsEarned);
    elVictorySub.textContent =
      currentLevel === MAX_LEVEL
        ? 'You conquered all 50 levels of Sky Tower Builder!'
        : 'Level ' + currentLevel + ' completed! Next level unlocked.';
    elVictoryBlocks.textContent = placedCount + ' / ' + cfg.targetBlocks;
    elVictoryPerfect.textContent = perfectCount;

    if (currentLevel >= MAX_LEVEL) {
      elNextLevelBtn.textContent = '↺ PLAY LEVEL 1';
    } else {
      elNextLevelBtn.textContent = 'NEXT LEVEL ' + (currentLevel + 1) + ' →';
    }
    elVictoryModal.classList.remove('hidden');
  }

  // Rendering Helpers
  function render() {
    const th = cfg.theme;

    ctx.save();
    if (shakeMag > 0.2) {
      const sx = (Math.random() - 0.5) * shakeMag;
      const sy = (Math.random() - 0.5) * shakeMag;
      ctx.translate(sx, sy);
    }

    // 1. Sky Gradient
    const grad = ctx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, th.skyTop);
    grad.addColorStop(0.55, th.skyMid);
    grad.addColorStop(1, th.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(-20, -20, LOGICAL_W + 40, viewH + 40);

    // 2. Stars
    if (th.starAlpha > 0) {
      const nowT = performance.now() * 0.002;
      for (const s of stars) {
        const a = th.starAlpha * (0.55 + 0.45 * Math.sin(nowT + s.tw));
        ctx.fillStyle = 'rgba(255,255,235,' + a.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Sun / Moon
    drawCelestial(th);

    // 4. Clouds (parallax with cameraY)
    const cloudParallax = -cameraY * 0.08;
    for (const c of clouds) {
      const cy = ((c.y + cloudParallax) % (viewH * 0.65) + viewH * 0.65) % (viewH * 0.65);
      drawCloud(c.x, cy, c.scale, th.cloudColor);
    }

    // 5. Layered City Skyline
    const groundScreenY = worldToScreenY(GROUND_Y);
    drawCityRow(buildingsFar, th.cityFar, groundScreenY - cameraY * -0.78 - 18, th.winGlow, 0.25);
    drawCityRow(buildingsMid, th.cityMid, groundScreenY - cameraY * -0.58 - 8, th.winGlow, 0.45);
    drawCityRow(buildingsNear, th.cityNear, groundScreenY - cameraY * -0.35 + 10, th.winGlow, 0.7);

    // 6. Rolling Green Hills, White Picket Fence & Ground Road
    drawGroundScene(groundScreenY, th);

    // 7. World Space: Impact Rings, Tower, Crane, Active Block, Debris, Particles
    for (const r of impactRings) {
      const a = r.life / r.maxLife;
      ctx.save();
      ctx.strokeStyle = 'rgba(229, 57, 53, ' + (a * 0.85).toFixed(2) + ')';
      ctx.lineWidth = 6 * a;
      ctx.beginPath();
      ctx.ellipse(r.x, worldToScreenY(r.y) - 2, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Stacked Tower (bottom up)
    for (let i = 0; i < tower.length; i++) {
      const blk = tower[i];
      const wx = getBlockWorldX(i);
      const sy = worldToScreenY(blk.y);
      if (sy > viewH + 140 || sy < -160) continue;
      if (blk.isBase) {
        drawBaseHouse(wx, sy, blk.w, blk.h);
      } else {
        const tilt = tower.length > 1 ? Math.sin(swayPhase) * (getCurrentSwayAmplitude() * 0.0012) * (i / tower.length) : 0;
        drawBuildingBlock(wx, sy, blk.w, blk.h, blk.palette, tilt);
      }
    }

    // Crane & Swinging Block (only when playing or home preview)
    if (gameState === STATE.PLAYING || gameState === STATE.HOME) {
      const hook = getCraneHookPos();
      const showHolding = gameState === STATE.HOME || (gameState === STATE.PLAYING && activeBlock === null);
      const pal = BLOCK_PALETTES[nextPaletteIdx % BLOCK_PALETTES.length];
      drawCrane(hook, showHolding, pal);
    }

    // Active Dropping / Tipping / Falling Block
    if (activeBlock) {
      const b = activeBlock;
      drawBuildingBlock(b.x, worldToScreenY(b.y), b.w, b.h, b.palette, b.angle);
    }

    // Bouncing Brick Debris
    for (const d of debris) {
      const sy = worldToScreenY(d.y);
      ctx.save();
      ctx.translate(d.x, sy);
      ctx.rotate(d.rot);
      ctx.fillStyle = d.color;
      ctx.strokeStyle = '#183153';
      ctx.lineWidth = 2;
      ctx.fillRect(-d.size / 2, -d.size * 0.35, d.size, d.size * 0.7);
      ctx.strokeRect(-d.size / 2, -d.size * 0.35, d.size, d.size * 0.7);
      ctx.restore();
    }

    // Particles
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, worldToScreenY(p.y), p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Confetti
    for (const c of confetti) {
      ctx.save();
      ctx.translate(c.x, worldToScreenY(c.y));
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    // Floating Texts
    for (const ft of floatingTexts) {
      const a = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '900 22px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#183153';
      ctx.strokeText(ft.text, ft.x, worldToScreenY(ft.y));
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, worldToScreenY(ft.y));
      ctx.restore();
    }

    ctx.restore();
  }

  function drawCelestial(th) {
    ctx.save();
    if (th.celestial === 'sun') {
      const g = ctx.createRadialGradient(340, 110, 10, 340, 110, 68);
      g.addColorStop(0, 'rgba(255,249,196,0.95)');
      g.addColorStop(0.5, 'rgba(255,224,130,0.45)');
      g.addColorStop(1, 'rgba(255,224,130,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(340, 110, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF59D';
      ctx.beginPath();
      ctx.arc(340, 110, 26, 0, Math.PI * 2);
      ctx.fill();
    } else if (th.celestial === 'sunset') {
      const g = ctx.createRadialGradient(210, 340, 18, 210, 340, 130);
      g.addColorStop(0, '#FFF176');
      g.addColorStop(0.35, 'rgba(255,167,38,0.85)');
      g.addColorStop(1, 'rgba(255,112,67,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(210, 340, 130, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#FFFDE7';
      ctx.beginPath();
      ctx.arc(335, 112, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = th.skyTop;
      ctx.beginPath();
      ctx.arc(344, 105, 21, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCloud(x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.arc(-20, 4, 16, 0, Math.PI * 2);
    ctx.arc(0, -6, 22, 0, Math.PI * 2);
    ctx.arc(22, 4, 17, 0, Math.PI * 2);
    ctx.rect(-22, 4, 46, 16);
    ctx.fill();
    ctx.restore();
  }

  function drawCityRow(row, color, baseY, winColor, alphaWin) {
    ctx.save();
    for (const b of row) {
      const topY = baseY - b.h;
      ctx.fillStyle = color;
      ctx.fillRect(b.x, topY, b.w, b.h + 260);
      if (b.hasSpire) {
        ctx.fillRect(b.x + b.w * 0.45, topY - 28, 4, 28);
        ctx.fillRect(b.x + b.w * 0.34, topY - 12, b.w * 0.32, 12);
      }
      // Subtle windows grid
      ctx.fillStyle = winColor;
      ctx.globalAlpha = alphaWin;
      const cols = Math.floor((b.w - 10) / 11);
      const rows = Math.floor((b.h - 14) / 14);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (((b.winSeed + r * 31 + c * 17) % 5) !== 0) {
            ctx.fillRect(b.x + 6 + c * 11, topY + 10 + r * 14, 6, 8);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawGroundScene(gy, th) {
    // Rolling hills behind ground
    ctx.fillStyle = th.hillBack;
    ctx.beginPath();
    ctx.arc(60, gy + 12, 120, Math.PI, 0);
    ctx.arc(360, gy + 20, 140, Math.PI, 0);
    ctx.lineTo(LOGICAL_W + 40, gy + 200);
    ctx.lineTo(-40, gy + 200);
    ctx.fill();

    // Front lush lawn
    ctx.fillStyle = th.hillFront;
    ctx.beginPath();
    ctx.arc(105, gy + 35, 110, Math.PI, 0);
    ctx.arc(315, gy + 35, 115, Math.PI, 0);
    ctx.fill();

    // Cute white picket fence on left & right of base house
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#183153';
    ctx.lineWidth = 1.5;
    for (const startX of [10, 294]) {
      ctx.fillRect(startX, gy - 16, 114, 4);
      ctx.fillRect(startX, gy - 8, 114, 4);
      for (let px = startX; px <= startX + 114; px += 14) {
        ctx.fillRect(px, gy - 24, 6, 26);
        ctx.strokeRect(px, gy - 24, 6, 26);
      }
    }
    ctx.restore();

    // Grass strip & paved road
    ctx.fillStyle = th.grassTop;
    ctx.fillRect(-20, gy - 4, LOGICAL_W + 40, 16);
    ctx.fillStyle = th.road;
    ctx.fillRect(-20, gy + 12, LOGICAL_W + 40, 240);
    ctx.fillStyle = '#CFD8DC';
    ctx.fillRect(-20, gy + 12, LOGICAL_W + 40, 6);
    // Dashed lane line
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let dx = 10; dx < LOGICAL_W; dx += 44) {
      ctx.fillRect(dx, gy + 38, 22, 4);
    }
  }

  function drawBaseHouse(cx, cy, w, h) {
    ctx.save();
    ctx.translate(cx, cy);
    const x0 = -w / 2;
    const y0 = -h / 2;

    // Stone foundation
    ctx.fillStyle = '#CFD8DC';
    ctx.strokeStyle = '#183153';
    ctx.lineWidth = 3;
    roundRect(ctx, x0 - 4, y0 + h - 10, w + 8, 12, 4);
    ctx.fill(); ctx.stroke();

    // Main blue house body
    ctx.fillStyle = '#42A5F5';
    roundRect(ctx, x0, y0 + 6, w, h - 12, 5);
    ctx.fill(); ctx.stroke();

    // Subtle right shade
    ctx.fillStyle = '#1E88E5';
    ctx.fillRect(x0 + w - 18, y0 + 8, 16, h - 16);

    // Top roof trim
    ctx.fillStyle = '#90CAF9';
    roundRect(ctx, x0 - 7, y0 - 2, w + 14, 12, 4);
    ctx.fill(); ctx.stroke();

    // Arched orange wooden door
    ctx.fillStyle = '#EF6C00';
    ctx.beginPath();
    ctx.moveTo(-16, y0 + h - 4);
    ctx.lineTo(-16, y0 + 30);
    ctx.arc(0, y0 + 30, 16, Math.PI, 0);
    ctx.lineTo(16, y0 + h - 4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Door frame highlight & gold knob
    ctx.strokeStyle = '#ECEFF1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-19, y0 + h - 4);
    ctx.lineTo(-19, y0 + 30);
    ctx.arc(0, y0 + 30, 19, Math.PI, 0);
    ctx.lineTo(19, y0 + h - 4);
    ctx.stroke();

    ctx.fillStyle = '#FFD54F';
    ctx.beginPath();
    ctx.arc(8, y0 + 44, 3, 0, Math.PI * 2);
    ctx.fill();

    // Side arched blue windows
    for (const wx of [-40, 40]) {
      drawArchedWindow(wx, y0 + 32, 22, 24, '#B3E5FC', '#0288D1', '#ECEFF1');
    }

    // Little stone steps
    ctx.fillStyle = '#B0BEC5';
    ctx.strokeStyle = '#183153';
    ctx.lineWidth = 2;
    roundRect(ctx, -20, y0 + h - 4, 40, 7, 2);
    ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  function drawBuildingBlock(cx, cy, w, h, pal, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    if (angle) ctx.rotate(angle);

    const x0 = -w / 2;
    const y0 = -h / 2;

    // Main block body
    ctx.fillStyle = pal.body;
    ctx.strokeStyle = '#183153';
    ctx.lineWidth = 3;
    roundRect(ctx, x0, y0 + 4, w, h - 4, 4);
    ctx.fill(); ctx.stroke();

    // Right edge depth shading
    ctx.fillStyle = pal.shade;
    ctx.fillRect(x0 + w - 14, y0 + 6, 12, h - 8);

    // Top roof trim ledge
    ctx.fillStyle = pal.trim;
    roundRect(ctx, x0 - 5, y0 - 2, w + 10, 10, 4);
    ctx.fill(); ctx.stroke();

    // Cute arched windows (2 across)
    drawArchedWindow(-24, y0 + 26, 24, 24, pal.winA, pal.winB, pal.sill);
    drawArchedWindow(24, y0 + 26, 24, 24, pal.winA, pal.winB, pal.sill);

    ctx.restore();
  }

  function drawArchedWindow(cx, cy, w, h, topCol, botCol, sillCol) {
    const x0 = cx - w / 2;
    const r = w / 2;
    const yTop = cy - h / 2 + r;
    const yBot = cy + h / 2;

    const g = ctx.createLinearGradient(cx, yTop - r, cx, yBot);
    g.addColorStop(0, topCol);
    g.addColorStop(1, botCol);

    ctx.save();
    ctx.fillStyle = g;
    ctx.strokeStyle = '#183153';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, yBot);
    ctx.lineTo(x0, yTop);
    ctx.arc(cx, yTop, r, Math.PI, 0);
    ctx.lineTo(x0 + w, yBot);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // White mullions + shine
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, yTop - r + 2);
    ctx.lineTo(cx, yBot - 1);
    ctx.moveTo(x0 + 2, cy + 2);
    ctx.lineTo(x0 + w - 2, cy + 2);
    ctx.stroke();

    // Window sill
    ctx.fillStyle = sillCol;
    ctx.strokeStyle = '#183153';
    ctx.lineWidth = 1.8;
    roundRect(ctx, x0 - 3, yBot - 2, w + 6, 5, 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawCrane(hook, showHolding, pal) {
    const ax = hook.anchorX;
    const ay = Math.min(-40, worldToScreenY(hook.anchorY));
    const hx = hook.x;
    const hy = worldToScreenY(hook.y);

    ctx.save();
    // Main cable
    ctx.strokeStyle = '#37474F';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(hx, hy - 14);
    ctx.stroke();

    // Pulley housing
    ctx.fillStyle = '#90A4AE';
    ctx.strokeStyle = '#183153';
    ctx.lineWidth = 2.6;
    roundRect(ctx, hx - 12, hy - 20, 24, 20, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#CFD8DC';
    ctx.beginPath();
    ctx.arc(hx, hy - 10, 5, 0, Math.PI * 2);
    ctx.fill();

    // Hook curve
    ctx.strokeStyle = '#183153';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(hx, hy + 5, 7, -Math.PI * 0.5, Math.PI * 0.9);
    ctx.stroke();
    ctx.strokeStyle = '#B0BEC5';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (showHolding) {
      // Diagonal suspension straps to block roof corners
      const bx = hx;
      const by = hy + BLOCK_H / 2 + 12;
      ctx.strokeStyle = '#5D4037';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 11);
      ctx.lineTo(bx - BLOCK_W * 0.36, by - BLOCK_H / 2);
      ctx.moveTo(hx, hy + 11);
      ctx.lineTo(bx + BLOCK_W * 0.36, by - BLOCK_H / 2);
      ctx.stroke();

      drawBuildingBlock(bx, by, BLOCK_W, BLOCK_H, pal, Math.cos(cranePhase) * 0.045);
    }
    ctx.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  // Event Listeners
  elPlayBtn.addEventListener('click', () => {
    SFX.click();
    startLevel(progress.unlocked);
  });

  elLevelsBtn.addEventListener('click', () => {
    SFX.click();
    showLevels();
  });

  elLevelsBack.addEventListener('click', () => {
    SFX.click();
    showHome();
  });

  elLevelsReset.addEventListener('click', () => {
    SFX.click();
    if (confirm('Reset all 50 levels progress and stars?')) {
      progress = { unlocked: 1, stars: {}, sound: SFX.enabled };
      saveProgress();
      renderLevelsGrid();
    }
  });

  elHudHome.addEventListener('click', (e) => {
    e.stopPropagation();
    SFX.click();
    showLevels();
  });

  elHomeSoundBtn.addEventListener('click', toggleSound);
  elHudSound.addEventListener('click', toggleSound);

  elDropBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerDrop();
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (gameState === STATE.PLAYING) {
      e.preventDefault();
      triggerDrop();
    }
  });

  // Manual-only Fail Screen Buttons (NO auto-restart timer!)
  elRestartLevelBtn.addEventListener('click', restartCurrentLevel);
  elFailLevelsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    SFX.click();
    showLevels();
  });

  // Victory Modal Buttons
  elNextLevelBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    SFX.click();
    const nextLvl = currentLevel >= MAX_LEVEL ? 1 : currentLevel + 1;
    startLevel(nextLvl);
  });

  elVictoryReplayBtn.addEventListener('click', restartCurrentLevel);
  elVictoryLevelsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    SFX.click();
    showLevels();
  });

  // Keyboard Support
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') {
      if (gameState === STATE.PLAYING) {
        e.preventDefault();
        triggerDrop();
      }
    } else if (e.code === 'KeyR') {
      if (gameState === STATE.FAILED || gameState === STATE.PLAYING) {
        e.preventDefault();
        restartCurrentLevel();
      }
    }
  });

  // Animated 0% -> 100% Loading Sequence
  function runLoader() {
    let pct = 0;
    const step = () => {
      pct = Math.min(100, pct + (pct < 70 ? 4 : pct < 94 ? 3 : 2));
      elLoadPercent.textContent = pct + '%';
      elLoadFill.style.width = pct + '%';
      if (pct < 100) {
        setTimeout(step, 38);
      } else {
        setTimeout(showHome, 240);
      }
    };
    step();
  }

  // Boot
  initScenery();
  syncSoundIcons();
  resizeCanvas();
  tower = [{
    baseX: LOGICAL_W / 2,
    y: GROUND_Y - BASE_H / 2,
    w: BASE_W,
    h: BASE_H,
    isBase: true,
    palette: null
  }];
  lastTime = performance.now();
  requestAnimationFrame(loop);
  runLoader();
})();
