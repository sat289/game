(function () {
  'use strict';

  function svgToUri(svgStr) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr.trim());
  }

  // 50-LEVEL PROGRESSION:
  // Levels 1-2   : 2x2 VERY EASY (ONLY 2 LEVELS!)
  // Levels 3-15  : 3x3 EASY (13 levels)
  // Levels 16-30 : 4x4 MEDIUM (15 levels)
  // Levels 31-42 : 5x5 HARD (12 levels)
  // Levels 43-50 : 6x6 MASTER (8 levels)
  const LEVEL_SCHEDULE = [
    // ONLY 2 LEVELS ARE 2x2!
    { num: 1,  cat: 'hero',   imgId: 1,  grid: 2, diff: 'VERY EASY', shuffles: 2 },
    { num: 2,  cat: 'hero',   imgId: 2,  grid: 2, diff: 'VERY EASY', shuffles: 4 },
    // Levels 3-15: 3x3 EASY
    { num: 3,  cat: 'nature', imgId: 1,  grid: 3, diff: 'EASY', shuffles: 7 },
    { num: 4,  cat: 'hero',   imgId: 3,  grid: 3, diff: 'EASY', shuffles: 9 },
    { num: 5,  cat: 'hero',   imgId: 4,  grid: 3, diff: 'EASY', shuffles: 12 },
    { num: 6,  cat: 'hero',   imgId: 5,  grid: 3, diff: 'EASY', shuffles: 15 },
    { num: 7,  cat: 'hero',   imgId: 6,  grid: 3, diff: 'EASY', shuffles: 18 },
    { num: 8,  cat: 'nature', imgId: 2,  grid: 3, diff: 'EASY', shuffles: 21 },
    { num: 9,  cat: 'hero',   imgId: 7,  grid: 3, diff: 'EASY', shuffles: 25 },
    { num: 10, cat: 'hero',   imgId: 8,  grid: 3, diff: 'EASY', shuffles: 28 },
    { num: 11, cat: 'nature', imgId: 3,  grid: 3, diff: 'EASY', shuffles: 32 },
    { num: 12, cat: 'hero',   imgId: 9,  grid: 3, diff: 'EASY', shuffles: 35 },
    { num: 13, cat: 'hero',   imgId: 10, grid: 3, diff: 'EASY', shuffles: 39 },
    { num: 14, cat: 'nature', imgId: 4,  grid: 3, diff: 'EASY', shuffles: 43 },
    { num: 15, cat: 'hero',   imgId: 11, grid: 3, diff: 'EASY', shuffles: 48 },
    // Levels 16-30: 4x4 MEDIUM
    { num: 16, cat: 'hero',   imgId: 12, grid: 4, diff: 'MEDIUM', shuffles: 24 },
    { num: 17, cat: 'nature', imgId: 5,  grid: 4, diff: 'MEDIUM', shuffles: 30 },
    { num: 18, cat: 'hero',   imgId: 13, grid: 4, diff: 'MEDIUM', shuffles: 36 },
    { num: 19, cat: 'hero',   imgId: 14, grid: 4, diff: 'MEDIUM', shuffles: 42 },
    { num: 20, cat: 'nature', imgId: 6,  grid: 4, diff: 'MEDIUM', shuffles: 48 },
    { num: 21, cat: 'hero',   imgId: 15, grid: 4, diff: 'MEDIUM', shuffles: 55 },
    { num: 22, cat: 'nature', imgId: 7,  grid: 4, diff: 'MEDIUM', shuffles: 62 },
    { num: 23, cat: 'hero',   imgId: 16, grid: 4, diff: 'MEDIUM', shuffles: 70 },
    { num: 24, cat: 'nature', imgId: 8,  grid: 4, diff: 'MEDIUM', shuffles: 78 },
    { num: 25, cat: 'hero',   imgId: 17, grid: 4, diff: 'MEDIUM', shuffles: 86 },
    { num: 26, cat: 'nature', imgId: 9,  grid: 4, diff: 'MEDIUM', shuffles: 94 },
    { num: 27, cat: 'hero',   imgId: 18, grid: 4, diff: 'MEDIUM', shuffles: 102 },
    { num: 28, cat: 'nature', imgId: 10, grid: 4, diff: 'MEDIUM', shuffles: 110 },
    { num: 29, cat: 'hero',   imgId: 19, grid: 4, diff: 'MEDIUM', shuffles: 118 },
    { num: 30, cat: 'hero',   imgId: 20, grid: 4, diff: 'MEDIUM', shuffles: 126 },
    // Levels 31-42: 5x5 HARD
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
    // Levels 43-50: 6x6 MASTER
    { num: 43, cat: 'hero',   imgId: 27, grid: 6, diff: 'MASTER', shuffles: 145 },
    { num: 44, cat: 'nature', imgId: 17, grid: 6, diff: 'MASTER', shuffles: 165 },
    { num: 45, cat: 'hero',   imgId: 28, grid: 6, diff: 'MASTER', shuffles: 185 },
    { num: 46, cat: 'nature', imgId: 18, grid: 6, diff: 'MASTER', shuffles: 205 },
    { num: 47, cat: 'hero',   imgId: 29, grid: 6, diff: 'MASTER', shuffles: 225 },
    { num: 48, cat: 'nature', imgId: 19, grid: 6, diff: 'MASTER', shuffles: 245 },
    { num: 49, cat: 'hero',   imgId: 30, grid: 6, diff: 'MASTER', shuffles: 270 },
    { num: 50, cat: 'nature', imgId: 20, grid: 6, diff: 'MASTER', shuffles: 300 },
  ];

  const codeUriCache = {};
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
      online: art.online,
      thumb: art.thumb,
      posY: art.posY,
      getCodeUri() {
        const key = `${item.cat}_${item.imgId}`;
        if (!codeUriCache[key]) codeUriCache[key] = svgToUri(art.svg);
        return codeUriCache[key];
      }
    };
  });

  // Safe Storage
  const memStore = {};
  const Storage = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return memStore[k] || null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { memStore[k] = v; } }
  };

  function vibrate(pattern) {
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
  }

  // Studio Web Audio SFX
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
    click() { this.tone(560, 0.05, 'triangle', 0.14, 390); },
    slide() { this.tone(310, 0.085, 'sine', 0.21, 560); },
    lock(streak) {
      const base = 660 + Math.min(streak, 6) * 65;
      this.tone(base, 0.12, 'triangle', 0.22, base * 1.25);
    },
    bump()  { this.tone(145, 0.075, 'square', 0.08, 100); },
    hint()  { this.tone(740, 0.13, 'triangle', 0.18, 1020); },
    win() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.28, 'triangle', 0.22), i * 75);
      });
    }
  };

  // State
  let progress = { unlocked: 1, stars: {} };
  try {
    const saved = JSON.parse(Storage.get('stgames_hybrid50_v3') || 'null');
    if (saved && typeof saved.unlocked === 'number') progress = saved;
  } catch (e) {}

  // 'auto' = Real HD online + Coded SVG offline; 'offline' = Always Coded SVG
  let imageMode = Storage.get('stgames_img_mode') || 'auto';

  let currentLevel = null;
  let activeImgUrl = '';
  let activeImgMeta = { natW: 600, natH: 600, posY: 0.5, isReal: false };
  let gridSize = 2;
  let tilePx = 140;
  let board = [];
  let emptyPos = 0;
  let tileNodes = {};
  let emptySlotEl = null;
  let finalPieceEl = null;
  let moves = 0;
  let seconds = 0;
  let lockStreak = 0;
  let timerId = null;
  let isSolvedLock = false;
  let lastMovedVal = -1;
  let activeFilter = 'all';
  let resetConfirmArmed = false;
  let thumbObserver = null;

  const $ = id => document.getElementById(id);

  function shouldTryOnline() {
    return imageMode === 'auto' && navigator.onLine !== false;
  }

  function updateNetworkBadges() {
    const online = shouldTryOnline();
    const label = online ? 'ONLINE • REAL HD' : (imageMode === 'offline' ? 'CODE MODE • OFFLINE' : 'OFFLINE • CODE ART');
    ['homeNetPill', 'gameNetPill'].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.className = 'net-pill ' + (online ? 'online' : 'offline');
      el.innerHTML = `<span class="net-dot"></span>${label}`;
    });
  }

  window.addEventListener('online', () => {
    updateNetworkBadges();
    showToast('🟢 Back Online — Real HD Images Active!');
    if ($('levelsScreen').classList.contains('active')) renderLevels();
  });
  window.addEventListener('offline', () => {
    updateNetworkBadges();
    showToast('⚡ Offline Mode — Switched to Coded Artworks!');
  });

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  }

  function spawnFloatText(x, y, text, color = '#ffd166') {
    const el = document.createElement('div');
    el.className = 'float-pop';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 880);
  }

  window.closeModal = id => $(id).classList.remove('show');
  window.showScreen = id => {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    $(id).classList.add('active');
  };

  function saveProgress() {
    Storage.set('stgames_hybrid50_v3', JSON.stringify(progress));
    updateHomeStats();
  }
  function totalStars() {
    return Object.values(progress.stars).reduce((a, b) => a + b, 0);
  }
  function completedCount() {
    return Object.keys(progress.stars).length;
  }
  function updateHomeStats() {
    const ts = totalStars();
    const done = completedCount();
    $('homeStars').textContent = `★ ${ts} / 150`;
    $('homeUnlocked').textContent = `${progress.unlocked} / 50`;
    $('levelsStarCount').textContent = `★ ${ts}`;
    $('levelsProgText').textContent = `${done} / 50 Cleared`;
    $('levelsProgFill').style.width = `${Math.max(2, Math.round((done / 50) * 100))}%`;
    $('btnPlayNow').textContent = `▶ PLAY LEVEL ${Math.min(progress.unlocked, 50)}`;
    updateNetworkBadges();
  }

  // ============================================================================
  // PARTICLE, SHOCKWAVE & FIREWORKS FX ENGINE (#fxCanvas)
  // ============================================================================
  const FX = (function () {
    const canvas = $('fxCanvas');
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0;
    const particles = [];
    const rings = [];
    let running = false;

    function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
    window.addEventListener('resize', resize);
    resize();

    function ensureLoop() {
      if (running) return;
      running = true;
      requestAnimationFrame(tick);
    }

    function burst(x, y, count = 14, colors = ['#00f2fe', '#ffd166', '#ffffff'], speed = 4.2) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const spd = (0.4 + Math.random() * 0.85) * speed;
        particles.push({
          x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          r: 2.2 + Math.random() * 3.2, life: 1, decay: 0.025 + Math.random() * 0.025,
          gravity: 0.07, shape: Math.random() > 0.45 ? 'circle' : 'rect',
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2,
          col: colors[Math.floor(Math.random() * colors.length)]
        });
      }
      ensureLoop();
    }

    function ring(x, y, maxR = 70, col = '#00f2fe', lineW = 3.5) {
      rings.push({ x, y, r: 8, maxR, life: 1, col, lineW });
      ensureLoop();
    }

    function fireworks() {
      // Center golden shockwave
      ring(w / 2, h / 2, Math.min(w, h) * 0.48, '#ffd166', 6);
      setTimeout(() => ring(w / 2, h / 2, Math.min(w, h) * 0.36, '#00f2fe', 4), 110);

      // Multi-burst fireworks
      const spots = [
        [w * 0.25, h * 0.30], [w * 0.75, h * 0.28], [w * 0.5, h * 0.22],
        [w * 0.32, h * 0.48], [w * 0.68, h * 0.46]
      ];
      spots.forEach(([sx, sy], idx) => {
        setTimeout(() => {
          burst(sx, sy, 28, ['#00f2fe', '#ffd166', '#f72585', '#22c55e', '#ffffff'], 6.5);
          ring(sx, sy, 85, idx % 2 === 0 ? '#ffd166' : '#f72585', 3);
        }, idx * 140);
      });

      // Falling confetti stream
      for (let i = 0; i < 80; i++) {
        particles.push({
          x: Math.random() * w, y: -20 - Math.random() * 180,
          vx: (Math.random() - 0.5) * 3.5, vy: 2.5 + Math.random() * 4,
          r: 5 + Math.random() * 4, life: 1.5, decay: 0.0085,
          gravity: 0.04, shape: 'rect', rot: Math.random() * 6, vr: 0.12,
          col: ['#00f2fe', '#ffd166', '#f72585', '#22c55e', '#ffffff'][i % 5]
        });
      }
      ensureLoop();
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.r += (rg.maxR - rg.r) * 0.16;
        rg.life -= 0.042;
        if (rg.life <= 0) { rings.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.max(0, rg.life);
        ctx.strokeStyle = rg.col;
        ctx.lineWidth = rg.lineW * rg.life;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.vy += p.gravity; p.rot += p.vr;
        p.life -= p.decay;
        if (p.life <= 0 || p.y > h + 40) { particles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life);
        ctx.fillStyle = p.col;
        ctx.translate(p.x, p.y);
        if (p.shape === 'circle') {
          ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.rotate(p.rot);
          ctx.fillRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1);
        }
        ctx.restore();
      }
      if (particles.length || rings.length) requestAnimationFrame(tick);
      else running = false;
    }

    return { burst, ring, fireworks };
  })();

  // ============================================================================
  // LEVELS SCREEN (INSTANT CODED SVG + LAZY ONLINE REAL HD CROSSFADE)
  // ============================================================================
  let thumbQueue = [];
  let activeThumbLoads = 0;

  function pumpThumbQueue() {
    while (activeThumbLoads < 4 && thumbQueue.length) {
      const { img, url } = thumbQueue.shift();
      if (!img.isConnected) continue;
      activeThumbLoads++;
      const done = () => { activeThumbLoads--; pumpThumbQueue(); };
      img.onload = () => { img.classList.add('loaded'); done(); };
      img.onerror = done;
      img.src = url;
    }
  }

  window.renderLevels = function () {
    const grid = $('levelsGrid');
    grid.innerHTML = '';
    thumbQueue = [];
    if (thumbObserver) { thumbObserver.disconnect(); thumbObserver = null; }

    const tryOnline = shouldTryOnline();
    if (tryOnline && 'IntersectionObserver' in window) {
      thumbObserver = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            const img = en.target;
            thumbObserver.unobserve(img);
            const url = img.dataset.src;
            if (url) { thumbQueue.push({ img, url }); pumpThumbQueue(); }
          }
        });
      }, { root: $('levelsScroll'), rootMargin: '140px' });
    }

    let renderIdx = 0;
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
      btn.style.animationDelay = `${Math.min(renderIdx++, 14) * 28}ms`;

      const codeUri = lvl.getCodeUri();
      const objPosCss = lvl.cat === 'hero' ? '50% 18%' : '50% 50%';

      btn.innerHTML = `
        <div class="lvl-thumb" style="background-image:url('${codeUri}')">
          ${tryOnline ? `<img class="real-thumb" data-src="${lvl.thumb}" alt="${lvl.name}" style="object-position:${objPosCss}" />` : ''}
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

      if (tryOnline) {
        const realImg = btn.querySelector('img.real-thumb');
        if (thumbObserver) thumbObserver.observe(realImg);
        else { thumbQueue.push({ img: realImg, url: lvl.thumb }); pumpThumbQueue(); }
      }

      btn.addEventListener('click', () => {
        SFX.click();
        if (!unlocked) {
          vibrate(20);
          showToast(`Beat Level ${lvl.num - 1} first — or Unlock All in Settings!`);
          return;
        }
        startLevel(lvl);
      });
      grid.appendChild(btn);
    });
  };

  // ============================================================================
  // HYBRID IMAGE RESOLVER (ONLINE REAL HD -> AUTOMATIC OFFLINE SVG FALLBACK)
  // ============================================================================
  function loadLevelImage(lvl, customUrl, onReady) {
    if (customUrl) {
      const im = new Image();
      im.onload = () => onReady(customUrl, { natW: im.naturalWidth || 600, natH: im.naturalHeight || 600, posY: 0.5, isReal: true });
      im.onerror = () => onReady(customUrl, { natW: 600, natH: 600, posY: 0.5, isReal: true });
      im.src = customUrl;
      return;
    }

    // Offline or Forced Code Mode -> Instant 0ms Coded SVG!
    if (!shouldTryOnline()) {
      onReady(lvl.getCodeUri(), { natW: 600, natH: 600, posY: 0.5, isReal: false });
      return;
    }

    // Online -> Attempt Real HD Photo with 4-second timeout + seamless SVG fallback
    $('boardLoader').classList.add('show');
    $('loaderMsg').textContent = `Loading Real HD: ${lvl.name}...`;

    let settled = false;
    const im = new Image();
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      $('boardLoader').classList.remove('show');
      showToast('⚡ Slow network — loaded Offline Coded Artwork!');
      onReady(lvl.getCodeUri(), { natW: 600, natH: 600, posY: 0.5, isReal: false });
    }, 4000);

    im.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      $('boardLoader').classList.remove('show');
      onReady(lvl.online, {
        natW: im.naturalWidth || 800,
        natH: im.naturalHeight || 800,
        posY: lvl.posY,
        isReal: true
      });
    };

    im.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      $('boardLoader').classList.remove('show');
      showToast('⚡ Offline — loaded Coded Artwork!');
      onReady(lvl.getCodeUri(), { natW: 600, natH: 600, posY: 0.5, isReal: false });
    };

    im.src = lvl.online;
  }

  // Exact CSS background cover geometry (zero stretching for vertical hero portraits!)
  function computeCoverGeometry(exactBoard) {
    const { natW, natH, posY } = activeImgMeta;
    const ratio = (natW || 600) / (natH || 600);
    let bgW = exactBoard, bgH = exactBoard, offX = 0, offY = 0;
    if (ratio > 1) {
      bgH = exactBoard;
      bgW = Math.round(exactBoard * ratio);
      offX = Math.round((bgW - exactBoard) * 0.5);
    } else if (ratio < 1) {
      bgW = exactBoard;
      bgH = Math.round(exactBoard / ratio);
      offY = Math.round((bgH - exactBoard) * posY);
    }
    return { bgW, bgH, offX, offY };
  }

  function applyTileBackground(el, origR, origC, geom) {
    el.style.backgroundImage = `url("${activeImgUrl}")`;
    el.style.backgroundSize = `${geom.bgW}px ${geom.bgH}px`;
    el.style.backgroundPosition = `${-origC * tilePx - geom.offX}px ${-origR * tilePx - geom.offY}px`;
  }

  // ============================================================================
  // SLIDING PUZZLE ENGINE
  // ============================================================================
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

  function computeBoardSize() {
    const maxW = Math.min(window.innerWidth - 36, 444);
    const maxH = Math.min(window.innerHeight - 262, 444);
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
    $('gameTitle').textContent = lvl ? `LVL ${lvl.num} • ${lvl.name}` : 'CUSTOM PHOTO';
    $('metaDiff').textContent = lvl ? `${lvl.diff} • ${lvl.grid}×${lvl.grid}` : 'CUSTOM • 3×3';
    $('boardWrap').classList.remove('victory-glow');
    showScreen('gameScreen');
    computeBoardSize();

    loadLevelImage(lvl, customUrl, (url, meta) => {
      activeImgUrl = url;
      activeImgMeta = meta;
      const pill = $('gameNetPill');
      if (pill) {
        pill.className = 'net-pill ' + (meta.isReal ? 'online' : 'offline');
        pill.innerHTML = `<span class="net-dot"></span>${meta.isReal ? 'REAL HD PHOTO' : 'CODED OFFLINE ART'}`;
      }
      initSlidingBoard();
    });
  }

  function initSlidingBoard() {
    clearInterval(timerId);
    moves = 0; seconds = 0; lockStreak = 0; isSolvedLock = false; lastMovedVal = -1;
    $('boardWrap').classList.remove('victory-glow');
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
      const fresh = [];
      for (const n of nbrs) {
        const copy = board.slice();
        copy[emptyPos] = copy[n];
        copy[n] = -1;
        if (!visited.has(copy.join(','))) fresh.push(n);
      }
      const pool = fresh.length ? fresh : nbrs;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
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

    if (currentLevel && currentLevel.num <= 2) {
      $('guideBanner').textContent = `✨ Level ${currentLevel.num} (2×2 Very Easy): Swipe the glowing tile into OPEN!`;
      setTimeout(showSmartHint, 260);
    } else {
      $('guideBanner').textContent = '👆 Swipe or tap any glowing tile next to OPEN — one by one!';
    }
  }

  function buildBoardDOM() {
    const exactBoard = computeBoardSize();
    const geom = computeCoverGeometry(exactBoard);
    const inner = $('boardInner');
    inner.classList.remove('solved');
    inner.innerHTML = '';
    tileNodes = {};
    const N = gridSize;

    // 1. Animated OPEN Slot
    emptySlotEl = document.createElement('div');
    emptySlotEl.className = 'empty-slot';
    emptySlotEl.style.width = `${tilePx}px`;
    emptySlotEl.style.height = `${tilePx}px`;
    emptySlotEl.innerHTML = '<div class="empty-slot-box">OPEN</div>';
    inner.appendChild(emptySlotEl);

    // 2. Sliding Tiles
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
      applyTileBackground(face, origR, origC, geom);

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

    // 3. Final corner tile (revealed on win)
    const lr = N - 1, lc = N - 1;
    finalPieceEl = document.createElement('div');
    finalPieceEl.className = 'final-piece';
    finalPieceEl.style.width = `${tilePx}px`;
    finalPieceEl.style.height = `${tilePx}px`;
    finalPieceEl.style.transform = `translate3d(${lc * tilePx}px, ${lr * tilePx}px, 0)`;
    applyTileBackground(finalPieceEl, lr, lc, geom);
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

  function getCellCenterScreen(pos) {
    const rect = $('boardInner').getBoundingClientRect();
    const r = Math.floor(pos / gridSize), c = pos % gridSize;
    return {
      x: rect.left + (c + 0.5) * tilePx,
      y: rect.top + (r + 0.5) * tilePx
    };
  }

  function triggerBumpFeedback() {
    SFX.bump();
    vibrate(18);
    const wrap = $('boardWrap');
    wrap.classList.remove('shake');
    void wrap.offsetWidth;
    wrap.classList.add('shake');
  }

  function slidePosIntoEmpty(pos) {
    if (isSolvedLock) return false;
    if (!getNeighbors(emptyPos).includes(pos)) return false;

    const destPos = emptyPos;
    const val = board[pos];
    board[destPos] = val;
    board[pos] = -1;
    emptyPos = pos;
    lastMovedVal = val;
    moves++;
    updateHud();
    syncTilePositions();

    const pt = getCellCenterScreen(destPos);
    vibrate(8);

    // Check if tile just landed in its exact solved slot!
    if (destPos === val && !isSolved()) {
      lockStreak++;
      SFX.lock(lockStreak);
      FX.burst(pt.x, pt.y, 18, ['#22c55e', '#ffd166', '#ffffff'], 4.8);
      FX.ring(pt.x, pt.y, tilePx * 0.65, '#ffd166', 3);
      const tileEl = tileNodes[val];
      if (tileEl) {
        tileEl.classList.remove('just-locked');
        void tileEl.offsetWidth;
        tileEl.classList.add('just-locked');
      }
      spawnFloatText(pt.x, pt.y, lockStreak > 1 ? `🔥 ${lockStreak}x PERFECT!` : '✨ LOCKED!', '#86efac');
    } else {
      lockStreak = 0;
      SFX.slide();
      FX.burst(pt.x, pt.y, 10, ['#00f2fe', '#7ef9ff', '#ffffff'], 3.2);
      FX.ring(pt.x, pt.y, tilePx * 0.45, '#00f2fe', 2);
    }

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
      triggerBumpFeedback();
      return false;
    }
    return slidePosIntoEmpty(tr * N + tc);
  }

  // Unified Single-Pointer Swipe + Tap Handler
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
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;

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
        if (!slidePosIntoEmpty(startPos)) triggerBumpFeedback();
      }
      ptrId = null; startPos = -1;
    }
    inner.addEventListener('pointerup', finishPtr);
    inner.addEventListener('pointercancel', finishPtr);
  })();

  window.addEventListener('keydown', e => {
    if (!$('gameScreen').classList.contains('active') || isSolvedLock) return;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); slideByDirection(-1, 0); }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); slideByDirection(1, 0); }
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); slideByDirection(0, -1); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); slideByDirection(0, 1); }
  });

  window.addEventListener('resize', () => {
    if ($('gameScreen').classList.contains('active') && Object.keys(tileNodes).length) {
      const exactBoard = computeBoardSize();
      const geom = computeCoverGeometry(exactBoard);
      const N = gridSize;
      emptySlotEl.style.width = `${tilePx}px`;
      emptySlotEl.style.height = `${tilePx}px`;
      for (let val = 0; val < N * N - 1; val++) {
        const el = tileNodes[val];
        const origR = Math.floor(val / N), origC = val % N;
        el.style.width = `${tilePx}px`;
        el.style.height = `${tilePx}px`;
        applyTileBackground(el.querySelector('.tile-face'), origR, origC, geom);
      }
      if (finalPieceEl) {
        const lr = N - 1, lc = N - 1;
        finalPieceEl.style.width = `${tilePx}px`;
        finalPieceEl.style.height = `${tilePx}px`;
        finalPieceEl.style.transform = `translate3d(${lc * tilePx}px, ${lr * tilePx}px, 0)`;
        applyTileBackground(finalPieceEl, lr, lc, geom);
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
    const pt = getCellCenterScreen(bestPos);
    FX.ring(pt.x, pt.y, tilePx * 0.55, '#ffd166', 3);
    $('guideBanner').textContent = `💡 Hint: Swipe tile #${val + 1} ${arrow} into OPEN!`;
    setTimeout(() => el.classList.remove('hinted'), 2000);
  }

  function handleWin() {
    clearInterval(timerId);
    SFX.win();
    vibrate([30, 40, 70]);
    $('boardInner').classList.add('solved');
    $('boardWrap').classList.add('victory-glow');
    if (finalPieceEl) finalPieceEl.classList.add('show');
    $('guideBanner').textContent = '🏆 SPECTACULAR! Full Picture Restored!';
    FX.fireworks();

    const par = currentLevel ? Math.max(4, Math.round(currentLevel.shuffles * 1.65)) : 35;
    const stars = moves <= par ? 3 : (moves <= par * 2.2 ? 2 : 1);

    if (currentLevel) {
      progress.stars[currentLevel.num] = Math.max(progress.stars[currentLevel.num] || 0, stars);
      if (currentLevel.num >= progress.unlocked && progress.unlocked < 50) {
        progress.unlocked = currentLevel.num + 1;
      }
      saveProgress();
    }

    setTimeout(() => {
      const starsBox = $('winStars');
      starsBox.innerHTML = '';
      for (let i = 1; i <= 3; i++) {
        const sp = document.createElement('span');
        sp.className = 'win-star' + (i <= stars ? ' lit' : '');
        sp.style.animationDelay = `${i * 140}ms`;
        sp.textContent = i <= stars ? '★' : '☆';
        starsBox.appendChild(sp);
      }
      $('winSummary').textContent = `${currentLevel ? currentLevel.name : 'Custom Photo'} • ${moves} moves (${$('hudTime').textContent})`;
      $('btnNextLevel').style.display = (currentLevel && currentLevel.num < 50) ? 'inline-flex' : 'none';
      $('winModal').classList.add('show');
    }, 780);
  }

  // UI Listeners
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
    $('peekImg').style.objectPosition = activeImgMeta.posY === 0.18 ? '50% 18%' : '50% 50%';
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
    $('imgModeSelect').value = imageMode;
    $('settingsModal').classList.add('show');
  });
  $('sfxToggle').addEventListener('change', e => { SFX.enabled = e.target.checked; });
  $('volRange').addEventListener('input', e => { SFX.vol = parseFloat(e.target.value); });
  $('imgModeSelect').addEventListener('change', e => {
    imageMode = e.target.value;
    Storage.set('stgames_img_mode', imageMode);
    updateNetworkBadges();
    showToast(imageMode === 'auto' ? 'Auto Hybrid: Real HD Online / Coded Offline' : 'Forced Offline Coded Artworks');
  });
  $('btnUnlockAll').addEventListener('click', () => {
    SFX.win(); progress.unlocked = 50; saveProgress();
    closeModal('settingsModal'); showScreen('levelsScreen'); renderLevels();
    showToast('🔓 All 50 Levels Unlocked!');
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

  // ============================================================================
  // ANIMATED 3D NEON BACKGROUND + BOKEH ORBS + SHOOTING STARS (#bgCanvas)
  // ============================================================================
  (function initBg() {
    const canvas = $('bgCanvas');
    const ctx = canvas.getContext('2d');
    let w, h, offset = 0, t = 0;
    const sparks = Array.from({ length: 46 }, () => ({
      x: Math.random(), y: Math.random(), r: 1.2 + Math.random() * 2.2,
      vy: 0.00035 + Math.random() * 0.0009,
      c: ['#00f2fe', '#ffd166', '#f72585'][Math.floor(Math.random() * 3)]
    }));
    const orbs = Array.from({ length: 5 }, (_, i) => ({
      x: Math.random(), y: 0.1 + Math.random() * 0.45,
      r: 70 + i * 28, phase: i * 1.4,
      c: i % 2 === 0 ? 'rgba(0,242,254,0.09)' : 'rgba(247,37,133,0.08)'
    }));
    let meteor = null;

    function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
    window.addEventListener('resize', resize);
    resize();

    function loop() {
      t += 0.014;
      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, w, h);

      const horizon = h * 0.54;
      const g = ctx.createLinearGradient(0, 0, 0, horizon);
      g.addColorStop(0, '#050814');
      g.addColorStop(0.7, '#0f183a');
      g.addColorStop(1, '#1e1342');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, horizon);

      // Soft floating bokeh orbs
      orbs.forEach(o => {
        const ox = (o.x + Math.sin(t * 0.4 + o.phase) * 0.06) * w;
        const oy = (o.y + Math.cos(t * 0.5 + o.phase) * 0.04) * h;
        const rg = ctx.createRadialGradient(ox, oy, 4, ox, oy, o.r);
        rg.addColorStop(0, o.c);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(ox, oy, o.r, 0, Math.PI * 2); ctx.fill();
      });

      // Occasional shooting star
      if (!meteor && Math.random() < 0.008) {
        meteor = { x: Math.random() * w * 0.8 + w * 0.1, y: Math.random() * horizon * 0.45, vx: 7, vy: 2.8, life: 1 };
      }
      if (meteor) {
        ctx.save();
        ctx.globalAlpha = meteor.life;
        ctx.strokeStyle = '#7ef9ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(meteor.x, meteor.y);
        ctx.lineTo(meteor.x - meteor.vx * 7, meteor.y - meteor.vy * 7);
        ctx.stroke();
        ctx.restore();
        meteor.x += meteor.vx; meteor.y += meteor.vy; meteor.life -= 0.032;
        if (meteor.life <= 0) meteor = null;
      }

      // Glowing Horizon Line
      const hg = ctx.createLinearGradient(0, horizon - 2, 0, horizon + 12);
      hg.addColorStop(0, 'rgba(0,242,254,0.55)');
      hg.addColorStop(1, 'rgba(0,242,254,0)');
      ctx.fillStyle = hg;
      ctx.fillRect(0, horizon - 1, w, 13);

      // 3D Synthwave Grid
      offset = (offset + 0.72) % 40;
      ctx.strokeStyle = 'rgba(0, 242, 254, 0.22)';
      ctx.lineWidth = 1;
      for (let i = -12; i <= 12; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * 28, horizon);
        ctx.lineTo(w / 2 + i * 175, h);
        ctx.stroke();
      }
      for (let y = 0; y < 12; y++) {
        const p = (y * 40 + offset) / 480;
        const yy = horizon + Math.pow(p, 2.2) * (h - horizon);
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(w, yy); ctx.stroke();
      }

      // Floating Neon Sparks
      sparks.forEach(s => {
        s.y -= s.vy;
        if (s.y < 0) { s.y = 1; s.x = Math.random(); }
        ctx.fillStyle = s.c; ctx.globalAlpha = 0.65;
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(loop);
    }
    loop();
  })();

  // Register Service Worker on HTTPS/localhost
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  updateHomeStats();
})();
