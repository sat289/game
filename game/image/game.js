(function () {
  'use strict';

  // Convert SVG code string into crisp zero-CORS offline Data URI
  function svgToUri(svgStr) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr.trim());
  }

  // Build 50-Level Progression: Very Easy (2x2) -> Easy (3x3) -> Medium (4x4) -> Hard (5x5) -> Master (6x6)
  const LEVEL_SCHEDULE = [
    // Levels 1-5: VERY EASY (2x2) — starts with 2 swipes on Level 1!
    { num: 1,  cat: 'hero',   imgId: 1,  grid: 2, diff: 'VERY EASY', shuffles: 2 },
    { num: 2,  cat: 'hero',   imgId: 2,  grid: 2, diff: 'VERY EASY', shuffles: 3 },
    { num: 3,  cat: 'nature', imgId: 1,  grid: 2, diff: 'VERY EASY', shuffles: 4 },
    { num: 4,  cat: 'hero',   imgId: 3,  grid: 2, diff: 'VERY EASY', shuffles: 5 },
    { num: 5,  cat: 'hero',   imgId: 4,  grid: 2, diff: 'VERY EASY', shuffles: 6 },
    // Levels 6-15: EASY (3x3)
    { num: 6,  cat: 'hero',   imgId: 5,  grid: 3, diff: 'EASY', shuffles: 8 },
    { num: 7,  cat: 'hero',   imgId: 6,  grid: 3, diff: 'EASY', shuffles: 11 },
    { num: 8,  cat: 'nature', imgId: 2,  grid: 3, diff: 'EASY', shuffles: 14 },
    { num: 9,  cat: 'hero',   imgId: 7,  grid: 3, diff: 'EASY', shuffles: 18 },
    { num: 10, cat: 'hero',   imgId: 8,  grid: 3, diff: 'EASY', shuffles: 22 },
    { num: 11, cat: 'nature', imgId: 3,  grid: 3, diff: 'EASY', shuffles: 26 },
    { num: 12, cat: 'hero',   imgId: 9,  grid: 3, diff: 'EASY', shuffles: 30 },
    { num: 13, cat: 'hero',   imgId: 10, grid: 3, diff: 'EASY', shuffles: 35 },
    { num: 14, cat: 'nature', imgId: 4,  grid: 3, diff: 'EASY', shuffles: 40 },
    { num: 15, cat: 'hero',   imgId: 11, grid: 3, diff: 'EASY', shuffles: 46 },
    // Levels 16-30: MEDIUM (4x4)
    { num: 16, cat: 'hero',   imgId: 12, grid: 4, diff: 'MEDIUM', shuffles: 24 },
    { num: 17, cat: 'nature', imgId: 5,  grid: 4, diff: 'MEDIUM', shuffles: 30 },
    { num: 18, cat: 'hero',   imgId: 13, grid: 4, diff: 'MEDIUM', shuffles: 36 },
    { num: 19, cat: 'hero',   imgId: 14, grid: 4, diff: 'MEDIUM', shuffles: 42 },
    { num: 20, cat: 'nature', imgId: 6,  grid: 4, diff: 'MEDIUM', shuffles: 48 },
    { num: 21, cat: 'hero',   imgId: 15, grid: 4, diff: 'MEDIUM', shuffles: 54 },
    { num: 22, cat: 'nature', imgId: 7,  grid: 4, diff: 'MEDIUM', shuffles: 60 },
    { num: 23, cat: 'hero',   imgId: 16, grid: 4, diff: 'MEDIUM', shuffles: 68 },
    { num: 24, cat: 'nature', imgId: 8,  grid: 4, diff: 'MEDIUM', shuffles: 75 },
    { num: 25, cat: 'hero',   imgId: 17, grid: 4, diff: 'MEDIUM', shuffles: 82 },
    { num: 26, cat: 'nature', imgId: 9,  grid: 4, diff: 'MEDIUM', shuffles: 90 },
    { num: 27, cat: 'hero',   imgId: 18, grid: 4, diff: 'MEDIUM', shuffles: 98 },
    { num: 28, cat: 'nature', imgId: 10, grid: 4, diff: 'MEDIUM', shuffles: 106 },
    { num: 29, cat: 'hero',   imgId: 19, grid: 4, diff: 'MEDIUM', shuffles: 114 },
    { num: 30, cat: 'hero',   imgId: 20, grid: 4, diff: 'MEDIUM', shuffles: 122 },
    // Levels 31-42: HARD (5x5)
    { num: 31, cat: 'nature', imgId: 11, grid: 5, diff: 'HARD', shuffles: 72 },
    { num: 32, cat: 'hero',   imgId: 21, grid: 5, diff: 'HARD', shuffles: 84 },
    { num: 33, cat: 'nature', imgId: 12, grid: 5, diff: 'HARD', shuffles: 96 },
    { num: 34, cat: 'hero',   imgId: 22, grid: 5, diff: 'HARD', shuffles: 108 },
    { num: 35, cat: 'nature', imgId: 13, grid: 5, diff: 'HARD', shuffles: 120 },
    { num: 36, cat: 'hero',   imgId: 23, grid: 5, diff: 'HARD', shuffles: 132 },
    { num: 37, cat: 'nature', imgId: 14, grid: 5, diff: 'HARD', shuffles: 144 },
    { num: 38, cat: 'hero',   imgId: 24, grid: 5, diff: 'HARD', shuffles: 156 },
    { num: 39, cat: 'nature', imgId: 15, grid: 5, diff: 'HARD', shuffles: 168 },
    { num: 40, cat: 'hero',   imgId: 25, grid: 5, diff: 'HARD', shuffles: 180 },
    { num: 41, cat: 'nature', imgId: 16, grid: 5, diff: 'HARD', shuffles: 192 },
    { num: 42, cat: 'hero',   imgId: 26, grid: 5, diff: 'HARD', shuffles: 205 },
    // Levels 43-50: MASTER (6x6)
    { num: 43, cat: 'hero',   imgId: 27, grid: 6, diff: 'MASTER', shuffles: 145 },
    { num: 44, cat: 'nature', imgId: 17, grid: 6, diff: 'MASTER', shuffles: 165 },
    { num: 45, cat: 'hero',   imgId: 28, grid: 6, diff: 'MASTER', shuffles: 185 },
    { num: 46, cat: 'nature', imgId: 18, grid: 6, diff: 'MASTER', shuffles: 205 },
    { num: 47, cat: 'hero',   imgId: 29, grid: 6, diff: 'MASTER', shuffles: 225 },
    { num: 48, cat: 'nature', imgId: 19, grid: 6, diff: 'MASTER', shuffles: 245 },
    { num: 49, cat: 'hero',   imgId: 30, grid: 6, diff: 'MASTER', shuffles: 270 },
    { num: 50, cat: 'nature', imgId: 20, grid: 6, diff: 'MASTER', shuffles: 300 },
  ];

  const uriCache = {};
  const LEVELS = LEVEL_SCHEDULE.map(item => {
    const bank = item.cat === 'hero' ? window.ST_HERO_IMAGES : window.ST_NATURE_IMAGES;
    const art = bank[item.imgId];
    return {
      num: item.num,
      cat: item.cat,
      imgId: item.imgId,
      grid: item.grid,
      diff: item.diff,
      shuffles: item.shuffles,
      name: art.name,
      sub: art.sub,
      getUri() {
        const key = `${item.cat}_${item.imgId}`;
        if (!uriCache[key]) uriCache[key] = svgToUri(art.svg);
        return uriCache[key];
      }
    };
  });

  // Safe localStorage wrapper
  const memStore = {};
  const Storage = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return memStore[k] || null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { memStore[k] = v; } }
  };

  // Offline Web Audio Synth SFX
  let audioCtx = null;
  const SFX = {
    enabled: true,
    vol: 0.75,
    init() {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    },
    tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null) {
      if (!this.enabled) return;
      try {
        this.init();
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
        g.gain.setValueAtTime(gain * this.vol, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(); osc.stop(audioCtx.currentTime + dur);
      } catch (e) {}
    },
    click() { this.tone(540, 0.05, 'triangle', 0.14, 380); },
    slide() { this.tone(290, 0.085, 'sine', 0.22, 540); },
    bump()  { this.tone(150, 0.065, 'square', 0.07, 110); },
    hint()  { this.tone(720, 0.12, 'triangle', 0.18, 980); },
    win() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.26, 'triangle', 0.22), i * 80);
      });
    }
  };

  // Game State
  let progress = { unlocked: 1, stars: {} };
  try {
    const saved = JSON.parse(Storage.get('stgames_offline50_v2') || 'null');
    if (saved && typeof saved.unlocked === 'number') progress = saved;
  } catch (e) {}

  let currentLevel = null;
  let activeImgUrl = '';
  let gridSize = 2;
  let tilePx = 100;
  let board = [];
  let emptyPos = 0;
  let tileNodes = {};
  let emptySlotEl = null;
  let finalPieceEl = null;
  let moves = 0;
  let seconds = 0;
  let timerId = null;
  let isSolvedLock = false;
  let lastMovedVal = -1;
  let activeFilter = 'all';
  let resetConfirmArmed = false;

  const $ = id => document.getElementById(id);
  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  window.closeModal = id => $(id).classList.remove('show');
  window.showScreen = id => {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    $(id).classList.add('active');
  };

  function saveProgress() {
    Storage.set('stgames_offline50_v2', JSON.stringify(progress));
    updateHomeStats();
  }
  function totalStars() {
    return Object.values(progress.stars).reduce((a, b) => a + b, 0);
  }
  function updateHomeStats() {
    const ts = totalStars();
    $('homeStars').textContent = `★ ${ts} / 150`;
    $('homeUnlocked').textContent = `${progress.unlocked} / 50`;
    $('levelsStarCount').textContent = `★ ${ts}`;
    $('btnPlayNow').textContent = `▶ PLAY LEVEL ${Math.min(progress.unlocked, 50)}`;
  }

  // LEVELS SCREEN
  window.renderLevels = function () {
    const grid = $('levelsGrid');
    grid.innerHTML = '';

    LEVELS.forEach(lvl => {
      if (activeFilter === 'hero' && lvl.cat !== 'hero') return;
      if (activeFilter === 'nature' && lvl.cat !== 'nature') return;
      if (['2', '3', '4', '5', '6'].includes(activeFilter) && String(lvl.grid) !== activeFilter) return;

      const unlocked = lvl.num <= progress.unlocked;
      const earned = progress.stars[lvl.num] || 0;
      const isCurr = lvl.num === progress.unlocked;

      const diffCls =
        lvl.grid === 2 ? 'badge-veasy' :
        lvl.grid === 3 ? 'badge-easy' :
        lvl.grid === 4 ? 'badge-med' :
        lvl.grid === 5 ? 'badge-hard' : 'badge-master';

      const pillHtml = !unlocked
        ? '<span class="pill pill-lock">🔒 LOCKED</span>'
        : isCurr
          ? '<span class="pill pill-curr">CURRENT</span>'
          : '<span class="pill pill-play">PLAY ▶</span>';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lvl-card' + (unlocked ? '' : ' locked');
      btn.innerHTML = `
        <div class="lvl-thumb">
          <img alt="${lvl.name}" src="${lvl.getUri()}" />
          <div class="lvl-badges">
            <span class="badge">LVL ${lvl.num}</span>
            <span class="badge ${diffCls}">${lvl.diff} ${lvl.grid}×${lvl.grid}</span>
          </div>
        </div>
        <div class="lvl-body">
          <div class="lvl-name">${lvl.cat === 'hero' ? '⭐ ' : '🌿 '}${lvl.name}</div>
          <div class="lvl-sub">${lvl.sub}</div>
          <div class="lvl-foot">
            <span class="stars">${'★'.repeat(earned) + '☆'.repeat(3 - earned)}</span>
            ${pillHtml}
          </div>
        </div>
      `;

      btn.addEventListener('click', () => {
        SFX.click();
        if (!unlocked) {
          showToast(`Beat Level ${lvl.num - 1} first — or Unlock All in Settings!`);
          return;
        }
        startLevel(lvl);
      });
      grid.appendChild(btn);
    });
  };

  function getNeighbors(pos) {
    const r = Math.floor(pos / gridSize), c = pos % gridSize;
    const out = [];
    if (r > 0) out.push(pos - gridSize);
    if (r < gridSize - 1) out.push(pos + gridSize);
    if (c > 0) out.push(pos - 1);
    if (c < gridSize - 1) out.push(pos + 1);
    return out;
  }

  function isSolved() {
    const total = gridSize * gridSize;
    for (let i = 0; i < total - 1; i++) {
      if (board[i] !== i) return false;
    }
    return board[total - 1] === -1;
  }

  // Exact integer-pixel board sizing (zero sub-pixel seam glitches)
  function computeBoardSize() {
    const maxW = Math.min(window.innerWidth - 36, 444);
    const maxH = Math.min(window.innerHeight - 255, 444);
    const avail = Math.max(220, Math.floor(Math.min(maxW, maxH)));
    tilePx = Math.floor(avail / gridSize);
    const exactBoard = tilePx * gridSize;
    const inner = $('boardInner');
    inner.style.width = `${exactBoard}px`;
    inner.style.height = `${exactBoard}px`;
    return exactBoard;
  }

  function startLevel(lvl, customUrl = null) {
    currentLevel = lvl;
    gridSize = lvl ? lvl.grid : 3;
    activeImgUrl = customUrl || lvl.getUri();
    $('gameTitle').textContent = lvl ? `LVL ${lvl.num} • ${lvl.name}` : 'CUSTOM PHOTO';
    $('metaDiff').textContent = lvl ? `${lvl.diff} • ${lvl.grid}×${lvl.grid} SLIDE` : 'CUSTOM • 3×3 SLIDE';
    showScreen('gameScreen');
    initSlidingBoard();
  }

  function initSlidingBoard() {
    clearInterval(timerId);
    moves = 0; seconds = 0; isSolvedLock = false; lastMovedVal = -1;
    updateHud();
    timerId = setInterval(() => { seconds++; updateHud(); }, 1000);

    const N = gridSize;
    const total = N * N;
    board = Array.from({ length: total }, (_, i) => (i === total - 1 ? -1 : i));
    emptyPos = total - 1;

    // Guaranteed solvable shuffle with visited-state anti-backtrack
    const targetSteps = currentLevel ? currentLevel.shuffles : 24;
    const visited = new Set([board.join(',')]);
    let prevEmpty = -1;

    for (let s = 0; s < targetSteps; s++) {
      const nbrs = getNeighbors(emptyPos).filter(n => n !== prevEmpty);
      let chosen = -1;
      // Prefer unvisited states so difficulty stays accurate
      const fresh = [];
      for (const n of nbrs) {
        const copy = board.slice();
        copy[emptyPos] = copy[n];
        copy[n] = -1;
        if (!visited.has(copy.join(','))) fresh.push(n);
      }
      const pool = fresh.length ? fresh : nbrs;
      chosen = pool[Math.floor(Math.random() * pool.length)];
      board[emptyPos] = board[chosen];
      board[chosen] = -1;
      prevEmpty = emptyPos;
      emptyPos = chosen;
      visited.add(board.join(','));
    }

    if (isSolved()) {
      const n = getNeighbors(emptyPos)[0];
      board[emptyPos] = board[n];
      board[n] = -1;
      emptyPos = n;
    }

    buildBoardDOM();
    syncTilePositions();

    if (currentLevel && currentLevel.num === 1) {
      $('guideBanner').textContent = '✨ Level 1 (Very Easy): Swipe the glowing tile into OPEN!';
      setTimeout(showSmartHint, 250);
    } else {
      $('guideBanner').textContent = '👆 Swipe or tap any tile next to OPEN — one by one!';
    }
  }

  function buildBoardDOM() {
    const exactBoard = computeBoardSize();
    const inner = $('boardInner');
    inner.classList.remove('solved');
    inner.innerHTML = '';
    tileNodes = {};
    const N = gridSize;

    // 1. Clean OPEN slot indicator
    emptySlotEl = document.createElement('div');
    emptySlotEl.className = 'empty-slot';
    emptySlotEl.style.width = `${tilePx}px`;
    emptySlotEl.style.height = `${tilePx}px`;
    emptySlotEl.innerHTML = '<div class="empty-slot-box">OPEN</div>';
    inner.appendChild(emptySlotEl);

    // 2. N*N - 1 Sliding Tiles sliced via exact integer-pixel CSS background
    for (let val = 0; val < N * N - 1; val++) {
      const origR = Math.floor(val / N);
      const origC = val % N;

      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.style.width = `${tilePx}px`;
      tile.style.height = `${tilePx}px`;
      tile.dataset.val = val;

      const face = document.createElement('div');
      face.className = 'tile-face';
      face.style.backgroundImage = `url("${activeImgUrl}")`;
      face.style.backgroundSize = `${exactBoard}px ${exactBoard}px`;
      face.style.backgroundPosition = `${-origC * tilePx}px ${-origR * tilePx}px`;

      const numBadge = document.createElement('span');
      numBadge.className = 'tile-num';
      numBadge.textContent = val + 1;

      const arrow = document.createElement('div');
      arrow.className = 'hint-arrow';

      face.appendChild(numBadge);
      face.appendChild(arrow);
      tile.appendChild(face);
      inner.appendChild(tile);
      tileNodes[val] = tile;
    }

    // 3. Final corner tile revealed cleanly on victory
    const lr = N - 1, lc = N - 1;
    finalPieceEl = document.createElement('div');
    finalPieceEl.className = 'final-piece';
    finalPieceEl.style.width = `${tilePx}px`;
    finalPieceEl.style.height = `${tilePx}px`;
    finalPieceEl.style.transform = `translate3d(${lc * tilePx}px, ${lr * tilePx}px, 0)`;
    finalPieceEl.style.backgroundImage = `url("${activeImgUrl}")`;
    finalPieceEl.style.backgroundSize = `${exactBoard}px ${exactBoard}px`;
    finalPieceEl.style.backgroundPosition = `${-lc * tilePx}px ${-lr * tilePx}px`;
    inner.appendChild(finalPieceEl);
  }

  function syncTilePositions() {
    const N = gridSize;
    const nbrs = new Set(getNeighbors(emptyPos));
    const er = Math.floor(emptyPos / N), ec = emptyPos % N;
    emptySlotEl.style.transform = `translate3d(${ec * tilePx}px, ${er * tilePx}px, 0)`;

    for (let pos = 0; pos < N * N; pos++) {
      const val = board[pos];
      if (val === -1) continue;
      const r = Math.floor(pos / N), c = pos % N;
      const el = tileNodes[val];
      el.style.transform = `translate3d(${c * tilePx}px, ${r * tilePx}px, 0)`;
      el.dataset.pos = pos;
      el.classList.toggle('movable', nbrs.has(pos));
      el.classList.remove('hinted');
    }
  }

  function slidePosIntoEmpty(pos) {
    if (isSolvedLock) return false;
    if (!getNeighbors(emptyPos).includes(pos)) return false;

    const val = board[pos];
    board[emptyPos] = val;
    board[pos] = -1;
    emptyPos = pos;
    lastMovedVal = val;
    moves++;
    SFX.slide();
    updateHud();
    syncTilePositions();

    if (isSolved()) {
      isSolvedLock = true;
      handleWin();
    }
    return true;
  }

  function slideByDirection(dr, dc) {
    if (isSolvedLock) return false;
    const N = gridSize;
    const er = Math.floor(emptyPos / N), ec = emptyPos % N;
    const tr = er - dr, tc = ec - dc;
    if (tr < 0 || tr >= N || tc < 0 || tc >= N) {
      SFX.bump();
      return false;
    }
    return slidePosIntoEmpty(tr * N + tc);
  }

  // Unified Single-Pointer Swipe + Tap Handler (Zero double-triggers)
  (function bindSwipe() {
    const inner = $('boardInner');
    let ptrId = null, sx = 0, sy = 0, startPos = -1, didSwipe = false;

    inner.addEventListener('pointerdown', e => {
      if (!e.isPrimary || isSolvedLock) return;
      ptrId = e.pointerId;
      sx = e.clientX; sy = e.clientY;
      didSwipe = false;
      const tileEl = e.target.closest('.tile');
      startPos = tileEl ? parseInt(tileEl.dataset.pos, 10) : -1;
      try { inner.setPointerCapture(ptrId); } catch (err) {}
    });

    inner.addEventListener('pointermove', e => {
      if (e.pointerId !== ptrId || didSwipe || isSolvedLock) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;

      let dr = 0, dc = 0;
      if (Math.abs(dx) > Math.abs(dy)) dc = dx > 0 ? 1 : -1;
      else dr = dy > 0 ? 1 : -1;
      didSwipe = true;

      if (startPos !== -1 && getNeighbors(emptyPos).includes(startPos)) {
        const sr = Math.floor(startPos / gridSize), sc = startPos % gridSize;
        const er = Math.floor(emptyPos / gridSize), ec = emptyPos % gridSize;
        if (sr + dr === er && sc + dc === ec) {
          slidePosIntoEmpty(startPos);
          return;
        }
      }
      slideByDirection(dr, dc);
    });

    function finishPtr(e) {
      if (e.pointerId !== ptrId) return;
      if (!didSwipe && startPos !== -1 && !isSolvedLock) {
        if (!slidePosIntoEmpty(startPos)) SFX.bump();
      }
      ptrId = null;
      startPos = -1;
    }
    inner.addEventListener('pointerup', finishPtr);
    inner.addEventListener('pointercancel', finishPtr);
  })();

  // Keyboard support
  window.addEventListener('keydown', e => {
    if (!$('gameScreen').classList.contains('active') || isSolvedLock) return;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); slideByDirection(-1, 0); }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); slideByDirection(1, 0); }
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); slideByDirection(0, -1); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); slideByDirection(0, 1); }
  });

  // Resize listener to keep exact integer pixels crisp on orientation change
  window.addEventListener('resize', () => {
    if ($('gameScreen').classList.contains('active') && Object.keys(tileNodes).length) {
      const exactBoard = computeBoardSize();
      const N = gridSize;
      emptySlotEl.style.width = `${tilePx}px`;
      emptySlotEl.style.height = `${tilePx}px`;
      for (let val = 0; val < N * N - 1; val++) {
        const el = tileNodes[val];
        const origR = Math.floor(val / N), origC = val % N;
        el.style.width = `${tilePx}px`;
        el.style.height = `${tilePx}px`;
        const face = el.querySelector('.tile-face');
        face.style.backgroundSize = `${exactBoard}px ${exactBoard}px`;
        face.style.backgroundPosition = `${-origC * tilePx}px ${-origR * tilePx}px`;
      }
      if (finalPieceEl) {
        const lr = N - 1, lc = N - 1;
        finalPieceEl.style.width = `${tilePx}px`;
        finalPieceEl.style.height = `${tilePx}px`;
        finalPieceEl.style.transform = `translate3d(${lc * tilePx}px, ${lr * tilePx}px, 0)`;
        finalPieceEl.style.backgroundSize = `${exactBoard}px ${exactBoard}px`;
        finalPieceEl.style.backgroundPosition = `${-lc * tilePx}px ${-lr * tilePx}px`;
      }
      syncTilePositions();
    }
  });

  function updateHud() {
    $('hudMoves').textContent = `${moves} moves`;
    const m = String(Math.floor(seconds / 60)).padStart(2, '0');
    const s = String(seconds % 60).padStart(2, '0');
    $('hudTime').textContent = `${m}:${s}`;
  }

  function showSmartHint() {
    if (isSolvedLock) return;
    SFX.hint();
    const N = gridSize;
    const nbrs = getNeighbors(emptyPos);
    const er = Math.floor(emptyPos / N), ec = emptyPos % N;
    let bestPos = nbrs[0], bestScore = Infinity;

    nbrs.forEach(p => {
      const val = board[p];
      const gr = Math.floor(val / N), gc = val % N;
      const cr = Math.floor(p / N), cc = p % N;
      const before = Math.abs(cr - gr) + Math.abs(cc - gc);
      const after = Math.abs(er - gr) + Math.abs(ec - gc);
      let score = (after - before) * 10;
      if (val === lastMovedVal) score += 25;
      if (score < bestScore) { bestScore = score; bestPos = p; }
    });

    const val = board[bestPos];
    const el = tileNodes[val];
    if (!el) return;
    const tr = Math.floor(bestPos / N), tc = bestPos % N;
    const arrow = er < tr ? '↑' : er > tr ? '↓' : ec < tc ? '←' : '→';
    el.querySelector('.hint-arrow').textContent = arrow;
    el.classList.add('hinted');
    $('guideBanner').textContent = `💡 Hint: Swipe tile #${val + 1} ${arrow} into OPEN!`;
    setTimeout(() => el.classList.remove('hinted'), 2000);
  }

  function handleWin() {
    clearInterval(timerId);
    SFX.win();
    $('boardInner').classList.add('solved');
    if (finalPieceEl) finalPieceEl.classList.add('show');
    $('guideBanner').textContent = '🎉 AWESOME! Complete Artwork Restored!';
    launchConfetti();

    const par = currentLevel ? Math.max(4, Math.round(currentLevel.shuffles * 1.6)) : 35;
    const stars = moves <= par ? 3 : (moves <= par * 2.2 ? 2 : 1);

    if (currentLevel) {
      progress.stars[currentLevel.num] = Math.max(progress.stars[currentLevel.num] || 0, stars);
      if (currentLevel.num >= progress.unlocked && progress.unlocked < 50) {
        progress.unlocked = currentLevel.num + 1;
      }
      saveProgress();
    }

    setTimeout(() => {
      $('winStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      $('winSummary').textContent = `${currentLevel ? currentLevel.name : 'Custom Photo'} • ${moves} moves (${$('hudTime').textContent})`;
      $('btnNextLevel').style.display = (currentLevel && currentLevel.num < 50) ? 'inline-flex' : 'none';
      $('winModal').classList.add('show');
    }, 620);
  }

  // Buttons & Controls
  $('btnPlayNow').addEventListener('click', () => {
    SFX.click();
    startLevel(LEVELS[Math.min(progress.unlocked, 50) - 1]);
  });
  $('btnOpenLevels').addEventListener('click', () => {
    SFX.click(); showScreen('levelsScreen'); renderLevels();
  });
  $('btnLevelsBack').addEventListener('click', () => { SFX.click(); showScreen('homeScreen'); });
  $('btnGameBack').addEventListener('click', () => {
    clearInterval(timerId); SFX.click(); showScreen('levelsScreen'); renderLevels();
  });
  $('levelTabs').addEventListener('click', e => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    SFX.click();
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    $('levelsScroll').scrollTop = 0;
    renderLevels();
  });

  $('ctrlHint').addEventListener('click', showSmartHint);
  $('ctrlPeek').addEventListener('click', () => {
    SFX.click();
    $('peekTitle').textContent = currentLevel ? `Level ${currentLevel.num}: ${currentLevel.name}` : 'Custom Photo';
    $('peekImg').src = activeImgUrl;
    $('peekModal').classList.add('show');
  });
  $('ctrlNums').addEventListener('click', () => {
    SFX.click();
    const on = $('boardInner').classList.toggle('show-nums');
    $('ctrlNums').classList.toggle('active', on);
  });
  $('ctrlRestart').addEventListener('click', () => { SFX.click(); initSlidingBoard(); });
  $('ctrlHelp').addEventListener('click', () => { SFX.click(); $('helpModal').classList.add('show'); });

  $('btnCustomPhoto').addEventListener('click', () => { SFX.click(); $('photoInput').click(); });
  $('photoInput').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => startLevel(null, reader.result);
    reader.readAsDataURL(f);
  });

  $('btnOpenSettings').addEventListener('click', () => {
    SFX.click();
    resetConfirmArmed = false;
    $('btnResetProgress').textContent = '🗑️ Reset Progress';
    $('settingsModal').classList.add('show');
  });
  $('sfxToggle').addEventListener('change', e => { SFX.enabled = e.target.checked; });
  $('volRange').addEventListener('input', e => { SFX.vol = parseFloat(e.target.value); });
  $('btnUnlockAll').addEventListener('click', () => {
    SFX.win(); progress.unlocked = 50; saveProgress();
    closeModal('settingsModal'); showScreen('levelsScreen'); renderLevels();
    showToast('🔓 All 50 Offline Levels Unlocked!');
  });
  $('btnResetProgress').addEventListener('click', () => {
    if (!resetConfirmArmed) {
      resetConfirmArmed = true;
      $('btnResetProgress').textContent = '⚠️ Tap Again to Confirm Reset';
      return;
    }
    progress = { unlocked: 1, stars: {} };
    saveProgress();
    closeModal('settingsModal');
    showToast('Progress reset to Level 1');
  });
  $('btnNextLevel').addEventListener('click', () => {
    closeModal('winModal');
    if (currentLevel && currentLevel.num < 50) startLevel(LEVELS[currentLevel.num]);
  });
  $('btnReplayLevel').addEventListener('click', () => {
    closeModal('winModal'); initSlidingBoard();
  });

  // 3D Synthwave Neon Background
  (function initBg() {
    const canvas = $('bgCanvas');
    const ctx = canvas.getContext('2d');
    let w, h, offset = 0;
    const sparks = Array.from({ length: 40 }, () => ({
      x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2,
      vy: 0.0004 + Math.random() * 0.001, c: Math.random() > 0.45 ? '#00f2fe' : '#ffd166'
    }));
    function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
    window.addEventListener('resize', resize);
    resize();
    function loop() {
      ctx.fillStyle = '#060914';
      ctx.fillRect(0, 0, w, h);
      const horizon = h * 0.54;
      const g = ctx.createLinearGradient(0, 0, 0, horizon);
      g.addColorStop(0, '#060914'); g.addColorStop(1, '#111b3d');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, horizon);

      offset = (offset + 0.6) % 40;
      ctx.strokeStyle = 'rgba(0, 242, 254, 0.2)';
      ctx.lineWidth = 1;
      for (let i = -12; i <= 12; i++) {
        ctx.beginPath(); ctx.moveTo(w / 2 + i * 28, horizon); ctx.lineTo(w / 2 + i * 170, h); ctx.stroke();
      }
      for (let y = 0; y < 12; y++) {
        const p = (y * 40 + offset) / 480;
        const yy = horizon + Math.pow(p, 2.2) * (h - horizon);
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(w, yy); ctx.stroke();
      }
      sparks.forEach(s => {
        s.y -= s.vy;
        if (s.y < 0) { s.y = 1; s.x = Math.random(); }
        ctx.fillStyle = s.c; ctx.globalAlpha = 0.6;
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(loop);
    }
    loop();
  })();

  // Confetti
  function launchConfetti() {
    const c = $('confettiCanvas');
    const ctx = c.getContext('2d');
    c.width = window.innerWidth; c.height = window.innerHeight;
    const pieces = Array.from({ length: 90 }, () => ({
      x: Math.random() * c.width, y: -20 - Math.random() * 140,
      vx: (Math.random() - 0.5) * 4.5, vy: 3 + Math.random() * 4.2,
      s: 6 + Math.random() * 6, a: Math.random() * 6,
      col: ['#00f2fe', '#ffd166', '#22c55e', '#fb7185', '#ffffff'][Math.floor(Math.random() * 5)]
    }));
    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, c.width, c.height);
      pieces.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.a += 0.1;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
        ctx.fillStyle = p.col;
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
        ctx.restore();
      });
      if (++frames < 130) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, c.width, c.height);
    }
    tick();
  }

  // Register Service Worker when hosted over HTTP/HTTPS (gracefully skipped on file://)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  updateHomeStats();
})();
