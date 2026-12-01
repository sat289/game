(() => {
  'use strict';

  // ==================== PERSISTENT STATE ====================
  const STORAGE_KEY = 'stack3d_save_v1';
  const SKINS = [
    { id: 'pearl',   name: 'Pearl Lavender', color: 0xc084fc, emissive: 0x3b0764, trail: '#c084fc', cost: 0,   css: 'radial-gradient(circle at 30% 30%, #f5d0fe, #a855f7 60%, #581c87)' },
    { id: 'cyan',    name: 'Cyber Cyan',     color: 0x22d3ee, emissive: 0x083344, trail: '#22d3ee', cost: 100, css: 'radial-gradient(circle at 30% 30%, #cffafe, #06b6d4 60%, #164e63)' },
    { id: 'gold',    name: 'Solar Gold',     color: 0xfbbf24, emissive: 0x451a03, trail: '#fbbf24', cost: 200, css: 'radial-gradient(circle at 30% 30%, #fef3c7, #f59e0b 60%, #78350f)' },
    { id: 'ruby',    name: 'Ruby Flame',     color: 0xf43f5e, emissive: 0x4c0519, trail: '#f43f5e', cost: 300, css: 'radial-gradient(circle at 30% 30%, #ffe4e6, #e11d48 60%, #881337)' },
    { id: 'mint',    name: 'Emerald Mint',   color: 0x34d399, emissive: 0x022c22, trail: '#34d399', cost: 450, css: 'radial-gradient(circle at 30% 30%, #d1fae5, #10b981 60%, #064e3b)' },
    { id: 'galaxy',  name: 'Galaxy Nova',    color: 0x818cf8, emissive: 0x1e1b4b, trail: '#818cf8', cost: 600, css: 'radial-gradient(circle at 30% 30%, #e0e7ff, #6366f1 60%, #1e1b4b)' },
    { id: 'coral',   name: 'Sunset Coral',   color: 0xfb7185, emissive: 0x4c0519, trail: '#fb7185', cost: 800, css: 'radial-gradient(circle at 30% 30%, #ffe4e6, #fb7185 60%, #9f1239)' },
    { id: 'crown',   name: 'Royal Diamond',  color: 0xf8fafc, emissive: 0x38bdf8, trail: '#38bdf8', cost: 1000, css: 'radial-gradient(circle at 30% 30%, #ffffff, #bae6fd 55%, #0284c7)' }
  ];

  const TOTAL_LEVELS = 200;
  const SHAPES = ['star', 'circle', 'square', 'hexagon', 'flower', 'octagon'];
  const LEVEL_THEMES = [
    { world: 'PASTEL SKY',       bgTop: '#ffd5c2', bgBot: '#f6a6b8', pillar: 0xf46d8c, safe: [0x67e8f9, 0x7dd3fc, 0x93c5fd], hazard: 0x1f2430 },
    { world: 'AQUA BREEZE',      bgTop: '#fbc8b7', bgBot: '#f29eb3', pillar: 0xf06584, safe: [0x5eead4, 0x67e8f9, 0x38bdf8], hazard: 0x262121 },
    { world: 'NEON LIME',        bgTop: '#ff7aa8', bgBot: '#ffacc7', pillar: 0xf46888, safe: [0xa3e635, 0xbef264, 0xd9f99d], hazard: 0x232325 },
    { world: 'SUNSET CORAL',     bgTop: '#c4b5fd', bgBot: '#fbcfe8', pillar: 0xe879f9, safe: [0xfdba74, 0xfb923c, 0xfef08a], hazard: 0x1e1b2e },
    { world: 'FLOWER BLOOM',     bgTop: '#bae6fd', bgBot: '#e9d5ff', pillar: 0x818cf8, safe: [0xf472b6, 0xf9a8d4, 0xfb7185], hazard: 0x1f2030 },
    { world: 'CYBER MINT',       bgTop: '#a7f3d0', bgBot: '#93c5fd', pillar: 0x34d399, safe: [0x38bdf8, 0x818cf8, 0xc084fc], hazard: 0x181826 },
    { world: 'GOLDEN SAHARA',    bgTop: '#fde68a', bgBot: '#fca5a5', pillar: 0xf59e0b, safe: [0x38bdf8, 0x60a5fa, 0x34d399], hazard: 0x271d1a },
    { world: 'BERRY CANDY',      bgTop: '#f9a8d4', bgBot: '#c084fc', pillar: 0xec4899, safe: [0xfef08a, 0x86efac, 0x67e8f9], hazard: 0x1f172a },
    { world: 'AURORA TWILIGHT',  bgTop: '#67e8f9', bgBot: '#a5b4fc', pillar: 0x6366f1, safe: [0xfb7185, 0xfdba74, 0xfde047], hazard: 0x161624 },
    { world: 'CHAMPION CROWN',   bgTop: '#fed7aa', bgBot: '#f472b6', pillar: 0xe11d48, safe: [0x34d399, 0x38bdf8, 0xfacc15], hazard: 0x11131f }
  ];

  // Deterministic PRNG so every single level 1..200 has its own repeatable signature layout
  function seededRng(seed) {
    let s = (seed * 2654435761) >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getLevelConfig(lvl, daily) {
    const clamped = Math.max(1, Math.min(TOTAL_LEVELS, lvl));
    const isBoss = !daily && (clamped % 10 === 0);
    const worldIdx = daily ? 5 : Math.floor((clamped - 1) / 20) % LEVEL_THEMES.length;
    const theme = LEVEL_THEMES[worldIdx];
    const shape = daily ? 'octagon' : SHAPES[(clamped - 1) % SHAPES.length];
    const progress = (clamped - 1) / (TOTAL_LEVELS - 1); // 0..1 across 200 levels
    const curve = Math.pow(progress, 0.52); // Noticeable ramp right from early levels!
    // Custom per-level block counts: L1=32, L2=40, L3=50, L4=62, L5=75, then keeps increasing!
    const customEarlyBlocks = [32, 40, 50, 62, 75];
    const layersCount = daily
      ? 60
      : (clamped <= 5
          ? customEarlyBlocks[clamped - 1]
          : Math.min(180, 75 + Math.round((clamped - 5) * 2.2) + (isBoss ? 12 : 0)));
    const rotSpeed = daily ? 2.85 : (1.75 + Math.min(2.6, (clamped - 1) * 0.11 + curve * 1.45) + (isBoss ? 0.32 : 0));
    const flipInterval = (clamped >= 3 || daily) ? Math.max(1.4, 3.6 - curve * 2.1) : 999;
    const pulseAmp = (clamped >= 4 || isBoss || daily) ? (0.14 + curve * 0.36) : 0;
    const minHazards = clamped === 1 ? 1 : (clamped === 2 ? 2 : (clamped < 12 ? 2 : 3));
    const maxHazards = clamped === 1 ? 2 : (clamped <= 3 ? 3 : 4);
    const runLenMin = clamped <= 2 ? 3 : (clamped <= 5 ? 2 : 1);
    const runLenMax = clamped <= 2 ? 5 : (clamped <= 5 ? 4 : 3);
    const splitChance = clamped < 3 ? 0 : Math.min(0.5, 0.14 + curve * 0.36 + (isBoss ? 0.15 : 0));
    const twistStep = shape === 'square' ? 0.15 : (0.10 + (clamped % 5) * 0.02);
    return {
      level: clamped,
      isBoss,
      theme,
      shape,
      name: isBoss ? `BOSS LEVEL ${clamped}` : `LEVEL ${clamped}`,
      layersCount,
      rotSpeed,
      flipInterval,
      pulseAmp,
      minHazards,
      maxHazards,
      runLenMin,
      runLenMax,
      splitChance,
      twistStep
    };
  }

  let save = {
    level: 1,
    maxLevel: 1,
    diamonds: 50,
    bestScore: 0,
    unlockedSkins: ['pearl'],
    selectedSkin: 'pearl',
    skinProgress: 0,
    sound: true,
    shake: true,
    bestDailyTime: null
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        save = { ...save, ...parsed };
      }
    } catch (e) {}
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {}
  }
  loadSave();

  // ==================== WEB AUDIO SYNTHESIZER ====================
  let audioCtx = null;
  function ensureAudio() {
    if (!save.sound) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  const PENTATONIC = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.5];
  function playSmashNote(streak, isGold, isFever) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = PENTATONIC[Math.min(streak, PENTATONIC.length - 1)] * (isFever ? 1.25 : 1);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isFever ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.08);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    if (isGold) {
      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(1318.5, now + 0.03);
      o2.frequency.exponentialRampToValueAtTime(1760, now + 0.16);
      g2.gain.setValueAtTime(0.14, now + 0.03);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      o2.connect(g2);
      g2.connect(ctx.destination);
      o2.start(now + 0.03);
      o2.stop(now + 0.23);
    }
  }

  function playBounceSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function playFeverSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      gain.gain.setValueAtTime(0.08, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.24);
    });
  }

  function playCrashSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.28);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  function playClickSound(pitch = 560) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.38, now + 0.045);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  function playWinFanfare() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      gain.gain.setValueAtTime(0.16, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.35);
    });
  }

  // ==================== THREE.JS SCENE SETUP ====================
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 200);

  function getCameraDistance() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    // Pull camera cleanly back so tower has generous sky margin on both portrait & desktop
    return Math.min(27.5, Math.max(18.5, 14.8 / Math.max(aspect, 0.46)));
  }

  // Bright, glossy 3-point lighting matching the pastel video aesthetic
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffd1dc, 0.85);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.82);
  dirLight.position.set(8, 16, 11);
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0xffe4e6, 0.36);
  rimLight.position.set(-9, 6, -8);
  scene.add(rimLight);

  // Groups
  const towerGroup = new THREE.Group();
  scene.add(towerGroup);
  const fxGroup = new THREE.Group();
  scene.add(fxGroup);

  // Constants
  const LAYER_HEIGHT = 0.36;
  const LAYER_GAP = 0.44;
  const PILLAR_RADIUS = 1.12;
  const BALL_RADIUS = 0.45;
  const BALL_Z = 2.08;
  const NUM_SEGS = 6;
  const SEG_ARC = (Math.PI * 2) / NUM_SEGS;

  // Shared materials & geometry cache
  const geoCache = {};
  function getSegmentGeometry(shapeType, segIdx) {
    const key = shapeType + '_' + segIdx;
    if (geoCache[key]) return geoCache[key];

    const gapAngle = 0.04;
    const startA = segIdx * SEG_ARC + gapAngle * 0.5;
    const endA = (segIdx + 1) * SEG_ARC - gapAngle * 0.5;
    const innerR = PILLAR_RADIUS + 0.06;
    const shape = new THREE.Shape();

    const steps = 14;
    function outerPoint(angle) {
      if (shapeType === 'circle') {
        return { x: Math.cos(angle) * 3.1, y: Math.sin(angle) * 3.1 };
      }
      if (shapeType === 'star') {
        // 8-point star/gear contour like Level 1 in video
        const wave = Math.cos(angle * 8);
        const r = 2.95 + 0.46 * (wave > 0 ? Math.pow(wave, 0.7) : -Math.pow(-wave, 0.7));
        return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
      }
      if (shapeType === 'square') {
        const c = Math.cos(angle), s = Math.sin(angle);
        const maxC = Math.max(Math.abs(c), Math.abs(s));
        const r = 2.88 / maxC;
        return { x: c * r, y: s * r };
      }
      if (shapeType === 'hexagon') {
        const sector = Math.PI / 3;
        const local = ((angle % sector) + sector) % sector - sector / 2;
        const r = 2.92 / Math.cos(local);
        return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
      }
      if (shapeType === 'flower') {
        const r = 2.75 + 0.52 * Math.abs(Math.sin(angle * 3));
        return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
      }
      // octagon
      const sector = Math.PI / 4;
      const local = ((angle % sector) + sector) % sector - sector / 2;
      const r = 2.96 / Math.cos(local);
      return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
    }

    // Start at inner radius
    shape.moveTo(Math.cos(startA) * innerR, Math.sin(startA) * innerR);
    for (let i = 0; i <= steps; i++) {
      const a = startA + (endA - startA) * (i / steps);
      const p = outerPoint(a);
      shape.lineTo(p.x, p.y);
    }
    for (let i = steps; i >= 0; i--) {
      const a = startA + (endA - startA) * (i / steps);
      shape.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    }
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: LAYER_HEIGHT,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.045,
      bevelSegments: 2,
      curveSegments: 8
    });
    // Rotate so extrusion lies horizontally in XZ, with top surface at y = +LAYER_HEIGHT
    extrude.rotateX(-Math.PI / 2);
    geoCache[key] = extrude;
    return extrude;
  }

  // Ball mesh & Fever Aura & Lightning Trail
  const ballGroup = new THREE.Group();
  scene.add(ballGroup);

  const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 28, 28);
  const ballMat = new THREE.MeshPhongMaterial({
    color: 0xc084fc,
    emissive: 0x3b0764,
    emissiveIntensity: 0.25,
    specular: 0xffffff,
    shininess: 95
  });
  const ballMesh = new THREE.Mesh(ballGeo, ballMat);
  ballGroup.add(ballMesh);

  const auraGeo = new THREE.SphereGeometry(BALL_RADIUS * 1.48, 20, 20);
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xff2e63,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending
  });
  const auraMesh = new THREE.Mesh(auraGeo, auraMat);
  ballGroup.add(auraMesh);

  // Lightning ribbon trail (3D line segments behind ball during Fever!)
  const TRAIL_POINTS = 18;
  const trailPositions = new Float32Array(TRAIL_POINTS * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  const trailMat = new THREE.LineBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0 });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  scene.add(trailLine);

  // Particle geometry
  const sparkGeo = new THREE.OctahedronGeometry(0.14, 0);
  const splashGeo = new THREE.RingGeometry(0.18, 0.56, 20);
  splashGeo.rotateX(-Math.PI / 2);

  // ==================== GAME STATE ====================
  let gameState = 'HOME'; // HOME, INTRO, READY, PLAYING, WIN, GAMEOVER
  let introTimer = 0;
  let introCamOffsetY = 0;
  let isDailyMode = false;
  let isHolding = false;

  let layers = [];
  let totalLayers = 32;
  let currentLayerIndex = 0;
  let score = 0;
  let levelStartTime = 0;
  let elapsedSec = 0;
  let freeReviveUsed = false;

  let pillarMesh = null;
  let finishMesh = null;

  // Ball physics
  let ballY = 2.0;
  let ballVelY = 0;
  const GRAVITY = -36;
  const BOUNCE_VEL = 11.4;
  const SMASH_VEL = -23.0;
  let squashT = 0;

  // Combo & Fever
  let comboVal = 0;       // 0..1
  let feverActive = false;
  let feverTimer = 0;
  let smashStreak = 0;
  let towerRotSpeed = 1.65;
  let towerSpinDir = 1;
  let towerSpinFlipTimer = 0;

  // Camera
  let camY = 5.5;
  let shakeMag = 0;

  // Flying FX pools & zero-allocation helpers
  let flyingShards = [];
  let particles = [];
  let splashes = [];
  let trailHistory = [];
  let activeLevelCfg = null;
  let visibleWindowSize = 26;
  const _tmpWorldPt = new THREE.Vector3();
  const matPool = {
    safe: [],
    hazard: null,
    gold: null,
    pillar: null,
    sparks: [0xffd166, 0xff477e, 0x38bdf8, 0xffffff, 0x4ade80].map(c => new THREE.MeshBasicMaterial({ color: c }))
  };
  let activeLevelTab = 0;

  // Multiplier bar state
  let multAnimActive = false;
  let multPos = 0.5;
  let multDir = 1;
  let multClaimed = false;
  let pendingBaseGems = 50;

  // ==================== DOM REFS ====================
  const elScore = document.getElementById('score-display');
  const elDiamonds = document.getElementById('diamond-count');
  const elLvlCur = document.getElementById('lvl-cur');
  const elLvlNext = document.getElementById('lvl-next');
  const elProgFill = document.getElementById('progress-fill');
  const elTimerPill = document.getElementById('timer-pill');
  const elTimerVal = document.getElementById('timer-val');
  const elModePill = document.getElementById('mode-pill');
  const elTitleOverlay = document.getElementById('title-overlay');
  const elStartLvl = document.getElementById('start-level-label');
  const elComboWrap = document.getElementById('combo-ring-wrap');
  const elComboFg = document.getElementById('combo-fg');
  const elComboText = document.getElementById('combo-text');
  const elToast = document.getElementById('toast');

  const modalWin = document.getElementById('modal-win');
  const modalGO = document.getElementById('modal-gameover');
  const modalSkins = document.getElementById('modal-skins');
  const modalSettings = document.getElementById('modal-settings');
  const modalLevels = document.getElementById('modal-levels');
  const elHomeScreen = document.getElementById('home-screen');
  const elHomeLvlText = document.getElementById('home-lvl-text');
  const elHud = document.getElementById('hud');
  const elLevelIntro = document.getElementById('level-intro');
  const elIntroBadge = document.getElementById('intro-badge');
  const elIntroMeta = document.getElementById('intro-meta');

  function showToast(msg) {
    elToast.textContent = msg;
    elToast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => elToast.classList.remove('show'), 2200);
  }

  function applySkinVisuals() {
    const skin = SKINS.find(s => s.id === save.selectedSkin) || SKINS[0];
    ballMat.color.setHex(skin.color);
    ballMat.emissive.setHex(skin.emissive);
    trailMat.color.set(skin.trail);
  }

  function updateHudStatic() {
    elDiamonds.textContent = save.diamonds;
    document.getElementById('btn-sound').textContent = save.sound ? '🔊' : '🔇';
    document.getElementById('set-sound-btn').textContent = save.sound ? 'ON' : 'OFF';
    document.getElementById('set-sound-btn').classList.toggle('off', !save.sound);
    document.getElementById('set-shake-btn').textContent = save.shake ? 'ON' : 'OFF';
    document.getElementById('set-shake-btn').classList.toggle('off', !save.shake);
    document.getElementById('set-best-score').textContent = save.bestScore;
    document.getElementById('set-daily-best').textContent = save.bestDailyTime ? save.bestDailyTime.toFixed(2) + 's' : '--';
  }

  // ==================== BUILD TOWER LEVEL ====================
  function clearSceneObjects() {
    if (pillarMesh) { pillarMesh.geometry.dispose(); pillarMesh = null; }
    if (finishMesh) { finishMesh.geometry.dispose(); finishMesh = null; }
    while (towerGroup.children.length) towerGroup.remove(towerGroup.children[0]);
    while (fxGroup.children.length) fxGroup.remove(fxGroup.children[0]);
    flyingShards = [];
    particles = [];
    splashes = [];
    layers = [];
    trailHistory = [];
  }

  function updateLayerVisibility() {
    const end = Math.min(layers.length, currentLayerIndex + visibleWindowSize);
    for (let i = currentLayerIndex; i < layers.length; i++) {
      if (!layers[i].destroyed) {
        layers[i].group.visible = (i < end);
      }
    }
  }

  function buildLevel(lvlNum, daily = false, targetMode = 'INTRO') {
    clearSceneObjects();
    isDailyMode = daily;
    const cfg = getLevelConfig(lvlNum, daily);
    activeLevelCfg = cfg;
    const theme = cfg.theme;
    const rng = seededRng(daily ? 9999 : cfg.level);

    // Sky gradient
    document.documentElement.style.setProperty('--bg-top', theme.bgTop);
    document.documentElement.style.setProperty('--bg-bottom', theme.bgBot);

    totalLayers = cfg.layersCount;
    currentLayerIndex = 0;
    score = 0;
    elapsedSec = 0;
    comboVal = 0;
    feverActive = false;
    feverTimer = 0;
    smashStreak = 0;
    freeReviveUsed = false;
    isHolding = false;
    towerSpinDir = (cfg.level % 2 === 0 && !daily) ? -1 : 1;
    towerSpinFlipTimer = 0;
    towerRotSpeed = cfg.rotSpeed;

    // Central Pillar (reusing pooled material)
    const towerDepth = totalLayers * LAYER_GAP;
    const pillarGeo = new THREE.CylinderGeometry(PILLAR_RADIUS, PILLAR_RADIUS, towerDepth + 22, 28);
    if (!matPool.pillar) {
      matPool.pillar = new THREE.MeshPhongMaterial({ color: theme.pillar, shininess: 55, specular: 0xffe4e6 });
    } else {
      matPool.pillar.color.setHex(theme.pillar);
    }
    pillarMesh = new THREE.Mesh(pillarGeo, matPool.pillar);
    pillarMesh.position.y = -towerDepth / 2 + 4;
    towerGroup.add(pillarMesh);

    // Reuse pooled materials for zero-GC smooth level transitions across 200 levels
    while (matPool.safe.length < 3) {
      matPool.safe.push(new THREE.MeshPhongMaterial({ color: 0x67e8f9, shininess: 70, specular: 0xffffff }));
    }
    theme.safe.forEach((hex, idx) => matPool.safe[idx].color.setHex(hex));
    const safeMats = matPool.safe;

    if (!matPool.hazard) {
      matPool.hazard = new THREE.MeshPhongMaterial({ color: theme.hazard, shininess: 35, specular: 0x64748b });
    } else {
      matPool.hazard.color.setHex(theme.hazard);
    }
    const hazardMat = matPool.hazard;

    if (!matPool.gold) {
      matPool.gold = new THREE.MeshPhongMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.3, shininess: 110, specular: 0xffffff });
    }
    const goldMat = matPool.gold;

    // Build stack layers deterministically for all 200 levels
    let hazardStart = 0;
    let patternCount = 0;
    const twistStep = cfg.twistStep;

    for (let i = 0; i < totalLayers; i++) {
      const layerGroup = new THREE.Group();
      const yPos = -i * LAYER_GAP;
      layerGroup.position.y = yPos;
      layerGroup.rotation.y = i * twistStep;

      let numHazards = 0;
      let splitPattern = false;
      if (i >= 3) {
        if (patternCount <= 0) {
          hazardStart = Math.floor(rng() * NUM_SEGS);
          patternCount = cfg.runLenMin + Math.floor(rng() * (cfg.runLenMax - cfg.runLenMin + 1));
        }
        patternCount--;
        if (cfg.level === 1 && !daily) {
          numHazards = i < 10 ? 1 : (rng() < 0.45 ? 2 : 1);
        } else {
          const highRoll = rng();
          if (cfg.maxHazards >= 4 && highRoll < (cfg.isBoss ? 0.38 : 0.22)) {
            numHazards = 4; // Tight 2-wedge safe gap!
          } else if (cfg.maxHazards >= 3 && highRoll < (cfg.isBoss ? 0.68 : 0.52)) {
            numHazards = 3;
          } else {
            numHazards = cfg.minHazards;
          }
          splitPattern = (numHazards === 2 || numHazards === 3) && rng() < cfg.splitChance;
        }
      }

      const hazardSet = new Set();
      if (splitPattern) {
        // Place dark hazard blocks on opposite sides to demand crisp timing
        hazardSet.add(hazardStart % NUM_SEGS);
        hazardSet.add((hazardStart + 3) % NUM_SEGS);
        if (numHazards === 3) hazardSet.add((hazardStart + 1) % NUM_SEGS);
      } else {
        for (let h = 0; h < numHazards; h++) {
          hazardSet.add((hazardStart + h) % NUM_SEGS);
        }
      }

      const goldFreq = cfg.isBoss ? 7 : 10;
      const isGoldLayer = (i > 4 && i % goldFreq === 0);
      const safeMat = safeMats[Math.floor((i / 4)) % safeMats.length];

      const segRecords = [];
      for (let s = 0; s < NUM_SEGS; s++) {
        const isHazard = hazardSet.has(s);
        const isGold = !isHazard && isGoldLayer && s === ((hazardStart + 3) % NUM_SEGS);
        const mat = isHazard ? hazardMat : (isGold ? goldMat : safeMat);
        const geo = getSegmentGeometry(cfg.shape, s);
        const mesh = new THREE.Mesh(geo, mat);
        layerGroup.add(mesh);

        segRecords.push({
          segIdx: s,
          mesh,
          isHazard,
          isGold,
          midAngle: (s + 0.5) * SEG_ARC
        });
      }

      layerGroup.visible = (i < visibleWindowSize);
      towerGroup.add(layerGroup);
      layers.push({
        index: i,
        y: yPos,
        group: layerGroup,
        segments: segRecords,
        destroyed: false
      });
    }

    // Finish Pad at bottom
    const finishGeo = new THREE.CylinderGeometry(3.45, 3.65, 0.7, 36);
    const finishMat = new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 90, specular: 0xffffff });
    finishMesh = new THREE.Mesh(finishGeo, finishMat);
    finishMesh.position.y = -totalLayers * LAYER_GAP - 0.5;
    towerGroup.add(finishMesh);

    const ringFinishGeo = new THREE.RingGeometry(1.4, 3.25, 32);
    ringFinishGeo.rotateX(-Math.PI / 2);
    const ringFinishMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
    const ringFinish = new THREE.Mesh(ringFinishGeo, ringFinishMat);
    ringFinish.position.y = -totalLayers * LAYER_GAP - 0.13;
    towerGroup.add(ringFinish);

    // Reset Ball & Camera
    towerGroup.rotation.y = 0;
    ballY = LAYER_HEIGHT + BALL_RADIUS + 0.4;
    ballVelY = BOUNCE_VEL * 0.5;
    ballGroup.visible = true;
    ballGroup.position.set(0, ballY, BALL_Z);
    ballGroup.scale.set(1, 1, 1);
    auraMat.opacity = 0;
    trailMat.opacity = 0;

    const camZ = getCameraDistance();
    camY = ballY + 5.8;
    camera.position.set(0, camY, camZ);
    camera.lookAt(0, ballY - 2.6, 0);

    // Update UI & save current level to localStorage
    if (!daily) {
      save.level = cfg.level;
      persistSave();
    }
    elHomeLvlText.textContent = `LEVEL ${save.level}`;
    elScore.textContent = '0';
    elLvlCur.textContent = daily ? '⚡' : cfg.level;
    elLvlNext.textContent = daily ? '🏆' : (cfg.level < TOTAL_LEVELS ? (cfg.level + 1) : '👑');
    elProgFill.style.width = '0%';
    elTimerPill.classList.remove('visible');
    elTimerVal.textContent = '00.00';
    elModePill.textContent = daily ? '⚡ DAILY CHALLENGE' : '👑 BOSS LEVEL';
    elModePill.classList.toggle('visible', daily || cfg.isBoss);
    elStartLvl.textContent = daily ? `DAILY • ${totalLayers} BLOCKS` : `LEVEL ${cfg.level} • ${totalLayers} BLOCKS`;
    elComboWrap.classList.remove('active', 'fever');
    applySkinVisuals();
    updateHudStatic();

    if (targetMode === 'HOME') {
      gameState = 'HOME';
      elHomeScreen.classList.remove('hidden');
      elHud.classList.add('hud-hidden');
      elTitleOverlay.classList.add('hidden');
      elLevelIntro.classList.remove('show');
    } else {
      // Smooth animated transition into the level!
      gameState = 'INTRO';
      introTimer = 1.05;
      introCamOffsetY = 9.5;
      elHomeScreen.classList.add('hidden');
      elHud.classList.remove('hud-hidden');
      elTitleOverlay.classList.add('hidden');
      elIntroBadge.textContent = daily ? 'DAILY MODE' : `LEVEL ${cfg.level}`;
      elIntroMeta.textContent = `${totalLayers} BLOCKS${cfg.isBoss ? ' • BOSS' : ''}`;
      elLevelIntro.classList.add('show');
    }
  }

  // ==================== COLLISION & SMASH LOGIC ====================
  function getHitSegment(layer) {
    _tmpWorldPt.set(0, layer.y, BALL_Z);
    layer.group.updateWorldMatrix(true, false);
    const localPt = layer.group.worldToLocal(_tmpWorldPt);
    let angle = Math.atan2(-localPt.z, localPt.x);
    if (angle < 0) angle += Math.PI * 2;
    const segIdx = Math.floor(angle / SEG_ARC) % NUM_SEGS;
    return layer.segments[segIdx];
  }

  function spawnSplash(layer) {
    const skin = SKINS.find(s => s.id === save.selectedSkin) || SKINS[0];
    const mat = new THREE.MeshBasicMaterial({ color: skin.color, transparent: true, opacity: 0.72, depthWrite: false });
    const mesh = new THREE.Mesh(splashGeo, mat);
    _tmpWorldPt.set(0, layer.y + LAYER_HEIGHT + 0.06, BALL_Z);
    layer.group.updateWorldMatrix(true, false);
    const localPt = layer.group.worldToLocal(_tmpWorldPt);
    mesh.position.copy(localPt);
    layer.group.add(mesh);
    splashes.push({ mesh, parent: layer.group, life: 0.55 });
  }

  function shatterLayer(layer) {
    layer.destroyed = true;
    layer.group.updateWorldMatrix(true, false);
    const totalRotY = towerGroup.rotation.y + layer.group.rotation.y;

    layer.segments.forEach(seg => {
      const mesh = seg.mesh;
      layer.group.remove(mesh);

      // Compute world position/rotation for detached shard
      mesh.position.set(0, layer.y, 0);
      mesh.rotation.y = totalRotY;
      fxGroup.add(mesh);

      const worldAngle = seg.midAngle + totalRotY;
      const dirX = Math.cos(worldAngle);
      const dirZ = -Math.sin(worldAngle);
      const speed = 6.8 + Math.random() * 4.2;

      if (flyingShards.length > 42) {
        const oldShard = flyingShards.shift();
        fxGroup.remove(oldShard.mesh);
      }
      flyingShards.push({
        mesh,
        vx: dirX * speed,
        vy: 3.4 + Math.random() * 2.8,
        vz: dirZ * speed,
        rx: (Math.random() - 0.5) * 9,
        ry: (Math.random() - 0.5) * 7,
        rz: (Math.random() - 0.5) * 9,
        life: 0.78
      });
    });

    towerGroup.remove(layer.group);

    // Sparkle confetti particles (pooled materials + capped count for rock-solid 60 FPS)
    const spawnCount = particles.length > 40 ? 4 : 7;
    for (let k = 0; k < spawnCount; k++) {
      if (particles.length >= 64) {
        const oldP = particles.shift();
        fxGroup.remove(oldP.mesh);
      }
      const pMesh = new THREE.Mesh(sparkGeo, matPool.sparks[k % matPool.sparks.length]);
      pMesh.position.set((Math.random() - 0.5) * 1.4, layer.y + 0.3, BALL_Z + (Math.random() - 0.5) * 1.2);
      fxGroup.add(pMesh);
      particles.push({
        mesh: pMesh,
        vx: (Math.random() - 0.5) * 10,
        vy: 3 + Math.random() * 6,
        vz: (Math.random() - 0.5) * 10,
        life: 0.5 + Math.random() * 0.22
      });
    }
  }

  function shatterBall() {
    ballGroup.visible = false;
    const skin = SKINS.find(s => s.id === save.selectedSkin) || SKINS[0];
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(sparkGeo, new THREE.MeshPhongMaterial({ color: skin.color, shininess: 90 }));
      m.position.set(0, ballY, BALL_Z);
      m.scale.setScalar(1.3);
      fxGroup.add(m);
      particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 12,
        vy: 2 + Math.random() * 8,
        vz: (Math.random() - 0.5) * 12,
        life: 0.85
      });
    }
  }

  function animateNumber(el, target, duration = 520) {
    const start = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function triggerGameOver() {
    gameState = 'GAMEOVER';
    isHolding = false;
    playCrashSound();
    shatterBall();
    if (save.shake) shakeMag = 0.55;

    const isNewBest = score > save.bestScore;
    if (isNewBest) {
      save.bestScore = score;
      persistSave();
    }

    const pct = Math.min(99, Math.round((currentLayerIndex / Math.max(1, totalLayers)) * 100));
    document.getElementById('go-lvl-name').textContent = isDailyMode ? 'DAILY CHALLENGE' : `LEVEL ${save.level}`;
    document.getElementById('go-pct-text').textContent = `${pct}% REACHED`;
    document.getElementById('go-sub').textContent = pct >= 75 ? 'So close to the finish!' : 'Avoid the dark blocks!';
    document.getElementById('go-new-best').classList.toggle('show', isNewBest);
    document.getElementById('go-score').textContent = '0';
    document.getElementById('go-best').textContent = save.bestScore;
    document.getElementById('go-prog-fill').style.width = '0%';

    const btnFree = document.getElementById('btn-free-revive');
    const btnGem = document.getElementById('btn-gem-revive');
    if (!freeReviveUsed) {
      btnFree.style.display = 'block';
      btnGem.style.display = 'none';
    } else {
      btnFree.style.display = 'none';
      btnGem.style.display = 'block';
      btnGem.disabled = save.diamonds < 25;
      btnGem.textContent = save.diamonds >= 25 ? '💎 CONTINUE • 25 GEMS' : '💎 NEED 25 GEMS';
    }

    setTimeout(() => {
      modalGO.classList.add('open');
      animateNumber(document.getElementById('go-score'), score, 540);
      setTimeout(() => {
        document.getElementById('go-prog-fill').style.width = pct + '%';
      }, 140);
    }, 340);
  }

  function revivePlayer() {
    modalGO.classList.remove('open');
    // Safely clear current hazard layer so player resumes cleanly
    if (currentLayerIndex < layers.length && !layers[currentLayerIndex].destroyed) {
      shatterLayer(layers[currentLayerIndex]);
      currentLayerIndex++;
    }
    const nextY = currentLayerIndex < layers.length ? layers[currentLayerIndex].y : -totalLayers * LAYER_GAP;
    ballY = nextY + LAYER_HEIGHT + BALL_RADIUS + 1.2;
    ballVelY = BOUNCE_VEL * 0.4;
    ballGroup.visible = true;
    comboVal = 0;
    feverActive = false;
    gameState = 'PLAYING';
    showToast('⚡ Revived! Keep smashing!');
  }

  function triggerLevelWin() {
    gameState = 'WIN';
    isHolding = false;
    playWinFanfare();

    if (score > save.bestScore) save.bestScore = score;

    const isBossWin = activeLevelCfg && activeLevelCfg.isBoss;
    pendingBaseGems = isDailyMode ? 100 : ((50 + Math.min(save.level * 2, 100)) * (isBossWin ? 2 : 1));
    if (!isDailyMode && save.level >= (save.maxLevel || 1) && save.level < TOTAL_LEVELS) {
      save.maxLevel = save.level + 1;
    }
    if (isDailyMode) {
      if (!save.bestDailyTime || elapsedSec < save.bestDailyTime) {
        save.bestDailyTime = elapsedSec;
      }
      document.getElementById('daily-dot').style.display = 'none';
    }

    // Free skin progress (+25% per level — )
    save.skinProgress += 25;
    let unlockedNew = null;
    if (save.skinProgress >= 100) {
      save.skinProgress = 0;
      const locked = SKINS.find(s => !save.unlockedSkins.includes(s.id));
      if (locked) {
        save.unlockedSkins.push(locked.id);
        unlockedNew = locked.name;
      }
    }
    persistSave();

    document.getElementById('win-title').innerHTML = isDailyMode ? 'DAILY<br>COMPLETE!' : `Level ${save.level}<br>COMPLETE!`;
    document.getElementById('win-sub').textContent = unlockedNew ? `🎉 Unlocked New Skin: ${unlockedNew}!` : 'Awesome Run!';
    document.getElementById('win-score').textContent = score;
    document.getElementById('win-time').textContent = elapsedSec.toFixed(2) + 's';
    document.getElementById('win-base-gems').textContent = '+' + pendingBaseGems;

    const pct = unlockedNew ? 100 : save.skinProgress;
    document.getElementById('skin-pct-text').textContent = pct + '%';
    document.getElementById('skin-meter-fill').style.width = pct + '%';

    // Start free skill multiplier bar
    multClaimed = false;
    multAnimActive = true;
    multPos = 0.1;
    multDir = 1;
    const btnClaim = document.getElementById('btn-claim-mult');
    btnClaim.disabled = false;
    btnClaim.innerHTML = `STOP & CLAIM 💎 <span id="mult-preview">${pendingBaseGems * 2}</span>`;
    document.getElementById('btn-next-level').textContent = isDailyMode ? 'Play Classic Level →' : (save.level < TOTAL_LEVELS ? `Continue to Level ${save.level + 1} →` : '🏆 Champion! Replay Level 200');

    setTimeout(() => modalWin.classList.add('open'), 320);
  }

  function getMultiplierAt(pos) {
    // 7 segments: 2x, 3x, 4x, 5x, 4x, 3x, 2x
    const idx = Math.min(6, Math.max(0, Math.floor(pos * 7)));
    return [2, 3, 4, 5, 4, 3, 2][idx];
  }

  // ==================== INPUT HANDLING ====================
  function startHold(e) {
    if (modalWin.classList.contains('open') || modalGO.classList.contains('open') ||
        modalSkins.classList.contains('open') || modalSettings.classList.contains('open') ||
        modalLevels.classList.contains('open')) {
      return;
    }
    if (e && e.target && e.target.closest('button')) return;

    if (gameState === 'HOME' || gameState === 'INTRO') return;
    ensureAudio();
    if (gameState === 'READY') {
      gameState = 'PLAYING';
      levelStartTime = performance.now();
      elTitleOverlay.classList.add('hidden');
      elTimerPill.classList.add('visible');
    }
    if (gameState === 'PLAYING') {
      isHolding = true;
    }
  }

  function endHold() {
    isHolding = false;
    smashStreak = 0;
  }

  canvas.addEventListener('pointerdown', startHold);
  window.addEventListener('pointerup', endHold);
  window.addEventListener('pointercancel', endHold);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      startHold(null);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      endHold();
    }
  });

  // ==================== BUTTON HANDLERS ====================
  document.getElementById('btn-sound').addEventListener('click', () => {
    save.sound = !save.sound;
    persistSave();
    updateHudStatic();
    showToast(save.sound ? '🔊 Sound On' : '🔇 Sound Muted');
  });

  document.getElementById('btn-settings').addEventListener('click', () => {
    updateHudStatic();
    modalSettings.classList.add('open');
  });

  document.getElementById('btn-close-settings').addEventListener('click', () => {
    modalSettings.classList.remove('open');
  });

  document.getElementById('set-sound-btn').addEventListener('click', () => {
    save.sound = !save.sound;
    persistSave();
    updateHudStatic();
  });

  document.getElementById('set-shake-btn').addEventListener('click', () => {
    save.shake = !save.shake;
    persistSave();
    updateHudStatic();
  });

  document.getElementById('btn-reset-level').addEventListener('click', () => {
    modalSettings.classList.remove('open');
    buildLevel(save.level, isDailyMode);
  });

  document.getElementById('btn-home-play').addEventListener('click', () => {
    ensureAudio();
    buildLevel(save.level || 1, false, 'INTRO');
  });

  document.getElementById('btn-home-levels').addEventListener('click', () => {
    const tab = Math.min(3, Math.floor(((save.level || 1) - 1) / 50));
    renderLevelsModal(tab);
    modalLevels.classList.add('open');
  });

  document.getElementById('btn-home-settings').addEventListener('click', () => {
    updateHudStatic();
    modalSettings.classList.add('open');
  });

  document.getElementById('btn-home').addEventListener('click', () => {
    buildLevel(save.level || 1, false, 'HOME');
  });

  document.getElementById('btn-go-home').addEventListener('click', () => {
    modalGO.classList.remove('open');
    buildLevel(save.level || 1, false, 'HOME');
  });

  document.getElementById('btn-daily').addEventListener('click', () => {
    ensureAudio();
    buildLevel(save.level, true, 'INTRO');
  });

  function renderSkinsModal() {
    const grid = document.getElementById('skins-grid');
    grid.innerHTML = '';
    SKINS.forEach(skin => {
      const unlocked = save.unlockedSkins.includes(skin.id);
      const equipped = save.selectedSkin === skin.id;
      const div = document.createElement('div');
      div.className = 'skin-item' + (equipped ? ' equipped' : '');
      div.innerHTML = `
        <div class="skin-orb" style="background:${skin.css}"></div>
        <div class="skin-name">${skin.name}</div>
        <div class="skin-status">${equipped ? 'EQUIPPED' : (unlocked ? 'TAP TO EQUIP' : '💎 ' + skin.cost)}</div>
      `;
      div.addEventListener('click', () => {
        if (unlocked) {
          save.selectedSkin = skin.id;
          persistSave();
          applySkinVisuals();
          renderSkinsModal();
          showToast(`Equipped ${skin.name}!`);
        } else if (save.diamonds >= skin.cost) {
          save.diamonds -= skin.cost;
          save.unlockedSkins.push(skin.id);
          save.selectedSkin = skin.id;
          persistSave();
          applySkinVisuals();
          updateHudStatic();
          renderSkinsModal();
          showToast(`🎉 Unlocked ${skin.name}!`);
        } else {
          showToast(`Need ${skin.cost - save.diamonds} more 💎`);
        }
      });
      grid.appendChild(div);
    });
  }

  document.getElementById('btn-skins').addEventListener('click', () => {
    renderSkinsModal();
    modalSkins.classList.add('open');
  });
  document.getElementById('btn-diamonds').addEventListener('click', () => {
    renderSkinsModal();
    modalSkins.classList.add('open');
  });
  document.getElementById('btn-close-skins').addEventListener('click', () => {
    modalSkins.classList.remove('open');
  });

  // 200-Level Selector Modal
  function renderLevelsModal(tabIdx) {
    activeLevelTab = tabIdx;
    const maxUnl = Math.max(save.maxLevel || 1, save.level || 1);
    document.getElementById('levels-sub').textContent = `Unlocked: ${maxUnl} / ${TOTAL_LEVELS} • Boss Every 10 Levels`;
    document.querySelectorAll('#level-tabs .level-tab').forEach((btn, i) => {
      btn.classList.toggle('active', i === tabIdx);
    });
    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';
    const start = tabIdx * 50 + 1;
    const end = start + 49;
    for (let lv = start; lv <= end; lv++) {
      const unlocked = lv <= maxUnl;
      const isBoss = (lv % 10 === 0);
      const isCur = (!isDailyMode && lv === save.level);
      const btn = document.createElement('button');
      btn.className = 'lvl-tile' + (isBoss ? ' boss' : '') + (isCur ? ' current' : '') + (!unlocked ? ' locked' : '');
      btn.innerHTML = `${lv}<span>${isBoss ? '👑 BOSS' : (unlocked ? 'PLAY' : '🔒')}</span>`;
      btn.addEventListener('click', () => {
        if (!unlocked) {
          showToast(`Clear Level ${maxUnl} to unlock!`);
          return;
        }
        save.level = lv;
        persistSave();
        modalLevels.classList.remove('open');
        buildLevel(lv, false);
        showToast(`🎮 Level ${lv} Loaded!`);
      });
      grid.appendChild(btn);
    }
  }

  document.getElementById('btn-levels').addEventListener('click', () => {
    const tab = Math.min(3, Math.floor((save.level - 1) / 50));
    renderLevelsModal(tab);
    modalLevels.classList.add('open');
  });
  document.getElementById('btn-open-levels-from-set').addEventListener('click', () => {
    modalSettings.classList.remove('open');
    const tab = Math.min(3, Math.floor((save.level - 1) / 50));
    renderLevelsModal(tab);
    modalLevels.classList.add('open');
  });
  document.getElementById('btn-close-levels').addEventListener('click', () => {
    modalLevels.classList.remove('open');
  });
  document.querySelectorAll('#level-tabs .level-tab').forEach(btn => {
    btn.addEventListener('click', () => renderLevelsModal(Number(btn.dataset.range)));
  });

  // Win modal buttons
  document.getElementById('btn-claim-mult').addEventListener('click', () => {
    if (multClaimed) return;
    multClaimed = true;
    multAnimActive = false;
    const mult = getMultiplierAt(multPos);
    const earned = pendingBaseGems * mult;
    save.diamonds += earned;
    persistSave();
    updateHudStatic();
    const btn = document.getElementById('btn-claim-mult');
    btn.disabled = true;
    btn.textContent = `🎉 CLAIMED ${mult}x (+${earned} 💎)!`;
    playWinFanfare();
    showToast(`🔥 ${mult}x Skill Bonus! +${earned} 💎`);
  });

  document.getElementById('btn-next-level').addEventListener('click', () => {
    if (!multClaimed) {
      save.diamonds += pendingBaseGems;
      persistSave();
    }
    multAnimActive = false;
    modalWin.classList.remove('open');
    if (!isDailyMode) {
      save.level = Math.min(TOTAL_LEVELS, save.level + 1);
      save.maxLevel = Math.max(save.maxLevel || 1, save.level);
      persistSave();
    }
    buildLevel(save.level, false);
  });

  // Game Over modal buttons
  document.getElementById('btn-free-revive').addEventListener('click', () => {
    freeReviveUsed = true;
    revivePlayer();
  });

  document.getElementById('btn-gem-revive').addEventListener('click', () => {
    if (save.diamonds >= 25) {
      save.diamonds -= 25;
      persistSave();
      updateHudStatic();
      revivePlayer();
    }
  });

  document.getElementById('btn-retry').addEventListener('click', () => {
    modalGO.classList.remove('open');
    buildLevel(save.level, isDailyMode);
  });

  // ==================== MAIN ANIMATION LOOP ====================
  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    // Smooth Home showcase: tower stays completely steady while ONLY the ball bounces!
    if (gameState === 'HOME') {
      towerGroup.rotation.y += 0.72 * dt;
      ballVelY += GRAVITY * dt;
      ballY += ballVelY * dt;
      const topSurface = LAYER_HEIGHT + BALL_RADIUS;
      if (ballY <= topSurface) {
        ballY = topSurface;
        ballVelY = BOUNCE_VEL * 0.92;
        squashT = 1.0;
      }
      if (squashT > 0) {
        squashT = Math.max(0, squashT - dt * 6.5);
        const sY = 1 - 0.26 * Math.sin(squashT * Math.PI);
        const sXZ = 1 + 0.22 * Math.sin(squashT * Math.PI);
        ballGroup.scale.set(sXZ, sY, sXZ);
      } else {
        ballGroup.scale.set(1, 1, 1);
      }
      ballGroup.position.set(0, ballY, BALL_Z);
      const camZ = getCameraDistance();
      const fixedHomeY = topSurface + 5.8;
      camera.position.set(0, fixedHomeY, camZ + 1.2);
      camera.lookAt(0, topSurface - 2.6, 0);
    }

    // Cinematic Level Intro swoop animation
    if (gameState === 'INTRO') {
      towerGroup.rotation.y += 1.4 * dt;
      introTimer -= dt;
      introCamOffsetY *= Math.pow(0.015, dt);
      const camZ = getCameraDistance();
      const targetY = ballY + 5.8;
      camY = targetY + introCamOffsetY;
      camera.position.set(0, camY, camZ + introCamOffsetY * 0.45);
      camera.lookAt(0, targetY - 2.6, 0);
      if (introTimer <= 0) {
        elLevelIntro.classList.remove('show');
        elTitleOverlay.classList.remove('hidden');
        gameState = 'READY';
      }
    }

    // Rotate tower smoothly with level-specific speed & reversal rhythm
    if (gameState === 'READY' || gameState === 'PLAYING') {
      const flipLimit = activeLevelCfg ? activeLevelCfg.flipInterval : 4.2;
      if (flipLimit < 100) {
        towerSpinFlipTimer += dt;
        if (towerSpinFlipTimer > flipLimit) {
          towerSpinFlipTimer = 0;
          towerSpinDir *= -1;
        }
      }
      const pulse = (activeLevelCfg && activeLevelCfg.pulseAmp > 0)
        ? (1 + activeLevelCfg.pulseAmp * Math.sin(now * 0.0022))
        : 1;
      towerGroup.rotation.y += towerRotSpeed * pulse * towerSpinDir * dt;
    }

    // Multiplier bar oscillation
    if (multAnimActive) {
      multPos += multDir * dt * 1.45;
      if (multPos >= 0.98) { multPos = 0.98; multDir = -1; }
      if (multPos <= 0.02) { multPos = 0.02; multDir = 1; }
      document.getElementById('mult-pointer').style.left = (multPos * 100) + '%';
      const mp = document.getElementById('mult-preview');
      if (mp) mp.textContent = pendingBaseGems * getMultiplierAt(multPos);
    }

    // Playing / Ready Ball Physics
    if (gameState === 'READY' || gameState === 'PLAYING') {
      if (gameState === 'PLAYING') {
        elapsedSec = (now - levelStartTime) / 1000;
        elTimerVal.textContent = elapsedSec.toFixed(2).padStart(5, '0');
      }

      // Fever timer
      if (feverActive) {
        feverTimer -= dt;
        comboVal = Math.max(0, feverTimer / 1.35);
        auraMat.opacity = 0.35 + 0.2 * Math.sin(now * 0.025);
        auraMesh.scale.setScalar(1.0 + 0.14 * Math.sin(now * 0.03));
        trailMat.opacity = 0.95;
        trailMat.color.setHSL(((now * 0.002) % 1), 1, 0.58);
        if (feverTimer <= 0) {
          feverActive = false;
          comboVal = 0;
          auraMat.opacity = 0;
          trailMat.opacity = 0;
        }
      } else if (!isHolding) {
        comboVal = Math.max(0, comboVal - dt * 0.58);
      }

      // Combo SVG ring update
      const showCombo = comboVal > 0.05 || feverActive;
      elComboWrap.classList.toggle('active', showCombo && gameState === 'PLAYING');
      elComboWrap.classList.toggle('fever', feverActive);
      elComboFg.style.strokeDashoffset = (188.5 * (1 - Math.min(1, comboVal))).toFixed(1);
      elComboText.textContent = feverActive ? '⚡ HYPER FEVER!' : 'Combo Bar';

      // Determine surface height
      const topLayer = currentLayerIndex < layers.length ? layers[currentLayerIndex] : null;
      const surfaceY = topLayer
        ? (topLayer.y + LAYER_HEIGHT + BALL_RADIUS)
        : (-totalLayers * LAYER_GAP - 0.15 + BALL_RADIUS);

      if (isHolding && gameState === 'PLAYING') {
        ballVelY = SMASH_VEL;
        ballY += ballVelY * dt;

        // Smash through as many layers as crossed this frame
        while (currentLayerIndex < layers.length) {
          const lay = layers[currentLayerIndex];
          const layTop = lay.y + LAYER_HEIGHT + BALL_RADIUS;
          if (ballY <= layTop) {
            const hitSeg = getHitSegment(lay);
            if (hitSeg.isHazard && !feverActive) {
              ballY = layTop;
              triggerGameOver();
              break;
            } else {
              // Smash layer!
              shatterLayer(lay);
              currentLayerIndex++;
              updateLayerVisibility();
              smashStreak++;
              const pts = feverActive ? 2 : 1;
              score += pts;
              elScore.textContent = score;
              elScore.classList.add('pop');
              setTimeout(() => elScore.classList.remove('pop'), 90);

              if (hitSeg.isGold) {
                save.diamonds += 5;
                elDiamonds.textContent = save.diamonds;
                comboVal = Math.min(1, comboVal + 0.18);
                showToast('✨ GOLDEN SLICE +5 💎');
              } else if (!feverActive) {
                const chargeStep = Math.max(0.072, 0.098 - (save.level * 0.0002));
                comboVal = Math.min(1, comboVal + chargeStep);
              }

              if (!feverActive && comboVal >= 1) {
                feverActive = true;
                feverTimer = 1.35;
                playFeverSound();
              } else {
                playSmashNote(smashStreak, hitSeg.isGold, feverActive);
              }

              if (save.shake) shakeMag = Math.max(shakeMag, feverActive ? 0.16 : 0.08);
              elProgFill.style.width = ((currentLayerIndex / totalLayers) * 100).toFixed(1) + '%';
            }
          } else {
            break;
          }
        }

        // Check finish pad reached
        if (gameState === 'PLAYING' && currentLayerIndex >= layers.length) {
          const finishTop = -totalLayers * LAYER_GAP - 0.15 + BALL_RADIUS;
          if (ballY <= finishTop) {
            ballY = finishTop;
            triggerLevelWin();
          }
        }
      } else {
        // Normal bounce
        ballVelY += GRAVITY * dt;
        ballY += ballVelY * dt;
        if (ballY <= surfaceY) {
          ballY = surfaceY;
          ballVelY = BOUNCE_VEL;
          squashT = 1.0;
          if (topLayer && gameState === 'PLAYING') {
            playBounceSound();
            spawnSplash(topLayer);
          } else if (!topLayer && gameState === 'PLAYING') {
            triggerLevelWin();
          }
        }
      }

      // Squash & stretch animation
      if (squashT > 0) {
        squashT = Math.max(0, squashT - dt * 6.5);
        const sY = 1 - 0.3 * Math.sin(squashT * Math.PI);
        const sXZ = 1 + 0.24 * Math.sin(squashT * Math.PI);
        ballGroup.scale.set(sXZ, sY, sXZ);
      } else if (isHolding) {
        ballGroup.scale.set(0.88, 1.22, 0.88);
      } else {
        ballGroup.scale.set(1, 1, 1);
      }

      ballGroup.position.set(0, ballY, BALL_Z);

      // Update lightning trail points
      trailHistory.unshift({ x: (feverActive ? (Math.random() - 0.5) * 0.55 : 0), y: ballY + 0.25, z: BALL_Z });
      if (trailHistory.length > TRAIL_POINTS) trailHistory.pop();
      for (let i = 0; i < TRAIL_POINTS; i++) {
        const pt = trailHistory[Math.min(i, trailHistory.length - 1)] || { x: 0, y: ballY, z: BALL_Z };
        trailPositions[i * 3] = pt.x + (feverActive && i > 0 ? Math.sin(now * 0.04 + i) * 0.28 : 0);
        trailPositions[i * 3 + 1] = pt.y + i * 0.24;
        trailPositions[i * 3 + 2] = pt.z - i * 0.03;
      }
      trailGeo.attributes.position.needsUpdate = true;

      // Smooth camera follow (pulled back for full background visibility)
      const targetCamY = Math.min(camY, ballY + 5.8);
      camY += (targetCamY - camY) * Math.min(1, dt * 10);
      const sx = shakeMag > 0.005 ? (Math.random() - 0.5) * shakeMag : 0;
      const sy = shakeMag > 0.005 ? (Math.random() - 0.5) * shakeMag : 0;
      shakeMag *= Math.pow(0.05, dt);

      const camZ = getCameraDistance();
      camera.position.set(sx, camY + sy, camZ);
      camera.lookAt(0, camY - 8.2, 0);
    }

    // Update flying shattered 3D stack shards
    for (let i = flyingShards.length - 1; i >= 0; i--) {
      const s = flyingShards[i];
      s.life -= dt;
      s.vy -= 26 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.rotation.x += s.rx * dt;
      s.mesh.rotation.y += s.ry * dt;
      s.mesh.rotation.z += s.rz * dt;
      if (s.life < 0.25) {
        const sc = Math.max(0.01, s.life / 0.25);
        s.mesh.scale.setScalar(sc);
      }
      if (s.life <= 0) {
        fxGroup.remove(s.mesh);
        flyingShards.splice(i, 1);
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.vy -= 20 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 8 * dt;
      p.mesh.rotation.y += 8 * dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life * 1.4));
      if (p.life <= 0) {
        fxGroup.remove(p.mesh);
        particles.splice(i, 1);
      }
    }

    // Update paint splashes
    for (let i = splashes.length - 1; i >= 0; i--) {
      const sp = splashes[i];
      sp.life -= dt;
      sp.mesh.material.opacity = Math.max(0, sp.life * 1.2);
      if (sp.life <= 0) {
        sp.parent.remove(sp.mesh);
        sp.mesh.material.dispose();
        splashes.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
  }

  // Responsive resize
  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.position.z = getCameraDistance();
  }
  window.addEventListener('resize', handleResize);

  // Global crisp click sound for all UI buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button, .skin-item, .level-progress-wrap');
    if (btn && !btn.disabled) {
      playClickSound(btn.classList.contains('btn-play-main') ? 680 : 540);
    }
  }, true);

  // Boot on load
  window.addEventListener('load', () => {
    handleResize();
    buildLevel(save.level || 1, false, 'HOME');
    requestAnimationFrame(animate);
  });
})();