(() => {
  'use strict';

  /* =========================================================================
     1. LEVEL CONFIGURATION (10 Progressive Levels)
     ========================================================================= */
  const LEVELS = [
    { id: 1,  target: 200,  time: 55, mines: 2,  mineSpeed: 0,   props: 42, worldScale: 1.00, label: 'Sunny Cove' },
    { id: 2,  target: 400,  time: 60, mines: 3,  mineSpeed: 18,  props: 52, worldScale: 1.08, label: 'Coral Bay' },
    { id: 3,  target: 500,  time: 65, mines: 4,  mineSpeed: 26,  props: 58, worldScale: 1.14, label: 'Palm Lagoon' },
    { id: 4,  target: 750,  time: 70, mines: 5,  mineSpeed: 34,  props: 66, worldScale: 1.22, label: 'Tiki Shore' },
    { id: 5,  target: 1000, time: 75, mines: 6,  mineSpeed: 42,  props: 74, worldScale: 1.30, label: 'Surf Reef' },
    { id: 6,  target: 1250, time: 80, mines: 7,  mineSpeed: 50,  props: 82, worldScale: 1.36, label: 'Golden Atoll' },
    { id: 7,  target: 1500, time: 82, mines: 8,  mineSpeed: 58,  props: 90, worldScale: 1.42, label: 'Coconut Cay' },
    { id: 8,  target: 1800, time: 85, mines: 9,  mineSpeed: 66,  props: 98, worldScale: 1.48, label: 'Pelican Point' },
    { id: 9,  target: 2100, time: 88, mines: 10, mineSpeed: 74,  props: 106, worldScale: 1.54, label: 'Volcano Sands' },
    { id: 10, target: 2400, time: 92, mines: 12, mineSpeed: 84,  props: 116, worldScale: 1.60, label: 'Grand Island' }
  ];

  // Size progression thresholds (XP eaten -> Hole Level 1..5)
  const SIZE_TIERS = [
    { lv: 1, xpNeeded: 0,    radius: 30, speed: 240 },
    { lv: 2, xpNeeded: 45,   radius: 42, speed: 252 },
    { lv: 3, xpNeeded: 130,  radius: 56, speed: 264 },
    { lv: 4, xpNeeded: 280,  radius: 72, speed: 276 },
    { lv: 5, xpNeeded: 500,  radius: 90, speed: 288 }
  ];

  // Tropical Props Catalog
  const PROP_TYPES = [
    { type: 'shell',      tier: 1, radius: 11, points: 10, xp: 8,   color: '#ffd6e0', accent: '#ff8fab' },
    { type: 'starfish',   tier: 1, radius: 13, points: 12, xp: 10,  color: '#ff6b6b', accent: '#ffd166' },
    { type: 'ball',       tier: 1, radius: 15, points: 16, xp: 12,  color: '#ffbe0b', accent: '#3a86ff' },
    { type: 'crab',       tier: 1, radius: 14, points: 18, xp: 13,  color: '#ef476f', accent: '#ffb703' },
    { type: 'cooler',     tier: 2, radius: 20, points: 28, xp: 20,  color: '#00b4d8', accent: '#ffffff' },
    { type: 'chair',      tier: 2, radius: 22, points: 32, xp: 22,  color: '#ff9f1c', accent: '#ffffff' },
    { type: 'umbrella',   tier: 2, radius: 26, points: 42, xp: 28,  color: '#ff006e', accent: '#ffbe0b' },
    { type: 'surfboard',  tier: 3, radius: 30, points: 58, xp: 38,  color: '#06d6a0', accent: '#118ab2' },
    { type: 'palm',       tier: 3, radius: 36, points: 78, xp: 48,  color: '#2b9348', accent: '#a98467' },
    { type: 'hut',        tier: 4, radius: 46, points: 120, xp: 70, color: '#dda15e', accent: '#bc6c25' },
    { type: 'boat',       tier: 4, radius: 50, points: 140, xp: 80, color: '#ffffff', accent: '#e63946' },
    { type: 'lighthouse', tier: 5, radius: 60, points: 210, xp: 110, color: '#e63946', accent: '#ffffff' }
  ];

  /* =========================================================================
     2. SAVE PROGRESS (localStorage)
     ========================================================================= */
  const SAVE_KEY = 'island_hole_beach_blitz_v3';
  let saveData = { unlocked: 2, stars: {} };

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.unlocked === 'number') {
          saveData.unlocked = Math.max(2, Math.min(LEVELS.length, parsed.unlocked));
          saveData.stars = parsed.stars || {};
        }
      }
    } catch (_) {}
  }

  function writeSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch (_) {}
  }

  function getTotalStars() {
    return Object.values(saveData.stars).reduce((acc, s) => acc + (Number(s) || 0), 0);
  }

  /* =========================================================================
     3. WEB AUDIO SYNTHESIZER (Zero External Files)
     ========================================================================= */
  const Sound = (() => {
    let ctx = null;
    let muted = false;

    function ensureCtx() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, endFreq, duration, type = 'sine', gainVal = 0.14) {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
      }
      g.gain.setValueAtTime(gainVal, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    return {
      isMuted: () => muted,
      toggle: () => {
        muted = !muted;
        return muted;
      },
      click: () => tone(520, 740, 0.07, 'triangle', 0.12),
      eat: (tier) => tone(340 + tier * 65, 620 + tier * 90, 0.11, 'sine', 0.14),
      sizeUp: () => {
        tone(440, 554, 0.12, 'triangle', 0.16);
        setTimeout(() => tone(554, 659, 0.14, 'triangle', 0.16), 90);
        setTimeout(() => tone(659, 880, 0.24, 'triangle', 0.18), 180);
      },
      boost: () => tone(220, 720, 0.22, 'sawtooth', 0.1),
      mine: () => {
        tone(170, 55, 0.28, 'sawtooth', 0.2);
        tone(120, 40, 0.3, 'square', 0.14);
      },
      victory: () => {
        [523, 659, 784, 1046].forEach((f, idx) => {
          setTimeout(() => tone(f, f * 1.03, 0.2, 'triangle', 0.16), idx * 110);
        });
      },
      gameover: () => {
        [392, 349, 293, 220].forEach((f, idx) => {
          setTimeout(() => tone(f, f * 0.96, 0.2, 'sawtooth', 0.11), idx * 120);
        });
      }
    };
  })();

  /* =========================================================================
     4. CONDITIONAL AD MANAGER (Main Menu ONLY after Loading)
     Zone: 12574529 | Script: https://nap5k.com/tag.min.js
     ========================================================================= */
  const AdManager = (() => {
    let injected = false;
    let visible = false;
    const trackedExternalNodes = new Set();
    let observer = null;

    function isGameNode(node) {
      if (!node || node.nodeType !== 1) return true;
      if (node.id === 'game-stage') return true;
      if (node.closest && node.closest('#game-stage')) return true;
      if (node.tagName === 'SCRIPT' && node.src && node.src.includes('game.js')) return true;
      return false;
    }

    function applyExternalVisibility(show) {
      trackedExternalNodes.forEach((el) => {
        if (!el || !el.style) return;
        if (show) {
          el.style.removeProperty('display');
          el.style.removeProperty('visibility');
          el.style.removeProperty('pointer-events');
        } else {
          el.style.setProperty('display', 'none', 'important');
          el.style.setProperty('visibility', 'hidden', 'important');
          el.style.setProperty('pointer-events', 'none', 'important');
        }
      });
    }

    function startTracking() {
      if (observer) return;
      observer = new MutationObserver((mutations) => {
        mutations.forEach((m) => {
          m.addedNodes.forEach((node) => {
            if (!isGameNode(node)) {
              trackedExternalNodes.add(node);
              if (!visible && node.style) {
                node.style.setProperty('display', 'none', 'important');
                node.style.setProperty('visibility', 'hidden', 'important');
                node.style.setProperty('pointer-events', 'none', 'important');
              }
            }
          });
        });
      });
      observer.observe(document.body, { childList: true });
    }

    function injectOnce() {
      if (injected) return;
      injected = true;
      startTracking();
      try {
        (function (s) {
          s.dataset.zone = '12574529';
          s.src = 'https://nap5k.com/tag.min.js';
        })(
          [document.documentElement, document.body]
            .filter(Boolean)
            .pop()
            .appendChild(document.createElement('script'))
        );
      } catch (_) {}
    }

    return {
      setMenuAdVisible(show) {
        visible = !!show;
        const banner = document.getElementById('menu-ad-banner');
        if (banner) {
          banner.classList.toggle('hidden', !visible);
        }
        if (visible) {
          injectOnce();
        }
        applyExternalVisibility(visible);
      }
    };
  })();

  /* =========================================================================
     5. DOM ELEMENTS & SCREEN ROUTING
     ========================================================================= */
  const elStage = document.getElementById('game-stage');
  const screens = {
    loading: document.getElementById('loading-screen'),
    menu: document.getElementById('menu-screen'),
    levels: document.getElementById('levels-screen'),
    game: document.getElementById('game-screen')
  };

  const modals = {
    pause: document.getElementById('pause-modal'),
    victory: document.getElementById('victory-modal'),
    gameover: document.getElementById('gameover-modal')
  };

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  function showScreen(name) {
    Object.keys(screens).forEach((k) => {
      screens[k].classList.toggle('active', k === name);
    });
    hideAllModals();
    // Show ads ONLY on the Main Menu screen; hide everywhere else
    AdManager.setMenuAdVisible(name === 'menu');

    if (name === 'menu') {
      updateMenuStats();
    } else if (name === 'levels') {
      renderLevelsGrid();
    } else if (name === 'game') {
      resizeCanvas();
    }
  }

  function hideAllModals() {
    Object.values(modals).forEach((m) => m.classList.add('hidden'));
  }

  function updateMenuStats() {
    document.getElementById('total-stars-count').textContent = String(getTotalStars());
    document.getElementById('unlocked-levels-count').textContent = String(saveData.unlocked);
  }

  function renderLevelsGrid() {
    document.getElementById('levels-total-stars').textContent = String(getTotalStars());
    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';

    LEVELS.forEach((lv) => {
      const unlocked = lv.id <= saveData.unlocked;
      const earned = saveData.stars[lv.id] || 0;
      const card = document.createElement('button');
      card.className = 'level-card' + (unlocked ? '' : ' locked');
      card.innerHTML = unlocked
        ? `<div class="lv-num">${lv.id}</div>
           <div class="lv-target">🎯 ${lv.target}</div>
           <div class="lv-stars">${'⭐'.repeat(earned)}${'☆'.repeat(3 - earned)}</div>`
        : `<div class="lv-num">🔒</div>
           <div class="lv-target">LV ${lv.id}</div>
           <div class="lv-stars">☆☆☆</div>`;

      if (unlocked) {
        card.addEventListener('click', () => {
          Sound.click();
          startLevel(lv.id);
        });
      }
      grid.appendChild(card);
    });
  }

  function toggleFullscreen() {
    Sound.click();
    const docEl = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (docEl.requestFullscreen) docEl.requestFullscreen().catch(() => {});
      else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } else {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
  }

  function updateSoundIcons() {
    const icon = Sound.isMuted() ? '🔇' : '🔊';
    document.getElementById('btn-sound-menu').textContent = icon;
    document.getElementById('btn-sound-game').textContent = icon;
  }

  /* =========================================================================
     6. LOADING SCREEN ANIMATION (0% -> 100%)
     ========================================================================= */
  function runLoadingScreen() {
    const bubblesWrap = document.getElementById('loading-bubbles');
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('div');
      b.className = 'bubble';
      const size = 12 + Math.random() * 26;
      b.style.width = `${size}px`;
      b.style.height = `${size}px`;
      b.style.left = `${Math.random() * 100}%`;
      b.style.animationDuration = `${3.5 + Math.random() * 4.5}s`;
      b.style.animationDelay = `${Math.random() * 2.5}s`;
      bubblesWrap.appendChild(b);
    }

    const bar = document.getElementById('loading-bar');
    const pctText = document.getElementById('loading-percent');
    const statusText = document.getElementById('loading-status');
    const tipText = document.getElementById('loading-tip');

    const tips = [
      '💡 Tip: Eat small shells & starfish first to SIZE UP quickly!',
      '⚡ Tip: Tap BOOST to dash away from spiky red sea mines!',
      '🌴 Tip: At Size Lv.3+, you can swallow entire Palm Trees & Boats!'
    ];
    tipText.textContent = tips[Math.floor(Math.random() * tips.length)];

    const stages = [
      { p: 0,  t: 'Preparing Tropical Island...' },
      { p: 28, t: 'Spawning Beach Props & Waves...' },
      { p: 60, t: 'Calibrating Suction Physics...' },
      { p: 88, t: 'Polishing Frog Hole...' },
      { p: 100, t: 'Ready to Blitz!' }
    ];

    let pct = 0;
    const interval = setInterval(() => {
      pct += 2 + Math.random() * 3.5;
      if (pct >= 100) pct = 100;
      const shown = Math.floor(pct);
      bar.style.width = `${shown}%`;
      pctText.textContent = `${shown}%`;

      for (let i = stages.length - 1; i >= 0; i--) {
        if (shown >= stages[i].p) {
          statusText.textContent = stages[i].t;
          break;
        }
      }

      if (pct >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          showScreen('menu');
        }, 320);
      }
    }, 55);
  }

  /* =========================================================================
     7. COORDINATE MAPPING (Handles True Landscape + Portrait 90deg Rotation)
     ========================================================================= */
  function isPortraitForced() {
    return window.innerHeight > window.innerWidth;
  }

  function clientToStage(clientX, clientY) {
    if (isPortraitForced()) {
      return {
        x: clientY,
        y: window.innerWidth - clientX
      };
    }
    return { x: clientX, y: clientY };
  }

  function getStageSize() {
    if (isPortraitForced()) {
      return { w: window.innerHeight, h: window.innerWidth };
    }
    return { w: window.innerWidth, h: window.innerHeight };
  }

  /* =========================================================================
     8. GAME ENGINE STATE & PHYSICS
     ========================================================================= */
  let stageW = 800;
  let stageH = 450;
  let rafId = null;
  let lastTs = 0;

  const state = {
    running: false,
    paused: false,
    levelId: 1,
    levelCfg: LEVELS[0],
    score: 0,
    timeLeft: 60,
    worldW: 1600,
    worldH: 1050,
    islandRx: 680,
    islandRy: 430,
    camera: { x: 800, y: 525, zoom: 1 },
    hole: {
      x: 800,
      y: 525,
      vx: 0,
      vy: 0,
      angle: 0,
      tierIdx: 0,
      radius: 30,
      targetRadius: 30,
      xp: 0,
      boostTime: 0,
      boostCd: 0,
      stunTime: 0,
      pulse: 0
    },
    props: [],
    swallowing: [],
    mines: [],
    particles: [],
    floatTexts: [],
    wavePhase: 0,
    shakeTime: 0,
    shakeMag: 0
  };

  // Input state (Anywhere-touch floating joystick + keyboard)
  const input = {
    keys: {},
    joyActive: false,
    joyPointerId: null,
    joyOriginX: 0,
    joyOriginY: 0,
    joyDx: 0,
    joyDy: 0,
    maxJoyDist: 44,
    hasMoved: false
  };

  function resizeCanvas() {
    const sz = getStageSize();
    stageW = Math.max(320, sz.w);
    stageH = Math.max(220, sz.h);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(stageW * dpr);
    canvas.height = Math.floor(stageH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* =========================================================================
     9. LEVEL GENERATION & ENTITY SPAWNING
     ========================================================================= */
  function startLevel(levelId) {
    const cfg = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    state.levelId = cfg.id;
    state.levelCfg = cfg;
    state.score = 0;
    state.timeLeft = cfg.time;
    state.running = true;
    state.paused = false;

    state.worldW = Math.round(1500 * cfg.worldScale);
    state.worldH = Math.round(980 * cfg.worldScale);
    state.islandRx = state.worldW * 0.43;
    state.islandRy = state.worldH * 0.42;

    const cx = state.worldW / 2;
    const cy = state.worldH / 2;

    state.hole = {
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      angle: 0,
      tierIdx: 0,
      radius: SIZE_TIERS[0].radius,
      targetRadius: SIZE_TIERS[0].radius,
      xp: 0,
      boostTime: 0,
      boostCd: 0,
      stunTime: 0,
      pulse: 0
    };

    state.camera.x = cx;
    state.camera.y = cy;
    state.camera.zoom = 1;
    state.props = [];
    state.swallowing = [];
    state.mines = [];
    state.particles = [];
    state.floatTexts = [];
    state.shakeTime = 0;

    // Reset joystick
    resetJoystick();
    input.hasMoved = false;
    const hint = document.getElementById('touch-hint');
    if (hint) hint.style.opacity = '1';

    spawnLevelProps(cfg);
    spawnLevelMines(cfg);

    showScreen('game');
    updateHUD();

    lastTs = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(gameLoop);
  }

  function randomIslandPoint(marginRatio = 0.88, minDistFromCenter = 95) {
    const cx = state.worldW / 2;
    const cy = state.worldH / 2;
    for (let tries = 0; tries < 40; tries++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * marginRatio;
      const x = cx + Math.cos(a) * state.islandRx * r;
      const y = cy + Math.sin(a) * state.islandRy * r;
      if (Math.hypot(x - cx, y - cy) >= minDistFromCenter) {
        return { x, y };
      }
    }
    return { x: cx + 140, y: cy };
  }

  function spawnLevelProps(cfg) {
    const count = cfg.props;
    // Guarantee generous Tier 1 & Tier 2 props so early growth feels fast and joyful
    for (let i = 0; i < count; i++) {
      let pool;
      const ratio = i / count;
      if (ratio < 0.36) {
        pool = PROP_TYPES.filter((p) => p.tier === 1);
      } else if (ratio < 0.64) {
        pool = PROP_TYPES.filter((p) => p.tier === 2);
      } else if (ratio < 0.84) {
        pool = PROP_TYPES.filter((p) => p.tier === 3);
      } else if (ratio < 0.95) {
        pool = PROP_TYPES.filter((p) => p.tier === 4);
      } else {
        pool = PROP_TYPES.filter((p) => p.tier === 5);
      }
      const def = pool[Math.floor(Math.random() * pool.length)];
      const pt = randomIslandPoint(def.type === 'boat' ? 0.96 : 0.84, def.tier === 1 ? 85 : 130);
      state.props.push({
        ...def,
        x: pt.x,
        y: pt.y,
        rot: Math.random() * Math.PI * 2,
        wobble: Math.random() * Math.PI * 2
      });
    }
  }

  function spawnLevelMines(cfg) {
    for (let i = 0; i < cfg.mines; i++) {
      const pt = randomIslandPoint(0.82, 190);
      const dir = Math.random() * Math.PI * 2;
      state.mines.push({
        x: pt.x,
        y: pt.y,
        radius: 22,
        vx: Math.cos(dir) * cfg.mineSpeed,
        vy: Math.sin(dir) * cfg.mineSpeed,
        spin: Math.random() * Math.PI * 2
      });
    }
  }

  /* =========================================================================
     10. INPUT HANDLERS (ANYWHERE-TOUCH FLOATING JOYSTICK + BOOST + KEYBOARD)
     ========================================================================= */
  const elJoy = document.getElementById('floating-joystick');
  const elJoyKnob = document.getElementById('joy-knob');
  const elBoostBtn = document.getElementById('btn-boost');

  function resetJoystick() {
    input.joyActive = false;
    input.joyPointerId = null;
    input.joyDx = 0;
    input.joyDy = 0;
    elJoy.classList.add('hidden');
    elJoyKnob.style.transform = 'translate(0px, 0px)';
  }

  function triggerBoost() {
    if (!state.running || state.paused) return;
    if (state.hole.boostCd > 0 || state.hole.stunTime > 0) return;
    state.hole.boostTime = 1.15;
    state.hole.boostCd = 4.2;
    Sound.boost();
    spawnBurst(state.hole.x, state.hole.y, '#00f5d4', 14);
  }

  // Boost button multi-touch support
  elBoostBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    triggerBoost();
  });

  // Anywhere-touch floating joystick on the gameplay canvas
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.running || state.paused) return;
    if (input.joyActive) return;
    e.preventDefault();

    const pos = clientToStage(e.clientX, e.clientY);
    input.joyActive = true;
    input.joyPointerId = e.pointerId;
    input.joyOriginX = pos.x;
    input.joyOriginY = pos.y;
    input.joyDx = 0;
    input.joyDy = 0;

    elJoy.style.left = `${pos.x}px`;
    elJoy.style.top = `${pos.y}px`;
    elJoyKnob.style.transform = 'translate(0px, 0px)';
    elJoy.classList.remove('hidden');

    if (!input.hasMoved) {
      input.hasMoved = true;
      const hint = document.getElementById('touch-hint');
      if (hint) hint.style.opacity = '0';
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!input.joyActive || e.pointerId !== input.joyPointerId) return;
    const pos = clientToStage(e.clientX, e.clientY);
    let dx = pos.x - input.joyOriginX;
    let dy = pos.y - input.joyOriginY;
    const dist = Math.hypot(dx, dy);
    if (dist > input.maxJoyDist) {
      dx = (dx / dist) * input.maxJoyDist;
      dy = (dy / dist) * input.maxJoyDist;
    }
    input.joyDx = dx / input.maxJoyDist;
    input.joyDy = dy / input.maxJoyDist;
    elJoyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  });

  function endJoyPointer(e) {
    if (input.joyActive && e.pointerId === input.joyPointerId) {
      resetJoystick();
    }
  }
  window.addEventListener('pointerup', endJoyPointer);
  window.addEventListener('pointercancel', endJoyPointer);

  // Desktop keyboard controls
  window.addEventListener('keydown', (e) => {
    input.keys[e.code] = true;
    if (e.code === 'Space' && state.running && !state.paused) {
      e.preventDefault();
      triggerBoost();
    } else if (e.code === 'Escape' && state.running) {
      togglePause();
    }
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
  });

  /* =========================================================================
     11. PARTICLES, FLOATING TEXT & SIZE-UP FEEDBACK
     ========================================================================= */
  function spawnBurst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8
      });
    }
  }

  function addFloatText(x, y, text, color = '#ffea00', size = 18) {
    state.floatTexts.push({
      x,
      y,
      text,
      color,
      size,
      life: 0.95,
      maxLife: 0.95
    });
  }

  let sizeBannerTimeout = null;
  function showSizeUpBanner(lv) {
    const el = document.getElementById('size-up-banner');
    const txt = document.getElementById('size-up-text');
    txt.textContent = `🐸 SIZE UP! Lv.${lv}`;
    el.classList.remove('hidden');
    if (sizeBannerTimeout) clearTimeout(sizeBannerTimeout);
    sizeBannerTimeout = setTimeout(() => el.classList.add('hidden'), 1500);
  }

  /* =========================================================================
     12. UPDATE LOOP
     ========================================================================= */
  function update(dt) {
    if (!state.running || state.paused) return;

    state.wavePhase += dt * 2.2;

    // Timer
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endLevel(false, "TIME'S UP!", 'Try eating small items quickly to grow faster!');
      return;
    }

    const hole = state.hole;

    // Cooldowns
    if (hole.boostTime > 0) hole.boostTime = Math.max(0, hole.boostTime - dt);
    if (hole.boostCd > 0) hole.boostCd = Math.max(0, hole.boostCd - dt);
    if (hole.stunTime > 0) hole.stunTime = Math.max(0, hole.stunTime - dt);
    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    hole.pulse = Math.max(0, hole.pulse - dt * 3);

    // Smooth radius growth
    hole.radius += (hole.targetRadius - hole.radius) * Math.min(1, dt * 7);

    // Compute input vector
    let ix = 0;
    let iy = 0;
    if (input.joyActive) {
      ix = input.joyDx;
      iy = input.joyDy;
    } else {
      if (input.keys['KeyW'] || input.keys['ArrowUp']) iy -= 1;
      if (input.keys['KeyS'] || input.keys['ArrowDown']) iy += 1;
      if (input.keys['KeyA'] || input.keys['ArrowLeft']) ix -= 1;
      if (input.keys['KeyD'] || input.keys['ArrowRight']) ix += 1;
      const len = Math.hypot(ix, iy);
      if (len > 1) {
        ix /= len;
        iy /= len;
      }
    }

    const tier = SIZE_TIERS[hole.tierIdx];
    const boostMul = hole.boostTime > 0 ? 1.65 : 1.0;
    const stunMul = hole.stunTime > 0 ? 0.35 : 1.0;
    const speed = tier.speed * boostMul * stunMul;

    hole.vx += (ix * speed - hole.vx) * Math.min(1, dt * 10);
    hole.vy += (iy * speed - hole.vy) * Math.min(1, dt * 10);
    hole.x += hole.vx * dt;
    hole.y += hole.vy * dt;

    if (Math.hypot(hole.vx, hole.vy) > 15) {
      hole.angle = Math.atan2(hole.vy, hole.vx);
    }

    // Keep hole within island + shallow water boundary
    const cx = state.worldW / 2;
    const cy = state.worldH / 2;
    const nx = (hole.x - cx) / (state.islandRx * 0.96);
    const ny = (hole.y - cy) / (state.islandRy * 0.96);
    const ellip = Math.hypot(nx, ny);
    if (ellip > 1) {
      hole.x = cx + (nx / ellip) * state.islandRx * 0.96;
      hole.y = cy + (ny / ellip) * state.islandRy * 0.96;
    }

    // Suction & Swallowing Props
    const suctionRange = hole.radius * 1.45;
    for (let i = state.props.length - 1; i >= 0; i--) {
      const p = state.props[i];
      const dx = hole.x - p.x;
      const dy = hole.y - p.y;
      const dist = Math.hypot(dx, dy);

      const canEat = p.radius <= hole.radius * 0.92;
      if (canEat && dist < suctionRange) {
        // Pull prop toward center
        const pull = (1 - dist / suctionRange) * 440 * dt;
        p.x += (dx / (dist || 1)) * pull;
        p.y += (dy / (dist || 1)) * pull;

        if (dist < hole.radius * 0.68) {
          // Begin spiral swallow animation
          state.swallowing.push({
            ...p,
            progress: 0,
            startAngle: Math.atan2(p.y - hole.y, p.x - hole.x),
            startDist: dist
          });
          state.props.splice(i, 1);
          onPropSwallowed(p);
        }
      }
    }

    // Update spiral-swallowing props
    for (let i = state.swallowing.length - 1; i >= 0; i--) {
      const s = state.swallowing[i];
      s.progress += dt * 4.4;
      if (s.progress >= 1) {
        state.swallowing.splice(i, 1);
      }
    }

    // Update Sea Mines (Hazards)
    for (let i = 0; i < state.mines.length; i++) {
      const m = state.mines[i];
      m.spin += dt * 1.8;
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      // Bounce off island rim
      const mnx = (m.x - cx) / (state.islandRx * 0.9);
      const mny = (m.y - cy) / (state.islandRy * 0.9);
      if (Math.hypot(mnx, mny) > 1) {
        const ang = Math.atan2(cy - m.y, cx - m.x) + (Math.random() - 0.5) * 0.6;
        const spd = Math.hypot(m.vx, m.vy);
        m.vx = Math.cos(ang) * spd;
        m.vy = Math.sin(ang) * spd;
      }

      // Collision with hole
      if (hole.stunTime <= 0) {
        const d = Math.hypot(hole.x - m.x, hole.y - m.y);
        if (d < hole.radius * 0.72 + m.radius * 0.75) {
          hole.stunTime = 1.1;
          state.score = Math.max(0, state.score - 25);
          state.shakeTime = 0.35;
          state.shakeMag = 10;
          Sound.mine();
          spawnBurst(m.x, m.y, '#ff4d6d', 18);
          addFloatText(hole.x, hole.y - hole.radius, '-25 MINE!', '#ff4d6d', 20);

          // Knockback mine away so it doesn't double-hit
          const pushAng = Math.atan2(m.y - hole.y, m.x - hole.x);
          m.x += Math.cos(pushAng) * 95;
          m.y += Math.sin(pushAng) * 95;
        }
      }
    }

    // Respawn a few small props if map gets sparse before target is met
    if (state.props.length < 18 && state.score < state.levelCfg.target) {
      const pool = PROP_TYPES.filter((p) => p.tier <= Math.min(3, hole.tierIdx + 1));
      const def = pool[Math.floor(Math.random() * pool.length)];
      const pt = randomIslandPoint(0.84, 160);
      state.props.push({ ...def, x: pt.x, y: pt.y, rot: Math.random() * Math.PI * 2, wobble: 0 });
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // Update floating texts
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.y -= 42 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatTexts.splice(i, 1);
    }

    // Dynamic camera tracking & zoom-out as hole grows
    const targetZoom = Math.max(0.62, 1.04 - hole.tierIdx * 0.09);
    state.camera.zoom += (targetZoom - state.camera.zoom) * Math.min(1, dt * 3.5);
    state.camera.x += (hole.x - state.camera.x) * Math.min(1, dt * 6.5);
    state.camera.y += (hole.y - state.camera.y) * Math.min(1, dt * 6.5);

    updateHUD();

    // Check Victory
    if (state.score >= state.levelCfg.target) {
      endLevel(true);
    }
  }

  function onPropSwallowed(prop) {
    const hole = state.hole;
    state.score += prop.points;
    hole.xp += prop.xp;
    hole.pulse = 1;

    Sound.eat(prop.tier);
    spawnBurst(hole.x, hole.y, prop.color, 8);
    addFloatText(hole.x, hole.y - hole.radius - 8, `+${prop.points}`, '#ffea00', 17);

    // Check SIZE UP!
    const nextTierIdx = hole.tierIdx + 1;
    if (nextTierIdx < SIZE_TIERS.length && hole.xp >= SIZE_TIERS[nextTierIdx].xpNeeded) {
      hole.tierIdx = nextTierIdx;
      hole.targetRadius = SIZE_TIERS[nextTierIdx].radius;
      Sound.sizeUp();
      spawnBurst(hole.x, hole.y, '#ffbe0b', 22);
      spawnBurst(hole.x, hole.y, '#00f5d4', 16);
      showSizeUpBanner(SIZE_TIERS[nextTierIdx].lv);
    }
  }

  function updateHUD() {
    document.getElementById('hud-level-num').textContent = String(state.levelId);
    document.getElementById('hud-score').textContent = String(state.score);
    document.getElementById('hud-target').textContent = String(state.levelCfg.target);

    const pct = Math.min(100, (state.score / state.levelCfg.target) * 100);
    document.getElementById('hud-score-bar').style.width = `${pct}%`;

    const secs = Math.ceil(state.timeLeft);
    document.getElementById('hud-timer').textContent = String(secs);
    document.getElementById('hud-timer-box').classList.toggle('urgent', secs <= 10);

    document.getElementById('hud-size-lv').textContent = `Lv.${SIZE_TIERS[state.hole.tierIdx].lv}`;

    // Boost cooldown ring
    const ring = document.getElementById('boost-ring-progress');
    const circumference = 276.46;
    const readyFrac = state.hole.boostCd <= 0 ? 1 : 1 - state.hole.boostCd / 4.2;
    ring.style.strokeDashoffset = String(circumference * (1 - readyFrac));
    elBoostBtn.classList.toggle('cooldown', state.hole.boostCd > 0);
  }

  /* =========================================================================
     13. RENDERING (Vibrant 2.5D Tropical Island & Entities)
     ========================================================================= */
  function render() {
    ctx.clearRect(0, 0, stageW, stageH);

    // Ocean gradient background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, stageH);
    bgGrad.addColorStop(0, '#0096c7');
    bgGrad.addColorStop(1, '#00b4d8');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, stageW, stageH);

    ctx.save();

    // Screen shake offset
    let sx = 0;
    let sy = 0;
    if (state.shakeTime > 0) {
      sx = (Math.random() - 0.5) * state.shakeMag;
      sy = (Math.random() - 0.5) * state.shakeMag;
    }

    ctx.translate(stageW / 2 + sx, stageH / 2 + sy);
    ctx.scale(state.camera.zoom, state.camera.zoom);
    ctx.translate(-state.camera.x, -state.camera.y);

    drawIsland();
    drawHole();
    drawSwallowingProps();
    drawProps();
    drawMines();
    drawParticles();
    drawFloatTexts();

    ctx.restore();
  }

  function drawIsland() {
    const cx = state.worldW / 2;
    const cy = state.worldH / 2;
    const waveOffset = Math.sin(state.wavePhase) * 9;

    // Animated shallow turquoise water halo
    ctx.beginPath();
    ctx.ellipse(cx, cy, state.islandRx + 68 + waveOffset, state.islandRy + 62 + waveOffset, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(144, 224, 239, 0.45)';
    ctx.fill();

    // Sea foam ring
    ctx.beginPath();
    ctx.ellipse(cx, cy, state.islandRx + 24 + waveOffset * 0.5, state.islandRy + 22 + waveOffset * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fill();

    // Warm golden sandy beach
    const sandGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, state.islandRx);
    sandGrad.addColorStop(0, '#fff3b0');
    sandGrad.addColorStop(0.72, '#ffd166');
    sandGrad.addColorStop(1, '#f4a261');
    ctx.beginPath();
    ctx.ellipse(cx, cy, state.islandRx, state.islandRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = sandGrad;
    ctx.fill();

    // Inner lush grass oasis patch
    ctx.beginPath();
    ctx.ellipse(cx, cy, state.islandRx * 0.55, state.islandRy * 0.52, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(128, 237, 153, 0.35)';
    ctx.fill();
  }

  function drawHole() {
    const h = state.hole;
    const r = h.radius + h.pulse * 4;

    // XP Growth Progress Ring around hole
    const nextIdx = h.tierIdx + 1;
    let xpFrac = 1;
    if (nextIdx < SIZE_TIERS.length) {
      const base = SIZE_TIERS[h.tierIdx].xpNeeded;
      const goal = SIZE_TIERS[nextIdx].xpNeeded;
      xpFrac = Math.min(1, Math.max(0, (h.xp - base) / (goal - base)));
    }

    ctx.save();
    ctx.translate(h.x, h.y);

    // Boost trail aura
    if (h.boostTime > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 245, 212, 0.32)';
      ctx.fill();
    }

    // Growth ring track
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Growth ring progress
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * xpFrac);
    ctx.strokeStyle = '#ffea00';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Outer cute red frog rim
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = h.stunTime > 0 ? '#ff8fa3' : '#e63946';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Deep dark void center
    const voidGrad = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 0.78);
    voidGrad.addColorStop(0, '#050505');
    voidGrad.addColorStop(0.75, '#1d1128');
    voidGrad.addColorStop(1, '#5a189a');
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = voidGrad;
    ctx.fill();

    // Frog eyes on the rim facing movement direction
    const eyeAngle = h.angle;
    const eyeDist = r * 0.86;
    const eyeSpread = 0.42;
    const eyeR = Math.max(6, r * 0.21);

    [-eyeSpread, eyeSpread].forEach((offset) => {
      const ex = Math.cos(eyeAngle + offset) * eyeDist;
      const ey = Math.sin(eyeAngle + offset) * eyeDist;

      ctx.beginPath();
      ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#b5172d';
      ctx.stroke();

      // Pupil looking forward
      ctx.beginPath();
      ctx.arc(ex + Math.cos(eyeAngle) * (eyeR * 0.28), ey + Math.sin(eyeAngle) * (eyeR * 0.28), eyeR * 0.46, 0, Math.PI * 2);
      ctx.fillStyle = '#1b263b';
      ctx.fill();
    });

    ctx.restore();
  }

  function drawSingleProp(p, scale = 1) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(scale, scale);

    // 2.5D drop shadow
    ctx.beginPath();
    ctx.ellipse(4, 6, p.radius * 0.95, p.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 40, 70, 0.22)';
    ctx.fill();

    ctx.rotate(p.rot);

    switch (p.type) {
      case 'starfish': {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? p.radius : p.radius * 0.45;
          const a = (i * Math.PI) / 5;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }
      case 'shell': {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.55, 0, Math.PI * 1.5);
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        break;
      }
      case 'ball': {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, p.radius, 0, Math.PI * 0.66);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, p.radius, Math.PI, Math.PI * 1.66);
        ctx.fillStyle = p.accent;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.26, 0, Math.PI * 2);
        ctx.fillStyle = '#ff006e';
        ctx.fill();
        break;
      }
      case 'umbrella': {
        const slices = 6;
        for (let i = 0; i < slices; i++) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, p.radius, (i * Math.PI * 2) / slices, ((i + 1) * Math.PI * 2) / slices);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? p.color : '#ffffff';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffbe0b';
        ctx.fill();
        break;
      }
      case 'palm': {
        // Trunk shadow dot + 6 lush fronds
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI * 2) / 6);
          ctx.beginPath();
          ctx.ellipse(p.radius * 0.45, 0, p.radius * 0.56, p.radius * 0.22, 0, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 === 0 ? '#2b9348' : '#55a630';
          ctx.fill();
          ctx.restore();
        }
        // Coconuts
        ctx.fillStyle = '#7f4f24';
        ctx.beginPath();
        ctx.arc(4, 3, 5, 0, Math.PI * 2);
        ctx.arc(-4, -2, 5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'hut': {
        // Round thatched tiki roof
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = '#9c6644';
        ctx.fill();
        break;
      }
      case 'boat': {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius, p.radius * 0.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = p.accent;
        ctx.stroke();
        // Sail
        ctx.beginPath();
        ctx.moveTo(-8, -14);
        ctx.lineTo(18, 0);
        ctx.lineTo(-8, 14);
        ctx.closePath();
        ctx.fillStyle = '#ffbe0b';
        ctx.fill();
        break;
      }
      case 'lighthouse': {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#e63946';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.72, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = '#ffea00';
        ctx.fill();
        break;
      }
      default: {
        // Rounded rect props (cooler, chair, surfboard, crab)
        const w = p.radius * 1.5;
        const h = p.radius * 1.1;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 7);
        ctx.fill();
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
        break;
      }
    }

    ctx.restore();
  }

  function drawProps() {
    for (let i = 0; i < state.props.length; i++) {
      drawSingleProp(state.props[i], 1);
    }
  }

  function drawSwallowingProps() {
    const hole = state.hole;
    for (let i = 0; i < state.swallowing.length; i++) {
      const s = state.swallowing[i];
      const t = s.progress;
      const dist = s.startDist * (1 - t);
      const ang = s.startAngle + t * 5.2;
      s.x = hole.x + Math.cos(ang) * dist;
      s.y = hole.y + Math.sin(ang) * dist;
      s.rot += 0.25;
      drawSingleProp(s, Math.max(0.05, 1 - t));
    }
  }

  function drawMines() {
    for (let i = 0; i < state.mines.length; i++) {
      const m = state.mines[i];
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.spin);

      // Spikes
      ctx.fillStyle = '#d90429';
      for (let k = 0; k < 8; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 4);
        ctx.beginPath();
        ctx.moveTo(m.radius - 3, -5);
        ctx.lineTo(m.radius + 9, 0);
        ctx.lineTo(m.radius - 3, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Mine body
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#9b2226';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffccd5';
      ctx.stroke();

      // Glowing warning core
      ctx.beginPath();
      ctx.arc(0, 0, m.radius * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#ffea00';
      ctx.fill();

      ctx.restore();
    }
  }

  function drawParticles() {
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloatTexts() {
    ctx.textAlign = 'center';
    for (let i = 0; i < state.floatTexts.length; i++) {
      const ft = state.floatTexts[i];
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = `900 ${ft.size}px 'Segoe UI', sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#023e8a';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  function gameLoop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    if (state.running) {
      rafId = requestAnimationFrame(gameLoop);
    }
  }

  /* =========================================================================
     14. PAUSE / VICTORY / GAME OVER
     ========================================================================= */
  function togglePause() {
    if (!state.running) return;
    Sound.click();
    state.paused = !state.paused;
    document.getElementById('pause-level-num').textContent = String(state.levelId);
    modals.pause.classList.toggle('hidden', !state.paused);
    if (!state.paused) {
      lastTs = performance.now();
    }
  }

  function endLevel(won, reason = '', desc = '') {
    state.running = false;
    resetJoystick();

    if (won) {
      Sound.victory();
      const timeRatio = state.timeLeft / state.levelCfg.time;
      const stars = timeRatio >= 0.42 ? 3 : timeRatio >= 0.18 ? 2 : 1;

      if ((saveData.stars[state.levelId] || 0) < stars) {
        saveData.stars[state.levelId] = stars;
      }
      if (state.levelId >= saveData.unlocked && state.levelId < LEVELS.length) {
        saveData.unlocked = state.levelId + 1;
      }
      writeSave();

      document.getElementById('vic-score').textContent = String(state.score);
      document.getElementById('vic-size').textContent = `Lv.${SIZE_TIERS[state.hole.tierIdx].lv}`;
      document.getElementById('vic-time').textContent = `${Math.ceil(state.timeLeft)}s`;

      const starEls = document.querySelectorAll('#victory-stars .star');
      starEls.forEach((s, idx) => s.classList.toggle('earned', idx < stars));

      const nextBtn = document.getElementById('btn-next-level');
      nextBtn.style.display = state.levelId < LEVELS.length ? 'flex' : 'none';

      modals.victory.classList.remove('hidden');
    } else {
      Sound.gameover();
      document.getElementById('gameover-reason').textContent = reason || "TIME'S UP!";
      document.getElementById('gameover-desc').textContent = desc || 'Try growing faster with small items first.';
      document.getElementById('go-score').textContent = String(state.score);
      document.getElementById('go-target').textContent = String(state.levelCfg.target);
      modals.gameover.classList.remove('hidden');
    }
  }

  /* =========================================================================
     15. BUTTON BINDINGS & BOOTSTRAP
     ========================================================================= */
  document.getElementById('btn-play').addEventListener('click', () => {
    Sound.click();
    startLevel(saveData.unlocked <= LEVELS.length ? Math.min(saveData.unlocked, LEVELS.length) : 1);
  });

  document.getElementById('btn-levels').addEventListener('click', () => {
    Sound.click();
    showScreen('levels');
  });

  document.getElementById('btn-back-menu').addEventListener('click', () => {
    Sound.click();
    showScreen('menu');
  });

  document.getElementById('btn-sound-menu').addEventListener('click', () => {
    Sound.toggle();
    updateSoundIcons();
  });

  document.getElementById('btn-sound-game').addEventListener('click', () => {
    Sound.toggle();
    updateSoundIcons();
  });

  document.getElementById('btn-fullscreen-menu').addEventListener('click', toggleFullscreen);
  document.getElementById('btn-fullscreen-game').addEventListener('click', toggleFullscreen);
  document.getElementById('btn-pause').addEventListener('click', togglePause);
  document.getElementById('btn-resume').addEventListener('click', togglePause);

  document.getElementById('btn-restart-pause').addEventListener('click', () => {
    Sound.click();
    startLevel(state.levelId);
  });

  document.getElementById('btn-quit-menu').addEventListener('click', () => {
    Sound.click();
    state.running = false;
    showScreen('menu');
  });

  document.getElementById('btn-next-level').addEventListener('click', () => {
    Sound.click();
    startLevel(Math.min(LEVELS.length, state.levelId + 1));
  });

  document.getElementById('btn-replay-vic').addEventListener('click', () => {
    Sound.click();
    startLevel(state.levelId);
  });

  document.getElementById('btn-menu-vic').addEventListener('click', () => {
    Sound.click();
    showScreen('menu');
  });

  document.getElementById('btn-retry-go').addEventListener('click', () => {
    Sound.click();
    startLevel(state.levelId);
  });

  document.getElementById('btn-menu-go').addEventListener('click', () => {
    Sound.click();
    showScreen('menu');
  });

  window.addEventListener('resize', () => {
    if (screens.game.classList.contains('active')) {
      resizeCanvas();
    }
  });

  // Boot
  loadSave();
  updateSoundIcons();
  AdManager.setMenuAdVisible(false);
  runLoadingScreen();
})();
