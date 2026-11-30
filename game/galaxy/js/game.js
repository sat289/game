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

const Game = {
  save: {
    coins: 3099,
    gems: 200,
    selectedShip: 'cobra',
    shipLevels: { cobra: 1, seraphim: 1, azure: 1, crimson: 1, cryo: 1 },
    unlockedLevel: 0,
    stars: {},
    bestScores: {},
    dailyDay: 0,
    lastClaimDate: '',
    freeSpinUsed: false
  },

  canvas: null,
  ctx: null,
  activeScreen: 'intro',
  running: false,
  paused: false,
  introDone: false,
  introProgress: 0,
  introStars: [],

  // Lobby live demo firing
  lobbyBullets: [],
  lobbyFireTimer: 0,

  // Gameplay state
  levelIndex: 0,
  waveIndex: 0,
  score: 0,
  elapsed: 0,
  fireTimer: 0,
  droneFireTimer: 0,
  asteroidTimer: 0,
  totalSpawned: 0,
  totalKilled: 0,
  shake: 0,
  keys: {},

  player: { x: 200, y: 620, shipId: 'cobra', power: 1, bombs: 1, lives: 3, invuln: 0 },
  bullets: [],
  enemyBullets: [],
  enemies: [],
  asteroids: [],
  powerups: [],
  particles: [],
  shockwaves: [],
  floatTexts: [],

  lastFrameTime: 0,

  async init() {
    await this.loadProgress();
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.bindControls();

    // Init intro warp stars
    for (let i = 0; i < 80; i++) {
      this.introStars.push({
        x: (Math.random() - 0.5) * 400,
        y: (Math.random() - 0.5) * 700,
        z: Math.random() * 1 + 0.1
      });
    }

    this.lastFrameTime = performance.now();
    requestAnimationFrame(t => this.masterLoop(t));
  },

  resize() {
    const app = document.getElementById('app');
    const W = app.clientWidth;
    const H = app.clientHeight;
    ['game-canvas', 'home-canvas', 'intro-canvas'].forEach(id => {
      const c = document.getElementById(id);
      if (c) { c.width = W; c.height = H; }
    });
    if (this.activeScreen === 'home') ThemeRenderer.prepare('lobby', W, H);
    else if (this.activeScreen === 'game') {
      const lvl = LEVELS[this.levelIndex];
      ThemeRenderer.prepare(lvl ? lvl.theme : 'earth', W, H);
    }
  },

  async loadProgress() {
    try {
      const res = await fetch('/api/save');
      if (res.ok) this.save = Object.assign(this.save, await res.json());
    } catch {
      const local = localStorage.getItem('space_shooter_hd_save');
      if (local) this.save = Object.assign(this.save, JSON.parse(local));
    }
    this.updateTopBar();
  },

  async saveProgress() {
    localStorage.setItem('space_shooter_hd_save', JSON.stringify(this.save));
    try {
      await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.save)
      });
    } catch {}
    this.updateTopBar();
  },

  getUnlockedDroneCount() {
    if (this.save.unlockedLevel >= 4) return 2;
    if (this.save.unlockedLevel >= 1) return 1;
    return 0;
  },

  updateTopBar() {
    document.getElementById('ui-coins').textContent = this.save.coins;
    document.getElementById('ui-gems').textContent = this.save.gems;
    const totalStars = Object.values(this.save.stars).reduce((a, b) => a + b, 0);
    const hs = document.getElementById('home-stars');
    if (hs) hs.textContent = totalStars;
    const ship = SHIPS[this.save.selectedShip];
    const lv = this.save.shipLevels[ship.id] || 1;
    const lbl = document.getElementById('home-ship-label');
    if (lbl) lbl.textContent = `${ship.name.split(' ')[0]} LV.${lv}`;

    // Wingman slot visuals
    const drones = this.getUnlockedDroneCount();
    const sL = document.getElementById('slot-left');
    const sR = document.getElementById('slot-right');
    if (sL) {
      sL.classList.toggle('unlocked', drones >= 1);
      sL.innerHTML = drones >= 1 ? '<span class="ring-lock">🤖</span><small>ACTIVE</small>' : '<span class="ring-lock">🔒</span><small>LV.2 DRONE</small>';
    }
    if (sR) {
      sR.classList.toggle('unlocked', drones >= 2);
      sR.innerHTML = drones >= 2 ? '<span class="ring-lock">🤖</span><small>ACTIVE</small>' : '<span class="ring-lock">🔒</span><small>LV.5 DRONE</small>';
    }

    // Daily badge dot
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
    const today = new Date().toISOString().slice(0, 10);
    if (this.save.lastClaimDate !== today) {
      setTimeout(() => this.openDailyModal(), 450);
    }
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
    if (name === 'map') this.renderMap();
  },

  // ---------------- DAILY LOGIN REWARD ----------------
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
      cell.innerHTML = `
        <div class="daily-day">Day ${r.day}</div>
        <div class="daily-ico">${r.icon}</div>
        <div class="daily-val">${isClaimed ? '✓' : r.val}</div>
      `;
      grid.appendChild(cell);
    });

    const btn = document.getElementById('btn-claim-daily');
    btn.disabled = already;
    btn.textContent = already ? 'CLAIMED TODAY ✓' : 'CLAIM REWARD';
    document.getElementById('daily-modal').classList.remove('hidden');
  },

  closeDailyModal() {
    document.getElementById('daily-modal').classList.add('hidden');
  },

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
      el.className = 'fly-coin';
      el.textContent = emoji;
      const sx = appRect.width * 0.5 + (Math.random() - 0.5) * 90;
      const sy = appRect.height * 0.55 + (Math.random() - 0.5) * 60;
      el.style.left = sx + 'px';
      el.style.top = sy + 'px';
      layer.appendChild(el);

      setTimeout(() => {
        el.style.transform = `translate(${tx - sx}px, ${ty - sy}px) scale(0.55)`;
        el.style.opacity = '0.15';
      }, 30 + i * 35);

      setTimeout(() => el.remove(), 820 + i * 35);
    }
  },

  // ---------------- LUCKY SPIN ----------------
  openSpinModal() {
    document.getElementById('spin-display').textContent = '🪙 ?';
    document.getElementById('spin-modal').classList.remove('hidden');
  },
  closeSpinModal() {
    document.getElementById('spin-modal').classList.add('hidden');
  },
  doSpin() {
    const cost = this.save.freeSpinUsed ? 20 : 0;
    if (this.save.gems < cost) {
      document.getElementById('spin-display').textContent = 'Need 20💎';
      return;
    }
    this.save.gems -= cost;
    this.save.freeSpinUsed = true;
    const prizes = [
      { label: '🪙 +500', type: 'coins', val: 500 },
      { label: '🪙 +1200', type: 'coins', val: 1200 },
      { label: '💎 +35', type: 'gems', val: 35 },
      { label: '🪙 +2000', type: 'coins', val: 2000 },
      { label: '💎 +50', type: 'gems', val: 50 }
    ];
    let ticks = 0;
    const disp = document.getElementById('spin-display');
    const iv = setInterval(() => {
      disp.textContent = prizes[ticks % prizes.length].label;
      AudioFX.tone(420 + ticks * 28, null, 'triangle', 0.03, 0.04);
      ticks++;
      if (ticks > 14) {
        clearInterval(iv);
        const win = prizes[Math.floor(Math.random() * prizes.length)];
        disp.textContent = win.label;
        if (win.type === 'coins') this.save.coins += win.val;
        else this.save.gems += win.val;
        AudioFX.powerup();
        this.saveProgress();
        this.spawnFlyingCoins(win.type === 'coins' ? '🪙' : '💎');
      }
    }, 65);
  },

  // ---------------- HANGAR ----------------
  renderHangar() {
    const ship = SHIPS[this.save.selectedShip];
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
        this.saveProgress();
        this.renderHangar();
      };
      grid.appendChild(card);
    });
  },

  upgradeSelectedShip() {
    const id = this.save.selectedShip;
    const lv = this.save.shipLevels[id] || 1;
    const cost = lv * 150;
    if (this.save.coins >= cost) {
      this.save.coins -= cost;
      this.save.shipLevels[id] = lv + 1;
      AudioFX.powerup();
      this.saveProgress();
      this.renderHangar();
    } else {
      AudioFX.tone(180, 120, 'sawtooth', 0.12, 0.05);
    }
  },

  // ---------------- GALAXY CAMPAIGN MAP ----------------
  renderMap() {
    const list = document.getElementById('map-nodes');
    list.innerHTML = '';
    let totalStars = 0;

    LEVELS.forEach((lvl, idx) => {
      const unlocked = idx <= this.save.unlockedLevel;
      const st = this.save.stars[lvl.id] || 0;
      totalStars += st;
      const th = THEMES[lvl.theme];

      const card = document.createElement('div');
      card.className = `level-card ${unlocked ? '' : 'locked'}`;
      card.style.background = th.cardGrad;
      card.innerHTML = `
        <div class="level-card-left">
          <div class="level-badge">${unlocked ? lvl.id : '🔒'}</div>
          <div>
            <div class="level-name">${lvl.name}</div>
            <div class="level-theme-sub">${lvl.subtitle}</div>
          </div>
        </div>
        <div class="level-right">
          <div class="level-stars">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</div>
          <div class="level-tag">${lvl.isBoss ? '☠️ BOSS' : '⚔️ ' + lvl.waves.length + ' WAVES'}</div>
        </div>
      `;
      if (unlocked) card.onclick = () => this.startLevel(idx);
      list.appendChild(card);
    });

    document.getElementById('map-unlocked').textContent = Math.min(this.save.unlockedLevel + 1, LEVELS.length);
    document.getElementById('map-stars').textContent = totalStars;
  },

  // ---------------- GAMEPLAY LIFECYCLE ----------------
  startLevel(idx) {
    AudioFX.unlock();
    this.levelIndex = idx;
    const lvl = LEVELS[idx];
    this.waveIndex = 0;
    this.score = 0;
    this.elapsed = 0;
    this.fireTimer = 0;
    this.droneFireTimer = 0;
    this.asteroidTimer = 1.4;
    this.totalSpawned = 0;
    this.totalKilled = 0;
    this.shake = 0;

    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.asteroids = [];
    this.powerups = [];
    this.particles = [];
    this.shockwaves = [];
    this.floatTexts = [];

    this.player = {
      x: this.canvas.width * 0.5,
      y: this.canvas.height - 110,
      shipId: this.save.selectedShip,
      power: 1,
      bombs: 2,
      lives: 3,
      invuln: 2.0
    };

    document.getElementById('pause-modal').classList.add('hidden');
    document.getElementById('result-modal').classList.add('hidden');
    document.getElementById('boss-hp-wrap').classList.add('hidden');
    document.getElementById('hud-theme-tag').textContent = THEMES[lvl.theme].name;
    document.getElementById('pause-level-info').textContent = `${lvl.id} — ${lvl.name}`;

    this.showScreen('game');
    ThemeRenderer.prepare(lvl.theme, this.canvas.width, this.canvas.height);
    this.running = true;
    this.paused = false;
    this.updateHUD();
    this.spawnWave();
  },

  spawnWave() {
    const lvl = LEVELS[this.levelIndex];
    if (this.waveIndex >= lvl.waves.length) {
      this.endLevel(true);
      return;
    }

    const wave = lvl.waves[this.waveIndex];
    const def = ENEMIES[wave.type];
    const banner = document.getElementById('wave-banner');
    banner.textContent = def.isBoss ? `⚠️ WARNING: ${def.name}` : `WAVE ${this.waveIndex + 1}/${lvl.waves.length}`;
    banner.classList.remove('hidden');
    setTimeout(() => banner.classList.add('hidden'), 1700);

    if (def.isBoss) {
      AudioFX.bossWarn();
      document.getElementById('boss-name-label').textContent = def.name;
      document.getElementById('boss-hp-fill').style.width = '100%';
      document.getElementById('boss-hp-wrap').classList.remove('hidden');
    } else {
      document.getElementById('boss-hp-wrap').classList.add('hidden');
    }

    const W = this.canvas.width;
    const hpScale = 1 + this.levelIndex * 0.14;

    for (let i = 0; i < wave.count; i++) {
      let tx = W * 0.5, ty = 135;
      if (wave.formation === 'grid') {
        const cols = 5;
        const col = i % cols;
        const row = Math.floor(i / cols);
        tx = (W / (cols + 1)) * (col + 1);
        ty = 95 + row * 56;
      } else if (wave.formation === 'v_shape') {
        const mid = Math.floor(wave.count / 2);
        const off = i - mid;
        tx = W * 0.5 + off * 32;
        ty = 190 - Math.abs(off) * 22;
      } else if (wave.formation === 'circle') {
        const ang = (i / wave.count) * Math.PI * 2;
        tx = W * 0.5 + Math.cos(ang) * Math.min(125, W * 0.31);
        ty = 195 + Math.sin(ang) * 72;
      } else if (wave.formation === 'boss') {
        tx = W * 0.5;
        ty = 155;
      }

      const hp = Math.round(def.hp * hpScale);
      this.enemies.push({
        type: wave.type,
        x: tx,
        y: -70 - i * 26,
        tx,
        ty,
        hp,
        maxHp: hp,
        radius: def.radius,
        phase: i * 0.55,
        hitFlash: 0,
        fireCD: 0.9 + Math.random() * 1.4
      });
      this.totalSpawned++;
    }
  },

  spawnExplosion(x, y, color = '#fb923c', count = 16, big = false) {
    if (this.particles.length > 180) this.particles.splice(0, count);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (Math.random() * (big ? 320 : 190)) + 45;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        decay: 1.6 + Math.random() * 1.6,
        size: (Math.random() * (big ? 5 : 3)) + 1.5,
        color
      });
    }
    this.shockwaves.push({ x, y, r: 5, maxR: big ? 115 : 40, life: 1, color });
  },

  addFloatText(x, y, text, color = '#fef08a') {
    this.floatTexts.push({ x, y, text, color, life: 1 });
  },

  bindControls() {
    const move = (clientX, clientY) => {
      if (!this.running || this.paused) return;
      const rect = this.canvas.getBoundingClientRect();
      this.player.x = Math.max(26, Math.min(this.canvas.width - 26, clientX - rect.left));
      this.player.y = Math.max(70, Math.min(this.canvas.height - 34, clientY - rect.top - 36));
    };

    this.canvas.addEventListener('pointermove', e => {
      if (e.buttons > 0 || e.pointerType === 'touch') move(e.clientX, e.clientY);
    });
    this.canvas.addEventListener('pointerdown', e => {
      AudioFX.unlock();
      move(e.clientX, e.clientY);
    });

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
    this.shake = 18;
    AudioFX.bomb();
    this.spawnExplosion(this.canvas.width * 0.5, this.canvas.height * 0.45, '#facc15', 42, true);
    this.enemies.forEach(e => { e.hp -= 360; e.hitFlash = 0.16; });
    this.addFloatText(this.player.x, this.player.y - 40, 'MEGA NOVA!', '#fde047');
    this.updateHUD();
  },

  togglePause() {
    if (!this.running) return;
    this.paused = !this.paused;
    document.getElementById('pause-modal').classList.toggle('hidden', !this.paused);
  },

  quitToMap() {
    this.running = false;
    this.showScreen('map');
  },

  nextLevel() {
    if (this.levelIndex + 1 < LEVELS.length) this.startLevel(this.levelIndex + 1);
    else this.showScreen('map');
  },

  updateHUD() {
    document.getElementById('hud-score').textContent = this.score;
    document.getElementById('hud-bombs').textContent = this.player.bombs;
    document.getElementById('hud-lives').textContent = '❤️'.repeat(Math.max(0, this.player.lives));
    const pips = document.getElementById('hud-power-pips');
    pips.innerHTML = '';
    for (let i = 0; i < 6; i++) {
      const d = document.createElement('div');
      d.className = 'pip' + (i < this.player.power ? ' active' : '');
      pips.appendChild(d);
    }
  },

  endLevel(won) {
    this.running = false;
    const lvl = LEVELS[this.levelIndex];
    const ratio = this.totalSpawned ? this.totalKilled / this.totalSpawned : 0;
    let earnedStars = 0;

    const list = document.getElementById('result-tasks');
    list.innerHTML = '';
    lvl.tasks.forEach(t => {
      const ok = won && ratio >= t.pct;
      if (ok) earnedStars++;
      const li = document.createElement('li');
      li.textContent = `${ok ? '⭐' : '☆'} ${t.label}`;
      list.appendChild(li);
    });

    const coins = won ? lvl.rewardCoins + earnedStars * 80 : Math.floor(this.score * 0.08);
    const gems = won ? lvl.rewardGems : 0;
    this.save.coins += coins;
    this.save.gems += gems;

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
    else if (this.activeScreen === 'home') this.renderHomeLobby(t, dt);
    else if (this.activeScreen === 'hangar') this.renderHangarPreview(t);
    else if (this.activeScreen === 'game' && this.running && !this.paused) this.updateAndRenderGame(t, dt);

    requestAnimationFrame(nt => this.masterLoop(nt));
  },

  renderIntro(t, dt) {
    const c = document.getElementById('intro-canvas');
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;

    // Deep space warp tunnel
    ctx.fillStyle = '#040615';
    ctx.fillRect(0, 0, W, H);

    const cx = W * 0.5, cy = H * 0.44;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.introStars.length; i++) {
      const s = this.introStars[i];
      s.z -= dt * 1.15;
      if (s.z <= 0.05) {
        s.x = (Math.random() - 0.5) * W;
        s.y = (Math.random() - 0.5) * H;
        s.z = 1.0;
      }
      const px = cx + s.x / s.z;
      const py = cy + s.y / s.z;
      const ox = cx + s.x / (s.z + 0.14);
      const oy = cy + s.y / (s.z + 0.14);
      ctx.strokeStyle = `rgba(125, 211, 252, ${1 - s.z})`;
      ctx.lineWidth = (1 - s.z) * 2.4;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, py); ctx.stroke();
    }
    ctx.restore();

    // Flagship flying upward during intro
    this.introProgress = Math.min(1, this.introProgress + dt * 0.44);
    document.getElementById('loading-bar').style.width = Math.round(this.introProgress * 100) + '%';

    const ease = 1 - Math.pow(1 - this.introProgress, 3);
    const shipY = H + 70 - ease * (H * 0.43 + 70);
    SHIPS[this.save.selectedShip].draw(ctx, W * 0.5, shipY, 1.55, t);

    if (this.introProgress >= 1 && !this.introDone) {
      this.skipIntro();
    }
  },

  renderHomeLobby(t, dt) {
    const c = document.getElementById('home-canvas');
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;

    ThemeRenderer.draw(ctx, W, H, t, dt);

    const ship = SHIPS[this.save.selectedShip];
    const lv = this.save.shipLevels[ship.id] || 1;
    const sx = W * 0.5;
    const sy = H * 0.62 + Math.sin(t * 0.0032) * 7;

    // Live weapon firing showcase in lobby (exact look of video_1.mp4 & video_2.mp4!)
    this.lobbyFireTimer -= dt;
    if (this.lobbyFireTimer <= 0) {
      const demoPower = Math.min(5, Math.max(2, lv));
      ship.fire(this.lobbyBullets, sx, sy - 10, demoPower, 10);
      this.lobbyFireTimer = 0.32;
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.lobbyBullets.length - 1; i >= 0; i--) {
      const b = this.lobbyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * 0.68 * dt;
      const fade = Math.max(0, Math.min(1, (b.y - H * 0.08) / (H * 0.2)));
      ctx.globalAlpha = fade;
      const sp = ASSETS[b.sprite];
      if (sp && sp.complete && sp.naturalWidth) {
        ctx.drawImage(sp, b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h);
      }
      if (b.y < H * 0.08) this.lobbyBullets.splice(i, 1);
    }
    ctx.restore();

    // Draw unlocked mini-drones beside ship in lobby
    const drones = this.getUnlockedDroneCount();
    const dImg = ASSETS.drone;
    if (dImg && dImg.complete && dImg.naturalWidth) {
      if (drones >= 1) ctx.drawImage(dImg, sx - 96, sy + Math.sin(t * 0.005) * 5 - 20, 40, 40);
      if (drones >= 2) ctx.drawImage(dImg, sx + 56, sy + Math.cos(t * 0.005) * 5 - 20, 40, 40);
    }

    // Draw main HD flagship with live thrusters & swirling energy rings
    ship.draw(ctx, sx, sy, 1.5, t);
  },

  renderHangarPreview(t) {
    const c = document.getElementById('hangar-canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const hover = Math.sin(t * 0.0035) * 5;
    SHIPS[this.save.selectedShip].draw(ctx, c.width * 0.5, c.height * 0.5 + hover, 1.65, t);
  },

  updateAndRenderGame(t, dt) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const lvl = LEVELS[this.levelIndex];

    // Timer
    this.elapsed += dt;
    const sec = Math.floor(this.elapsed);
    document.getElementById('hud-time').textContent =
      `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

    // Keyboard movement support
    const kSpd = 380 * dt;
    if (this.keys.ArrowLeft || this.keys.KeyA) this.player.x = Math.max(26, this.player.x - kSpd);
    if (this.keys.ArrowRight || this.keys.KeyD) this.player.x = Math.min(W - 26, this.player.x + kSpd);
    if (this.keys.ArrowUp || this.keys.KeyW) this.player.y = Math.max(70, this.player.y - kSpd);
    if (this.keys.ArrowDown || this.keys.KeyS) this.player.y = Math.min(H - 34, this.player.y + kSpd);

    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake = Math.max(0, this.shake - dt * 42);
    }

    // 1. Themed Background + Atmosphere
    ThemeRenderer.draw(ctx, W, H, t, dt);

    // 2. Auto-fire Main Ship & Unlocked Wingman Drones
    const ship = SHIPS[this.player.shipId];
    const lv = this.save.shipLevels[ship.id] || 1;
    const dmg = ship.baseAtk + (lv - 1) * 6;

    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      ship.fire(this.bullets, this.player.x, this.player.y, this.player.power, dmg);
      AudioFX.shoot(580 + this.player.power * 25);
      this.fireTimer = ship.fireDelay / 1000;
    }

    const drones = this.getUnlockedDroneCount();
    if (drones > 0) {
      this.droneFireTimer -= dt;
      if (this.droneFireTimer <= 0) {
        const dDmg = Math.round(dmg * 0.45);
        if (drones >= 1) this.bullets.push({ x: this.player.x - 44, y: this.player.y - 6, vx: 0, vy: -760, dmg: dDmg, sprite: 'bolt_cyan', color: '#38bdf8', w: 12, h: 24 });
        if (drones >= 2) this.bullets.push({ x: this.player.x + 44, y: this.player.y - 6, vx: 0, vy: -760, dmg: dDmg, sprite: 'bolt_cyan', color: '#38bdf8', w: 12, h: 24 });
        this.droneFireTimer = 0.34;
      }
    }

    // 3. Asteroid Belt Environmental Hazard (Level 1-2)
    if (lvl.hasAsteroids) {
      this.asteroidTimer -= dt;
      if (this.asteroidTimer <= 0) {
        this.asteroids.push({
          x: 30 + Math.random() * (W - 60),
          y: -45,
          vx: (Math.random() - 0.5) * 45,
          vy: 125 + Math.random() * 85,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 2.5,
          r: 22,
          hp: 95
        });
        this.asteroidTimer = 1.6 + Math.random() * 1.1;
      }
    }

    // 4. Player Bullets (Fast Sprite Draw + Additive Glow)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const sp = ASSETS[b.sprite];
      if (sp && sp.complete && sp.naturalWidth) {
        ctx.drawImage(sp, b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h);
      } else {
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x - 3, b.y - 10, 6, 20);
      }
      if (b.y < -40 || b.x < -30 || b.x > W + 30) this.bullets.splice(i, 1);
    }
    ctx.restore();

    // 5. Update & Draw Asteroids
    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const a = this.asteroids[i];
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.vrot * dt;

      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (Math.hypot(b.x - a.x, b.y - a.y) < a.r + 8) {
          a.hp -= b.dmg;
          this.bullets.splice(j, 1);
          if (a.hp <= 0) break;
        }
      }
      if (a.hp <= 0) {
        this.score += 150;
        this.spawnExplosion(a.x, a.y, '#fb923c', 14, false);
        this.addFloatText(a.x, a.y, '+150', '#fdba74');
        AudioFX.explode(false);
        this.asteroids.splice(i, 1);
        this.updateHUD();
        continue;
      }
      if (this.player.invuln <= 0 && Math.hypot(a.x - this.player.x, a.y - this.player.y) < a.r + 18) {
        this.damagePlayer();
        this.spawnExplosion(a.x, a.y, '#fb923c', 16, false);
        this.asteroids.splice(i, 1);
        continue;
      }

      const aImg = ASSETS.asteroid;
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      if (aImg && aImg.complete && aImg.naturalWidth) ctx.drawImage(aImg, -26, -26, 52, 52);
      ctx.restore();
      if (a.y > H + 50) this.asteroids.splice(i, 1);
    }

    // 6. Update & Draw Enemies + Boss Patterns
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const def = ENEMIES[e.type];
      e.y += (e.ty - e.y) * Math.min(1, dt * 3.5);
      e.x = e.tx + Math.sin(t * (def.isBoss ? 0.0014 : 0.0022) + e.phase) * (def.isBoss ? W * 0.24 : 24);
      if (e.hitFlash > 0) e.hitFlash -= dt;

      // Enemy Firing Logic
      e.fireCD -= dt;
      if (e.fireCD <= 0) {
        if (def.isBoss) {
          const enraged = e.hp < e.maxHp * 0.5;
          const count = enraged ? 7 : 5;
          for (let k = 0; k < count; k++) {
            const ang = Math.PI * 0.5 + (k - (count - 1) * 0.5) * (enraged ? 0.26 : 0.22);
            this.enemyBullets.push({
              x: e.x, y: e.y + 30,
              vx: Math.cos(ang) * (enraged ? 260 : 210),
              vy: Math.sin(ang) * (enraged ? 260 : 210)
            });
          }
          e.fireCD = enraged ? 0.95 : 1.35;
        } else {
          if (Math.random() < def.fireRate) {
            this.enemyBullets.push({ x: e.x, y: e.y + e.radius, vx: 0, vy: 255 + this.levelIndex * 18 });
          }
          e.fireCD = 1.6 + Math.random() * 1.4;
        }
      }

      // Bullet Hit Detection
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + 10) {
          e.hp -= b.dmg;
          e.hitFlash = 0.08;
          this.spawnExplosion(b.x, b.y, b.color, 3, false);
          this.bullets.splice(j, 1);
          if (def.isBoss) {
            document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;
          }
          if (e.hp <= 0) break;
        }
      }

      if (e.hp <= 0) {
        this.score += def.score;
        this.totalKilled++;
        const isBoss = !!def.isBoss;
        if (isBoss) {
          this.shake = 24;
          document.getElementById('boss-hp-wrap').classList.add('hidden');
          // Multi-stage boss chain explosion!
          this.spawnExplosion(e.x, e.y, '#c084fc', 50, true);
          setTimeout(() => this.spawnExplosion(e.x - 32, e.y + 18, '#facc15', 30, true), 140);
          setTimeout(() => this.spawnExplosion(e.x + 32, e.y - 16, '#fb923c', 30, true), 280);
        } else {
          this.spawnExplosion(e.x, e.y, '#fb923c', 16, false);
        }
        this.addFloatText(e.x, e.y, `+${def.score}`, isBoss ? '#fde047' : '#ffffff');
        AudioFX.explode(isBoss);

        // Power-up drops
        if (Math.random() < (isBoss ? 1.0 : 0.22)) {
          const r = Math.random();
          const shipIds = Object.keys(SHIPS);
          const kind = r < 0.28 ? 'ship' : r < 0.42 ? 'heal' : 'power';
          this.powerups.push({
            x: e.x, y: e.y, kind,
            shipId: shipIds[Math.floor(Math.random() * shipIds.length)]
          });
        }
        this.enemies.splice(i, 1);
        this.updateHUD();
        continue;
      }

      drawEnemySprite(ctx, e, t);
    }

    // 7. Power-Ups
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.y += 125 * dt;
      const col = p.kind === 'ship' ? '#38bdf8' : p.kind === 'heal' ? '#4ade80' : '#facc15';
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#090d1c';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.kind === 'ship' ? '✈' : p.kind === 'heal' ? '+' : '▲', p.x, p.y + 4.5);

      if (Math.hypot(p.x - this.player.x, p.y - this.player.y) < 34) {
        if (p.kind === 'ship') {
          this.player.shipId = p.shipId;
          this.addFloatText(this.player.x, this.player.y - 34, SHIPS[p.shipId].name.toUpperCase(), '#7dd3fc');
        } else if (p.kind === 'heal') {
          this.player.lives = Math.min(3, this.player.lives + 1);
          this.addFloatText(this.player.x, this.player.y - 34, 'SHIELD +1', '#86efac');
        } else {
          this.player.power = Math.min(6, this.player.power + 1);
          this.addFloatText(this.player.x, this.player.y - 34, 'POWER UP!', '#fde047');
        }
        AudioFX.powerup();
        this.powerups.splice(i, 1);
        this.updateHUD();
      } else if (p.y > H + 30) {
        this.powerups.splice(i, 1);
      }
    }

    // 8. Enemy Bullets (Pre-baked Glowing Orb Sprite)
    const orbImg = ASSETS.orb_enemy;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets[i];
      eb.x += (eb.vx || 0) * dt;
      eb.y += eb.vy * dt;
      if (orbImg && orbImg.complete && orbImg.naturalWidth) {
        ctx.drawImage(orbImg, eb.x - 13, eb.y - 13, 26, 26);
      } else {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.arc(eb.x, eb.y, 6, 0, Math.PI * 2); ctx.fill();
      }
      if (this.player.invuln <= 0 && Math.hypot(eb.x - this.player.x, eb.y - this.player.y) < 19) {
        this.enemyBullets.splice(i, 1);
        this.damagePlayer();
        if (!this.running) { ctx.restore(); ctx.restore(); return; }
        continue;
      }
      if (eb.y > H + 30 || eb.x < -30 || eb.x > W + 30) this.enemyBullets.splice(i, 1);
    }
    ctx.restore();

    // 9. Particles & Shockwaves
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.life -= pt.decay * dt;
      if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
      ctx.globalAlpha = pt.life;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8);
      sw.life -= dt * 2.4;
      if (sw.life <= 0) { this.shockwaves.splice(i, 1); continue; }
      ctx.globalAlpha = sw.life;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    // 10. Floating Score / Status Popups
    ctx.save();
    ctx.font = '900 13px sans-serif';
    ctx.textAlign = 'center';
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.y -= 48 * dt;
      ft.life -= dt * 1.4;
      if (ft.life <= 0) { this.floatTexts.splice(i, 1); continue; }
      ctx.globalAlpha = ft.life;
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();

    // 11. Draw Player Ship & Unlocked Wingman Drones
    if (this.player.invuln > 0) this.player.invuln = Math.max(0, this.player.invuln - dt);
    const blink = this.player.invuln > 0 && Math.floor(t * 0.02) % 2 === 0;
    if (!blink) {
      ship.draw(ctx, this.player.x, this.player.y, 1, t);
      const dImg = ASSETS.drone;
      if (dImg && dImg.complete && dImg.naturalWidth) {
        if (drones >= 1) ctx.drawImage(dImg, this.player.x - 60, this.player.y - 6, 32, 32);
        if (drones >= 2) ctx.drawImage(dImg, this.player.x + 28, this.player.y - 6, 32, 32);
      }
      if (this.player.invuln > 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 38, 0, Math.PI * 2); ctx.stroke();
      }
    }

    ctx.restore();

    // Next Wave Check
    if (this.enemies.length === 0) {
      this.waveIndex++;
      this.spawnWave();
    }
  },

  damagePlayer() {
    this.player.lives--;
    this.player.invuln = 2.2;
    this.shake = 16;
    this.spawnExplosion(this.player.x, this.player.y, '#38bdf8', 24, true);
    AudioFX.explode(true);
    this.updateHUD();
    if (this.player.lives <= 0) {
      this.endLevel(false);
    }
  }
};

window.addEventListener('DOMContentLoaded', () => Game.init());
