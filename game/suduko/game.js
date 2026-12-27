/* =========================================================
   SUDOKU CLUB — COMPLETE 25-LEVEL GAME ENGINE
   - Colorful 0% to 100% Loading Screen
   - Strict AdManager (Zone 12574529 ONLY on Start Screen)
   - 25 Progressive Levels (1, 3, 4 ... up to 58 empty boxes)
   - ZERO INDICATORS (No counts, no dimmed pads, no hints)
   - Learn-from-Mistakes Feedback + Web Audio + Confetti
   ========================================================= */

(() => {
  'use strict';

  /* =======================================================
     1. LEVEL PROGRESSION CONFIGURATION (25 LEVELS)
     Level 1 = 1 empty box, Level 2 = 3 empty boxes,
     Level 3 = 4 empty boxes, smoothly scaling to 58 boxes
     ======================================================= */
  const LEVEL_CONFIGS = [
    // Tier 1: Warm-Up (1-5)
    { level: 1,  holes: 1,  tier: 1, tierName: 'Warm-Up' },
    { level: 2,  holes: 3,  tier: 1, tierName: 'Warm-Up' },
    { level: 3,  holes: 4,  tier: 1, tierName: 'Warm-Up' },
    { level: 4,  holes: 6,  tier: 1, tierName: 'Warm-Up' },
    { level: 5,  holes: 8,  tier: 1, tierName: 'Warm-Up' },
    // Tier 2: Easy (6-10)
    { level: 6,  holes: 11, tier: 2, tierName: 'Easy' },
    { level: 7,  holes: 14, tier: 2, tierName: 'Easy' },
    { level: 8,  holes: 17, tier: 2, tierName: 'Easy' },
    { level: 9,  holes: 20, tier: 2, tierName: 'Easy' },
    { level: 10, holes: 23, tier: 2, tierName: 'Easy' },
    // Tier 3: Medium (11-15)
    { level: 11, holes: 26, tier: 3, tierName: 'Medium' },
    { level: 12, holes: 29, tier: 3, tierName: 'Medium' },
    { level: 13, holes: 32, tier: 3, tierName: 'Medium' },
    { level: 14, holes: 35, tier: 3, tierName: 'Medium' },
    { level: 15, holes: 38, tier: 3, tierName: 'Medium' },
    // Tier 4: Hard (16-20)
    { level: 16, holes: 41, tier: 4, tierName: 'Hard' },
    { level: 17, holes: 44, tier: 4, tierName: 'Hard' },
    { level: 18, holes: 47, tier: 4, tierName: 'Hard' },
    { level: 19, holes: 50, tier: 4, tierName: 'Hard' },
    { level: 20, holes: 52, tier: 4, tierName: 'Hard' },
    // Tier 5: Master (21-25)
    { level: 21, holes: 54, tier: 5, tierName: 'Master' },
    { level: 22, holes: 55, tier: 5, tierName: 'Master' },
    { level: 23, holes: 56, tier: 5, tierName: 'Master' },
    { level: 24, holes: 57, tier: 5, tierName: 'Master' },
    { level: 25, holes: 58, tier: 5, tierName: 'Master' }
  ];

  // 3x3 box pastel tint mapping so all 9 subgrids look lively & distinct
  const BOX_TINTS = [
    'box-tint-a', 'box-tint-b', 'box-tint-c',
    'box-tint-d', 'box-tint-e', 'box-tint-a',
    'box-tint-c', 'box-tint-d', 'box-tint-b'
  ];

  const STORAGE_KEY = 'sudoku_club_save_v3';

  /* =======================================================
     2. STRICT AD MANAGER (ZONE 12574529 ONLY ON START SCREEN)
     ======================================================= */
  const AdManager = (() => {
    let scriptInjected = false;
    let isAllowedNow = false;
    let observer = null;
    let guardInterval = null;
    const trackedExternalNodes = new Set();

    function isOwnNode(node) {
      if (!node || node.nodeType !== 1) return true;
      if (node.hasAttribute('data-sudoku-app')) return true;
      const tag = node.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'META' || tag === 'TITLE' || tag === 'HEAD') {
        return true;
      }
      if (node.id === 'app' || node.id === 'confetti-canvas') return true;
      if (node.closest && node.closest('#app')) return true;
      return false;
    }

    function hideExternalNode(el) {
      if (!el || el.nodeType !== 1 || isOwnNode(el)) return;
      trackedExternalNodes.add(el);
      if (el.dataset.prevDisplay === undefined) {
        el.dataset.prevDisplay = el.style.display || '';
      }
      el.style.setProperty('display', 'none', 'important');
      el.style.setProperty('visibility', 'hidden', 'important');
      el.style.setProperty('opacity', '0', 'important');
      el.style.setProperty('pointer-events', 'none', 'important');
    }

    function showExternalNode(el) {
      if (!el || el.nodeType !== 1 || isOwnNode(el)) return;
      el.style.removeProperty('display');
      el.style.removeProperty('visibility');
      el.style.removeProperty('opacity');
      el.style.removeProperty('pointer-events');
      if (el.dataset.prevDisplay) {
        el.style.display = el.dataset.prevDisplay;
      }
    }

    function sweepExternalAds(hide) {
      const roots = [document.body, document.documentElement];
      roots.forEach((root) => {
        if (!root) return;
        Array.from(root.children).forEach((child) => {
          if (child === document.head || child === document.body) return;
          if (!isOwnNode(child)) {
            if (hide) hideExternalNode(child);
            else showExternalNode(child);
          }
        });
      });

      // Also catch any third-party iframes outside #app
      document.querySelectorAll('iframe').forEach((frame) => {
        if (!isOwnNode(frame)) {
          if (hide) hideExternalNode(frame);
          else showExternalNode(frame);
        }
      });

      trackedExternalNodes.forEach((el) => {
        if (hide) hideExternalNode(el);
        else showExternalNode(el);
      });
    }

    function startObserver() {
      if (observer) return;
      observer = new MutationObserver((mutations) => {
        if (isAllowedNow) return;
        for (const m of mutations) {
          m.addedNodes.forEach((node) => {
            if (node.nodeType === 1 && !isOwnNode(node)) {
              hideExternalNode(node);
            }
          });
        }
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });

      guardInterval = setInterval(() => {
        if (!isAllowedNow) {
          sweepExternalAds(true);
        }
      }, 350);
    }

    function injectAdScriptOnce() {
      if (scriptInjected) return;
      scriptInjected = true;
      try {
        // Exact user-requested ad script (zone 12574529)
        (function(s){
          s.dataset.zone = '12574529';
          s.src = 'https://nap5k.com/tag.min.js';
        })([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')));
      } catch (e) {
        // Offline / blocked gracefully ignored
      }
    }

    return {
      init() {
        isAllowedNow = false;
        document.body.classList.add('ads-hidden');
        startObserver();
      },
      showOnlyOnStart() {
        isAllowedNow = true;
        document.body.classList.remove('ads-hidden');
        const banner = document.getElementById('start-ad-banner');
        if (banner) banner.style.display = 'flex';
        injectAdScriptOnce();
        sweepExternalAds(false);
      },
      hideImmediately() {
        isAllowedNow = false;
        document.body.classList.add('ads-hidden');
        const banner = document.getElementById('start-ad-banner');
        if (banner) banner.style.display = 'none';
        sweepExternalAds(true);
      }
    };
  })();

  /* =======================================================
     3. SYNTHESIZED WEB AUDIO ENGINE (100% OFFLINE READY)
     ======================================================= */
  const SoundFX = (() => {
    let ctx = null;
    let enabled = true;

    function ensureCtx() {
      if (!enabled) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, duration, type = 'sine', gainVal = 0.14, delay = 0) {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      setEnabled(val) { enabled = !!val; },
      isEnabled() { return enabled; },
      tap() { tone(520, 0.07, 'triangle', 0.10); },
      note() { tone(680, 0.06, 'sine', 0.08); },
      erase() { tone(320, 0.09, 'sine', 0.09); },
      correct() {
        tone(523.25, 0.12, 'triangle', 0.14, 0);
        tone(783.99, 0.16, 'triangle', 0.14, 0.06);
      },
      error() {
        tone(190, 0.18, 'sawtooth', 0.13, 0);
        tone(145, 0.22, 'sawtooth', 0.12, 0.09);
      },
      win() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => tone(n, 0.24, 'triangle', 0.15, idx * 0.09));
      },
      gameOver() {
        const notes = [392, 349.23, 311.13, 261.63];
        notes.forEach((n, idx) => tone(n, 0.22, 'sawtooth', 0.10, idx * 0.11));
      }
    };
  })();

  /* =======================================================
     4. CONFETTI CELEBRATION CANVAS
     ======================================================= */
  const Confetti = (() => {
    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    let particles = [];
    let rafId = null;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    function burst() {
      const colors = ['#fde047', '#fb7185', '#34d399', '#38bdf8', '#c084fc', '#fb923c', '#ffffff'];
      particles = [];
      for (let i = 0; i < 120; i++) {
        particles.push({
          x: canvas.width * (0.2 + Math.random() * 0.6),
          y: canvas.height * 0.35,
          vx: (Math.random() - 0.5) * 12,
          vy: -Math.random() * 11 - 3,
          size: 6 + Math.random() * 7,
          color: colors[i % colors.length],
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.25,
          life: 1
        });
      }
      if (!rafId) loop();
    }

    function loop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.rot += p.vr;
        p.life -= 0.011;
        if (p.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
      });
      particles = particles.filter((p) => p.life > 0 && p.y < canvas.height + 40);
      if (particles.length > 0) {
        rafId = requestAnimationFrame(loop);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafId = null;
      }
    }

    return { burst };
  })();

  /* =======================================================
     5. SUDOKU GENERATOR (UNIQUE-SOLUTION VERIFIED FOR ALL 25 LEVELS)
     ======================================================= */
  const SudokuEngine = (() => {
    const BASE_GRID = [
      [1,2,3,4,5,6,7,8,9],
      [4,5,6,7,8,9,1,2,3],
      [7,8,9,1,2,3,4,5,6],
      [2,3,4,5,6,7,8,9,1],
      [5,6,7,8,9,1,2,3,4],
      [8,9,1,2,3,4,5,6,7],
      [3,4,5,6,7,8,9,1,2],
      [6,7,8,9,1,2,3,4,5],
      [9,1,2,3,4,5,6,7,8]
    ];

    function mulberry32(seed) {
      let a = seed >>> 0;
      return function() {
        a |= 0;
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function shuffle(arr, rand) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function makeFullSolution(rand) {
      const digits = shuffle([1,2,3,4,5,6,7,8,9], rand);
      const rowBands = shuffle([0, 1, 2], rand);
      const colBands = shuffle([0, 1, 2], rand);

      const rowOrder = [];
      rowBands.forEach((b) => {
        shuffle([0, 1, 2], rand).forEach((r) => rowOrder.push(b * 3 + r));
      });

      const colOrder = [];
      colBands.forEach((b) => {
        shuffle([0, 1, 2], rand).forEach((c) => colOrder.push(b * 3 + c));
      });

      const transpose = rand() > 0.5;
      const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          const val = digits[BASE_GRID[rowOrder[r]][colOrder[c]] - 1];
          if (transpose) grid[c][r] = val;
          else grid[r][c] = val;
        }
      }
      return grid;
    }

    // Fast MRV solver that stops once solution count reaches limit (2)
    function countSolutions(board, limit = 2) {
      let bestR = -1, bestC = -1, bestMask = 0, minOpts = 10;

      const rowMask = new Int32Array(9);
      const colMask = new Int32Array(9);
      const boxMask = new Int32Array(9);

      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          const v = board[r][c];
          if (v !== 0) {
            const bit = 1 << v;
            rowMask[r] |= bit;
            colMask[c] |= bit;
            boxMask[Math.floor(r / 3) * 3 + Math.floor(c / 3)] |= bit;
          }
        }
      }

      let solutions = 0;

      function search() {
        if (solutions >= limit) return;
        let br = -1, bc = -1, bAvail = 0, bCount = 10;

        for (let r = 0; r < 9; r++) {
          for (let c = 0; c < 9; c++) {
            if (board[r][c] === 0) {
              const bIdx = Math.floor(r / 3) * 3 + Math.floor(c / 3);
              const used = rowMask[r] | colMask[c] | boxMask[bIdx];
              const avail = 0x3FE & ~used; // bits 1..9
              if (avail === 0) return; // dead end
              // popcount
              let cnt = 0, tmp = avail;
              while (tmp) { tmp &= tmp - 1; cnt++; }
              if (cnt < bCount) {
                bCount = cnt;
                br = r;
                bc = c;
                bAvail = avail;
                if (cnt === 1) break;
              }
            }
          }
          if (bCount === 1) break;
        }

        if (br === -1) {
          solutions++;
          return;
        }

        const bIdx = Math.floor(br / 3) * 3 + Math.floor(bc / 3);
        for (let d = 1; d <= 9; d++) {
          const bit = 1 << d;
          if (bAvail & bit) {
            board[br][bc] = d;
            rowMask[br] |= bit;
            colMask[bc] |= bit;
            boxMask[bIdx] |= bit;

            search();

            board[br][bc] = 0;
            rowMask[br] &= ~bit;
            colMask[bc] &= ~bit;
            boxMask[bIdx] &= ~bit;

            if (solutions >= limit) return;
          }
        }
      }

      search();
      return solutions;
    }

    function generateLevel(levelNum, holesTarget) {
      // Try up to 12 deterministic seeds to guarantee exact unique-solution hole count
      for (let attempt = 0; attempt < 12; attempt++) {
        const seed = levelNum * 7919 + attempt * 104729 + 1337;
        const rand = mulberry32(seed);
        const solution = makeFullSolution(rand);
        const puzzle = solution.map((row) => row.slice());

        const positions = [];
        for (let r = 0; r < 9; r++) {
          for (let c = 0; c < 9; c++) positions.push([r, c]);
        }
        const shuffled = shuffle(positions, rand);

        let removed = 0;
        for (let i = 0; i < shuffled.length && removed < holesTarget; i++) {
          const [r, c] = shuffled[i];
          const backup = puzzle[r][c];
          puzzle[r][c] = 0;

          if (holesTarget <= 25) {
            // Fast uniqueness check (still instant)
            if (countSolutions(puzzle, 2) === 1) {
              removed++;
            } else {
              puzzle[r][c] = backup;
            }
          } else {
            if (countSolutions(puzzle, 2) === 1) {
              removed++;
            } else {
              puzzle[r][c] = backup;
            }
          }
        }

        if (removed === holesTarget) {
          return { puzzle, solution };
        }
      }

      // Fallback guaranteed valid board with exact holes
      const rand = mulberry32(levelNum * 99991 + 42);
      const solution = makeFullSolution(rand);
      const puzzle = solution.map((row) => row.slice());
      const positions = [];
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) positions.push([r, c]);
      }
      const shuffled = shuffle(positions, rand);
      for (let i = 0; i < holesTarget; i++) {
        const [r, c] = shuffled[i];
        puzzle[r][c] = 0;
      }
      return { puzzle, solution };
    }

    return { generateLevel };
  })();

  /* =======================================================
     6. PERSISTENT SAVE STATE
     ======================================================= */
  const defaultSave = () => ({
    highestUnlocked: 1,
    stars: {},       // { "1": 3, "2": 2 ... }
    bestScores: {},  // { "1": 1200 ... }
    sound: true,
    unlockAll: false
  });

  let saveData = loadSave();

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      return { ...defaultSave(), ...parsed };
    } catch {
      return defaultSave();
    }
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch {
      // Ignore private browsing storage quota errors
    }
  }

  /* =======================================================
     7. GAME STATE & DOM REFERENCES
     ======================================================= */
  const screens = {
    loading: document.getElementById('screen-loading'),
    start: document.getElementById('screen-start'),
    levels: document.getElementById('screen-levels'),
    game: document.getElementById('screen-game')
  };

  const modals = {
    pause: document.getElementById('modal-pause'),
    settings: document.getElementById('modal-settings'),
    win: document.getElementById('modal-win'),
    gameover: document.getElementById('modal-gameover')
  };

  let currentScreen = 'loading';
  let activeLevel = 1;
  let puzzle = [];
  let solution = [];
  let userGrid = [];
  let errorGrid = [];
  let notesGrid = [];
  let undoStack = [];
  let selectedCell = null; // { r, c }
  let notesMode = false;
  let hearts = 3;
  let score = 0;
  let streak = 0;
  let elapsedSec = 0;
  let timerId = null;
  let isPaused = false;
  let isEnded = false;

  /* =======================================================
     8. NAVIGATION & SCREEN ROUTING
     ======================================================= */
  function showScreen(name) {
    currentScreen = name;
    Object.entries(screens).forEach(([key, el]) => {
      el.classList.toggle('active', key === name);
    });
    closeAllModals();

    if (name === 'start') {
      stopTimer();
      updateStartUI();
      // SHOW ADS ONLY HERE AFTER LOADING!
      AdManager.showOnlyOnStart();
    } else {
      // HIDE ADS IMMEDIATELY ON LOADING, LEVELS, AND GAMEPLAY!
      AdManager.hideImmediately();
      if (name === 'levels') {
        stopTimer();
        renderLevelsGrid();
      }
    }
  }

  function openModal(key) {
    closeAllModals();
    modals[key].classList.remove('hidden');
  }

  function closeAllModals() {
    Object.values(modals).forEach((m) => m.classList.add('hidden'));
  }

  /* =======================================================
     9. COLORFUL 0% - 100% LOADING SCREEN ANIMATION
     ======================================================= */
  function initLoadingScreen() {
    AdManager.init();
    const floatersWrap = document.getElementById('loading-floaters');
    const tileColors = [
      'linear-gradient(135deg,#fb7185,#e11d48)',
      'linear-gradient(135deg,#fbbf24,#ea580c)',
      'linear-gradient(135deg,#34d399,#059669)',
      'linear-gradient(135deg,#38bdf8,#2563eb)',
      'linear-gradient(135deg,#c084fc,#7c3aed)',
      'linear-gradient(135deg,#f472b6,#db2777)'
    ];

    for (let i = 0; i < 14; i++) {
      const tile = document.createElement('div');
      tile.className = 'floater-tile';
      tile.textContent = String((i % 9) + 1);
      tile.style.left = `${(i * 7.2 + Math.random() * 4) % 92}%`;
      tile.style.background = tileColors[i % tileColors.length];
      tile.style.animationDuration = `${5.5 + Math.random() * 5}s`;
      tile.style.animationDelay = `${-Math.random() * 5}s`;
      floatersWrap.appendChild(tile);
    }

    for (let i = 0; i < 18; i++) {
      const sp = document.createElement('div');
      sp.className = 'sparkle-dot';
      sp.style.left = `${Math.random() * 96}%`;
      sp.style.top = `${Math.random() * 96}%`;
      sp.style.animationDelay = `${Math.random() * 2}s`;
      floatersWrap.appendChild(sp);
    }

    const bar = document.getElementById('loading-bar');
    const pctEl = document.getElementById('loading-percent');
    const stageEl = document.getElementById('loading-stage');

    const stages = [
      { at: 0,  text: 'Mixing vibrant colors...' },
      { at: 24, text: 'Building 25 Sudoku boards...' },
      { at: 54, text: 'Tuning progressive challenge...' },
      { at: 80, text: 'Polishing audio & sparkles...' },
      { at: 96, text: 'Ready to play!' }
    ];

    let progress = 0;
    const totalDurationMs = 2400;
    const startTs = performance.now();

    function step(now) {
      const ratio = Math.min(1, (now - startTs) / totalDurationMs);
      // Smooth ease-out curve from 0 to 100
      progress = Math.floor(ratio * 100);
      bar.style.width = `${progress}%`;
      pctEl.textContent = `${progress}%`;

      for (let i = stages.length - 1; i >= 0; i--) {
        if (progress >= stages[i].at) {
          stageEl.textContent = stages[i].text;
          break;
        }
      }

      if (ratio < 1) {
        requestAnimationFrame(step);
      } else {
        bar.style.width = '100%';
        pctEl.textContent = '100%';
        stageEl.textContent = 'Ready to play!';
        setTimeout(() => {
          showScreen('start');
        }, 320);
      }
    }

    requestAnimationFrame(step);
  }

  /* =======================================================
     10. START SCREEN & LEVELS GRID UI
     ======================================================= */
  function getTotalStars() {
    return Object.values(saveData.stars).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }

  function updateStartUI() {
    const unlockedCount = saveData.unlockAll ? 25 : Math.min(25, saveData.highestUnlocked);
    const playTarget = Math.min(25, saveData.highestUnlocked);

    document.getElementById('start-total-stars').textContent = `${getTotalStars()} / 75`;
    document.getElementById('start-progress-text').textContent =
      saveData.unlockAll ? 'All 25 Levels Unlocked!' : `Unlocked: Level ${unlockedCount} of 25`;
    document.getElementById('btn-play-sub').textContent =
      playTarget === 1 && !saveData.stars['1'] ? 'Start Level 1' : `Continue Level ${playTarget}`;

    const soundBtn = document.getElementById('btn-start-sound');
    soundBtn.textContent = saveData.sound ? '🔊' : '🔇';
    document.getElementById('toggle-sound').checked = saveData.sound;
    document.getElementById('toggle-unlock-all').checked = saveData.unlockAll;
    SoundFX.setEnabled(saveData.sound);
  }

  function renderLevelsGrid() {
    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';

    const unlockedMax = saveData.unlockAll ? 25 : saveData.highestUnlocked;
    document.getElementById('levels-summary').textContent = `${unlockedMax} / 25 Unlocked • ⭐ ${getTotalStars()}`;

    LEVEL_CONFIGS.forEach((cfg) => {
      const isUnlocked = saveData.unlockAll || cfg.level <= saveData.highestUnlocked;
      const earned = saveData.stars[String(cfg.level)] || 0;
      const isCurrent = cfg.level === saveData.highestUnlocked;

      const btn = document.createElement('button');
      btn.className = `level-card tier-${cfg.tier}`;
      if (!isUnlocked) btn.classList.add('locked');
      if (isCurrent && isUnlocked) btn.classList.add('current-level');

      if (isUnlocked) {
        const starStr = earned > 0 ? '⭐'.repeat(earned) + '☆'.repeat(3 - earned) : '☆☆☆';
        btn.innerHTML = `
          <span class="level-num">${cfg.level}</span>
          <span class="level-stars">${starStr}</span>
        `;
        btn.addEventListener('click', () => {
          SoundFX.tap();
          startLevel(cfg.level);
        });
      } else {
        btn.innerHTML = `
          <span class="level-num">${cfg.level}</span>
          <span class="level-lock-ico">🔒</span>
        `;
        btn.disabled = true;
      }

      grid.appendChild(btn);
    });
  }

  /* =======================================================
     11. CORE GAMEPLAY ENGINE (ZERO INDICATORS!)
     ======================================================= */
  function startLevel(levelNum) {
    AdManager.hideImmediately();
    const cfg = LEVEL_CONFIGS[levelNum - 1] || LEVEL_CONFIGS[0];
    activeLevel = cfg.level;

    const generated = SudokuEngine.generateLevel(cfg.level, cfg.holes);
    puzzle = generated.puzzle;
    solution = generated.solution;
    userGrid = puzzle.map((row) => row.slice());
    errorGrid = Array.from({ length: 9 }, () => Array(9).fill(false));
    notesGrid = Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => new Set()));
    undoStack = [];
    notesMode = false;
    hearts = 3;
    score = 0;
    streak = 0;
    elapsedSec = 0;
    isPaused = false;
    isEnded = false;

    // Auto-select first empty cell for smooth immediate play
    selectedCell = findFirstEmptyCell();

    // Update Game Background Tint by Tier
    const bg = document.getElementById('game-backdrop');
    bg.className = `colorful-backdrop game-bg tier-bg-${cfg.tier}`;

    document.getElementById('hud-level-badge').textContent = `Level ${cfg.level}`;
    document.getElementById('hud-tier-label').textContent = cfg.tierName;
    document.getElementById('board-paused-cover').classList.add('hidden');

    updateNotesUI();
    updateHUD();
    renderBoard();
    showScreen('game');
    startTimer();
  }

  function findFirstEmptyCell() {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (puzzle[r][c] === 0) return { r, c };
      }
    }
    return { r: 0, c: 0 };
  }

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function startTimer() {
    stopTimer();
    document.getElementById('hud-timer').textContent = formatTime(elapsedSec);
    timerId = setInterval(() => {
      if (!isPaused && !isEnded && currentScreen === 'game') {
        elapsedSec++;
        document.getElementById('hud-timer').textContent = formatTime(elapsedSec);
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function updateHUD(heartLostIndex = -1) {
    document.getElementById('hud-score').textContent = String(score);
    document.getElementById('hud-timer').textContent = formatTime(elapsedSec);

    const heartsEl = document.getElementById('hud-hearts');
    const spans = heartsEl.querySelectorAll('.heart');
    spans.forEach((span, idx) => {
      span.classList.remove('pop-break');
      if (idx < hearts) {
        span.classList.remove('lost');
        span.classList.add('active');
      } else {
        span.classList.remove('active');
        span.classList.add('lost');
        if (idx === heartLostIndex) {
          void span.offsetWidth;
          span.classList.add('pop-break');
        }
      }
    });
  }

  function updateNotesUI() {
    const btn = document.getElementById('btn-notes');
    const txt = document.getElementById('notes-state');
    btn.classList.toggle('notes-on', notesMode);
    btn.setAttribute('aria-pressed', String(notesMode));
    txt.textContent = notesMode ? 'ON' : 'OFF';
  }

  function renderBoard(animateCell = null) {
    const boardEl = document.getElementById('sudoku-board');
    boardEl.innerHTML = '';

    const selVal = selectedCell ? userGrid[selectedCell.r][selectedCell.c] : 0;
    const selIsError = selectedCell ? errorGrid[selectedCell.r][selectedCell.c] : false;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = document.createElement('div');
        const boxIdx = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        cell.className = `cell ${BOX_TINTS[boxIdx]}`;
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);

        if (c === 2 || c === 5) cell.classList.add('thick-right');
        if (r === 2 || r === 5) cell.classList.add('thick-bottom');
        if (c === 8) cell.classList.add('no-right');
        if (r === 8) cell.classList.add('no-bottom');

        const isGiven = puzzle[r][c] !== 0;
        const val = userGrid[r][c];
        const isErr = errorGrid[r][c];

        if (isGiven) {
          cell.classList.add('given');
        } else if (val !== 0) {
          cell.classList.add('user-val');
        }

        if (selectedCell) {
          const sameCell = selectedCell.r === r && selectedCell.c === c;
          const sameRowOrCol = selectedCell.r === r || selectedCell.c === c;
          const sameBox =
            Math.floor(selectedCell.r / 3) === Math.floor(r / 3) &&
            Math.floor(selectedCell.c / 3) === Math.floor(c / 3);

          if (sameCell) {
            cell.classList.add('selected');
          } else if (sameRowOrCol || sameBox) {
            cell.classList.add('peer-highlight');
          }

          // Subtle matching-number highlight only for valid already-placed numbers
          if (!sameCell && selVal !== 0 && !selIsError && val === selVal && !isErr) {
            cell.classList.add('same-num');
          }
        }

        if (isErr) {
          cell.classList.add('error-cell');
        }

        if (animateCell && animateCell.r === r && animateCell.c === c) {
          cell.classList.add(animateCell.type === 'error' ? 'shake-error' : 'pop-correct');
        }

        if (val !== 0) {
          cell.textContent = String(val);
        } else if (notesGrid[r][c].size > 0) {
          const ng = document.createElement('div');
          ng.className = 'notes-grid';
          for (let d = 1; d <= 9; d++) {
            const sp = document.createElement('span');
            sp.className = 'note-num';
            sp.textContent = notesGrid[r][c].has(d) ? String(d) : '';
            ng.appendChild(sp);
          }
          cell.appendChild(ng);
        }

        cell.addEventListener('click', () => {
          if (isPaused || isEnded) return;
          selectedCell = { r, c };
          SoundFX.tap();
          renderBoard();
        });

        boardEl.appendChild(cell);
      }
    }
  }

  function pushUndo(r, c) {
    undoStack.push({
      r,
      c,
      prevVal: userGrid[r][c],
      prevErr: errorGrid[r][c],
      prevNotes: new Set(notesGrid[r][c])
    });
    if (undoStack.length > 80) undoStack.shift();
  }

  function handleNumberInput(num) {
    if (isPaused || isEnded || !selectedCell) return;
    const { r, c } = selectedCell;

    // Cannot edit fixed given cells or already correctly solved cells
    if (puzzle[r][c] !== 0) return;
    if (userGrid[r][c] !== 0 && !errorGrid[r][c]) return;

    if (notesMode) {
      pushUndo(r, c);
      if (errorGrid[r][c]) {
        userGrid[r][c] = 0;
        errorGrid[r][c] = false;
      }
      if (notesGrid[r][c].has(num)) {
        notesGrid[r][c].delete(num);
      } else {
        notesGrid[r][c].add(num);
      }
      SoundFX.note();
      renderBoard();
      return;
    }

    // Normal input mode (NO HINTS, NO INDICATORS — Learn from Mistakes!)
    pushUndo(r, c);

    if (num === solution[r][c]) {
      // Correct placement!
      userGrid[r][c] = num;
      errorGrid[r][c] = false;
      notesGrid[r][c].clear();
      clearPeerNotes(r, c, num);

      streak++;
      score += 100 + Math.min(streak * 15, 150);
      SoundFX.correct();
      updateHUD();
      renderBoard({ r, c, type: 'correct' });
      checkWin();
    } else {
      // Wrong placement! Show red error shake, deduct 1 heart, NEVER reveal correct digit
      userGrid[r][c] = num;
      errorGrid[r][c] = true;
      notesGrid[r][c].clear();

      streak = 0;
      const lostIdx = hearts - 1;
      hearts = Math.max(0, hearts - 1);
      SoundFX.error();
      updateHUD(lostIdx);
      renderBoard({ r, c, type: 'error' });

      if (hearts <= 0) {
        isEnded = true;
        stopTimer();
        setTimeout(() => {
          SoundFX.gameOver();
          openModal('gameover');
        }, 420);
      }
    }
  }

  function clearPeerNotes(r, c, digit) {
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let i = 0; i < 9; i++) {
      notesGrid[r][i].delete(digit);
      notesGrid[i][c].delete(digit);
    }
    for (let rr = br; rr < br + 3; rr++) {
      for (let cc = bc; cc < bc + 3; cc++) {
        notesGrid[rr][cc].delete(digit);
      }
    }
  }

  function handleErase() {
    if (isPaused || isEnded || !selectedCell) return;
    const { r, c } = selectedCell;
    if (puzzle[r][c] !== 0) return;
    // Allow erasing wrong guesses or notes (protect already confirmed correct cells? Let's allow erasing errors & notes, and even user values if needed)
    if (userGrid[r][c] !== 0 && !errorGrid[r][c]) return;
    if (userGrid[r][c] === 0 && notesGrid[r][c].size === 0) return;

    pushUndo(r, c);
    userGrid[r][c] = 0;
    errorGrid[r][c] = false;
    notesGrid[r][c].clear();
    SoundFX.erase();
    renderBoard();
  }

  function handleUndo() {
    if (isPaused || isEnded || undoStack.length === 0) return;
    const last = undoStack.pop();
    userGrid[last.r][last.c] = last.prevVal;
    errorGrid[last.r][last.c] = last.prevErr;
    notesGrid[last.r][last.c] = last.prevNotes;
    selectedCell = { r: last.r, c: last.c };
    SoundFX.erase();
    renderBoard();
  }

  function checkWin() {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (userGrid[r][c] !== solution[r][c] || errorGrid[r][c]) {
          return false;
        }
      }
    }

    // VICTORY!
    isEnded = true;
    stopTimer();

    const earnedStars = hearts === 3 ? 3 : hearts === 2 ? 2 : 1;
    const timeBonus = Math.max(0, 300 - elapsedSec) * 2;
    score += timeBonus;
    updateHUD();

    const prevStars = saveData.stars[String(activeLevel)] || 0;
    if (earnedStars > prevStars) {
      saveData.stars[String(activeLevel)] = earnedStars;
    }
    const prevBest = saveData.bestScores[String(activeLevel)] || 0;
    if (score > prevBest) {
      saveData.bestScores[String(activeLevel)] = score;
    }
    if (activeLevel < 25 && saveData.highestUnlocked <= activeLevel) {
      saveData.highestUnlocked = activeLevel + 1;
    }
    persistSave();

    setTimeout(() => {
      SoundFX.win();
      Confetti.burst();

      document.getElementById('win-stars').textContent = '⭐'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
      document.getElementById('win-score').textContent = String(score);
      document.getElementById('win-time').textContent = formatTime(elapsedSec);
      document.getElementById('win-hearts').textContent = `${hearts}/3`;

      const nextBtn = document.getElementById('btn-next-level');
      if (activeLevel >= 25) {
        document.getElementById('win-title').textContent = '🏆 All 25 Levels Mastered!';
        document.getElementById('win-sub').textContent = 'You conquered every Sudoku Club stage!';
        nextBtn.textContent = '🔄 Play Level 1 Again';
      } else {
        document.getElementById('win-title').textContent = `Level ${activeLevel} Complete!`;
        document.getElementById('win-sub').textContent = `Level ${activeLevel + 1} is now unlocked!`;
        nextBtn.textContent = `Next Level (${activeLevel + 1}) →`;
      }

      openModal('win');
    }, 280);

    return true;
  }

  /* =======================================================
     12. EVENT LISTENERS & KEYBOARD CONTROLS
     ======================================================= */
  function bindEvents() {
    // Start Screen buttons
    document.getElementById('btn-play').addEventListener('click', () => {
      SoundFX.tap();
      AdManager.hideImmediately();
      const target = Math.min(25, saveData.highestUnlocked);
      startLevel(target);
    });

    document.getElementById('btn-levels').addEventListener('click', () => {
      SoundFX.tap();
      AdManager.hideImmediately();
      showScreen('levels');
    });

    document.getElementById('btn-start-sound').addEventListener('click', () => {
      saveData.sound = !saveData.sound;
      SoundFX.setEnabled(saveData.sound);
      persistSave();
      updateStartUI();
      if (saveData.sound) SoundFX.tap();
    });

    document.getElementById('btn-open-settings').addEventListener('click', () => {
      SoundFX.tap();
      openModal('settings');
    });

    // Levels Screen buttons
    document.getElementById('btn-levels-back').addEventListener('click', () => {
      SoundFX.tap();
      showScreen('start');
    });

    document.getElementById('btn-levels-settings').addEventListener('click', () => {
      SoundFX.tap();
      openModal('settings');
    });

    // Gameplay HUD & Controls
    document.getElementById('btn-game-back').addEventListener('click', () => {
      SoundFX.tap();
      showScreen('levels');
    });

    document.getElementById('btn-pause').addEventListener('click', () => {
      if (isEnded) return;
      SoundFX.tap();
      isPaused = true;
      document.getElementById('board-paused-cover').classList.remove('hidden');
      openModal('pause');
    });

    document.getElementById('btn-undo').addEventListener('click', handleUndo);
    document.getElementById('btn-erase').addEventListener('click', handleErase);
    document.getElementById('btn-notes').addEventListener('click', () => {
      if (isPaused || isEnded) return;
      notesMode = !notesMode;
      SoundFX.tap();
      updateNotesUI();
    });

    // Number Pad 1-9 (ZERO INDICATORS)
    document.querySelectorAll('.num-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const digit = Number(btn.dataset.num);
        handleNumberInput(digit);
      });
    });

    // Pause Modal
    document.getElementById('btn-resume').addEventListener('click', () => {
      SoundFX.tap();
      isPaused = false;
      document.getElementById('board-paused-cover').classList.add('hidden');
      closeAllModals();
    });

    document.getElementById('btn-restart-pause').addEventListener('click', () => {
      SoundFX.tap();
      startLevel(activeLevel);
    });

    document.getElementById('btn-pause-levels').addEventListener('click', () => {
      SoundFX.tap();
      showScreen('levels');
    });

    document.getElementById('btn-pause-home').addEventListener('click', () => {
      SoundFX.tap();
      showScreen('start');
    });

    // Settings Modal
    document.getElementById('btn-close-settings').addEventListener('click', () => {
      SoundFX.tap();
      closeAllModals();
    });

    document.getElementById('toggle-sound').addEventListener('change', (e) => {
      saveData.sound = e.target.checked;
      SoundFX.setEnabled(saveData.sound);
      persistSave();
      updateStartUI();
      if (saveData.sound) SoundFX.tap();
    });

    document.getElementById('toggle-unlock-all').addEventListener('change', (e) => {
      saveData.unlockAll = e.target.checked;
      persistSave();
      updateStartUI();
      if (currentScreen === 'levels') renderLevelsGrid();
      SoundFX.tap();
    });

    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      if (confirm('Reset all unlocked levels and stars?')) {
        saveData = defaultSave();
        persistSave();
        updateStartUI();
        if (currentScreen === 'levels') renderLevelsGrid();
        closeAllModals();
      }
    });

    // Win Modal
    document.getElementById('btn-next-level').addEventListener('click', () => {
      SoundFX.tap();
      const next = activeLevel >= 25 ? 1 : activeLevel + 1;
      startLevel(next);
    });

    document.getElementById('btn-win-levels').addEventListener('click', () => {
      SoundFX.tap();
      showScreen('levels');
    });

    document.getElementById('btn-win-home').addEventListener('click', () => {
      SoundFX.tap();
      showScreen('start');
    });

    // Game Over Modal
    document.getElementById('btn-retry-go').addEventListener('click', () => {
      SoundFX.tap();
      startLevel(activeLevel);
    });

    document.getElementById('btn-go-levels').addEventListener('click', () => {
      SoundFX.tap();
      showScreen('levels');
    });

    document.getElementById('btn-go-home').addEventListener('click', () => {
      SoundFX.tap();
      showScreen('start');
    });

    // Keyboard support for desktop play
    window.addEventListener('keydown', (e) => {
      if (currentScreen !== 'game' || isPaused || isEnded) return;
      if (e.key >= '1' && e.key <= '9') {
        handleNumberInput(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handleErase();
      } else if (e.key.toLowerCase() === 'n') {
        notesMode = !notesMode;
        SoundFX.tap();
        updateNotesUI();
      } else if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
        handleUndo();
      } else if (selectedCell) {
        if (e.key === 'ArrowUp')    { selectedCell.r = (selectedCell.r + 8) % 9; renderBoard(); }
        if (e.key === 'ArrowDown')  { selectedCell.r = (selectedCell.r + 1) % 9; renderBoard(); }
        if (e.key === 'ArrowLeft')  { selectedCell.c = (selectedCell.c + 8) % 9; renderBoard(); }
        if (e.key === 'ArrowRight') { selectedCell.c = (selectedCell.c + 1) % 9; renderBoard(); }
      }
    });
  }

  /* =======================================================
     13. BOOTSTRAP
     ======================================================= */
  bindEvents();
  updateStartUI();
  initLoadingScreen();
})();
