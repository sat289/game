// Main Game Controller v3 — Authentic Sand Balls Experience for stgames.online
(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Refs
  const levelLabel = document.getElementById('level-label');
  const keysRow = document.getElementById('keys-row');
  const keySlots = Array.from(document.querySelectorAll('.key-slot'));
  const hudCoins = document.getElementById('hud-coins');
  const hudStars = document.getElementById('hud-stars');
  const carCountEl = document.getElementById('car-count');
  const btnRestart = document.getElementById('btn-restart');
  const btnSound = document.getElementById('btn-sound');
  const btnGarage = document.getElementById('btn-garage');
  const btnBalls = document.getElementById('btn-balls');
  const btnBonusMode = document.getElementById('btn-bonus-mode');

  const scrollWrap = document.getElementById('scroll-slider-wrap');
  const scrollTrack = document.getElementById('scroll-track');
  const scrollThumb = document.getElementById('scroll-thumb');

  const inlineWinBar = document.getElementById('inline-win-bar');
  const inlineStars = Array.from(document.querySelectorAll('.istar'));
  const winDialogue = document.getElementById('win-dialogue');
  const btnInlineReplay = document.getElementById('btn-inline-replay');
  const btnInlineNext = document.getElementById('btn-inline-next');

  const completeOverlay = document.getElementById('complete-overlay');
  const completeLevelSub = document.getElementById('complete-level-sub');
  const overlayStars = document.getElementById('overlay-stars');
  const pedestalSil = document.getElementById('pedestal-sil');
  const pedestalColor = document.getElementById('pedestal-color');
  const pedestalFillMask = document.getElementById('pedestal-fill-mask');
  const pedestalPct = document.getElementById('pedestal-pct');
  const pedestalLabel = document.getElementById('pedestal-label');
  const pedestalTier = document.getElementById('pedestal-tier');
  const bigStars = Array.from(document.querySelectorAll('.bstar'));
  const btnOverlayNext = document.getElementById('btn-overlay-next');
  const btnOverlayGarage = document.getElementById('btn-overlay-garage');
  const btnOverlayBalls = document.getElementById('btn-overlay-balls');

  const bonusOverlay = document.getElementById('bonus-overlay');
  const bonusCoinsWon = document.getElementById('bonus-coins-won');
  const btnBonusCollect = document.getElementById('btn-bonus-collect');

  const chestRoomOverlay = document.getElementById('chest-room-overlay');
  const chestCoinsEl = document.getElementById('chest-coins');
  const chestGrid = document.getElementById('chest-grid');
  const chestPrompt = document.getElementById('chest-prompt');
  const chestKeyIcons = Array.from(document.querySelectorAll('.ckey'));
  const btnChestDone = document.getElementById('btn-chest-done');

  const ballsModal = document.getElementById('balls-modal');
  const ballsGrid = document.getElementById('balls-grid');
  const ballsCoins = document.getElementById('balls-coins');
  const btnCloseBalls = document.getElementById('btn-close-balls');
  const btnUnlockRandomBall = document.getElementById('btn-unlock-random-ball');

  const garageModal = document.getElementById('garage-modal');
  const garageGrid = document.getElementById('garage-grid');
  const garageStars = document.getElementById('garage-stars');
  const btnCloseGarage = document.getElementById('btn-close-garage');

  const retryToast = document.getElementById('retry-toast');
  const btnToastRetry = document.getElementById('btn-toast-retry');

  // Preload ALL Obstacle & UI PNG Icons
  const ICONS = {};
  ['bomb', 'key', 'coin', 'block_cube', 'peg_round', 'seesaw_hub', 'spike', 'bumper', 'switch_btn', 'v_flap_left', 'v_flap_right'].forEach(name => {
    const img = new Image();
    img.src = `assets/icons/${name}.png`;
    ICONS[name] = img;
  });

  // Persistent Save
  const SAVE_KEY = 'st_sandballs_save_v3';
  let save = {
    level: 1, stars: 0, coins: 20, keys: 0,
    unlockedCars: ['red_pickup'], selectedCar: 'red_pickup', unlockProgress: 0,
    unlockedSkins: ['classic'], selectedSkin: 'classic'
  };
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) save = { ...save, ...JSON.parse(raw) }; } catch (e) {}

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
    hudStars.textContent = save.stars;
    hudCoins.textContent = save.coins;
    overlayStars.textContent = save.stars;
    garageStars.textContent = save.stars;
    ballsCoins.textContent = save.coins;
    chestCoinsEl.textContent = save.coins;
    carCountEl.textContent = `${save.unlockedCars.length}/${window.VEHICLES.length}`;
  }

  const VIEW_W = 360;
  let VIEW_H = 640;
  let physics = null, currentLevelData = null;
  let cameraY = 0, maxCameraY = 0, manualScrollLock = false, manualScrollTimer = 0;
  let state = 'playing', settleTimer = 0, stuckTimer = 0, levelElapsed = 0, earnedStarsThisLevel = 0;
  let truckSpeed = 0, smokePuffs = [], confetti = [], tutorialTime = 0;
  let isDigging = false, lastDigPt = null, isDraggingSlider = false;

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

  function loadLevel(lvlNum, forceBonus = false) {
    if (!forceBonus) save.level = lvlNum;
    persist();
    currentLevelData = forceBonus ? window.LEVELS.getBonus() : window.LEVELS.get(lvlNum);
    physics = new window.SandPhysics(currentLevelData);

    levelLabel.textContent = currentLevelData.name;
    syncViewportHeight();
    maxCameraY = Math.max(0, physics.worldH - VIEW_H);
    cameraY = 0; manualScrollLock = false; manualScrollTimer = 0;
    state = 'playing'; settleTimer = 0; stuckTimer = 0; levelElapsed = 0;
    earnedStarsThisLevel = 0; truckSpeed = 0; smokePuffs = []; confetti = []; tutorialTime = 0;

    inlineWinBar.classList.add('hidden');
    completeOverlay.classList.add('hidden');
    bonusOverlay.classList.add('hidden');
    chestRoomOverlay.classList.add('hidden');
    retryToast.classList.add('hidden');

    if (!forceBonus && currentLevelData.keys && currentLevelData.keys.length > 0) {
      keysRow.classList.remove('hidden'); updateKeySlots();
    } else {
      keysRow.classList.add('hidden');
    }

    scrollWrap.classList.toggle('hidden', maxCameraY < 20);
    updateSliderThumb();
  }

  function updateKeySlots() {
    keySlots.forEach((el, i) => el.classList.toggle('collected', i < save.keys));
  }
  function updateSliderThumb() {
    if (maxCameraY <= 0) return;
    scrollThumb.style.top = `${Math.max(0, Math.min(1, cameraY / maxCameraY)) * 100}%`;
  }

  function startVictorySequence() {
    if (state !== 'playing' && state !== 'settling') return;
    state = 'truck_leaving';
    retryToast.classList.add('hidden');

    if (physics.isBonus) {
      // Bonus Level victory!
      inlineWinBar.classList.remove('hidden');
      inlineStars.forEach(img => img.classList.add('hidden'));
      winDialogue.textContent = `+${physics.collectedCount} COINS!`;
    } else {
      inlineStars.forEach(img => img.classList.remove('hidden'));
      const ratio = physics.collectedCount / Math.max(1, physics.target);
      let stars = 1, dialogue = 'GREAT!';
      if (ratio >= 1.32) { stars = 3; dialogue = 'PERFECT!'; }
      else if (ratio >= 1.10) { stars = 2; dialogue = 'AWESOME!'; }
      earnedStarsThisLevel = stars;
      winDialogue.textContent = dialogue;
      inlineWinBar.classList.remove('hidden');
      inlineStars.forEach((img, idx) => { img.src = idx < stars ? 'assets/icons/star_gold.png' : 'assets/icons/star_empty.png'; });
    }

    const colors = ['#ff55a3', '#29d3ff', '#ffe033', '#7be838', '#a864ff', '#ff8c2e'];
    for (let i = 0; i < 65; i++) {
      confetti.push({
        x: VIEW_W / 2 + (Math.random() - 0.5) * 140, y: physics.roadY - 85 + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 260, vy: -140 - Math.random() * 240,
        w: 6 + Math.random()*6, h: 4 + Math.random()*5, rot: Math.random()*6, vrot: (Math.random()-0.5)*10,
        color: colors[i % colors.length], life: 2.8
      });
    }

    window.SFX.playWinFanfare();
    setTimeout(() => window.SFX.playTruckDepart(), 450);
    setTimeout(() => {
      if (state === 'truck_leaving') {
        if (physics.isBonus) showBonusOverlay();
        else if (save.keys >= 3) showChestRoom();
        else showCompletedOverlay();
      }
    }, 2200);
  }

  function showBonusOverlay() {
    state = 'completed';
    inlineWinBar.classList.add('hidden');
    const won = Math.max(15, physics.collectedCount);
    save.coins += won;
    persist();
    bonusCoinsWon.textContent = `+ ${won}`;
    bonusOverlay.classList.remove('hidden');
  }

  // CHEST ROOM (Exact 3x3 grid from video_1!)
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
    rewards.forEach((rew) => {
      const cell = document.createElement('div');
      cell.className = 'chest-cell';
      cell.innerHTML = `<img src="assets/icons/chest_closed.png" alt="chest" />`;
      cell.addEventListener('click', () => {
        if (keysLeft <= 0 || cell.classList.contains('opened')) return;
        keysLeft--;
        window.SFX.playChest();
        cell.classList.add('opened');
        chestKeyIcons[keysLeft].classList.add('used');
        if (rew === 'SKIN') {
          if (!save.unlockedSkins.includes('smiley')) save.unlockedSkins.push('smiley');
          save.selectedSkin = 'smiley';
          cell.innerHTML = `<div style="font-size:32px;">😊</div><div class="chest-reward-txt">SKIN!</div>`;
        } else {
          save.coins += rew;
          cell.innerHTML = `<img src="assets/icons/coin.png" style="width:30px;height:30px;" /><div class="chest-reward-txt">+${rew}</div>`;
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
    completeLevelSub.textContent = `LEVEL ${save.level}`;

    save.stars += earnedStarsThisLevel;
    save.coins += earnedStarsThisLevel * 5;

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
      pedestalTier.textContent = `${nextCar.tier} TIER • +${gain}%`;
    } else {
      const golden = window.VEHICLES[window.VEHICLES.length - 1];
      pedestalSil.src = `assets/cars/${golden.id}_sil.png`;
      pedestalColor.src = `assets/cars/${golden.id}.png`;
      newPct = 100;
      pedestalLabel.textContent = '🏆 ALL 15 VEHICLES UNLOCKED!';
      pedestalTier.textContent = 'LEGENDARY MASTER';
    }
    persist();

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

  // Ball Skins Shop
  function renderBallsShop() {
    ballsCoins.textContent = save.coins;
    ballsGrid.innerHTML = '';
    window.BALL_SKINS.forEach(sk => {
      const unlocked = save.unlockedSkins.includes(sk.id);
      const selected = save.selectedSkin === sk.id;
      const card = document.createElement('div');
      card.className = `skin-card ${selected ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="skin-icon">${unlocked ? sk.icon : '❓'}</div>
        <div class="car-name">${unlocked ? sk.name : 'LOCKED'}</div>
        <button class="car-btn ${selected ? 'equipped' : (unlocked ? 'select' : 'buy')}">${selected ? '✓ ON' : (unlocked ? 'USE' : 'LOCKED')}</button>
      `;
      card.addEventListener('click', () => {
        if (!unlocked) return;
        save.selectedSkin = sk.id; window.SFX.playClick(); persist(); renderBallsShop();
      });
      ballsGrid.appendChild(card);
    });
  }

  btnUnlockRandomBall.addEventListener('click', () => {
    const locked = window.BALL_SKINS.filter(s => !save.unlockedSkins.includes(s.id));
    if (locked.length === 0 || save.coins < 25) { window.SFX.playPeg(); return; }
    save.coins -= 25;
    const pick = locked[Math.floor(Math.random() * locked.length)];
    save.unlockedSkins.push(pick.id);
    save.selectedSkin = pick.id;
    window.SFX.playWinFanfare();
    persist(); renderBallsShop();
  });

  // Garage
  function renderGarage() {
    garageStars.textContent = save.stars;
    garageGrid.innerHTML = '';
    window.VEHICLES.forEach(v => {
      const unlocked = save.unlockedCars.includes(v.id);
      const selected = save.selectedCar === v.id;
      const card = document.createElement('div');
      card.className = `car-card ${unlocked ? '' : 'locked'} ${selected ? 'selected' : ''}`;
      card.innerHTML = `
        <img src="assets/cars/${v.id}.png" alt="${v.name}" />
        <div class="car-name">${v.name}</div>
        <button class="car-btn ${selected ? 'equipped' : (unlocked ? 'select' : 'buy')}">${selected ? '✓ EQUIPPED' : (unlocked ? 'SELECT' : '⭐ ' + v.cost)}</button>
      `;
      card.addEventListener('click', () => {
        window.SFX.unlock();
        if (unlocked) { save.selectedCar = v.id; window.SFX.playClick(); persist(); renderGarage(); }
        else if (save.stars >= v.cost) { save.stars -= v.cost; save.unlockedCars.push(v.id); save.selectedCar = v.id; window.SFX.playWinFanfare(); persist(); renderGarage(); }
        else window.SFX.playPeg();
      });
      garageGrid.appendChild(card);
    });
  }

  // Buttons
  btnRestart.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadLevel(save.level, physics?.isBonus); });
  btnToastRetry.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadLevel(save.level, physics?.isBonus); });
  btnInlineReplay.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadLevel(save.level, physics?.isBonus); });
  btnInlineNext.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); if (physics.isBonus) showBonusOverlay(); else if (save.keys >= 3) showChestRoom(); else showCompletedOverlay(); });
  btnOverlayNext.addEventListener('click', () => {
    window.SFX.unlock(); window.SFX.playClick();
    // Every 5th level triggers a Bonus Coin Level automatically!
    const nextLvl = save.level + 1;
    if (nextLvl % 5 === 0) { save.level = nextLvl; loadLevel(nextLvl, true); }
    else loadLevel(nextLvl, false);
  });
  btnBonusCollect.addEventListener('click', () => { window.SFX.playClick(); loadLevel(save.level, false); });
  btnChestDone.addEventListener('click', () => { window.SFX.playClick(); showCompletedOverlay(); });
  btnBonusMode.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadLevel(save.level, true); });

  btnSound.addEventListener('click', () => { window.SFX.unlock(); btnSound.textContent = window.SFX.toggleMute() ? '🔇' : '🔊'; });
  btnSound.textContent = window.SFX.isMuted() ? '🔇' : '🔊';

  btnGarage.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); renderGarage(); garageModal.classList.remove('hidden'); });
  btnOverlayGarage.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); renderGarage(); garageModal.classList.remove('hidden'); });
  btnCloseGarage.addEventListener('click', () => { window.SFX.playClick(); garageModal.classList.add('hidden'); });

  btnBalls.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); renderBallsShop(); ballsModal.classList.remove('hidden'); });
  btnOverlayBalls.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); renderBallsShop(); ballsModal.classList.remove('hidden'); });
  btnCloseBalls.addEventListener('click', () => { window.SFX.playClick(); ballsModal.classList.add('hidden'); });

  // Digging input
  canvas.addEventListener('pointerdown', e => {
    window.SFX.unlock();
    if (state !== 'playing' && state !== 'settling') return;
    isDigging = true; canvas.setPointerCapture(e.pointerId);
    const pt = clientToWorld(e.clientX, e.clientY);
    lastDigPt = pt; physics.carveCircle(pt.x, pt.y, 28, false);
    manualScrollTimer = Math.max(manualScrollTimer, 1.2);
  });
  canvas.addEventListener('pointermove', e => {
    if (!isDigging || (state !== 'playing' && state !== 'settling')) return;
    const pt = clientToWorld(e.clientX, e.clientY);
    if (lastDigPt) physics.carveSegment(lastDigPt.x, lastDigPt.y, pt.x, pt.y, 28);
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
  scrollWrap.addEventListener('pointercancel', e => { isDraggingSlider = false; });
  canvas.addEventListener('wheel', e => { if (maxCameraY <= 0) return; cameraY = Math.max(0, Math.min(maxCameraY, cameraY + e.deltaY * 0.65)); manualScrollLock = true; manualScrollTimer = 3.5; updateSliderThumb(); }, { passive: true });

  // ======================== RENDERING ========================
  function drawBackgroundCanyon() {
    ctx.fillStyle = physics.isBonus ? '#75b5bd' : '#906e87';
    ctx.fillRect(0, 0, VIEW_W, physics.sandBottom + 20);
    const bands = physics.isBonus ? ['#6aaab2', '#7cc0c8'] : ['#87667e', '#97758e'];
    for (let y = 0; y < physics.sandBottom; y += 72) {
      ctx.fillStyle = bands[(y / 72) % bands.length];
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= VIEW_W; x += 60) ctx.lineTo(x, y + Math.sin(x * 0.02 + y * 0.04) * 10);
      ctx.lineTo(VIEW_W, y + 72); ctx.lineTo(0, y + 72); ctx.closePath(); ctx.fill();
    }
  }

  function drawSideWalls() {
    const wallW = physics.wallW;
    ctx.fillStyle = physics.isBonus ? '#d97736' : '#2d7a9e';
    ctx.fillRect(0, 0, wallW, physics.sandBottom + 20);
    ctx.fillRect(VIEW_W - wallW, 0, wallW, physics.sandBottom + 20);
    ctx.strokeStyle = physics.isBonus ? '#ea8c49' : '#3d95bd';
    ctx.lineWidth = 4;
    for (let y = -20; y < physics.sandBottom + 40; y += 22) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(wallW*0.5, y+10); ctx.lineTo(wallW, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(VIEW_W-wallW, y); ctx.lineTo(VIEW_W-wallW*0.5, y+10); ctx.lineTo(VIEW_W, y); ctx.stroke();
    }
  }

  function drawBottomZone() {
    ctx.fillStyle = '#5fc0c4';
    ctx.fillRect(0, physics.sandBottom, VIEW_W, physics.roadY - physics.sandBottom + 40);

    // END V-SHAPE FUNNEL OBSTACLES (PNG sprites!)
    const sb = physics.sandBottom;
    if (ICONS.v_flap_left.complete && ICONS.v_flap_left.naturalWidth > 0) {
      ctx.drawImage(ICONS.v_flap_left, physics.wallW - 2, sb - 10, VIEW_W / 2 - physics.wallW - 26, 46);
      ctx.drawImage(ICONS.v_flap_right, VIEW_W / 2 + 28, sb - 10, VIEW_W / 2 - physics.wallW - 26, 46);
    }

    // Road & Stage (matches purple/orange stage in video_1 & video_2!)
    ctx.fillStyle = physics.isBonus ? '#cc7c47' : '#6c4f82';
    ctx.fillRect(0, physics.roadY, VIEW_W, 200);
    ctx.fillStyle = physics.isBonus ? '#de8c54' : '#7b5b94';
    ctx.fillRect(VIEW_W / 2 - 92, physics.roadY - 6, 184, 206);
    ctx.fillStyle = physics.isBonus ? '#f0a46e' : '#9674b0';
    ctx.fillRect(VIEW_W / 2 - 92, physics.roadY - 6, 184, 6);

    if (state === 'playing' || state === 'settling') {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 42px "Segoe UI", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (physics.isBonus) {
        ctx.fillText(`🪙 ${physics.collectedCount}`, VIEW_W / 2, physics.roadY + 50);
      } else {
        const rem = Math.max(0, physics.target - physics.collectedCount);
        ctx.fillText(rem > 0 ? String(rem) : '✓', VIEW_W / 2, physics.roadY + 50);
      }
    }
  }

  function drawObstacles() {
    // Ramps
    for (const r of physics.ramps) {
      if (!r.alive) continue;
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = r.t + 2;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1 + 5); ctx.lineTo(r.x2, r.y2 + 5); ctx.stroke();
      ctx.strokeStyle = '#2980b9'; ctx.lineWidth = r.t;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke();
      ctx.strokeStyle = '#5dade2'; ctx.lineWidth = r.t * 0.35;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1 - 2); ctx.lineTo(r.x2, r.y2 - 2); ctx.stroke();
      ctx.restore();
    }

    // 3D Blue Square Cubes (PNG!)
    for (const c of physics.cubes) {
      if (ICONS.block_cube.complete) ctx.drawImage(ICONS.block_cube, c.x - c.s/2, c.y - c.s/2, c.s, c.s);
    }

    // Ball-Driven Rotating Seesaws (Bar + White Hub PNG!)
    for (const s of physics.seesaws) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle); ctx.lineCap = 'round';
      const numBars = s.blades === 4 ? 2 : 1;
      for (let k = 0; k < numBars; k++) {
        ctx.save(); ctx.rotate(k * Math.PI * 0.5);
        ctx.strokeStyle = '#1b5e8a'; ctx.lineWidth = 15;
        ctx.beginPath(); ctx.moveTo(-s.r, 0); ctx.lineTo(s.r, 0); ctx.stroke();
        ctx.strokeStyle = '#3498db'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(-s.r, 0); ctx.lineTo(s.r, 0); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      if (ICONS.seesaw_hub.complete) ctx.drawImage(ICONS.seesaw_hub, s.x - 20, s.y - 20, 40, 40);
    }

    // Switches & Gates
    for (const sw of physics.switches) {
      if (ICONS.switch_btn.complete) ctx.drawImage(ICONS.switch_btn, sw.bx - sw.br, sw.by - sw.br, sw.br*2, sw.br*2);
      if (!sw.open) {
        ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#eab308'; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(sw.gx1, sw.gy1); ctx.lineTo(sw.gx2, sw.gy2); ctx.stroke(); ctx.restore();
      }
    }

    // Red Spikes (PNG!)
    for (const sp of physics.spikes) {
      if (ICONS.spike.complete) ctx.drawImage(ICONS.spike, sp.x - sp.w/2, sp.y - sp.h/2, sp.w, sp.h);
    }

    // Multiplier Gates
    for (const g of physics.gates) {
      ctx.save(); ctx.globalAlpha = g.triggered ? 0.3 : 0.92;
      ctx.fillStyle = '#0ea5e9'; ctx.beginPath(); ctx.roundRect(g.x - g.w/2, g.y - 14, g.w, 28, 10); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`+${g.bonus}`, g.x, g.y + 1); ctx.restore();
    }

    // Round Pegs (PNG!)
    for (const p of physics.pegs) {
      const sc = p.hitTimer > 0 ? 1.15 : 1;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc);
      if (ICONS.peg_round.complete) ctx.drawImage(ICONS.peg_round, -p.r, -p.r, p.r*2, p.r*2);
      ctx.restore();
    }

    // Purple Bumpers (PNG!)
    for (const bp of physics.bumpers) {
      const sc = bp.hitTimer > 0 ? 1.18 : 1;
      ctx.save(); ctx.translate(bp.x, bp.y); ctx.scale(sc, sc);
      if (ICONS.bumper.complete) ctx.drawImage(ICONS.bumper, -bp.r, -bp.r, bp.r*2, bp.r*2);
      ctx.restore();
    }

    // Keys (PNG!)
    const pulse = Math.sin(performance.now() * 0.006) * 0.08 + 1;
    for (const k of physics.keys) {
      if (k.collected) continue;
      ctx.save(); ctx.translate(k.x, k.wy); ctx.scale(pulse, pulse);
      if (ICONS.key.complete) ctx.drawImage(ICONS.key, -20, -20, 40, 40);
      ctx.restore();
    }

    // Bombs (PNG!)
    for (const b of physics.bombs) {
      if (b.state === 'exploded') continue;
      ctx.save(); ctx.translate(b.x, b.y);
      if (b.state === 'fusing') { const s = 1 + Math.sin(performance.now()*0.06)*0.16; ctx.scale(s, s); }
      if (ICONS.bomb.complete) ctx.drawImage(ICONS.bomb, -b.r*1.25, -b.r*1.35, b.r*2.5, b.r*2.5);
      ctx.restore();
    }
  }

  function drawSingleBall(x, y, b, rOverride = null) {
    const r = (rOverride || b.r) * (b.popScale || 1);
    if (physics.isBonus && !b.isWhite && ICONS.coin.complete) {
      ctx.drawImage(ICONS.coin, x - r, y - r, r * 2, r * 2);
      return;
    }
    const skin = window.BALL_SKINS.find(s => s.id === save.selectedSkin) || window.BALL_SKINS[0];
    if (!b.isWhite && skin.type === 'emoji') {
      ctx.font = `${Math.round(r * 2)}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(skin.chars[b.skinIdx % skin.chars.length], x, y + 1);
      return;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.arc(x + 1.5, y + 2.5, r, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = b.isWhite ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.48)';
    ctx.beginPath(); ctx.arc(x - r*0.3, y - r*0.3, r*0.32, 0, Math.PI*2); ctx.fill();
  }

  function drawTruckAndBalls() {
    const vObj = window.VEHICLES.find(v => v.id === save.selectedCar) || window.VEHICLES[0];
    const sprite = window.VEHICLE_IMAGES[vObj.id]?.img;
    const drawW = 148, drawH = 84;
    const tx = physics.truckX - drawW / 2;
    const ty = physics.roadY - drawH + 4;
    const bounce = state === 'truck_leaving' ? Math.sin(performance.now() * 0.04) * 2.2 : 0;

    for (const p of smokePuffs) {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.85;
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill(); ctx.restore();
    }

    for (const b of physics.balls) {
      if (b.dead || b.inTruck) continue;
      drawSingleBall(b.x, b.y, b);
    }

    if (sprite && sprite.complete && sprite.naturalWidth > 0) ctx.drawImage(sprite, tx, ty + bounce, drawW, drawH);

    // Draw balls INSIDE the truck's cargo bed!
    for (const b of physics.truckBedBalls) {
      drawSingleBall(physics.truckX + b.bedOffsetX, physics.roadY + b.bedOffsetY + bounce, b, 6.2);
    }

    // Re-draw lower half of truck chassis over bottom of balls so they sit cleanly INSIDE!
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      const sy = sprite.naturalHeight * 0.56, sh = sprite.naturalHeight * 0.44;
      ctx.drawImage(sprite, 0, sy, sprite.naturalWidth, sh, tx, ty + bounce + drawH * 0.56, drawW, drawH * 0.44);
    }
  }

  function drawParticlesAndVFX() {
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
    ctx.strokeText('DRAG TO DIG', VIEW_W / 2, physics.sandTop + 255);
    ctx.fillText('DRAG TO DIG', VIEW_W / 2, physics.sandTop + 255); ctx.restore();
  }

  // Main Loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;

    if (physics) {
      levelElapsed += dt; tutorialTime += dt;
      if (state === 'playing' || state === 'settling') {
        physics.step(dt, {
          onKeyCollected: () => { save.keys = Math.min(3, save.keys + 1); persist(); updateKeySlots(); },
          onBallCollected: (count) => { if (count >= physics.target && state === 'playing') { state = 'settling'; settleTimer = 1.65; } }
        });
        if (state === 'settling') {
          settleTimer -= dt;
          if (settleTimer <= 0 || physics.getActiveColoredBalls() === 0) startVictorySequence();
        } else if (state === 'playing' && levelElapsed > 8) {
          stuckTimer += dt;
          if (stuckTimer > 12 && physics.collectedCount < physics.target && physics.getActiveColoredBalls() < (physics.target - physics.collectedCount)) {
            retryToast.classList.remove('hidden');
          }
        }
      } else if (state === 'truck_leaving') {
        physics.step(dt);
        truckSpeed = Math.min(420, truckSpeed + 520 * dt);
        physics.truckX += truckSpeed * dt;
        if (Math.random() < 0.65 && physics.truckX < VIEW_W + 120) {
          smokePuffs.push({ x: physics.truckX - 74, y: physics.roadY - 12 + (Math.random()-0.5)*10, vx: -40 - Math.random()*40, vy: -12 - Math.random()*18, r: 8 + Math.random()*11, life: 0.75, maxLife: 0.75 });
        }
      }

      for (let i = smokePuffs.length - 1; i >= 0; i--) { const p = smokePuffs[i]; p.life -= dt; p.x += p.vx*dt; p.y += p.vy*dt; p.r += 16*dt; if (p.life <= 0) smokePuffs.splice(i, 1); }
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

  persist();
  loadLevel(save.level, false);
  requestAnimationFrame(loop);
})();
