const DAILY_REWARDS = [
  { day: 1, type: 'coins', val: 3000, icon: '🪙' },
  { day: 2, type: 'gems', val: 25, icon: '💎' },
  { day: 3, type: 'coins', val: 3500, icon: '🪙' },
  { day: 4, type: 'gems', val: 40, icon: '💎' },
  { day: 5, type: 'coins', val: 4500, icon: '🪙' },
  { day: 6, type: 'gems', val: 60, icon: '💎' },
  { day: 7, type: 'coins', val: 6000, icon: '👑' },
  { day: 8, type: 'gems', val: 100, icon: '🚀' }
];

const BOOSTER_COSTS = { shield: 200, power: 300, bomb: 250, magnet: 200 };

const Game = {
  save: {
    coins: 6209,
    gems: 200,
    selectedShip: 'cobra',
    shipLevels: { cobra: 1, emerald_wing: 1, flame_cruiser: 1, seraphim: 1, azure: 1, cryo: 1 },
    unlockedLevel: 2, // Unlock 1-1, 1-2, 1-3 ready to play like video_1.mp4!
    stars: { '1-1': 3, '1-2': 3 },
    bestScores: {},
    dailyDay: 0,
    lastClaimDate: '',
    freeSpinUsed: false
  },

  canvas: null, ctx: null,
  activeScreen: 'intro',
  activeWorld: 'earth',
  running: false, paused: false,
  introDone: false, introProgress: 0, introStars: [],
  stageLoadTimer: 0, pendingLevelIdx: 0,

  // Briefing modal state
  briefingLevelIdx: 0,
  selectedDifficulty: 'normal',
  equippedBoosters: { shield: false, power: false, bomb: false, magnet: false },

  lobbyBullets: [], lobbyFireTimer: 0,

  // Gameplay state
  levelIndex: 0, waveIndex: 0, score: 0, elapsed: 0,
  fireTimer: 0, droneFireTimer: 0, asteroidTimer: 0,
  totalSpawned: 0, totalKilled: 0, shake: 0, keys: {},

  player: { x: 200, y: 620, vx: 0, bank: 0, shipId: 'cobra', power: 1, bombs: 1, lives: 3, invuln: 0, shieldTime: 0, magnet: false },
  bullets: [], enemyBullets: [], enemies: [], asteroids: [],
  powerups: [], particles: [], shockwaves: [], blasts: [], floatTexts: [],

  lastFrameTime: 0,

  async init() {
    await this.loadProgress();
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.bindControls();

    for (let i = 0; i < 80; i++) {
      this.introStars.push({ x: (Math.random() - 0.5) * 420, y: (Math.random() - 0.5) * 760, z: Math.random() + 0.08 });
    }
    this.lastFrameTime = performance.now();
    requestAnimationFrame(t => this.masterLoop(t));
  },

  resize() {
    const app = document.getElementById('app');
    const W = app.clientWidth, H = app.clientHeight;
    ['game-canvas', 'home-canvas', 'intro-canvas', 'stage-load-canvas'].forEach(id => {
      const c = document.getElementById(id);
      if (c) { c.width = W; c.height = H; }
    });
    if (this.activeScreen === 'home') ThemeRenderer.prepare('lobby', W, H);
    else if (this.activeScreen === 'game') {
      const lvl = LEVELS[this.levelIndex];
      ThemeRenderer.prepare(lvl ? lvl.theme : 'earth_orbit', W, H);
    }
    if (this.activeScreen === 'map') this.renderGalaxyMap();
  },

  async loadProgress() {
    try {
      const res = await fetch('/api/save');
      if (res.ok) this.save = Object.assign(this.save, await res.json());
    } catch {
      const local = localStorage.getItem('space_shooter_3d_v5_save');
      if (local) this.save = Object.assign(this.save, JSON.parse(local));
    }
    this.updateTopBar();
  },

  async saveProgress() {
    localStorage.setItem('space_shooter_3d_v5_save', JSON.stringify(this.save));
    try {
      await fetch('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(this.save) });
    } catch {}
    this.updateTopBar();
  },

  getUnlockedDroneCount() {
    if (this.save.unlockedLevel >= 5) return 2;
    if (this.save.unlockedLevel >= 2) return 1;
    return 0;
  },

  updateTopBar() {
    document.getElementById('ui-coins').textContent = this.save.coins;
    document.getElementById('ui-gems').textContent = this.save.gems;
    const totalStars = Object.values(this.save.stars).reduce((a, b) => a + b, 0);
    const hs = document.getElementById('home-stars');
    if (hs) hs.textContent = totalStars;
    const ship = SHIPS[this.save.selectedShip] || SHIPS.cobra;
    const lv = this.save.shipLevels[ship.id] || 1;
    const lbl = document.getElementById('home-ship-label');
    if (lbl) lbl.textContent = `${ship.name.split(' ')[0]} LV.${lv}`;

    const drones = this.getUnlockedDroneCount();
    const sL = document.getElementById('slot-left'), sR = document.getElementById('slot-right');
    if (sL) {
      sL.classList.toggle('unlocked', drones >= 1);
      sL.innerHTML = drones >= 1 ? '<span class="ring-lock">🤖</span><small>ACTIVE</small>' : '<span class="ring-lock">🔒</span><small>LV.2 DRONE</small>';
    }
    if (sR) {
      sR.classList.toggle('unlocked', drones >= 2);
      sR.innerHTML = drones >= 2 ? '<span class="ring-lock">🤖</span><small>ACTIVE</small>' : '<span class="ring-lock">🔒</span><small>LV.5 DRONE</small>';
    }
    const today = new Date().toISOString().slice(0, 10);
    const dot = document.getElementById('daily-dot');
    if (dot) dot.classList.toggle('hidden', this.save.lastClaimDate === today);
  },

  toggleMute() {
    AudioFX.muted = !AudioFX.muted;
    const icon = AudioFX.muted ? '🔇' : '🔊';
    document.getElementById('btn-mute-top').textContent = icon;
    document.getElementById('btn-mute-hud').textContent = icon;
  },

  skipIntro() {
    if (this.introDone) return;
    AudioFX.unlock();
    this.introDone = true;
    this.showScreen('home');
  },

  showScreen(name) {
    this.activeScreen = name;
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(`screen-${name}`).classList.add('active');
    const showTop = ['home', 'hangar', 'map'].includes(name);
    document.getElementById('top-bar').classList.toggle('hidden', !showTop);

    const app = document.getElementById('app');
    if (name === 'home') {
      ThemeRenderer.prepare('lobby', app.clientWidth, app.clientHeight);
      this.lobbyBullets = [];
      this.updateTopBar();
    }
    if (name === 'hangar') this.renderHangar();
    if (name === 'map') {
      this.renderPlanetTabs();
      this.renderGalaxyMap();
      setTimeout(() => {
        const sc = document.getElementById('map-scroll');
        if (sc) sc.scrollTop = sc.scrollHeight;
      }, 30);
    }
  },

  // ---------------- WINDING GALAXY MAP ----------------
  renderPlanetTabs() {
    const bar = document.getElementById('planet-tabs');
    bar.innerHTML = '';
    WORLDS.forEach((w, wIdx) => {
      const unlocked = this.save.unlockedLevel >= wIdx * 6;
      const btn = document.createElement('button');
      btn.className = `planet-tab ${w.id === this.activeWorld ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
      btn.innerHTML = `<img src="assets/${w.planetSprite}.png" alt="${w.name}" /><span>${w.name}</span>`;
      btn.onclick = () => {
        if (!unlocked) { AudioFX.tone(180, 120, 'sawtooth', 0.1, 0.05); return; }
        this.activeWorld = w.id;
        AudioFX.tone(540, 720, 'sine', 0.06, 0.04);
        this.renderPlanetTabs();
        this.renderGalaxyMap();
      };
      bar.appendChild(btn);
    });
  },

  renderGalaxyMap() {
    const wObj = WORLDS.find(w => w.id === this.activeWorld) || WORLDS[0];
    const worldLevels = LEVELS.map((l, idx) => ({ ...l, globalIdx: idx })).filter(l => l.world === wObj.id);

    const wrap = document.getElementById('map-canvas-wrap');
    const c = document.getElementById('map-bg-canvas');
    const W = wrap.clientWidth || 400;
    const H = wrap.clientHeight || 980;
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    // Deep cosmic gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, wObj.mapBg[0]);
    bg.addColorStop(0.5, wObj.mapBg[1]);
    bg.addColorStop(1, wObj.mapBg[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Spiral galaxy swirl in middle (just like video_1.mp4 00:00!)
    ctx.save();
    ctx.translate(W * 0.52, H * 0.48);
    const sg = ctx.createRadialGradient(0, 0, 6, 0, 0, W * 0.42);
    sg.addColorStop(0, 'rgba(255,255,255,0.65)');
    sg.addColorStop(0.25, 'rgba(192,132,252,0.35)');
    sg.addColorStop(0.6, 'rgba(56,189,248,0.12)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(0, 0, W * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Starfield on map
    for (let i = 0; i < 140; i++) {
      const sx = (Math.sin(i * 91.7) * 0.5 + 0.5) * W;
      const sy = (Math.cos(i * 43.3) * 0.5 + 0.5) * H;
      ctx.fillStyle = `rgba(255,255,255,${0.25 + (i % 5) * 0.14})`;
      ctx.fillRect(sx, sy, (i % 3 === 0) ? 2 : 1.2, (i % 3 === 0) ? 2 : 1.2);
    }

    // Giant 3D planet horizon at bottom of map (like Earth at 00:04!)
    const pImg = ASSETS[wObj.planetSprite];
    const drawPlanetOnMap = () => {
      if (pImg && pImg.complete && pImg.naturalWidth) {
        const ps = W * 0.92;
        ctx.drawImage(pImg, W * 0.5 - ps * 0.5, H - ps * 0.44, ps, ps);
      }
    };
    drawPlanetOnMap();
    if (pImg && !pImg.complete) pImg.onload = () => this.renderGalaxyMap();

    // Dotted glowing curved path connecting the 6 hexagon nodes
    ctx.save();
    ctx.setLineDash([4, 7]);
    ctx.lineWidth = 3;
    for (let i = 0; i < worldLevels.length - 1; i++) {
      const a = MAP_PATH_COORDS[i], b = MAP_PATH_COORDS[i + 1];
      const unlocked = worldLevels[i + 1].globalIdx <= this.save.unlockedLevel;
      ctx.strokeStyle = unlocked ? 'rgba(74, 222, 128, 0.85)' : 'rgba(148, 163, 184, 0.45)';
      ctx.beginPath();
      ctx.moveTo(W * a.x / 100, H * a.y / 100);
      ctx.quadraticCurveTo(W * 0.5, H * ((a.y + b.y) * 0.5) / 100, W * b.x / 100, H * b.y / 100);
      ctx.stroke();
    }
    ctx.restore();

    // Populate Hexagon Nodes & Boss Silhouette
    const layer = document.getElementById('map-nodes-layer');
    layer.innerHTML = '';

    // Looming Boss silhouette beside top boss node
    const sil = document.createElement('img');
    sil.className = 'map-boss-sil';
    sil.src = `assets/${wObj.bossSprite}.png`;
    sil.style.left = '52%';
    sil.style.top = '8%';
    layer.appendChild(sil);

    worldLevels.forEach((lvl, i) => {
      const pos = MAP_PATH_COORDS[i];
      const unlocked = lvl.globalIdx <= this.save.unlockedLevel;
      const isCurrent = lvl.globalIdx === this.save.unlockedLevel;
      const st = this.save.stars[lvl.id] || 0;

      const nodeWrap = document.createElement('div');
      nodeWrap.className = `hex-node-wrap ${unlocked ? '' : 'locked'}`;
      nodeWrap.style.left = pos.x + '%';
      nodeWrap.style.top = pos.y + '%';

      const cls = !unlocked ? 'locked' : lvl.isBoss ? 'boss-node' : isCurrent ? 'current' : 'cleared';
      nodeWrap.innerHTML = `
        ${isCurrent ? '<div class="hex-pointer">🔻</div>' : ''}
        <div class="hex-node ${cls}">${!unlocked ? '🔒' : lvl.isBoss ? '☠️' : lvl.id}</div>
        <div class="hex-stars">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</div>
      `;
      if (unlocked) nodeWrap.onclick = () => this.openBriefing(lvl.globalIdx);
      layer.appendChild(nodeWrap);
    });

    const totalStars = Object.values(this.save.stars).reduce((a, b) => a + b, 0);
    document.getElementById('map-unlocked').textContent = Math.min(this.save.unlockedLevel + 1, LEVELS.length);
    document.getElementById('map-stars').textContent = totalStars;
  },

  // ---------------- PRE-LEVEL MISSION BRIEFING MODAL ----------------
  openBriefing(levelIdx) {
    this.briefingLevelIdx = levelIdx;
    this.selectedDifficulty = 'normal';
    this.equippedBoosters = { shield: false, power: false, bomb: false, magnet: false };

    const lvl = LEVELS[levelIdx];
    const st = this.save.stars[lvl.id] || 0;
    document.getElementById('briefing-title').textContent = `LEVEL ${lvl.id}`;
    document.getElementById('briefing-sub').textContent = `${lvl.name} • ${lvl.subtitle}`;
    document.getElementById('briefing-tasks').innerHTML = `
      <li>⭐ Destroy 50% of enemy forces!</li>
      <li>⭐ Destroy 80% of enemy forces!</li>
      <li>⭐ ${lvl.isBoss ? 'Defeat the Sector Boss!' : 'Destroy 90% of enemy forces!'}</li>
    `;
    document.getElementById('briefing-rew-stars').textContent = `${st}/3`;
    this.refreshBriefingUI();
    document.getElementById('briefing-modal').classList.remove('hidden');
  },

  closeBriefing() {
    document.getElementById('briefing-modal').classList.add('hidden');
  },

  toggleBooster(key) {
    if (!this.equippedBoosters[key]) {
      const cost = this.getSelectedBoostCost() + BOOSTER_COSTS[key];
      if (this.save.coins < cost) { AudioFX.tone(180, 120, 'sawtooth', 0.1, 0.05); return; }
      this.equippedBoosters[key] = true;
      AudioFX.tone(680, 860, 'sine', 0.06, 0.05);
    } else {
      this.equippedBoosters[key] = false;
    }
    this.refreshBriefingUI();
  },

  getSelectedBoostCost() {
    return Object.keys(this.equippedBoosters).reduce((sum, k) => sum + (this.equippedBoosters[k] ? BOOSTER_COSTS[k] : 0), 0);
  },

  setDifficulty(diff) {
    this.selectedDifficulty = diff;
    AudioFX.tone(540, 680, 'sine', 0.05, 0.04);
    this.refreshBriefingUI();
  },

  refreshBriefingUI() {
    const lvl = LEVELS[this.briefingLevelIdx];
    const mult = this.selectedDifficulty === 'elite' ? 2.2 : this.selectedDifficulty === 'hard' ? 1.5 : 1.0;
    document.getElementById('briefing-rew-coins').textContent = Math.round(lvl.rewardCoins * mult);
    document.getElementById('briefing-rew-gems').textContent = Math.round(lvl.rewardGems * mult);

    document.querySelectorAll('.booster-btn').forEach(b => {
      b.classList.toggle('active', !!this.equippedBoosters[b.dataset.boost]);
    });
    document.querySelectorAll('.diff-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.diff === this.selectedDifficulty);
    });
  },

  confirmStartMission() {
    const cost = this.getSelectedBoostCost();
    if (this.save.coins < cost) return;
    if (cost > 0) {
      this.save.coins -= cost;
      this.saveProgress();
    }
    this.closeBriefing();
    this.launchLevel(this.briefingLevelIdx);
  },

  // Planetary Loading Transition (00:08-00:10!)
  launchLevel(idx) {
    AudioFX.unlock();
    this.pendingLevelIdx = idx;
    this.stageLoadTimer = 0;
    const lvl = LEVELS[idx];
    const wObj = WORLDS.find(w => w.id === lvl.world) || WORLDS[0];
    document.getElementById('stage-load-world').textContent = `${wObj.name} SECTOR`;
    document.getElementById('stage-load-name').textContent = `LEVEL ${lvl.id} — ${lvl.name.toUpperCase()}`;
    document.getElementById('stage-load-bar').style.width = '0%';
    this.showScreen('stage-load');
  },

  // ---------------- DAILY & SPIN ----------------
  openDailyModal() {
    const grid = document.getElementById('daily-grid');
    grid.innerHTML = '';
    const today = new Date().toISOString().slice(0, 10);
    const already = this.save.lastClaimDate === today;
    const curIdx = this.save.dailyDay % DAILY_REWARDS.length;
    DAILY_REWARDS.forEach((r, idx) => {
      const cell = document.createElement('div');
      const isClaimed = idx < curIdx || (idx === curIdx && already);
      const isCur = idx === curIdx && !already;
      cell.className = `daily-cell ${isCur ? 'current' : ''} ${isClaimed ? 'claimed' : ''}`;
      cell.innerHTML = `<div class="daily-day">Day ${r.day}</div><div class="daily-ico">${r.icon}</div><div class="daily-val">${isClaimed ? '✓' : r.val}</div>`;
      grid.appendChild(cell);
    });
    const btn = document.getElementById('btn-claim-daily');
    btn.disabled = already;
    btn.textContent = already ? 'CLAIMED TODAY ✓' : 'CLAIM REWARD';
    document.getElementById('daily-modal').classList.remove('hidden');
  },
  closeDailyModal() { document.getElementById('daily-modal').classList.add('hidden'); },
  claimDailyReward() {
    const today = new Date().toISOString().slice(0, 10);
    if (this.save.lastClaimDate === today) return;
    const cur = DAILY_REWARDS[this.save.dailyDay % DAILY_REWARDS.length];
    if (cur.type === 'coins') this.save.coins += cur.val;
    else this.save.gems += cur.val;
    this.save.dailyDay++;
    this.save.lastClaimDate = today;
    AudioFX.coin();
    this.saveProgress();
    this.closeDailyModal();
    this.spawnFlyingCoins(cur.type === 'coins' ? '🪙' : '💎');
  },
  spawnFlyingCoins(emoji = '🪙') {
    const layer = document.getElementById('fx-layer');
    const appRect = document.getElementById('app').getBoundingClientRect();
    const target = document.getElementById(emoji === '💎' ? 'pill-gems' : 'pill-coins').getBoundingClientRect();
    const tx = target.left - appRect.left + target.width * 0.5;
    const ty = target.top - appRect.top + target.height * 0.5;
    for (let i = 0; i < 14; i++) {
      const el = document.createElement('div');
      el.className = 'fly-coin'; el.textContent = emoji;
      const sx = appRect.width * 0.5 + (Math.random() - 0.5) * 90;
      const sy = appRect.height * 0.55 + (Math.random() - 0.5) * 60;
      el.style.left = sx + 'px'; el.style.top = sy + 'px';
      layer.appendChild(el);
      setTimeout(() => { el.style.transform = `translate(${tx - sx}px, ${ty - sy}px) scale(0.55)`; el.style.opacity = '0.15'; }, 30 + i * 35);
      setTimeout(() => el.remove(), 820 + i * 35);
    }
  },

  openSpinModal() { document.getElementById('spin-display').textContent = '🪙 ?'; document.getElementById('spin-modal').classList.remove('hidden'); },
  closeSpinModal() { document.getElementById('spin-modal').classList.add('hidden'); },
  doSpin() {
    const cost = this.save.freeSpinUsed ? 20 : 0;
    if (this.save.gems < cost) { document.getElementById('spin-display').textContent = 'Need 20💎'; return; }
    this.save.gems -= cost; this.save.freeSpinUsed = true;
    const prizes = [
      { label: '🪙 +600', type: 'coins', val: 600 }, { label: '🪙 +1500', type: 'coins', val: 1500 },
      { label: '💎 +35', type: 'gems', val: 35 }, { label: '🪙 +2400', type: 'coins', val: 2400 },
      { label: '💎 +60', type: 'gems', val: 60 }
    ];
    let ticks = 0;
    const disp = document.getElementById('spin-display');
    const iv = setInterval(() => {
      disp.textContent = prizes[ticks % prizes.length].label;
      AudioFX.tone(420 + ticks * 28, null, 'triangle', 0.03, 0.04);
      if (++ticks > 14) {
        clearInterval(iv);
        const win = prizes[Math.floor(Math.random() * prizes.length)];
        disp.textContent = win.label;
        if (win.type === 'coins') this.save.coins += win.val; else this.save.gems += win.val;
        AudioFX.powerup(); this.saveProgress(); this.spawnFlyingCoins(win.type === 'coins' ? '🪙' : '💎');
      }
    }, 65);
  },

  // ---------------- HANGAR ----------------
  renderHangar() {
    const ship = SHIPS[this.save.selectedShip] || SHIPS.cobra;
    const lv = this.save.shipLevels[ship.id] || 1;
    document.getElementById('hangar-ship-name').textContent = ship.name;
    document.getElementById('hangar-ship-special').textContent = ship.special;
    document.getElementById('hangar-ship-level').textContent = `LV. ${lv}`;
    document.getElementById('stat-atk').textContent = Math.round(ship.baseAtk + (lv - 1) * 6);
    document.getElementById('stat-rate').textContent = (1000 / ship.fireDelay).toFixed(1) + '/s';
    document.getElementById('stat-drones').textContent = `${this.getUnlockedDroneCount()}/2`;
    document.getElementById('upgrade-cost').textContent = lv * 150;

    const grid = document.getElementById('hangar-grid');
    grid.innerHTML = '';
    Object.values(SHIPS).forEach(s => {
      const card = document.createElement('div');
      card.className = 'ship-card' + (s.id === this.save.selectedShip ? ' selected' : '');
      card.innerHTML = `
        <img src="assets/${s.id}.png" alt="${s.name}" />
        <div class="ship-card-name">${s.name.split(' ')[0]}</div>
        <div class="ship-card-lv">LV.${this.save.shipLevels[s.id] || 1}</div>
      `;
      card.onclick = () => {
        this.save.selectedShip = s.id;
        AudioFX.tone(620, 740, 'sine', 0.06, 0.04);
        this.saveProgress(); this.renderHangar();
      };
      grid.appendChild(card);
    });
  },
  upgradeSelectedShip() {
    const id = this.save.selectedShip, lv = this.save.shipLevels[id] || 1, cost = lv * 150;
    if (this.save.coins >= cost) {
      this.save.coins -= cost; this.save.shipLevels[id] = lv + 1;
      AudioFX.powerup(); this.saveProgress(); this.renderHangar();
    } else AudioFX.tone(180, 120, 'sawtooth', 0.12, 0.05);
  },

  // ---------------- GAMEPLAY ENGINE ----------------
  beginActualLevel(idx) {
    this.levelIndex = idx;
    const lvl = LEVELS[idx];
    this.waveIndex = 0; this.score = 0; this.elapsed = 0;
    this.fireTimer = 0; this.droneFireTimer = 0; this.asteroidTimer = 1.4;
    this.totalSpawned = 0; this.totalKilled = 0; this.shake = 0;

    this.bullets = []; this.enemyBullets = []; this.enemies = []; this.asteroids = [];
    this.powerups = []; this.particles = []; this.shockwaves = []; this.blasts = []; this.floatTexts = [];

    this.player = {
      x: this.canvas.width * 0.5,
      y: this.canvas.height - 115,
      vx: 0, bank: 0,
      shipId: this.save.selectedShip,
      power: this.equippedBoosters.power ? 4 : 1,
      bombs: this.equippedBoosters.bomb ? 3 : 2,
      lives: 3,
      invuln: this.equippedBoosters.shield ? 6.0 : 3.2,
      shieldTime: this.equippedBoosters.shield ? 8.0 : 3.5,
      magnet: !!this.equippedBoosters.magnet
    };

    document.getElementById('pause-modal').classList.add('hidden');
    document.getElementById('result-modal').classList.add('hidden');
    document.getElementById('boss-hp-wrap').classList.add('hidden');
    document.getElementById('hud-theme-tag').textContent = THEMES[lvl.theme].name;
    document.getElementById('pause-level-info').textContent = `${lvl.id} — ${lvl.name}`;

    this.showScreen('game');
    ThemeRenderer.prepare(lvl.theme, this.canvas.width, this.canvas.height);
    this.running = true; this.paused = false;
    this.updateHUD();
    this.spawnWave();
  },

  spawnWave() {
    const lvl = LEVELS[this.levelIndex];
    if (this.waveIndex >= lvl.waves.length) { this.endLevel(true); return; }

    const wave = lvl.waves[this.waveIndex];
    const def = ENEMIES[wave.type];
    const banner = document.getElementById('wave-banner');
    banner.textContent = def.isBoss ? `⚠️ WARNING: ${def.name}` : `WAVE ${this.waveIndex + 1}/${lvl.waves.length}`;
    banner.classList.remove('hidden');
    setTimeout(() => banner.classList.add('hidden'), 1600);

    if (def.isBoss) {
      AudioFX.bossWarn();
      document.getElementById('boss-name-label').textContent = def.name;
      document.getElementById('boss-hp-fill').style.width = '100%';
      document.getElementById('boss-hp-wrap').classList.remove('hidden');
    } else {
      document.getElementById('boss-hp-wrap').classList.add('hidden');
    }

    const W = this.canvas.width;
    const diffMult = this.selectedDifficulty === 'elite' ? 1.8 : this.selectedDifficulty === 'hard' ? 1.35 : 1.0;
    const hpScale = (1 + this.levelIndex * 0.1) * diffMult;

    for (let i = 0; i < wave.count; i++) {
      let tx = W * 0.5, ty = 135;
      let startX = tx, startY = -65 - i * 28;

      if (wave.formation === 'grid') {
        const cols = 5, col = i % cols, row = Math.floor(i / cols);
        tx = (W / (cols + 1)) * (col + 1);
        ty = 96 + row * 54;
        startX = (i % 2 === 0) ? -40 : W + 40;
      } else if (wave.formation === 'split_cols') {
        // Exact dual-column grid formation from video_1.mp4 00:54!
        const side = i % 2 === 0 ? 0 : 1;
        const idx = Math.floor(i / 2);
        const col = idx % 3, row = Math.floor(idx / 3);
        tx = side === 0 ? W * 0.14 + col * 42 : W * 0.62 + col * 42;
        ty = 96 + row * 52;
        startX = side === 0 ? -40 : W + 40;
      } else if (wave.formation === 'v_shape') {
        const mid = Math.floor(wave.count / 2), off = i - mid;
        tx = W * 0.5 + off * 32;
        ty = 195 - Math.abs(off) * 22;
      } else if (wave.formation === 'ring') {
        const ang = (i / wave.count) * Math.PI * 2;
        tx = W * 0.5 + Math.cos(ang) * Math.min(122, W * 0.31);
        ty = 198 + Math.sin(ang) * 72;
      } else if (wave.formation === 'arc') {
        // Curved sweeping Cyber-Fly arc (video_1.mp4 00:24!)
        const frac = wave.count > 1 ? i / (wave.count - 1) : 0.5;
        tx = W * 0.12 + frac * W * 0.76;
        ty = 265 - Math.sin(frac * Math.PI) * 95;
        startX = frac < 0.5 ? -50 : W + 50;
      } else if (wave.formation === 'swoop') {
        // Red Swooper agile dive-bombers (video_1.mp4 00:36-00:46!)
        tx = W * (0.18 + ((i * 0.29) % 0.68));
        ty = 135 + (i % 3) * 58;
        startX = (i % 2 === 0) ? -50 : W + 50;
      } else if (wave.formation === 'boss') {
        tx = W * 0.5; ty = 152;
      }

      const hp = Math.round(def.hp * hpScale);
      this.enemies.push({
        type: wave.type,
        x: startX, y: startY,
        vx: 0, vy: 0,
        tx, ty, hp, maxHp: hp,
        radius: def.radius,
        phase: i * 0.58,
        age: 0,
        hitFlash: 0,
        fireCD: 0.9 + Math.random() * 1.4
      });
      this.totalSpawned++;
    }
  },

  spawnExplosion(x, y, color = '#fb923c', count = 16, big = false) {
    // Volumetric fiery blast sprite (like video_1.mp4 00:26, 00:44, 00:54!)
    this.blasts.push({ x, y, r: big ? 28 : 14, maxR: big ? 118 : 54, life: 1 });
    if (this.particles.length > 170) this.particles.splice(0, count);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (Math.random() * (big ? 330 : 200)) + 45;
      this.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        life: 1, decay: 1.7 + Math.random() * 1.5,
        size: (Math.random() * (big ? 4.8 : 2.8)) + 1.5, color
      });
    }
    this.shockwaves.push({ x, y, r: 5, maxR: big ? 120 : 42, life: 1, color });
  },

  addFloatText(x, y, text, color = '#fef08a') {
    this.floatTexts.push({ x, y, text, color, life: 1 });
  },

  bindControls() {
    const move = (clientX, clientY) => {
      if (!this.running || this.paused) return;
      const rect = this.canvas.getBoundingClientRect();
      const nx = Math.max(26, Math.min(this.canvas.width - 26, clientX - rect.left));
      const ny = Math.max(70, Math.min(this.canvas.height - 34, clientY - rect.top - 38));
      this.player.vx = (nx - this.player.x) * 14;
      this.player.x = nx;
      this.player.y = ny;
    };
    this.canvas.addEventListener('pointermove', e => { if (e.buttons > 0 || e.pointerType === 'touch') move(e.clientX, e.clientY); });
    this.canvas.addEventListener('pointerdown', e => { AudioFX.unlock(); move(e.clientX, e.clientY); });
    window.addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'KeyB') this.triggerBomb();
      if (e.code === 'KeyP' || e.code === 'Escape') this.togglePause();
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });
  },

  triggerBomb() {
    if (!this.running || this.paused || this.player.bombs <= 0) return;
    this.player.bombs--;
    this.enemyBullets = [];
    this.asteroids = [];
    this.shake = 20;
    AudioFX.bomb();
    this.spawnExplosion(this.canvas.width * 0.5, this.canvas.height * 0.45, '#facc15', 44, true);
    this.enemies.forEach(e => { e.hp -= 420; e.hitFlash = 0.16; });
    this.addFloatText(this.player.x, this.player.y - 42, 'HYPER NOVA!', '#fde047');
    this.updateHUD();
  },

  togglePause() {
    if (!this.running) return;
    this.paused = !this.paused;
    document.getElementById('pause-modal').classList.toggle('hidden', !this.paused);
  },
  quitToMap() { this.running = false; this.showScreen('map'); },
  nextLevel() {
    if (this.levelIndex + 1 < LEVELS.length) this.openBriefing(this.levelIndex + 1);
    else this.showScreen('map');
  },

  updateHUD() {
    document.getElementById('hud-score').textContent = this.score;
    document.getElementById('hud-bombs').textContent = this.player.bombs;
    document.getElementById('hud-lives').textContent = '❤️'.repeat(Math.max(0, this.player.lives));
    const pips = document.getElementById('hud-power-pips');
    pips.innerHTML = '';
    for (let i = 0; i < 10; i++) {
      const d = document.createElement('div');
      d.className = 'pip' + (i < this.player.power ? ' active' : '');
      pips.appendChild(d);
    }
  },

  endLevel(won) {
    this.running = false;
    const lvl = LEVELS[this.levelIndex];
    const ratio = this.totalSpawned ? this.totalKilled / this.totalSpawned : 0;
    const tasks = [
      { label: 'Destroy 50% of enemy forces!', pct: 0.5 },
      { label: 'Destroy 80% of enemy forces!', pct: 0.8 },
      { label: lvl.isBoss ? 'Defeat the Sector Boss!' : 'Destroy 90% of enemy forces!', pct: 0.9 }
    ];
    let earnedStars = 0;
    const list = document.getElementById('result-tasks');
    list.innerHTML = '';
    tasks.forEach(t => {
      const ok = won && ratio >= t.pct;
      if (ok) earnedStars++;
      const li = document.createElement('li');
      li.textContent = `${ok ? '⭐' : '☆'} ${t.label}`;
      list.appendChild(li);
    });

    const mult = this.selectedDifficulty === 'elite' ? 2.2 : this.selectedDifficulty === 'hard' ? 1.5 : 1.0;
    const coins = won ? Math.round((lvl.rewardCoins + earnedStars * 90) * mult) : Math.floor(this.score * 0.08);
    const gems = won ? Math.round(lvl.rewardGems * mult) : 0;
    this.save.coins += coins; this.save.gems += gems;

    const prevBest = this.save.bestScores[lvl.id] || 0;
    if (this.score > prevBest) this.save.bestScores[lvl.id] = this.score;
    if (won) {
      this.save.stars[lvl.id] = Math.max(this.save.stars[lvl.id] || 0, earnedStars);
      if (this.levelIndex >= this.save.unlockedLevel) {
        this.save.unlockedLevel = Math.min(LEVELS.length - 1, this.levelIndex + 1);
      }
      AudioFX.powerup();
    }
    this.saveProgress();

    document.getElementById('result-title').textContent = won ? 'VICTORY' : 'DEFEAT';
    document.getElementById('result-stars').textContent = '⭐'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
    document.getElementById('result-score').textContent = this.score;
    document.getElementById('result-best').textContent = this.save.bestScores[lvl.id] || this.score;
    document.getElementById('result-coins').textContent = coins;
    document.getElementById('result-gems').textContent = gems;
    document.getElementById('btn-next-level').classList.toggle('hidden', !won || this.levelIndex + 1 >= LEVELS.length);
    document.getElementById('result-modal').classList.remove('hidden');
  },

  // ---------------- MASTER 60/120Hz LOOP ----------------
  masterLoop(t) {
    const dt = Math.min(0.05, Math.max(0.001, (t - this.lastFrameTime) / 1000));
    this.lastFrameTime = t;

    if (this.activeScreen === 'intro') this.renderIntro(t, dt);
    else if (this.activeScreen === 'stage-load') this.renderStageLoad(t, dt);
    else if (this.activeScreen === 'home') this.renderHomeLobby(t, dt);
    else if (this.activeScreen === 'hangar') this.renderHangarPreview(t);
    else if (this.activeScreen === 'game' && this.running && !this.paused) this.updateAndRenderGame(t, dt);

    requestAnimationFrame(nt => this.masterLoop(nt));
  },

  renderIntro(t, dt) {
    const c = document.getElementById('intro-canvas'), ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    ctx.fillStyle = '#030616'; ctx.fillRect(0, 0, W, H);

    // 3D Planets in Intro & Warp Stars (video_1.mp4 00:08!)
    const p1 = ASSETS.planet_earth, p2 = ASSETS.planet_mars;
    if (p1 && p1.complete && p1.naturalWidth) ctx.drawImage(p1, -W * 0.25, H * 0.34, W * 0.72, W * 0.72);
    if (p2 && p2.complete && p2.naturalWidth) ctx.drawImage(p2, W * 0.62, -W * 0.14, W * 0.56, W * 0.56);

    const cx = W * 0.5, cy = H * 0.44;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.introStars.length; i++) {
      const s = this.introStars[i];
      s.z -= dt * 1.1;
      if (s.z <= 0.05) { s.x = (Math.random() - 0.5) * W; s.y = (Math.random() - 0.5) * H; s.z = 1.0; }
      const px = cx + s.x / s.z, py = cy + s.y / s.z;
      const ox = cx + s.x / (s.z + 0.13), oy = cy + s.y / (s.z + 0.13);
      ctx.strokeStyle = `rgba(125, 211, 252, ${1 - s.z})`;
      ctx.lineWidth = (1 - s.z) * 2.2;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, py); ctx.stroke();
    }
    ctx.restore();

    this.introProgress = Math.min(1, this.introProgress + dt * 0.48);
    document.getElementById('loading-bar').style.width = Math.round(this.introProgress * 100) + '%';
    const ease = 1 - Math.pow(1 - this.introProgress, 3);
    const shipY = H + 70 - ease * (H * 0.42 + 70);
    SHIPS[this.save.selectedShip].draw(ctx, W * 0.5, shipY, 1.5, t, 0);

    if (this.introProgress >= 1 && !this.introDone) this.skipIntro();
  },

  renderStageLoad(t, dt) {
    const c = document.getElementById('stage-load-canvas'), ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    ctx.fillStyle = '#030616'; ctx.fillRect(0, 0, W, H);
    const lvl = LEVELS[this.pendingLevelIdx];
    const wObj = WORLDS.find(w => w.id === lvl.world) || WORLDS[0];
    const pImg = ASSETS[wObj.planetSprite];
    if (pImg && pImg.complete && pImg.naturalWidth) {
      ctx.drawImage(pImg, -W * 0.28, H * 0.32, W * 0.78, W * 0.78);
      ctx.drawImage(pImg, W * 0.58, -W * 0.22, W * 0.72, W * 0.72);
    }
    this.stageLoadTimer += dt;
    const pct = Math.min(1, this.stageLoadTimer / 0.85);
    document.getElementById('stage-load-bar').style.width = Math.round(pct * 100) + '%';
    if (pct >= 1) this.beginActualLevel(this.pendingLevelIdx);
  },

  renderHomeLobby(t, dt) {
    const c = document.getElementById('home-canvas'), ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    ThemeRenderer.draw(ctx, W, H, t, dt);

    const ship = SHIPS[this.save.selectedShip] || SHIPS.cobra;
    const lv = this.save.shipLevels[ship.id] || 1;
    const sx = W * 0.5;
    const sy = H * 0.62 + Math.sin(t * 0.0032) * 7;

    this.lobbyFireTimer -= dt;
    if (this.lobbyFireTimer <= 0) {
      ship.fire(this.lobbyBullets, sx, sy - 10, Math.min(6, Math.max(3, lv + 1)), 10);
      this.lobbyFireTimer = 0.28;
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.lobbyBullets.length - 1; i >= 0; i--) {
      const b = this.lobbyBullets[i];
      b.x += b.vx * dt; b.y += b.vy * 0.68 * dt;
      ctx.globalAlpha = Math.max(0, Math.min(1, (b.y - H * 0.08) / (H * 0.2)));
      const sp = ASSETS[b.sprite];
      if (sp && sp.complete && sp.naturalWidth) ctx.drawImage(sp, b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h);
      if (b.y < H * 0.08) this.lobbyBullets.splice(i, 1);
    }
    ctx.restore();

    const drones = this.getUnlockedDroneCount(), dImg = ASSETS.drone;
    if (dImg && dImg.complete && dImg.naturalWidth) {
      if (drones >= 1) ctx.drawImage(dImg, sx - 96, sy + Math.sin(t * 0.005) * 5 - 20, 40, 40);
      if (drones >= 2) ctx.drawImage(dImg, sx + 56, sy + Math.cos(t * 0.005) * 5 - 20, 40, 40);
    }
    ship.draw(ctx, sx, sy, 1.5, t, Math.sin(t * 0.0018) * 0.35);
  },

  renderHangarPreview(t) {
    const c = document.getElementById('hangar-canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const ship = SHIPS[this.save.selectedShip] || SHIPS.cobra;
    ship.draw(ctx, c.width * 0.5, c.height * 0.5 + Math.sin(t * 0.0035) * 5, 1.55, t, Math.sin(t * 0.0022) * 0.45);
  },

  updateAndRenderGame(t, dt) {
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
    const lvl = LEVELS[this.levelIndex];

    this.elapsed += dt;
    const sec = Math.floor(this.elapsed);
    document.getElementById('hud-time').textContent =
      `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

    // Keyboard movement + smooth 3D banking decay
    const kSpd = 390 * dt;
    let moveX = 0;
    if (this.keys.ArrowLeft || this.keys.KeyA) { this.player.x = Math.max(26, this.player.x - kSpd); moveX = -1; }
    if (this.keys.ArrowRight || this.keys.KeyD) { this.player.x = Math.min(W - 26, this.player.x + kSpd); moveX = 1; }
    if (this.keys.ArrowUp || this.keys.KeyW) this.player.y = Math.max(70, this.player.y - kSpd);
    if (this.keys.ArrowDown || this.keys.KeyS) this.player.y = Math.min(H - 34, this.player.y + kSpd);

    const targetBank = moveX !== 0 ? moveX : Math.max(-1, Math.min(1, this.player.vx / 280));
    this.player.bank += (targetBank - this.player.bank) * Math.min(1, dt * 12);
    this.player.vx *= Math.pow(0.05, dt);

    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake = Math.max(0, this.shake - dt * 42);
    }

    // 1. Themed Space Backdrop + Hyper-Speed Streaks
    ThemeRenderer.draw(ctx, W, H, t, dt);

    // 2. Player Auto-Fire & Thruster Spark Trail
    const ship = SHIPS[this.player.shipId] || SHIPS.cobra;
    const lv = this.save.shipLevels[ship.id] || 1;
    const dmg = ship.baseAtk + (lv - 1) * 6;

    if (Math.random() < dt * 28 && this.particles.length < 160) {
      this.particles.push({
        x: this.player.x + (Math.random() - 0.5) * 18,
        y: this.player.y + 34,
        vx: (Math.random() - 0.5) * 28,
        vy: 150 + Math.random() * 90,
        life: 0.55, decay: 2.2, size: 2.2, color: ship.color
      });
    }

    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      ship.fire(this.bullets, this.player.x, this.player.y, this.player.power, dmg);
      AudioFX.shoot(580 + this.player.power * 20, ship.soundKind);
      this.fireTimer = ship.fireDelay / 1000;
    }

    const drones = this.getUnlockedDroneCount();
    if (drones > 0) {
      this.droneFireTimer -= dt;
      if (this.droneFireTimer <= 0) {
        const dDmg = Math.round(dmg * 0.45);
        if (drones >= 1) this.bullets.push({ x: this.player.x - 46, y: this.player.y - 6, vx: 0, vy: -780, dmg: dDmg, sprite: 'bolt_cyan', color: '#38bdf8', w: 12, h: 24 });
        if (drones >= 2) this.bullets.push({ x: this.player.x + 46, y: this.player.y - 6, vx: 0, vy: -780, dmg: dDmg, sprite: 'bolt_cyan', color: '#38bdf8', w: 12, h: 24 });
        this.droneFireTimer = 0.34;
      }
    }

    // 3. Asteroid Hazard
    if (lvl.hasAsteroids) {
      this.asteroidTimer -= dt;
      if (this.asteroidTimer <= 0) {
        this.asteroids.push({
          x: 30 + Math.random() * (W - 60), y: -45,
          vx: (Math.random() - 0.5) * 48, vy: 130 + Math.random() * 85,
          rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 2.6, r: 22, hp: 95
        });
        this.asteroidTimer = 1.5 + Math.random() * 1.1;
      }
    }

    // 4. Player Glowing Projectiles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      const sp = ASSETS[b.sprite];
      if (sp && sp.complete && sp.naturalWidth) {
        ctx.drawImage(sp, b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h);
      } else {
        ctx.fillStyle = b.color; ctx.fillRect(b.x - 3, b.y - 12, 6, 24);
      }
      if (b.y < -90 || b.x < -40 || b.x > W + 40) this.bullets.splice(i, 1);
    }
    ctx.restore();

    // 5. Asteroids
    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const a = this.asteroids[i];
      a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vrot * dt;
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (Math.hypot(b.x - a.x, b.y - a.y) < a.r + 10) {
          a.hp -= b.dmg; this.bullets.splice(j, 1); if (a.hp <= 0) break;
        }
      }
      if (a.hp <= 0) {
        this.score += 150; this.spawnExplosion(a.x, a.y, '#fb923c', 12, false);
        this.addFloatText(a.x, a.y, '+150', '#fdba74'); AudioFX.explode(false);
        this.asteroids.splice(i, 1); this.updateHUD(); continue;
      }
      if (this.player.invuln <= 0 && Math.hypot(a.x - this.player.x, a.y - this.player.y) < a.r + 18) {
        this.damagePlayer(); this.spawnExplosion(a.x, a.y, '#fb923c', 16, false);
        this.asteroids.splice(i, 1); continue;
      }
      const aImg = ASSETS.asteroid;
      ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.rot);
      if (aImg && aImg.complete && aImg.naturalWidth) ctx.drawImage(aImg, -26, -26, 52, 52);
      ctx.restore();
      if (a.y > H + 50) this.asteroids.splice(i, 1);
    }

    // 6. Enemies + Curved Swoop AI + Boss Patterns
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const def = ENEMIES[e.type];
      e.age += dt;
      const oldX = e.x, oldY = e.y;

      if (def.agile) {
        // Swooping figure-8 dive motion like Red Interceptors in video_1.mp4 00:36-00:46!
        const destX = W * 0.5 + Math.sin(e.age * 1.75 + e.phase) * (W * 0.36);
        const destY = e.ty + Math.sin(e.age * 2.4 + e.phase) * 95;
        e.x += (destX - e.x) * Math.min(1, dt * 3.2);
        e.y += (destY - e.y) * Math.min(1, dt * 3.2);
      } else {
        e.y += (e.ty - e.y) * Math.min(1, dt * 3.6);
        const targetX = e.tx + Math.sin(t * (def.isBoss ? 0.0014 : 0.0022) + e.phase) * (def.isBoss ? W * 0.25 : 22);
        e.x += (targetX - e.x) * Math.min(1, dt * 4.5);
      }
      e.vx = (e.x - oldX) / dt; e.vy = (e.y - oldY) / dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      // Enemy Firing
      e.fireCD -= dt;
      if (e.fireCD <= 0 && e.y > 40) {
        const speedMult = this.selectedDifficulty === 'elite' ? 1.25 : this.selectedDifficulty === 'hard' ? 1.12 : 1.0;
        if (def.isBoss) {
          const enraged = e.hp < e.maxHp * 0.5;
          const count = enraged ? 7 : 5;
          for (let k = 0; k < count; k++) {
            const ang = Math.PI * 0.5 + (k - (count - 1) * 0.5) * (enraged ? 0.27 : 0.22);
            this.enemyBullets.push({
              x: e.x, y: e.y + 34,
              vx: Math.cos(ang) * (enraged ? 265 : 215) * speedMult,
              vy: Math.sin(ang) * (enraged ? 265 : 215) * speedMult
            });
          }
          e.fireCD = enraged ? 0.92 : 1.32;
        } else {
          if (Math.random() < def.fireRate) {
            this.enemyBullets.push({ x: e.x, y: e.y + e.radius, vx: 0, vy: (255 + this.levelIndex * 8) * speedMult });
          }
          e.fireCD = 1.65 + Math.random() * 1.4;
        }
      }

      // Hit Detection
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + Math.max(10, b.w * 0.55)) {
          e.hp -= b.dmg; e.hitFlash = 0.08;
          this.particles.push({ x: b.x, y: b.y, vx: (Math.random()-0.5)*140, vy: (Math.random()-0.5)*140, life: 0.45, decay: 2.8, size: 2.5, color: b.color });
          this.bullets.splice(j, 1);
          if (def.isBoss) document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;
          if (e.hp <= 0) break;
        }
      }

      if (e.hp <= 0) {
        this.score += def.score; this.totalKilled++;
        const isBoss = !!def.isBoss;
        if (isBoss) {
          this.shake = 24;
          document.getElementById('boss-hp-wrap').classList.add('hidden');
          this.spawnExplosion(e.x, e.y, '#c084fc', 48, true);
          setTimeout(() => this.spawnExplosion(e.x - 34, e.y + 20, '#facc15', 28, true), 140);
          setTimeout(() => this.spawnExplosion(e.x + 34, e.y - 16, '#fb923c', 28, true), 280);
        } else {
          this.spawnExplosion(e.x, e.y, '#fb923c', 14, false);
        }
        this.addFloatText(e.x, e.y, `+${def.score}`, isBoss ? '#fde047' : '#ffffff');
        AudioFX.explode(isBoss);

        // Generous mid-flight Ship Transform Orbs (Emerald Wing / Flame Cruiser) + Power Chevrons!
        if (Math.random() < (isBoss ? 1.0 : 0.25)) {
          const r = Math.random();
          let kind = 'power', shipId = 'emerald_wing';
          if (r < 0.34) {
            kind = 'ship';
            const pool = ['emerald_wing', 'flame_cruiser', 'seraphim', 'cryo', 'azure'];
            shipId = pool[Math.floor(Math.random() * pool.length)];
          } else if (r < 0.46) {
            kind = 'shield';
          }
          this.powerups.push({ x: e.x, y: e.y, kind, shipId });
        }
        this.enemies.splice(i, 1);
        this.updateHUD();
        continue;
      }

      drawEnemySprite(ctx, e, t);
    }

    // 7. Glowing Power-Ups & Ship Transform Orbs (00:24, 00:34, 00:44!)
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.y += 120 * dt;
      if (this.player.magnet && Math.hypot(p.x - this.player.x, p.y - this.player.y) < 175) {
        p.x += (this.player.x - p.x) * dt * 6;
        p.y += (this.player.y - p.y) * dt * 6;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      const col = p.kind === 'ship' ? SHIPS[p.shipId].color : p.kind === 'shield' ? '#38bdf8' : '#facc15';
      // Spinning glowing ring around pickup
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 18 + Math.sin(t * 0.01) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';

      if (p.kind === 'ship' && ASSETS[p.shipId] && ASSETS[p.shipId].complete) {
        ctx.drawImage(ASSETS[p.shipId], -17, -17, 34, 34);
      } else {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#090d1c'; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(p.kind === 'shield' ? '🛡️' : '▲', 0, 4.5);
      }
      ctx.restore();

      if (Math.hypot(p.x - this.player.x, p.y - this.player.y) < 38) {
        if (p.kind === 'ship') {
          this.player.shipId = p.shipId;
          this.player.power = Math.min(10, Math.max(this.player.power, 4));
          this.spawnExplosion(this.player.x, this.player.y, SHIPS[p.shipId].color, 20, false);
          this.addFloatText(this.player.x, this.player.y - 38, SHIPS[p.shipId].name.toUpperCase() + '!', SHIPS[p.shipId].color);
          AudioFX.transform();
        } else if (p.kind === 'shield') {
          this.player.shieldTime = 7.0;
          this.player.invuln = Math.max(this.player.invuln, 7.0);
          this.addFloatText(this.player.x, this.player.y - 38, '3D SHIELD!', '#7dd3fc');
          AudioFX.powerup();
        } else {
          this.player.power = Math.min(10, this.player.power + 1);
          this.addFloatText(this.player.x, this.player.y - 38, 'POWER UP!', '#fde047');
          AudioFX.powerup();
        }
        this.powerups.splice(i, 1);
        this.updateHUD();
      } else if (p.y > H + 30) {
        this.powerups.splice(i, 1);
      }
    }

    // 8. Enemy Bullets
    const orbImg = ASSETS.orb_enemy;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets[i];
      eb.x += (eb.vx || 0) * dt; eb.y += eb.vy * dt;
      if (orbImg && orbImg.complete && orbImg.naturalWidth) ctx.drawImage(orbImg, eb.x - 13, eb.y - 13, 26, 26);
      else { ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(eb.x, eb.y, 6, 0, Math.PI * 2); ctx.fill(); }

      if (this.player.invuln <= 0 && Math.hypot(eb.x - this.player.x, eb.y - this.player.y) < 19) {
        this.enemyBullets.splice(i, 1);
        this.damagePlayer();
        if (!this.running) { ctx.restore(); ctx.restore(); return; }
        continue;
      }
      if (eb.y > H + 30 || eb.x < -30 || eb.x > W + 30) this.enemyBullets.splice(i, 1);
    }
    ctx.restore();

    // 9. Volumetric Fireball Blasts + Sparks + Shockwaves
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const blastImg = ASSETS.explosion_glow;
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const bl = this.blasts[i];
      bl.r += (bl.maxR - bl.r) * Math.min(1, dt * 11);
      bl.life -= dt * 3.1;
      if (bl.life <= 0) { this.blasts.splice(i, 1); continue; }
      if (blastImg && blastImg.complete && blastImg.naturalWidth) {
        ctx.globalAlpha = bl.life;
        ctx.drawImage(blastImg, bl.x - bl.r, bl.y - bl.r, bl.r * 2, bl.r * 2);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= pt.decay * dt;
      if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
      ctx.globalAlpha = pt.life; ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8.5); sw.life -= dt * 2.5;
      if (sw.life <= 0) { this.shockwaves.splice(i, 1); continue; }
      ctx.globalAlpha = sw.life; ctx.strokeStyle = sw.color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    // 10. Floating Texts
    ctx.save();
    ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.y -= 50 * dt; ft.life -= dt * 1.45;
      if (ft.life <= 0) { this.floatTexts.splice(i, 1); continue; }
      ctx.globalAlpha = ft.life; ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();

    // 11. Draw 3D Player Ship, Wingman Drones & 3D Energy Shield Bubble
    if (this.player.invuln > 0) this.player.invuln = Math.max(0, this.player.invuln - dt);
    if (this.player.shieldTime > 0) this.player.shieldTime = Math.max(0, this.player.shieldTime - dt);

    const blink = this.player.invuln > 0 && this.player.shieldTime <= 0 && Math.floor(t * 0.02) % 2 === 0;
    if (!blink) {
      ship.draw(ctx, this.player.x, this.player.y, 1, t, this.player.bank);
      const dImg = ASSETS.drone;
      if (dImg && dImg.complete && dImg.naturalWidth) {
        if (drones >= 1) ctx.drawImage(dImg, this.player.x - 62, this.player.y - 6, 32, 32);
        if (drones >= 2) ctx.drawImage(dImg, this.player.x + 30, this.player.y - 6, 32, 32);
      }
      if (this.player.shieldTime > 0) {
        draw3DShieldBubble(ctx, this.player.x, this.player.y, 50, t);
      }
    }

    ctx.restore();

    if (this.enemies.length === 0) {
      this.waveIndex++;
      this.spawnWave();
    }
  },

  damagePlayer() {
    this.player.lives--;
    this.player.invuln = 2.4;
    this.player.shieldTime = 1.6;
    this.shake = 18;
    this.spawnExplosion(this.player.x, this.player.y, '#38bdf8', 24, true);
    AudioFX.explode(true);
    this.updateHUD();
    if (this.player.lives <= 0) this.endLevel(false);
  }
};

window.addEventListener('DOMContentLoaded', () => Game.init());
