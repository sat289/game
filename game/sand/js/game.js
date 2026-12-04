// Sand Balls v4 Ultimate Controller — Biomes, Dig Trails, Combos, Custom Exhausts, Daily, Time Rush, Level Map, 7-Day Streak & Firebase Leaderboard
(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // HUD Refs
  const levelLabel = document.getElementById('level-label');
  const biomeSub = document.getElementById('biome-sub');
  const keysRow = document.getElementById('keys-row');
  const keySlots = Array.from(document.querySelectorAll('.key-slot'));
  const hudCoins = document.getElementById('hud-coins');
  const hudStars = document.getElementById('hud-stars');
  const rushTimerEl = document.getElementById('rush-timer');
  const rushSecEl = document.getElementById('rush-sec');
  const comboBanner = document.getElementById('combo-banner');

  const btnRestart = document.getElementById('btn-restart');
  const btnSound = document.getElementById('btn-sound');
  const btnLeaderboard = document.getElementById('btn-leaderboard');
  const btnMap = document.getElementById('btn-map');
  const btnShop = document.getElementById('btn-shop');

  const scrollWrap = document.getElementById('scroll-slider-wrap');
  const scrollTrack = document.getElementById('scroll-track');
  const scrollThumb = document.getElementById('scroll-thumb');

  // Win & Overlays
  const inlineWinBar = document.getElementById('inline-win-bar');
  const inlineStars = Array.from(document.querySelectorAll('.istar'));
  const winDialogue = document.getElementById('win-dialogue');
  const btnInlineReplay = document.getElementById('btn-inline-replay');
  const btnInlineNext = document.getElementById('btn-inline-next');

  const completeOverlay = document.getElementById('complete-overlay');
  const completeLevelSub = document.getElementById('complete-level-sub');
  const completeRewardNote = document.getElementById('complete-reward-note');
  const overlayStars = document.getElementById('overlay-stars');
  const pedestalSil = document.getElementById('pedestal-sil');
  const pedestalColor = document.getElementById('pedestal-color');
  const pedestalFillMask = document.getElementById('pedestal-fill-mask');
  const pedestalPct = document.getElementById('pedestal-pct');
  const pedestalLabel = document.getElementById('pedestal-label');
  const pedestalTier = document.getElementById('pedestal-tier');
  const bigStars = Array.from(document.querySelectorAll('.bstar'));
  const btnOverlayNext = document.getElementById('btn-overlay-next');
  const btnOverlayShop = document.getElementById('btn-overlay-shop');
  const btnOverlayLb = document.getElementById('btn-overlay-lb');

  const bonusOverlay = document.getElementById('bonus-overlay');
  const bonusCoinsWon = document.getElementById('bonus-coins-won');
  const btnBonusCollect = document.getElementById('btn-bonus-collect');

  const chestRoomOverlay = document.getElementById('chest-room-overlay');
  const chestCoinsEl = document.getElementById('chest-coins');
  const chestGrid = document.getElementById('chest-grid');
  const chestPrompt = document.getElementById('chest-prompt');
  const chestKeyIcons = Array.from(document.querySelectorAll('.ckey'));
  const btnChestDone = document.getElementById('btn-chest-done');

  // Shop Modal
  const shopModal = document.getElementById('shop-modal');
  const shopCoins = document.getElementById('shop-coins');
  const shopStars = document.getElementById('shop-stars');
  const shopContent = document.getElementById('shop-content');
  const shopTabBtns = Array.from(document.querySelectorAll('.tab-btn'));
  const btnCloseShop = document.getElementById('btn-close-shop');

  // Map & Modes Modal
  const mapModal = document.getElementById('map-modal');
  const btnCloseMap = document.getElementById('btn-close-map');
  const btnStartDaily = document.getElementById('btn-start-daily');
  const dailyStatus = document.getElementById('daily-status');
  const btnStartRush = document.getElementById('btn-start-rush');
  const btnOpenStreak = document.getElementById('btn-open-streak');
  const streakMini = document.getElementById('streak-mini');
  const levelMapGrid = document.getElementById('level-map-grid');

  // Streak Modal
  const streakModal = document.getElementById('streak-modal');
  const streakGrid = document.getElementById('streak-grid');
  const btnCloseStreak = document.getElementById('btn-close-streak');
  const btnClaimStreak = document.getElementById('btn-claim-streak');

  // Leaderboard Modal
  const lbModal = document.getElementById('lb-modal');
  const btnCloseLb = document.getElementById('btn-close-lb');
  const lbNameInput = document.getElementById('lb-name-input');
  const btnSaveName = document.getElementById('btn-save-name');
  const lbStatus = document.getElementById('lb-status');
  const lbList = document.getElementById('lb-list');

  const retryToast = document.getElementById('retry-toast');
  const retryMsg = document.getElementById('retry-msg');
  const btnToastRetry = document.getElementById('btn-toast-retry');

  // Preload All 21 Obstacle & UI PNG Icons
  const ICONS = {};
  [
    'bomb','key','coin','block_cube','peg_round','seesaw_hub','spike','bumper','switch_btn',
    'v_flap_left','v_flap_right','portal_blue','portal_orange','fan_left','fan_right','crate','paint_sprayer'
  ].forEach(name => {
    const img = new Image(); img.src = `assets/icons/${name}.png`; ICONS[name] = img;
  });

  // Persistent Save State
  const SAVE_KEY = 'st_sandballs_save_v4';
  let save = {
    level: 1, highestLevel: 1, stars: 0, coins: 25, keys: 0,
    levelStars: {},
    unlockedCars: ['red_pickup'], selectedCar: 'red_pickup', unlockProgress: 0,
    unlockedSkins: ['classic'], selectedSkin: 'classic',
    unlockedTrails: ['classic'], selectedTrail: 'classic',
    dailyDoneDate: '',
    streakDay: 0, lastClaimDate: '',
    playerName: 'ST_Player_' + Math.floor(100 + Math.random() * 899)
  };
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) save = { ...save, ...JSON.parse(raw) }; } catch (e) {}

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
    hudStars.textContent = save.stars;
    hudCoins.textContent = save.coins;
    overlayStars.textContent = save.stars;
    shopCoins.textContent = save.coins;
    shopStars.textContent = save.stars;
    chestCoinsEl.textContent = save.coins;
  }

  function syncFirebase() {
    if (window.STFirebase) {
      window.STFirebase.syncScore(save.playerName, save.highestLevel, save.stars);
    }
  }

  // Viewport & State
  const VIEW_W = 360;
  let VIEW_H = 640;
  let physics = null, currentLevelData = null, currentBiome = null;
  let playMode = 'normal'; // 'normal' | 'bonus' | 'daily' | 'rush'
  let activeLevelNum = 1;
  let cameraY = 0, maxCameraY = 0, manualScrollLock = false, manualScrollTimer = 0;
  let state = 'playing', settleTimer = 0, stuckTimer = 0, levelElapsed = 0, rushRemaining = 20;
  let earnedStarsThisLevel = 0, truckSpeed = 0;
  let smokePuffs = [], confetti = [], digTrailPts = [], tutorialTime = 0;
  let isDigging = false, lastDigPt = null, strokeCounter = 1, isDraggingSlider = false;
  let activeShopTab = 'cars';

  function syncViewportHeight() {
    document.documentElement.style.setProperty('--app-h', `${window.innerHeight}px`);
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      VIEW_H = Math.round(VIEW_W * (rect.height / rect.width));
      if (physics) {
        maxCameraY = Math.max(0, physics.worldH - VIEW_H);
        cameraY = Math.max(0, Math.min(maxCameraY, cameraY));
        scrollWrap.classList.toggle('hidden', maxCameraY < 20);
        updateSliderThumb();
      }
    }
  }
  window.addEventListener('resize', syncViewportHeight);
  window.addEventListener('orientationchange', () => setTimeout(syncViewportHeight, 150));
  syncViewportHeight();

  function clientToWorld(cx, cy) {
    const rect = canvas.getBoundingClientRect();
    return { x: ((cx - rect.left) / rect.width) * VIEW_W, y: ((cy - rect.top) / rect.height) * VIEW_H + cameraY };
  }

  function showCascadeCombo(text) {
    window.SFX.playCombo();
    comboBanner.textContent = text;
    comboBanner.classList.remove('hidden');
    comboBanner.style.animation = 'none';
    void comboBanner.offsetWidth;
    comboBanner.style.animation = 'comboPop 0.95s cubic-bezier(0.22, 1, 0.36, 1) forwards';
    setTimeout(() => comboBanner.classList.add('hidden'), 950);
  }

  function loadMode(mode, lvlNum = save.level) {
    playMode = mode;
    activeLevelNum = lvlNum;
    if (mode === 'normal') {
      save.level = lvlNum;
      currentLevelData = window.LEVELS.get(lvlNum);
      currentBiome = window.getBiomeForLevel(lvlNum, false);
    } else if (mode === 'bonus') {
      currentLevelData = window.LEVELS.getBonus();
      currentBiome = window.getBiomeForLevel(lvlNum, true);
    } else if (mode === 'daily') {
      currentLevelData = window.LEVELS.getDaily();
      currentBiome = window.BIOMES[new Date().getDay() % window.BIOMES.length];
    } else if (mode === 'rush') {
      currentLevelData = window.LEVELS.getTimeRush();
      currentBiome = window.BIOMES[4]; // Neon Cyber for Time Rush!
    }
    persist();
    physics = new window.SandPhysics(currentLevelData, currentBiome);

    levelLabel.textContent = currentLevelData.name;
    biomeSub.textContent = currentBiome.name;
    syncViewportHeight();
    maxCameraY = Math.max(0, physics.worldH - VIEW_H);
    cameraY = 0; manualScrollLock = false; manualScrollTimer = 0;
    state = 'playing'; settleTimer = 0; stuckTimer = 0; levelElapsed = 0;
    rushRemaining = currentLevelData.rushLimit || 20;
    earnedStarsThisLevel = 0; truckSpeed = 0;
    smokePuffs = []; confetti = []; digTrailPts = []; tutorialTime = 0;

    inlineWinBar.classList.add('hidden');
    completeOverlay.classList.add('hidden');
    bonusOverlay.classList.add('hidden');
    chestRoomOverlay.classList.add('hidden');
    retryToast.classList.add('hidden');
    rushTimerEl.classList.toggle('hidden', mode !== 'rush');
    rushSecEl.textContent = rushRemaining.toFixed(1);

    if (mode === 'normal' && currentLevelData.keys && currentLevelData.keys.length > 0) {
      keysRow.classList.remove('hidden'); updateKeySlots();
    } else {
      keysRow.classList.add('hidden');
    }

    scrollWrap.classList.toggle('hidden', maxCameraY < 20);
    updateSliderThumb();
  }

  function updateKeySlots() { keySlots.forEach((el, i) => el.classList.toggle('collected', i < save.keys)); }
  function updateSliderThumb() { if (maxCameraY > 0) scrollThumb.style.top = `${Math.max(0, Math.min(1, cameraY / maxCameraY)) * 100}%`; }

  function getSelectedVehicle() { return window.VEHICLES.find(v => v.id === save.selectedCar) || window.VEHICLES[0]; }

  function spawnVehicleExhaust(veh) {
    const x = physics.truckX - 74, y = physics.roadY - 12 + (Math.random() - 0.5) * 10;
    const ex = veh.exhaust || 'smoke';
    const colorsByType = {
      smoke:   ['#f8fafc', '#e2e8f0'],
      rainbow: ['#ff4d6d', '#ffd166', '#06d6a0', '#38bdf8', '#c084fc'],
      cyber:   ['#38bdf8', '#06b6d4', '#e0f2fe'],
      fire:    ['#fef08a', '#fb923c', '#ef4444'],
      gold:    ['#fde047', '#f59e0b', '#fef08a'],
      neon:    ['#f0abfc', '#e879f9', '#38bdf8'],
      police:  ['#ef4444', '#3b82f6'],
      green:   ['#86efac', '#22c55e'],
      snow:    ['#ffffff', '#bae6fd', '#fde047']
    };
    const pal = colorsByType[ex] || colorsByType.smoke;
    smokePuffs.push({
      x, y, vx: -48 - Math.random()*55, vy: -14 - Math.random()*24,
      r: (ex === 'cyber' || ex === 'gold') ? 5 + Math.random()*5 : 8 + Math.random()*10,
      color: pal[Math.floor(Math.random()*pal.length)],
      isCoin: ex === 'gold',
      life: 0.75, maxLife: 0.75
    });
  }

  function startVictorySequence() {
    if (state !== 'playing' && state !== 'settling') return;
    state = 'truck_leaving';
    retryToast.classList.add('hidden');

    if (playMode === 'bonus') {
      inlineWinBar.classList.remove('hidden');
      inlineStars.forEach(img => img.classList.add('hidden'));
      winDialogue.textContent = `+${physics.collectedCount} COINS!`;
    } else {
      inlineStars.forEach(img => img.classList.remove('hidden'));
      const ratio = physics.collectedCount / Math.max(1, physics.target);
      let stars = 1, dialogue = 'GREAT!';
      if (ratio >= 1.30) { stars = 3; dialogue = 'PERFECT!'; }
      else if (ratio >= 1.10) { stars = 2; dialogue = 'AWESOME!'; }
      earnedStarsThisLevel = stars;
      winDialogue.textContent = playMode === 'rush' ? 'TIME RUSH WIN! 2×' : dialogue;
      inlineWinBar.classList.remove('hidden');
      inlineStars.forEach((img, idx) => { img.src = idx < stars ? 'assets/icons/star_gold.png' : 'assets/icons/star_empty.png'; });
    }

    const colors = ['#ff55a3', '#29d3ff', '#ffe033', '#7be838', '#a864ff', '#ff8c2e'];
    for (let i = 0; i < 65; i++) {
      confetti.push({
        x: VIEW_W / 2 + (Math.random()-0.5)*140, y: physics.roadY - 85 + (Math.random()-0.5)*40,
        vx: (Math.random()-0.5)*260, vy: -140 - Math.random()*240,
        w: 6 + Math.random()*6, h: 4 + Math.random()*5, rot: Math.random()*6, vrot: (Math.random()-0.5)*10,
        color: colors[i % colors.length], life: 2.8
      });
    }

    window.SFX.playWinFanfare();
    const veh = getSelectedVehicle();
    setTimeout(() => window.SFX.playTruckDepart(veh.horn || 420), 420);
    setTimeout(() => {
      if (state === 'truck_leaving') {
        if (playMode === 'bonus') showBonusOverlay();
        else if (playMode === 'normal' && save.keys >= 3) showChestRoom();
        else showCompletedOverlay();
      }
    }, 2200);
  }

  function showBonusOverlay() {
    state = 'completed';
    inlineWinBar.classList.add('hidden');
    const won = Math.max(20, physics.collectedCount);
    save.coins += won;
    persist();
    bonusCoinsWon.textContent = `+ ${won}`;
    bonusOverlay.classList.remove('hidden');
  }

  function showChestRoom() {
    state = 'completed';
    inlineWinBar.classList.add('hidden');
    chestRoomOverlay.classList.remove('hidden');
    btnChestDone.classList.add('hidden');
    chestPrompt.textContent = 'CHOOSE A CHEST!';
    let keysLeft = 3;
    chestKeyIcons.forEach(k => k.classList.remove('used'));

    const rewards = [10, 15, 20, 10, 25, 15, 30, 'SKIN', 15].sort(() => Math.random() - 0.5);
    chestGrid.innerHTML = '';
    rewards.forEach(rew => {
      const cell = document.createElement('div');
      cell.className = 'chest-cell';
      cell.innerHTML = `<img src="assets/icons/chest_closed.png" alt="chest" />`;
      cell.addEventListener('click', () => {
        if (keysLeft <= 0 || cell.classList.contains('opened')) return;
        keysLeft--; window.SFX.playChest(); cell.classList.add('opened');
        chestKeyIcons[keysLeft].classList.add('used');
        if (rew === 'SKIN') {
          if (!save.unlockedSkins.includes('smiley')) save.unlockedSkins.push('smiley');
          save.selectedSkin = 'smiley';
          cell.innerHTML = `<div style="font-size:30px;">😊</div><div class="chest-reward-txt">SKIN!</div>`;
        } else {
          save.coins += rew;
          cell.innerHTML = `<img src="assets/icons/coin.png" style="width:28px;height:28px;" /><div class="chest-reward-txt">+${rew}</div>`;
        }
        persist();
        if (keysLeft <= 0) {
          save.keys = 0; persist(); updateKeySlots();
          chestPrompt.textContent = 'ALL 3 CHESTS OPENED!';
          btnChestDone.classList.remove('hidden');
        }
      });
      chestGrid.appendChild(cell);
    });
  }

  function showCompletedOverlay() {
    state = 'completed';
    inlineWinBar.classList.add('hidden');
    chestRoomOverlay.classList.add('hidden');
    completeOverlay.classList.remove('hidden');

    let coinReward = earnedStarsThisLevel * 5;
    if (playMode === 'rush') {
      coinReward *= 2;
      completeLevelSub.textContent = 'TIME RUSH (2× COINS)';
      completeRewardNote.textContent = `+${coinReward} COINS & +${earnedStarsThisLevel} ★`;
      btnOverlayNext.textContent = 'PLAY NEXT LEVEL';
    } else if (playMode === 'daily') {
      const t = todayStr();
      const firstToday = save.dailyDoneDate !== t;
      save.dailyDoneDate = t;
      coinReward = firstToday ? 40 : 15;
      completeLevelSub.textContent = 'DAILY CHALLENGE';
      completeRewardNote.textContent = firstToday ? '🎉 DAILY BONUS: +40 COINS!' : `+${coinReward} COINS`;
      btnOverlayNext.textContent = 'BACK TO LEVELS';
    } else {
      completeLevelSub.textContent = `LEVEL ${activeLevelNum}`;
      completeRewardNote.textContent = `+${coinReward} COINS`;
      btnOverlayNext.textContent = 'NEXT LEVEL';
      // Save per-level best star rating & highest unlocked level!
      const prevBest = save.levelStars[activeLevelNum] || 0;
      if (earnedStarsThisLevel > prevBest) save.levelStars[activeLevelNum] = earnedStarsThisLevel;
      if (activeLevelNum >= save.highestLevel) save.highestLevel = activeLevelNum + 1;
    }

    save.stars += earnedStarsThisLevel;
    save.coins += coinReward;

    const nextCar = window.VEHICLES.find(v => !save.unlockedCars.includes(v.id)) || null;
    const prevPct = save.unlockProgress;
    let newPct = prevPct;
    if (nextCar) {
      pedestalSil.src = `assets/cars/${nextCar.id}_sil.png`;
      pedestalColor.src = `assets/cars/${nextCar.id}.png`;
      const gain = nextCar.step;
      newPct = Math.min(100, prevPct + gain);
      if (newPct >= 100) {
        save.unlockedCars.push(nextCar.id);
        save.selectedCar = nextCar.id;
        save.unlockProgress = 0;
        pedestalLabel.textContent = `🎉 UNLOCKED: ${nextCar.name.toUpperCase()}!`;
      } else {
        save.unlockProgress = newPct;
        pedestalLabel.textContent = `NEXT VEHICLE: ${nextCar.name.toUpperCase()}`;
      }
      pedestalTier.textContent = `${nextCar.tier} TIER • ${nextCar.exhaustName}`;
    } else {
      const golden = window.VEHICLES[window.VEHICLES.length - 1];
      pedestalSil.src = `assets/cars/${golden.id}_sil.png`;
      pedestalColor.src = `assets/cars/${golden.id}.png`;
      newPct = 100;
      pedestalLabel.textContent = '🏆 ALL 15 VEHICLES UNLOCKED!';
      pedestalTier.textContent = 'LEGENDARY MASTER';
    }

    persist();
    syncFirebase();
    if (window.STFirebase) window.STFirebase.logLevelComplete(activeLevelNum, earnedStarsThisLevel, playMode);

    pedestalFillMask.style.transition = 'none';
    pedestalFillMask.style.height = `${prevPct}%`;
    pedestalPct.textContent = `${prevPct}%`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      pedestalFillMask.style.transition = 'height 0.9s cubic-bezier(0.22, 1, 0.36, 1)';
      pedestalFillMask.style.height = `${newPct}%`;
      let v = prevPct;
      const iv = setInterval(() => { v += 1; if (v >= newPct) { v = newPct; clearInterval(iv); } pedestalPct.textContent = `${v}%`; }, 26);
    }));

    bigStars.forEach((img, idx) => {
      img.src = 'assets/icons/star_empty.png'; img.classList.remove('lit');
      if (idx < earnedStarsThisLevel) {
        setTimeout(() => { img.src = 'assets/icons/star_gold.png'; img.classList.add('lit'); window.SFX.playStar(idx + 1); }, 350 + idx * 240);
      }
    });
  }

  // ==================== UNIFIED SHOP (CARS / BALLS / TRAILS) ====================
  function renderShop() {
    shopCoins.textContent = save.coins;
    shopStars.textContent = save.stars;
    shopTabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === activeShopTab));
    shopContent.innerHTML = '';

    if (activeShopTab === 'cars') {
      const grid = document.createElement('div'); grid.className = 'shop-grid-2';
      window.VEHICLES.forEach(v => {
        const unlocked = save.unlockedCars.includes(v.id), selected = save.selectedCar === v.id;
        const card = document.createElement('div');
        card.className = `shop-card ${unlocked ? '' : 'locked'} ${selected ? 'selected' : ''}`;
        card.innerHTML = `
          <img src="assets/cars/${v.id}.png" alt="${v.name}" />
          <div class="car-name">${v.name}</div>
          <div class="car-sub">${v.exhaustName}</div>
          <button class="car-btn ${selected ? 'equipped' : (unlocked ? 'select' : 'buy')}">${selected ? '✓ ON' : (unlocked ? 'SELECT' : '⭐ ' + v.cost)}</button>
        `;
        card.addEventListener('click', () => {
          window.SFX.unlock();
          if (unlocked) { save.selectedCar = v.id; window.SFX.playTruckDepart(v.horn); persist(); renderShop(); }
          else if (save.stars >= v.cost) { save.stars -= v.cost; save.unlockedCars.push(v.id); save.selectedCar = v.id; window.SFX.playWinFanfare(); persist(); renderShop(); }
          else window.SFX.playPeg();
        });
        grid.appendChild(card);
      });
      shopContent.appendChild(grid);
    } else if (activeShopTab === 'balls') {
      const grid = document.createElement('div'); grid.className = 'shop-grid-3';
      window.BALL_SKINS.forEach(sk => {
        const unlocked = save.unlockedSkins.includes(sk.id), selected = save.selectedSkin === sk.id;
        const card = document.createElement('div');
        card.className = `shop-card ${selected ? 'selected' : ''}`;
        card.innerHTML = `
          <div class="skin-icon">${unlocked ? sk.icon : '❓'}</div>
          <div class="car-name">${unlocked ? sk.name : 'LOCKED'}</div>
          <button class="car-btn ${selected ? 'equipped' : (unlocked ? 'select' : 'buy')}">${selected ? '✓ ON' : (unlocked ? 'USE' : 'LOCKED')}</button>
        `;
        card.addEventListener('click', () => {
          if (!unlocked) return;
          save.selectedSkin = sk.id; window.SFX.playClick(); persist(); renderShop();
        });
        grid.appendChild(card);
      });
      shopContent.appendChild(grid);
      const rollBtn = document.createElement('button');
      rollBtn.className = 'glossy-green-btn';
      rollBtn.style.cssText = 'margin-top:10px;width:100%;';
      rollBtn.textContent = 'UNLOCK RANDOM BALL (🪙 25)';
      rollBtn.addEventListener('click', () => {
        const locked = window.BALL_SKINS.filter(s => !save.unlockedSkins.includes(s.id));
        if (locked.length === 0 || save.coins < 25) { window.SFX.playPeg(); return; }
        save.coins -= 25;
        const pick = locked[Math.floor(Math.random()*locked.length)];
        save.unlockedSkins.push(pick.id); save.selectedSkin = pick.id;
        window.SFX.playWinFanfare(); persist(); renderShop();
      });
      shopContent.appendChild(rollBtn);
    } else if (activeShopTab === 'trails') {
      const grid = document.createElement('div'); grid.className = 'shop-grid-2';
      window.DIG_TRAILS.forEach(tr => {
        const unlocked = save.unlockedTrails.includes(tr.id), selected = save.selectedTrail === tr.id;
        const card = document.createElement('div');
        card.className = `shop-card ${selected ? 'selected' : ''}`;
        card.innerHTML = `
          <div class="trail-swatch" style="background:${tr.css};"></div>
          <div class="car-name">${tr.name}</div>
          <button class="car-btn ${selected ? 'equipped' : (unlocked ? 'select' : 'buy')}">${selected ? '✓ EQUIPPED' : (unlocked ? 'SELECT' : '🪙 ' + tr.cost)}</button>
        `;
        card.addEventListener('click', () => {
          if (unlocked) { save.selectedTrail = tr.id; window.SFX.playClick(); persist(); renderShop(); }
          else if (save.coins >= tr.cost) { save.coins -= tr.cost; save.unlockedTrails.push(tr.id); save.selectedTrail = tr.id; window.SFX.playWinFanfare(); persist(); renderShop(); }
          else window.SFX.playPeg();
        });
        grid.appendChild(card);
      });
      shopContent.appendChild(grid);
    }
  }

  shopTabBtns.forEach(b => b.addEventListener('click', () => { activeShopTab = b.dataset.tab; window.SFX.playClick(); renderShop(); }));

  // ==================== LEVEL SELECT MAP & MODES ====================
  function renderMapModal() {
    dailyStatus.textContent = save.dailyDoneDate === todayStr() ? '✓ COMPLETED' : 'PLAY TODAY';
    streakMini.textContent = `DAY ${Math.min(7, save.streakDay)}/7`;
    levelMapGrid.innerHTML = '';
    const maxShow = Math.max(24, save.highestLevel + 4);
    for (let i = 1; i <= maxShow; i++) {
      const unlocked = i <= save.highestLevel;
      const st = save.levelStars[i] || 0;
      const biome = window.getBiomeForLevel(i, false);
      const node = document.createElement('div');
      node.className = `lvl-node ${i === activeLevelNum && playMode === 'normal' ? 'current' : ''} ${unlocked ? '' : 'locked'}`;
      node.innerHTML = `
        <div class="lvl-num">${unlocked ? i : '🔒'}</div>
        <div class="lvl-stars">${unlocked ? ('★'.repeat(st) + '☆'.repeat(3 - st)) : '---'}</div>
        <div class="lvl-biome-dot" style="background:${biome.dot};"></div>
      `;
      if (unlocked) {
        node.addEventListener('click', () => {
          window.SFX.playClick();
          mapModal.classList.add('hidden');
          loadMode('normal', i);
        });
      }
      levelMapGrid.appendChild(node);
    }
  }

  // ==================== 7-DAY LOGIN STREAK ====================
  const STREAK_REWARDS = [
    { day: 1, icon: '🪙', label: '+15 Coins',  apply: () => { save.coins += 15; } },
    { day: 2, icon: '🪙', label: '+25 Coins',  apply: () => { save.coins += 25; } },
    { day: 3, icon: '⭐', label: '+3 Stars',   apply: () => { save.stars += 3; } },
    { day: 4, icon: '🪙', label: '+50 Coins',  apply: () => { save.coins += 50; } },
    { day: 5, icon: '✨', label: 'Rainbow Trail', apply: () => { if (!save.unlockedTrails.includes('rainbow')) save.unlockedTrails.push('rainbow'); save.selectedTrail = 'rainbow'; } },
    { day: 6, icon: '🪙', label: '+85 Coins',  apply: () => { save.coins += 85; } },
    { day: 7, icon: '🚗', label: 'FREE EPIC CAR!', apply: () => {
      const epic = window.VEHICLES.find(v => v.tier === 'EPIC' && !save.unlockedCars.includes(v.id));
      if (epic) { save.unlockedCars.push(epic.id); save.selectedCar = epic.id; } else save.coins += 150;
    }}
  ];

  function canClaimStreakToday() { return save.lastClaimDate !== todayStr(); }

  function renderStreakModal() {
    const canClaim = canClaimStreakToday();
    const nextDay = (save.streakDay % 7) + 1;
    streakGrid.innerHTML = '';
    STREAK_REWARDS.forEach(r => {
      const claimed = r.day <= save.streakDay && !(save.streakDay === 7 && canClaim);
      const isToday = canClaim && r.day === nextDay;
      const cell = document.createElement('div');
      cell.className = `streak-day ${r.day === 7 ? 'day7' : ''} ${claimed ? 'claimed' : ''} ${isToday ? 'today' : ''}`;
      cell.innerHTML = `<div class="sd-lbl">DAY ${r.day}</div><div class="sd-ico">${claimed ? '✅' : r.icon}</div><div class="sd-rew">${r.label}</div>`;
      streakGrid.appendChild(cell);
    });
    btnClaimStreak.textContent = canClaim ? `CLAIM DAY ${nextDay} REWARD` : 'COME BACK TOMORROW!';
    btnClaimStreak.disabled = !canClaim;
    btnClaimStreak.style.opacity = canClaim ? '1' : '0.55';
  }

  btnClaimStreak.addEventListener('click', () => {
    if (!canClaimStreakToday()) return;
    const nextDay = (save.streakDay % 7) + 1;
    STREAK_REWARDS[nextDay - 1].apply();
    save.streakDay = nextDay;
    save.lastClaimDate = todayStr();
    window.SFX.playWinFanfare();
    persist(); syncFirebase(); renderStreakModal();
    setTimeout(() => streakModal.classList.add('hidden'), 650);
  });

  // ==================== FIREBASE GLOBAL LEADERBOARD ====================
  async function openLeaderboard() {
    lbModal.classList.remove('hidden');
    lbNameInput.value = save.playerName;
    lbStatus.textContent = 'Syncing with Firebase...';
    lbList.innerHTML = '';

    if (window.STFirebase) {
      await window.STFirebase.syncScore(save.playerName, save.highestLevel, save.stars);
      const rows = await window.STFirebase.fetchTop(20);
      if (rows.length > 0) {
        lbStatus.textContent = `Top ${rows.length} Players Worldwide`;
        rows.forEach((r, idx) => {
          const isMe = r.uid === window.STFirebase.playerId;
          const div = document.createElement('div');
          div.className = `lb-row ${isMe ? 'me' : ''}`;
          const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
          div.innerHTML = `<span class="lb-rank">${medal}</span><span class="lb-name">${escapeHtml(r.name || 'Player')}</span><span class="lb-score">LVL ${r.highestLevel || 1} • ⭐ ${r.totalStars || 0}</span>`;
          lbList.appendChild(div);
        });
      } else {
        lbStatus.textContent = 'You are #1! Play levels to post your score.';
        lbList.innerHTML = `<div class="lb-row me"><span class="lb-rank">🥇</span><span class="lb-name">${escapeHtml(save.playerName)}</span><span class="lb-score">LVL ${save.highestLevel} • ⭐ ${save.stars}</span></div>`;
      }
    } else {
      lbStatus.textContent = 'Offline mode — connect internet for global ranks.';
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  btnSaveName.addEventListener('click', () => {
    const val = lbNameInput.value.trim().slice(0, 16);
    if (val) { save.playerName = val; persist(); window.SFX.playClick(); openLeaderboard(); }
  });

  // ==================== BUTTON HOOKS ====================
  btnRestart.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadMode(playMode, activeLevelNum); });
  btnToastRetry.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadMode(playMode, activeLevelNum); });
  btnInlineReplay.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadMode(playMode, activeLevelNum); });
  btnInlineNext.addEventListener('click', () => {
    window.SFX.unlock(); window.SFX.playClick();
    if (playMode === 'bonus') showBonusOverlay();
    else if (playMode === 'normal' && save.keys >= 3) showChestRoom();
    else showCompletedOverlay();
  });

  btnOverlayNext.addEventListener('click', () => {
    window.SFX.unlock(); window.SFX.playClick();
    if (playMode === 'normal') {
      const nextLvl = activeLevelNum + 1;
      // AUTOMATIC BONUS COIN LEVEL AFTER EVERY 5 LEVELS! (No manual button!)
      if (activeLevelNum % 5 === 0) {
        save.level = nextLvl;
        loadMode('bonus', nextLvl);
      } else {
        loadMode('normal', nextLvl);
      }
    } else {
      loadMode('normal', save.level);
    }
  });
  btnBonusCollect.addEventListener('click', () => { window.SFX.playClick(); loadMode('normal', save.level); });
  btnChestDone.addEventListener('click', () => { window.SFX.playClick(); showCompletedOverlay(); });

  btnSound.addEventListener('click', () => { window.SFX.unlock(); btnSound.textContent = window.SFX.toggleMute() ? '🔇' : '🔊'; });
  btnSound.textContent = window.SFX.isMuted() ? '🔇' : '🔊';

  btnShop.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); renderShop(); shopModal.classList.remove('hidden'); });
  btnOverlayShop.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); renderShop(); shopModal.classList.remove('hidden'); });
  btnCloseShop.addEventListener('click', () => { window.SFX.playClick(); shopModal.classList.add('hidden'); });

  btnMap.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); renderMapModal(); mapModal.classList.remove('hidden'); });
  btnCloseMap.addEventListener('click', () => { window.SFX.playClick(); mapModal.classList.add('hidden'); });
  btnStartDaily.addEventListener('click', () => { window.SFX.playClick(); mapModal.classList.add('hidden'); loadMode('daily', save.level); });
  btnStartRush.addEventListener('click', () => { window.SFX.playClick(); mapModal.classList.add('hidden'); loadMode('rush', save.level); });
  btnOpenStreak.addEventListener('click', () => { window.SFX.playClick(); mapModal.classList.add('hidden'); renderStreakModal(); streakModal.classList.remove('hidden'); });
  btnCloseStreak.addEventListener('click', () => { window.SFX.playClick(); streakModal.classList.add('hidden'); });

  btnLeaderboard.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); openLeaderboard(); });
  btnOverlayLb.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); openLeaderboard(); });
  btnCloseLb.addEventListener('click', () => { window.SFX.playClick(); lbModal.classList.add('hidden'); });

  // ==================== DIGGING & TRAIL INPUT ====================
  function addTrailPoint(wx, wy) {
    const trail = window.DIG_TRAILS.find(t => t.id === save.selectedTrail) || window.DIG_TRAILS[0];
    const col = trail.colors[Math.floor(Math.random() * trail.colors.length)];
    digTrailPts.push({ x: wx, y: wy, r: 9 + Math.random()*5, color: col, life: 0.38, maxLife: 0.38 });
  }

  canvas.addEventListener('pointerdown', e => {
    window.SFX.unlock();
    if (state !== 'playing' && state !== 'settling') return;
    isDigging = true; strokeCounter = (strokeCounter + 1) % 60000 || 1;
    canvas.setPointerCapture(e.pointerId);
    const pt = clientToWorld(e.clientX, e.clientY);
    lastDigPt = pt;
    physics.carveCircle(pt.x, pt.y, 28, false, strokeCounter);
    addTrailPoint(pt.x, pt.y);
    manualScrollTimer = Math.max(manualScrollTimer, 1.2);
  });

  canvas.addEventListener('pointermove', e => {
    if (!isDigging || (state !== 'playing' && state !== 'settling')) return;
    const pt = clientToWorld(e.clientX, e.clientY);
    if (lastDigPt) physics.carveSegment(lastDigPt.x, lastDigPt.y, pt.x, pt.y, 28, strokeCounter);
    addTrailPoint(pt.x, pt.y);
    lastDigPt = pt;
  });

  function stopDig() { isDigging = false; lastDigPt = null; }
  canvas.addEventListener('pointerup', stopDig);
  canvas.addEventListener('pointercancel', stopDig);

  // Right-side Scroll Slider
  function handleSliderPointer(clientY) {
    const rect = scrollTrack.getBoundingClientRect();
    cameraY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)) * maxCameraY;
    manualScrollLock = true; manualScrollTimer = 4.5; updateSliderThumb();
  }
  scrollWrap.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); isDraggingSlider = true; try { scrollWrap.setPointerCapture(e.pointerId); } catch (_) {} handleSliderPointer(e.clientY); });
  scrollWrap.addEventListener('pointermove', e => { if (!isDraggingSlider) return; e.preventDefault(); e.stopPropagation(); handleSliderPointer(e.clientY); });
  scrollWrap.addEventListener('pointerup', e => { if (!isDraggingSlider) return; isDraggingSlider = false; e.stopPropagation(); });
  scrollWrap.addEventListener('pointercancel', () => { isDraggingSlider = false; });
  canvas.addEventListener('wheel', e => { if (maxCameraY <= 0) return; cameraY = Math.max(0, Math.min(maxCameraY, cameraY + e.deltaY * 0.65)); manualScrollLock = true; manualScrollTimer = 3.5; updateSliderThumb(); }, { passive: true });

  // ==================== RENDERING ====================
  function drawBackgroundCanyon() {
    ctx.fillStyle = currentBiome.canyon[0];
    ctx.fillRect(0, 0, VIEW_W, physics.sandBottom + 20);
    for (let y = 0; y < physics.sandBottom; y += 72) {
      ctx.fillStyle = currentBiome.canyon[(y / 72) % 2];
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= VIEW_W; x += 60) ctx.lineTo(x, y + Math.sin(x * 0.02 + y * 0.04) * 10);
      ctx.lineTo(VIEW_W, y + 72); ctx.lineTo(0, y + 72); ctx.closePath(); ctx.fill();
    }
    // Draw Slippery Ice Zones overlay on background
    for (const iz of physics.iceZones) {
      ctx.save();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
      ctx.fillRect(iz.x, iz.y, iz.w, iz.h);
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.7)'; ctx.lineWidth = 2;
      ctx.strokeRect(iz.x, iz.y, iz.w, iz.h);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('❄️ SLIPPERY ICE (2× SPEED)', iz.x + iz.w / 2, iz.y + 14);
      ctx.restore();
    }
  }

  function drawSideWalls() {
    const wallW = physics.wallW;
    ctx.fillStyle = currentBiome.wall;
    ctx.fillRect(0, 0, wallW, physics.sandBottom + 20);
    ctx.fillRect(VIEW_W - wallW, 0, wallW, physics.sandBottom + 20);
    ctx.strokeStyle = currentBiome.wallStripe; ctx.lineWidth = 4;
    for (let y = -20; y < physics.sandBottom + 40; y += 22) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(wallW*0.5, y+10); ctx.lineTo(wallW, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(VIEW_W-wallW, y); ctx.lineTo(VIEW_W-wallW*0.5, y+10); ctx.lineTo(VIEW_W, y); ctx.stroke();
    }
  }

  function drawBottomZone() {
    ctx.fillStyle = currentBiome.sky;
    ctx.fillRect(0, physics.sandBottom, VIEW_W, physics.roadY - physics.sandBottom + 40);

    // SELECTIVE END V-SHAPE FUNNEL (Only rendered when level has hasEndV === true!)
    if (physics.hasEndV && ICONS.v_flap_left.complete && ICONS.v_flap_left.naturalWidth > 0) {
      const sb = physics.sandBottom;
      ctx.drawImage(ICONS.v_flap_left, physics.wallW - 2, sb - 10, VIEW_W / 2 - physics.wallW - 26, 46);
      ctx.drawImage(ICONS.v_flap_right, VIEW_W / 2 + 28, sb - 10, VIEW_W / 2 - physics.wallW - 26, 46);
    }

    ctx.fillStyle = currentBiome.stage[0]; ctx.fillRect(0, physics.roadY, VIEW_W, 200);
    ctx.fillStyle = currentBiome.stage[1]; ctx.fillRect(VIEW_W / 2 - 92, physics.roadY - 6, 184, 206);
    ctx.fillStyle = currentBiome.stage[2]; ctx.fillRect(VIEW_W / 2 - 92, physics.roadY - 6, 184, 6);

    if (state === 'playing' || state === 'settling') {
      ctx.fillStyle = '#ffffff'; ctx.font = '900 42px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (physics.isBonus) ctx.fillText(`🪙 ${physics.collectedCount}`, VIEW_W / 2, physics.roadY + 50);
      else {
        const rem = Math.max(0, physics.target - physics.collectedCount);
        ctx.fillText(rem > 0 ? String(rem) : '✓', VIEW_W / 2, physics.roadY + 50);
      }
    }
  }

  function drawObstacles() {
    // Wind Streaks
    for (const ws of physics.windStreaks) {
      ctx.save(); ctx.globalAlpha = Math.max(0, ws.life / ws.maxLife) * 0.75;
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ws.x, ws.y); ctx.lineTo(ws.x - Math.sign(ws.vx)*22, ws.y); ctx.stroke(); ctx.restore();
    }

    // Ramps
    for (const r of physics.ramps) {
      if (!r.alive) continue;
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = r.t + 2;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1 + 5); ctx.lineTo(r.x2, r.y2 + 5); ctx.stroke();
      ctx.strokeStyle = '#2980b9'; ctx.lineWidth = r.t;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke();
      ctx.strokeStyle = '#5dade2'; ctx.lineWidth = r.t * 0.35;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1 - 2); ctx.lineTo(r.x2, r.y2 - 2); ctx.stroke(); ctx.restore();
    }

    // Teleport Portals (Blue Entry -> Orange Exit + subtle connecting arc)
    for (const pt of physics.portals) {
      const sc = 1 + Math.sin(pt.pulse) * 0.08;
      ctx.save(); ctx.translate(pt.bx, pt.by); ctx.scale(sc, sc);
      if (ICONS.portal_blue.complete) ctx.drawImage(ICONS.portal_blue, -30, -24, 60, 48);
      ctx.restore();
      ctx.save(); ctx.translate(pt.ox, pt.oy); ctx.scale(sc, sc);
      if (ICONS.portal_orange.complete) ctx.drawImage(ICONS.portal_orange, -30, -24, 60, 48);
      ctx.restore();
    }

    // Wind Fans (PNG!)
    for (const fn of physics.fans) {
      const img = fn.dir === 1 ? ICONS.fan_right : ICONS.fan_left;
      if (img && img.complete) ctx.drawImage(img, fn.x - 26, fn.y - 24, 52, 48);
    }

    // Breakable Crates (PNG + Remaining HP Counter!)
    for (const cr of physics.crates) {
      if (cr.hp <= 0) continue;
      ctx.save();
      if (cr.hitFlash > 0) ctx.translate((Math.random()-0.5)*4, (Math.random()-0.5)*4);
      if (ICONS.crate.complete) ctx.drawImage(ICONS.crate, cr.x - cr.s/2, cr.y - cr.s/2, cr.s, cr.s);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#451a03'; ctx.lineWidth = 4;
      ctx.strokeText(String(cr.hp), cr.x, cr.y); ctx.fillText(String(cr.hp), cr.x, cr.y);
      ctx.restore();
    }

    // Paint Sprayers & Color Gates!
    for (const sp of physics.sprayers) {
      ctx.save();
      ctx.fillStyle = sp.color; ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI*2); ctx.fill();
      ctx.globalAlpha = 1;
      if (ICONS.paint_sprayer.complete) ctx.drawImage(ICONS.paint_sprayer, sp.x - 24, sp.y - 22, 48, 44);
      ctx.restore();
    }
    for (const cg of physics.colorGates) {
      if (cg.open) continue;
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = cg.color; ctx.lineWidth = 15;
      ctx.beginPath(); ctx.moveTo(cg.x1, cg.y1); ctx.lineTo(cg.x2, cg.y2); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(cg.x1, cg.y1); ctx.lineTo(cg.x2, cg.y2); ctx.stroke();
      ctx.restore();
    }

    // 3D Square Cubes
    for (const c of physics.cubes) if (ICONS.block_cube.complete) ctx.drawImage(ICONS.block_cube, c.x - c.s/2, c.y - c.s/2, c.s, c.s);

    // Ball-Driven Seesaws
    for (const s of physics.seesaws) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle); ctx.lineCap = 'round';
      const numBars = s.blades === 4 ? 2 : 1;
      for (let k = 0; k < numBars; k++) {
        ctx.save(); ctx.rotate(k * Math.PI * 0.5);
        ctx.strokeStyle = '#1b5e8a'; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(-s.r, 0); ctx.lineTo(s.r, 0); ctx.stroke();
        ctx.strokeStyle = '#3498db'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-s.r, 0); ctx.lineTo(s.r, 0); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      if (ICONS.seesaw_hub.complete) ctx.drawImage(ICONS.seesaw_hub, s.x - 20, s.y - 20, 40, 40);
    }

    // Switches & Locked Gates (With clear animated dashed wire connecting them!)
    const swPulse = 1 + Math.sin(performance.now() * 0.008) * 0.08;
    for (const sw of physics.switches) {
      if (!sw.open) {
        ctx.save();
        ctx.strokeStyle = 'rgba(250,204,21,0.75)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(sw.bx, sw.by); ctx.lineTo((sw.gx1 + sw.gx2)/2, sw.gy1); ctx.stroke();
        ctx.restore();

        ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#eab308'; ctx.lineWidth = 15;
        ctx.beginPath(); ctx.moveTo(sw.gx1, sw.gy1); ctx.lineTo(sw.gx2, sw.gy2); ctx.stroke();
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(sw.gx1, sw.gy1); ctx.lineTo(sw.gx2, sw.gy2); ctx.stroke(); ctx.restore();
      }
      ctx.save(); ctx.translate(sw.bx, sw.by);
      if (!sw.open) ctx.scale(swPulse, swPulse);
      if (sw.open) {
        ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(0, 0, sw.br, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('ON', 0, 1);
      } else if (ICONS.switch_btn.complete) {
        ctx.drawImage(ICONS.switch_btn, -sw.br, -sw.br, sw.br*2, sw.br*2);
      }
      ctx.restore();
    }

    // Spikes, Gates, Pegs, Bumpers, Keys, Bombs
    for (const sp of physics.spikes) if (ICONS.spike.complete) ctx.drawImage(ICONS.spike, sp.x - sp.w/2, sp.y - sp.h/2, sp.w, sp.h);
    for (const g of physics.gates) {
      ctx.save(); ctx.globalAlpha = g.triggered ? 0.3 : 0.92;
      ctx.fillStyle = '#0ea5e9'; ctx.beginPath(); ctx.roundRect(g.x - g.w/2, g.y - 14, g.w, 28, 10); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`+${g.bonus}`, g.x, g.y + 1); ctx.restore();
    }
    for (const p of physics.pegs) {
      const sc = p.hitTimer > 0 ? 1.15 : 1;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc);
      if (ICONS.peg_round.complete) ctx.drawImage(ICONS.peg_round, -p.r, -p.r, p.r*2, p.r*2); ctx.restore();
    }
    for (const bp of physics.bumpers) {
      const sc = bp.hitTimer > 0 ? 1.18 : 1;
      ctx.save(); ctx.translate(bp.x, bp.y); ctx.scale(sc, sc);
      if (ICONS.bumper.complete) ctx.drawImage(ICONS.bumper, -bp.r, -bp.r, bp.r*2, bp.r*2); ctx.restore();
    }
    const kPulse = Math.sin(performance.now() * 0.006) * 0.08 + 1;
    for (const k of physics.keys) {
      if (k.collected) continue;
      ctx.save(); ctx.translate(k.x, k.wy); ctx.scale(kPulse, kPulse);
      if (ICONS.key.complete) ctx.drawImage(ICONS.key, -20, -20, 40, 40); ctx.restore();
    }
    for (const b of physics.bombs) {
      if (b.state === 'exploded') continue;
      ctx.save(); ctx.translate(b.x, b.y);
      if (b.state === 'fusing') { const s = 1 + Math.sin(performance.now()*0.06)*0.16; ctx.scale(s, s); }
      if (ICONS.bomb.complete) ctx.drawImage(ICONS.bomb, -b.r*1.25, -b.r*1.35, b.r*2.5, b.r*2.5); ctx.restore();
    }
  }

  function drawSingleBall(x, y, b, rOverride = null) {
    const r = (rOverride || b.r) * (b.popScale || 1);
    if (b.isHeavy) {
      // Giant Heavy Steel Ball!
      ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(x - r*0.3, y - r*0.3, r*0.3, 0, Math.PI*2); ctx.fill();
      return;
    }
    if (physics.isBonus && !b.isWhite && ICONS.coin.complete) {
      ctx.drawImage(ICONS.coin, x - r, y - r, r * 2, r * 2); return;
    }
    const skin = window.BALL_SKINS.find(s => s.id === save.selectedSkin) || window.BALL_SKINS[0];
    if (!b.isWhite && !b.paintedColor && skin.type === 'emoji') {
      ctx.font = `${Math.round(r * 2)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(skin.chars[b.skinIdx % skin.chars.length], x, y + 1); return;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.arc(x + 1.5, y + 2.5, r, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
    if (b.paintedColor) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = b.isWhite ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.48)';
    ctx.beginPath(); ctx.arc(x - r*0.3, y - r*0.3, r*0.32, 0, Math.PI*2); ctx.fill();
  }

  function drawTruckAndBalls() {
    const vObj = getSelectedVehicle();
    const sprite = window.VEHICLE_IMAGES[vObj.id]?.img;
    const drawW = 148, drawH = 84, tx = physics.truckX - drawW / 2, ty = physics.roadY - drawH + 4;
    const bounce = state === 'truck_leaving' ? Math.sin(performance.now() * 0.04) * 2.2 : 0;

    for (const p of smokePuffs) {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.9;
      if (p.isCoin && ICONS.coin.complete) ctx.drawImage(ICONS.coin, p.x - p.r, p.y - p.r, p.r*2, p.r*2);
      else { ctx.fillStyle = p.color || '#f8fafc'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill(); }
      ctx.restore();
    }

    for (const b of physics.balls) { if (!b.dead && !b.inTruck) drawSingleBall(b.x, b.y, b); }
    if (sprite && sprite.complete && sprite.naturalWidth > 0) ctx.drawImage(sprite, tx, ty + bounce, drawW, drawH);
    for (const b of physics.truckBedBalls) drawSingleBall(physics.truckX + b.bedOffsetX, physics.roadY + b.bedOffsetY + bounce, b, 6.2);
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      const sy = sprite.naturalHeight * 0.56, sh = sprite.naturalHeight * 0.44;
      ctx.drawImage(sprite, 0, sy, sprite.naturalWidth, sh, tx, ty + bounce + drawH * 0.56, drawW, drawH * 0.44);
    }
  }

  function drawParticlesAndVFX() {
    // Glowing Finger Digging Trail!
    for (const tp of digTrailPts) {
      ctx.save(); ctx.globalAlpha = Math.max(0, tp.life / tp.maxLife) * 0.85;
      ctx.fillStyle = tp.color; ctx.shadowColor = tp.color; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(tp.x, tp.y, tp.r * (tp.life / tp.maxLife), 0, Math.PI*2); ctx.fill(); ctx.restore();
    }
    for (const sw of physics.shockwaves) {
      ctx.save(); ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = '#fff59d'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI*2); ctx.stroke(); ctx.restore();
    }
    for (const p of physics.particles) {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill(); ctx.restore();
    }
    for (const ft of physics.floatTexts) {
      ctx.save(); ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      ctx.font = '900 15px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore();
    }
    for (const c of confetti) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.globalAlpha = Math.min(1, c.life);
      ctx.fillStyle = c.color; ctx.fillRect(-c.w/2, -c.h/2, c.w, c.h); ctx.restore();
    }
  }

  function drawTutorialOverlay() {
    if (!currentLevelData.tutorial || levelElapsed > 5.5 || physics.collectedCount > 0) return;
    const t = (tutorialTime % 1.8) / 1.8;
    const hx = VIEW_W / 2 + Math.sin(t * Math.PI * 2) * 32, hy = physics.sandTop + 70 + t * 140;
    ctx.save(); ctx.globalAlpha = Math.sin(t * Math.PI); ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👆', hx, hy); ctx.restore();
    ctx.save(); ctx.font = '900 23px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1c2430'; ctx.lineWidth = 5;
    ctx.strokeText('DRAG TO DIG', VIEW_W / 2, physics.sandTop + 255); ctx.fillText('DRAG TO DIG', VIEW_W / 2, physics.sandTop + 255); ctx.restore();
  }

  // ==================== MAIN LOOP ====================
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;

    if (physics) {
      levelElapsed += dt; tutorialTime += dt;

      if (state === 'playing' || state === 'settling') {
        if (playMode === 'rush' && state === 'playing') {
          rushRemaining = Math.max(0, rushRemaining - dt);
          rushSecEl.textContent = rushRemaining.toFixed(1);
          if (rushRemaining <= 0) {
            state = 'completed';
            retryMsg.textContent = "Time's up!";
            retryToast.classList.remove('hidden');
          }
        }

        physics.step(dt, {
          onKeyCollected: () => { save.keys = Math.min(3, save.keys + 1); persist(); updateKeySlots(); },
          onBallCollected: (count) => { if (count >= physics.target && state === 'playing') { state = 'settling'; settleTimer = 1.6; } },
          onCascadeCombo: (msg) => showCascadeCombo(msg)
        });

        if (state === 'settling') {
          settleTimer -= dt;
          if (settleTimer <= 0 || physics.getActiveColoredBalls() === 0) startVictorySequence();
        } else if (state === 'playing' && levelElapsed > 8) {
          stuckTimer += dt;
          if (stuckTimer > 12 && physics.collectedCount < physics.target && physics.getActiveColoredBalls() < (physics.target - physics.collectedCount)) {
            retryMsg.textContent = 'Need more balls?';
            retryToast.classList.remove('hidden');
          }
        }
      } else if (state === 'truck_leaving') {
        physics.step(dt);
        truckSpeed = Math.min(420, truckSpeed + 520 * dt);
        physics.truckX += truckSpeed * dt;
        if (Math.random() < 0.72 && physics.truckX < VIEW_W + 120) spawnVehicleExhaust(getSelectedVehicle());
      }

      for (let i = digTrailPts.length - 1; i >= 0; i--) { digTrailPts[i].life -= dt; if (digTrailPts[i].life <= 0) digTrailPts.splice(i, 1); }
      for (let i = smokePuffs.length - 1; i >= 0; i--) { const p = smokePuffs[i]; p.life -= dt; p.x += p.vx*dt; p.y += p.vy*dt; p.r += 14*dt; if (p.life <= 0) smokePuffs.splice(i, 1); }
      for (let i = confetti.length - 1; i >= 0; i--) { const c = confetti[i]; c.life -= dt; c.vy += 320*dt; c.x += c.vx*dt; c.y += c.vy*dt; c.rot += c.vrot*dt; if (c.life <= 0) confetti.splice(i, 1); }

      if (manualScrollTimer > 0) { manualScrollTimer -= dt; if (manualScrollTimer <= 0) manualScrollLock = false; }
      if (!isDraggingSlider && !manualScrollLock) {
        let targetCam = physics.getLeadBallY() - VIEW_H * 0.48;
        if (state === 'settling' || state === 'truck_leaving' || state === 'completed') targetCam = maxCameraY;
        targetCam = Math.max(0, Math.min(maxCameraY, targetCam));
        cameraY += (targetCam - cameraY) * Math.min(1, dt * 4.2);
        updateSliderThumb();
      }

      ctx.save();
      ctx.scale(canvas.width / VIEW_W, canvas.height / VIEW_H);
      let sx = 0, sy = 0;
      if (physics.shakeTimer > 0) { sx = (Math.random()-0.5)*10; sy = (Math.random()-0.5)*10; }
      ctx.translate(sx, -cameraY + sy);

      drawBackgroundCanyon();
      ctx.drawImage(physics.bevelCanvas, 0, physics.sandTop + 6);
      ctx.drawImage(physics.sandCanvas, 0, physics.sandTop);
      drawSideWalls();
      drawBottomZone();
      drawObstacles();
      drawTruckAndBalls();
      drawParticlesAndVFX();
      drawTutorialOverlay();
      ctx.restore();
    }
    requestAnimationFrame(loop);
  }

  // Boot Game & Auto-Show 7-Day Login Streak if unclaimed today!
  persist();
  loadMode('normal', save.level);
  if (canClaimStreakToday()) {
    setTimeout(() => { renderStreakModal(); streakModal.classList.remove('hidden'); }, 600);
  }
  requestAnimationFrame(loop);
})();
