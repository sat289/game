// Main Game Controller v2 — Full Mobile Fit, Fixed Scroll Dragger, Physical Truck Bed & Star Reduction
(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Refs
  const levelLabel = document.getElementById('level-label');
  const liveStarEls = Array.from(document.querySelectorAll('.lstar'));
  const missedBadge = document.getElementById('missed-badge');
  const missedCountEl = document.getElementById('missed-count');
  const keysRow = document.getElementById('keys-row');
  const keySlots = Array.from(document.querySelectorAll('.key-slot'));
  const hudStars = document.getElementById('hud-stars');
  const carCountEl = document.getElementById('car-count');
  const btnRestart = document.getElementById('btn-restart');
  const btnSound = document.getElementById('btn-sound');
  const btnGarage = document.getElementById('btn-garage');
  const btnSkip = document.getElementById('btn-skip');

  const scrollWrap = document.getElementById('scroll-slider-wrap');
  const scrollTrack = document.getElementById('scroll-track');
  const scrollThumb = document.getElementById('scroll-thumb');

  const inlineWinBar = document.getElementById('inline-win-bar');
  const inlineStars = Array.from(document.querySelectorAll('.istar'));
  const winDialogue = document.getElementById('win-dialogue');
  const winSubNote = document.getElementById('win-sub-note');
  const btnInlineReplay = document.getElementById('btn-inline-replay');
  const btnInlineNext = document.getElementById('btn-inline-next');

  const completeOverlay = document.getElementById('complete-overlay');
  const completeLevelSub = document.getElementById('complete-level-sub');
  const completeSpillSummary = document.getElementById('complete-spill-summary');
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

  const garageModal = document.getElementById('garage-modal');
  const garageGrid = document.getElementById('garage-grid');
  const garageStars = document.getElementById('garage-stars');
  const btnCloseGarage = document.getElementById('btn-close-garage');

  const chestModal = document.getElementById('chest-modal');
  const btnClaimChest = document.getElementById('btn-claim-chest');
  const retryToast = document.getElementById('retry-toast');
  const btnToastRetry = document.getElementById('btn-toast-retry');

  const iconBomb = new Image(); iconBomb.src = 'assets/icons/bomb.png';
  const iconKey  = new Image(); iconKey.src  = 'assets/icons/key.png';

  // Persistent Save State
  const SAVE_KEY = 'st_sandballs_save_v2';
  let save = {
    level: 1,
    stars: 0,
    keys: 0,
    unlockedCars: ['red_pickup'],
    selectedCar: 'red_pickup',
    unlockProgress: 0
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) save = { ...save, ...JSON.parse(raw) };
  } catch (e) {}

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
    hudStars.textContent = save.stars;
    overlayStars.textContent = save.stars;
    garageStars.textContent = save.stars;
    carCountEl.textContent = `${save.unlockedCars.length}/${window.VEHICLES.length}`;
  }

  // Dynamic Responsive Viewport (Zero cropping on any phone!)
  const VIEW_W = 360;
  let VIEW_H = 640;

  let physics = null;
  let currentLevelData = null;
  let cameraY = 0;
  let maxCameraY = 0;
  let manualScrollLock = false;
  let manualScrollTimer = 0;

  let state = 'playing'; // 'playing' | 'settling' | 'truck_leaving' | 'completed'
  let settleTimer = 0;
  let stuckTimer = 0;
  let levelElapsed = 0;
  let livePotentialStars = 3;
  let earnedStarsThisLevel = 0;
  let truckSpeed = 0;
  let smokePuffs = [];
  let confetti = [];
  let tutorialTime = 0;

  let isDigging = false;
  let lastDigPt = null;
  let isDraggingSlider = false;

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

  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * VIEW_W;
    const ly = ((clientY - rect.top) / rect.height) * VIEW_H;
    return { x: lx, y: ly + cameraY };
  }

  function getSelectedVehicle() {
    return window.VEHICLES.find(v => v.id === save.selectedCar) || window.VEHICLES[0];
  }

  function updateLiveStarsHUD(missed) {
    let stars = 3;
    if (missed >= 9) stars = 1;
    else if (missed >= 4) stars = 2;

    if (stars < livePotentialStars) {
      window.SFX.playStarLost();
      if (physics) {
        physics.floatTexts.push({ x: VIEW_W / 2, y: physics.roadY - 75, text: '-1 ★ SPILLED!', color: '#f87171', life: 1.2 });
      }
    }
    livePotentialStars = stars;
    liveStarEls.forEach((el, i) => {
      el.classList.toggle('on', i < stars);
      el.classList.toggle('lost', i >= stars);
    });
    missedBadge.classList.toggle('hidden', missed === 0);
    missedCountEl.textContent = missed;
  }

  function loadLevel(lvlNum) {
    save.level = lvlNum;
    persist();
    currentLevelData = window.LEVELS.get(lvlNum);
    physics = new window.SandPhysics(currentLevelData, getSelectedVehicle());

    levelLabel.textContent = currentLevelData.name;
    syncViewportHeight();
    maxCameraY = Math.max(0, physics.worldH - VIEW_H);
    cameraY = 0;
    manualScrollLock = false;
    manualScrollTimer = 0;
    state = 'playing';
    settleTimer = 0;
    stuckTimer = 0;
    levelElapsed = 0;
    livePotentialStars = 3;
    earnedStarsThisLevel = 0;
    truckSpeed = 0;
    smokePuffs = [];
    confetti = [];
    tutorialTime = 0;

    updateLiveStarsHUD(0);
    inlineWinBar.classList.add('hidden');
    completeOverlay.classList.add('hidden');
    retryToast.classList.add('hidden');
    btnSkip.classList.toggle('hidden', lvlNum < 3);

    if (currentLevelData.keys && currentLevelData.keys.length > 0) {
      keysRow.classList.remove('hidden');
      updateKeySlots();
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
    const pct = Math.max(0, Math.min(1, cameraY / maxCameraY));
    scrollThumb.style.top = `${pct * 100}%`;
  }

  // Victory Sequence
  function startVictorySequence() {
    if (state !== 'playing' && state !== 'settling') return;
    state = 'truck_leaving';
    retryToast.classList.add('hidden');

    // Compute stars based on BOTH collected ratio AND spilled balls!
    const missed = physics.missedCount;
    const ratio = physics.collectedCount / Math.max(1, physics.target);
    let stars = 3;
    if (ratio < 1.08) stars = Math.min(stars, 2);
    if (missed >= 4) stars = Math.min(stars, 2);
    if (missed >= 9) stars = 1;

    earnedStarsThisLevel = Math.max(1, stars);

    let dialogue = 'NICE!';
    if (earnedStarsThisLevel === 3) dialogue = 'PERFECT!';
    else if (earnedStarsThisLevel === 2) dialogue = missed >= 4 ? 'GOOD! WATCH SPILLS' : 'AWESOME!';
    else dialogue = 'TOO MANY SPILLED!';

    winDialogue.textContent = dialogue;
    winSubNote.textContent = `In Car: ${physics.collectedCount}  •  Spilled Out: ${missed}`;

    inlineWinBar.classList.remove('hidden');
    inlineStars.forEach((img, idx) => {
      img.src = idx < earnedStarsThisLevel ? 'assets/icons/star_gold.png' : 'assets/icons/star_empty.png';
    });

    const colors = ['#ff55a3', '#29d3ff', '#ffe033', '#7be838', '#a864ff', '#ff8c2e'];
    for (let i = 0; i < 65; i++) {
      confetti.push({
        x: VIEW_W / 2 + (Math.random() - 0.5) * 140,
        y: physics.roadY - 90 + (Math.random() - 0.5) * 50,
        vx: (Math.random() - 0.5) * 260,
        vy: -140 - Math.random() * 240,
        w: 6 + Math.random() * 6, h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 10,
        color: colors[i % colors.length], life: 2.8
      });
    }

    window.SFX.playWinFanfare();
    setTimeout(() => window.SFX.playTruckDepart(), 450);

    setTimeout(() => {
      if (state === 'truck_leaving') showCompletedOverlay();
    }, 2300);
  }

  function getNextLockedVehicle() {
    return window.VEHICLES.find(v => !save.unlockedCars.includes(v.id)) || null;
  }

  function showCompletedOverlay() {
    state = 'completed';
    inlineWinBar.classList.add('hidden');
    completeOverlay.classList.remove('hidden');
    completeLevelSub.textContent = `LEVEL ${save.level}`;
    completeSpillSummary.textContent = `Collected: ${physics.collectedCount} balls  |  Spilled outside car: ${physics.missedCount}`;

    // Vehicle bonus star perk (ST Games Express & Golden VIP)
    const vObj = getSelectedVehicle();
    const perkBonus = (vObj.id === 'st_express' || vObj.id === 'golden_vip') ? 1 : 0;
    save.stars += earnedStarsThisLevel + perkBonus;

    // Harder, slower, tier-scaled vehicle unlock progress!
    const nextCar = getNextLockedVehicle();
    const prevPct = save.unlockProgress;
    let newPct = prevPct;
    let newlyUnlocked = null;

    if (nextCar) {
      pedestalSil.src = `assets/cars/${nextCar.id}_sil.png`;
      pedestalColor.src = `assets/cars/${nextCar.id}.png`;

      // Base step comes from car tier (6% to 16%), reduced if player lost stars from spills!
      const starMult = earnedStarsThisLevel === 3 ? 1.0 : (earnedStarsThisLevel === 2 ? 0.75 : 0.5);
      const gain = Math.max(4, Math.round(nextCar.step * starMult));
      newPct = Math.min(100, prevPct + gain);

      if (newPct >= 100) {
        save.unlockedCars.push(nextCar.id);
        save.selectedCar = nextCar.id;
        save.unlockProgress = 0;
        newlyUnlocked = nextCar;
      } else {
        save.unlockProgress = newPct;
      }

      pedestalLabel.textContent = newlyUnlocked
        ? `🎉 UNLOCKED: ${nextCar.name.toUpperCase()}!`
        : `NEXT VEHICLE: ${nextCar.name.toUpperCase()}`;
      pedestalTier.textContent = newlyUnlocked
        ? `${nextCar.tier} • ${nextCar.perk}`
        : `${nextCar.tier} TIER • +${gain}% THIS LEVEL`;
    } else {
      const golden = window.VEHICLES[window.VEHICLES.length - 1];
      pedestalSil.src = `assets/cars/${golden.id}_sil.png`;
      pedestalColor.src = `assets/cars/${golden.id}.png`;
      newPct = 100;
      pedestalLabel.textContent = '🏆 ALL 15 VEHICLES UNLOCKED!';
      pedestalTier.textContent = 'LEGENDARY MASTER OF STGAMES.ONLINE';
    }

    persist();

    pedestalFillMask.style.transition = 'none';
    pedestalFillMask.style.height = `${prevPct}%`;
    pedestalPct.textContent = `${prevPct}%`;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        pedestalFillMask.style.transition = 'height 0.95s cubic-bezier(0.22, 1, 0.36, 1)';
        pedestalFillMask.style.height = `${newPct}%`;
        let stepVal = prevPct;
        const iv = setInterval(() => {
          stepVal += 1;
          if (stepVal >= newPct) { stepVal = newPct; clearInterval(iv); }
          pedestalPct.textContent = `${stepVal}%`;
        }, 28);
      });
    });

    bigStars.forEach((img, idx) => {
      img.src = 'assets/icons/star_empty.png';
      img.classList.remove('lit');
      if (idx < earnedStarsThisLevel) {
        setTimeout(() => {
          img.src = 'assets/icons/star_gold.png';
          img.classList.add('lit');
          window.SFX.playStar(idx + 1);
        }, 350 + idx * 240);
      }
    });

    if (save.keys >= 3) {
      setTimeout(() => chestModal.classList.remove('hidden'), 1250);
    }
  }

  // Garage UI
  function renderGarage() {
    garageStars.textContent = save.stars;
    garageGrid.innerHTML = '';
    window.VEHICLES.forEach(v => {
      const unlocked = save.unlockedCars.includes(v.id);
      const selected = save.selectedCar === v.id;
      const card = document.createElement('div');
      card.className = `car-card ${unlocked ? '' : 'locked'} ${selected ? 'selected' : ''}`;
      const tierCls = `tier-${v.tier.toLowerCase()}`;

      let btnHtml = '';
      if (selected) btnHtml = `<button class="car-btn equipped">✓ EQUIPPED</button>`;
      else if (unlocked) btnHtml = `<button class="car-btn select">SELECT</button>`;
      else btnHtml = `<button class="car-btn buy">⭐ ${v.cost} UNLOCK</button>`;

      card.innerHTML = `
        <span class="car-tier ${tierCls}">${v.tier}</span>
        <img src="assets/cars/${v.id}.png" alt="${v.name}" />
        <div class="car-name">${v.name}</div>
        <div class="car-perk">${v.perk}</div>
        ${btnHtml}
      `;

      card.addEventListener('click', () => {
        window.SFX.unlock();
        if (unlocked) {
          save.selectedCar = v.id;
          window.SFX.playClick();
          persist();
          renderGarage();
          if (physics) physics.vehicle = v;
        } else if (save.stars >= v.cost) {
          save.stars -= v.cost;
          save.unlockedCars.push(v.id);
          save.selectedCar = v.id;
          window.SFX.playWinFanfare();
          persist();
          renderGarage();
          if (physics) physics.vehicle = v;
        } else {
          window.SFX.playPeg();
        }
      });

      garageGrid.appendChild(card);
    });
  }

  // Button Events
  btnRestart.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadLevel(save.level); });
  btnToastRetry.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadLevel(save.level); });
  btnInlineReplay.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadLevel(save.level); });
  btnInlineNext.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); showCompletedOverlay(); });
  btnOverlayNext.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadLevel(save.level + 1); });
  btnSkip.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); loadLevel(save.level + 1); });

  btnSound.addEventListener('click', () => {
    window.SFX.unlock();
    btnSound.textContent = window.SFX.toggleMute() ? '🔇' : '🔊';
  });
  btnSound.textContent = window.SFX.isMuted() ? '🔇' : '🔊';

  btnGarage.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); renderGarage(); garageModal.classList.remove('hidden'); });
  btnOverlayGarage.addEventListener('click', () => { window.SFX.unlock(); window.SFX.playClick(); renderGarage(); garageModal.classList.remove('hidden'); });
  btnCloseGarage.addEventListener('click', () => { window.SFX.playClick(); garageModal.classList.add('hidden'); });

  btnClaimChest.addEventListener('click', () => {
    window.SFX.playWinFanfare();
    save.keys = 0;
    save.stars += 35;
    persist();
    updateKeySlots();
    chestModal.classList.add('hidden');
  });

  // Canvas Digging Input (28px clean brush)
  canvas.addEventListener('pointerdown', e => {
    window.SFX.unlock();
    if (state !== 'playing' && state !== 'settling') return;
    isDigging = true;
    canvas.setPointerCapture(e.pointerId);
    const pt = clientToWorld(e.clientX, e.clientY);
    lastDigPt = pt;
    physics.carveCircle(pt.x, pt.y, 28, false);
    // Keep current camera position while player is actively digging
    manualScrollTimer = Math.max(manualScrollTimer, 1.2);
  });

  canvas.addEventListener('pointermove', e => {
    if (!isDigging || (state !== 'playing' && state !== 'settling')) return;
    const pt = clientToWorld(e.clientX, e.clientY);
    if (lastDigPt) physics.carveSegment(lastDigPt.x, lastDigPt.y, pt.x, pt.y, 28);
    lastDigPt = pt;
  });

  function stopDig() {
    isDigging = false;
    lastDigPt = null;
  }
  canvas.addEventListener('pointerup', stopDig);
  canvas.addEventListener('pointercancel', stopDig);

  // FIXED Right-Side Scroll Slider (Smooth, Responsive, Never Hijacked!)
  function handleSliderPointer(clientY) {
    const rect = scrollTrack.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    cameraY = pct * maxCameraY;
    manualScrollLock = true;
    manualScrollTimer = 4.5;
    updateSliderThumb();
  }

  scrollWrap.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    isDraggingSlider = true;
    try { scrollWrap.setPointerCapture(e.pointerId); } catch (_) {}
    handleSliderPointer(e.clientY);
  });
  scrollWrap.addEventListener('pointermove', e => {
    if (!isDraggingSlider) return;
    e.preventDefault();
    e.stopPropagation();
    handleSliderPointer(e.clientY);
  });
  function stopSlider(e) {
    if (!isDraggingSlider) return;
    isDraggingSlider = false;
    e.stopPropagation();
  }
  scrollWrap.addEventListener('pointerup', stopSlider);
  scrollWrap.addEventListener('pointercancel', stopSlider);

  canvas.addEventListener('wheel', e => {
    if (maxCameraY <= 0) return;
    cameraY = Math.max(0, Math.min(maxCameraY, cameraY + e.deltaY * 0.65));
    manualScrollLock = true;
    manualScrollTimer = 3.5;
    updateSliderThumb();
  }, { passive: true });

  // ======================== RENDERING ========================
  function drawBackgroundCanyon() {
    // Clean, plain, smooth open space behind carved sand & white ball pockets!
    ctx.fillStyle = '#92725b';
    ctx.fillRect(0, 0, VIEW_W, physics.sandBottom + 20);

    const bands = ['#8b6b54', '#977760'];
    for (let y = 0; y < physics.sandBottom; y += 72) {
      ctx.fillStyle = bands[(y / 72) % bands.length];
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= VIEW_W; x += 60) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + y * 0.04) * 10);
      }
      ctx.lineTo(VIEW_W, y + 72);
      ctx.lineTo(0, y + 72);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawSideWalls() {
    const wallW = physics.wallW;
    ctx.fillStyle = '#2d7a6c';
    ctx.fillRect(0, 0, wallW, physics.sandBottom + 20);
    ctx.fillRect(VIEW_W - wallW, 0, wallW, physics.sandBottom + 20);

    ctx.strokeStyle = '#3e9987';
    ctx.lineWidth = 4;
    for (let y = -20; y < physics.sandBottom + 40; y += 22) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(wallW * 0.5, y + 10); ctx.lineTo(wallW, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(VIEW_W - wallW, y); ctx.lineTo(VIEW_W - wallW * 0.5, y + 10); ctx.lineTo(VIEW_W, y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(wallW - 3, 0, 3, physics.sandBottom);
    ctx.fillRect(VIEW_W - wallW, 0, 3, physics.sandBottom);
  }

  function drawBottomZone() {
    ctx.fillStyle = '#5fc0c4';
    ctx.fillRect(0, physics.sandBottom, VIEW_W, physics.roadY - physics.sandBottom + 40);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, physics.sandBottom + 18, VIEW_W, 24);

    // Shorter side flaps so aiming into the truck bed matters!
    const sb = physics.sandBottom;
    ctx.fillStyle = '#277a63';
    ctx.beginPath();
    ctx.moveTo(physics.wallW, sb - 10); ctx.lineTo(88, sb + 12); ctx.lineTo(88, sb + 26); ctx.lineTo(physics.wallW, sb + 14);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(VIEW_W - physics.wallW, sb - 10); ctx.lineTo(VIEW_W - 88, sb + 12); ctx.lineTo(VIEW_W - 88, sb + 26); ctx.lineTo(VIEW_W - physics.wallW, sb + 14);
    ctx.closePath(); ctx.fill();

    // Road & Stage
    ctx.fillStyle = '#606472';
    ctx.fillRect(0, physics.roadY, VIEW_W, 200);
    ctx.fillStyle = '#535766';
    ctx.fillRect(VIEW_W / 2 - 92, physics.roadY - 6, 184, 206);
    ctx.fillStyle = '#737888';
    ctx.fillRect(VIEW_W / 2 - 92, physics.roadY - 6, 184, 6);

    const remaining = Math.max(0, physics.target - physics.collectedCount);
    if (state === 'playing' || state === 'settling') {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 42px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(remaining > 0 ? String(remaining) : '✓', VIEW_W / 2, physics.roadY + 52);
    }
  }

  function drawObstacles() {
    // Ramps
    for (const r of physics.ramps) {
      if (!r.alive) continue;
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = r.t + 2;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1 + 5); ctx.lineTo(r.x2, r.y2 + 5); ctx.stroke();
      ctx.strokeStyle = r.destructible ? '#1d7a5e' : '#258a6a'; ctx.lineWidth = r.t;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke();
      ctx.strokeStyle = '#3fb58f'; ctx.lineWidth = r.t * 0.35;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1 - 2); ctx.lineTo(r.x2, r.y2 - 2); ctx.stroke();
      ctx.restore();
    }

    // Moving Platforms
    for (const m of physics.movers) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.roundRect(m.x - m.w / 2, m.y - m.h / 2 + 4, m.w, m.h, 7); ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath(); ctx.roundRect(m.x - m.w / 2, m.y - m.h / 2, m.w, m.h, 7); ctx.fill();
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2; ctx.stroke();
      // Arrows
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('◀  ▶', m.x, m.y + 0.5);
      ctx.restore();
    }

    // Switches & Locked Gates
    for (const sw of physics.switches) {
      // Switch button
      ctx.save();
      ctx.fillStyle = sw.open ? '#4ade80' : '#facc15';
      ctx.beginPath(); ctx.arc(sw.bx, sw.by, sw.br, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#1e293b'; ctx.font = '900 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(sw.open ? 'ON' : 'BTN', sw.bx, sw.by + 1);
      ctx.restore();

      // Locked gate beam
      if (!sw.open) {
        ctx.save(); ctx.lineCap = 'round';
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(sw.gx1, sw.gy1); ctx.lineTo(sw.gx2, sw.gy2); ctx.stroke();
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(sw.gx1, sw.gy1); ctx.lineTo(sw.gx2, sw.gy2); ctx.stroke();
        ctx.restore();
      }
    }

    // Red Danger Spikes
    for (const sp of physics.spikes) {
      ctx.save();
      const x0 = sp.x - sp.w / 2;
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(x0, sp.y - 4, sp.w, 10);
      const teeth = Math.max(4, Math.floor(sp.w / 12));
      const tw = sp.w / teeth;
      ctx.fillStyle = '#ef4444';
      for (let i = 0; i < teeth; i++) {
        ctx.beginPath();
        ctx.moveTo(x0 + i * tw, sp.y - 4);
        ctx.lineTo(x0 + (i + 0.5) * tw, sp.y - 16);
        ctx.lineTo(x0 + (i + 1) * tw, sp.y - 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Multiplier Bonus Gates
    for (const g of physics.gates) {
      ctx.save();
      ctx.globalAlpha = g.triggered ? 0.3 : 0.92;
      ctx.fillStyle = g.triggered ? '#38bdf8' : 'rgba(14, 165, 233, 0.85)';
      ctx.beginPath(); ctx.roundRect(g.x - g.w / 2, g.y - 14, g.w, 28, 10); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`+${g.bonus}`, g.x, g.y + 1);
      ctx.restore();
    }

    // Plinko Pegs
    for (const p of physics.pegs) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(p.x, p.y + 4, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b634b'; ctx.beginPath(); ctx.arc(p.x, p.y + 2, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.hitTimer > 0 ? '#6effb3' : '#2d8f6e'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(p.x - 3, p.y - 3, p.r * 0.3, 0, Math.PI * 2); ctx.fill();
    }

    // Purple Bouncy Bumpers
    for (const bp of physics.bumpers) {
      const sc = bp.hitTimer > 0 ? 1.18 : 1;
      ctx.save(); ctx.translate(bp.x, bp.y); ctx.scale(sc, sc);
      ctx.fillStyle = '#a21caf'; ctx.beginPath(); ctx.arc(0, 0, bp.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e879f9'; ctx.beginPath(); ctx.arc(0, 0, bp.r * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }

    // Turbines
    for (const t of physics.turbines) {
      ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.angle); ctx.lineCap = 'round';
      ctx.strokeStyle = '#1d6952'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(-t.r, 0); ctx.lineTo(t.r, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -t.r); ctx.lineTo(0, t.r); ctx.stroke();
      ctx.strokeStyle = '#38b58d'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-t.r, 0); ctx.lineTo(t.r, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -t.r); ctx.lineTo(0, t.r); ctx.stroke();
      ctx.fillStyle = '#ffd533'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b57b00'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }

    // Keys
    const pulse = Math.sin(performance.now() * 0.006) * 0.08 + 1;
    for (const k of physics.keys) {
      if (k.collected) continue;
      ctx.save(); ctx.translate(k.x, k.wy); ctx.scale(pulse, pulse);
      if (iconKey.complete && iconKey.naturalWidth > 0) ctx.drawImage(iconKey, -20, -20, 40, 40);
      ctx.restore();
    }

    // Blue Cartoon Bombs
    for (const b of physics.bombs) {
      if (b.state === 'exploded') continue;
      ctx.save(); ctx.translate(b.x, b.y);
      if (b.state === 'fusing') {
        const s = 1 + Math.sin(performance.now() * 0.06) * 0.16;
        ctx.scale(s, s);
      }
      if (iconBomb.complete && iconBomb.naturalWidth > 0) ctx.drawImage(iconBomb, -b.r * 1.25, -b.r * 1.35, b.r * 2.5, b.r * 2.5);
      ctx.restore();
    }
  }

  function drawSingleBall(b) {
    const r = b.r * b.popScale;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.arc(b.x + 1.5, b.y + 2.5, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.isWhite ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.48)';
    ctx.beginPath(); ctx.arc(b.x - r * 0.3, b.y - r * 0.3, r * 0.32, 0, Math.PI * 2); ctx.fill();
  }

  function drawTruckAndBalls() {
    const vObj = getSelectedVehicle();
    const sprite = window.VEHICLE_IMAGES[vObj.id]?.img;
    const drawW = 148, drawH = 84;
    const tx = physics.truckX - drawW / 2;
    const ty = physics.roadY - drawH + 4;
    const bounce = state === 'truck_leaving' ? Math.sin(performance.now() * 0.04) * 2.2 : 0;

    // 1. Exhaust smoke puffs
    for (const p of smokePuffs) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.85;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 2. Draw balls that are OUTSIDE the truck first, then truck interior, then balls INSIDE truck, then lower truck chassis!
    for (const b of physics.balls) {
      if (b.dead || b.inTruck) continue;
      drawSingleBall(b);
    }

    // 3. Draw full vehicle sprite
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      ctx.drawImage(sprite, tx, ty + bounce, drawW, drawH);
    }

    // 4. Draw physical balls sitting INSIDE the truck bed!
    for (const b of physics.balls) {
      if (b.dead || !b.inTruck) continue;
      ctx.save();
      ctx.translate(0, bounce);
      drawSingleBall(b);
      ctx.restore();
    }

    // 5. Re-draw lower half of truck (side panel + wheels) over bottom of balls so balls look truly INSIDE the car!
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      const sy = sprite.naturalHeight * 0.56;
      const sh = sprite.naturalHeight * 0.44;
      ctx.drawImage(sprite, 0, sy, sprite.naturalWidth, sh, tx, ty + bounce + drawH * 0.56, drawW, drawH * 0.44);
    }
  }

  function drawParticlesAndVFX() {
    for (const sw of physics.shockwaves) {
      ctx.save(); ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = '#fff59d'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    for (const p of physics.particles) {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    for (const ft of physics.floatTexts) {
      ctx.save(); ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      ctx.font = '900 15px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
    for (const c of confetti) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.globalAlpha = Math.min(1, c.life); ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); ctx.restore();
    }
  }

  function drawTutorialOverlay() {
    if (!currentLevelData.tutorial || levelElapsed > 5.5 || physics.collectedCount > 0) return;
    const t = (tutorialTime % 1.8) / 1.8;
    const hx = VIEW_W / 2 + Math.sin(t * Math.PI * 2) * 32;
    const hy = physics.sandTop + 70 + t * 140;
    ctx.save(); ctx.globalAlpha = Math.sin(t * Math.PI);
    ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👆', hx, hy); ctx.restore();
    ctx.save(); ctx.font = '900 23px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1c2430'; ctx.lineWidth = 5;
    ctx.strokeText('DRAG TO DIG', VIEW_W / 2, physics.sandTop + 255);
    ctx.fillText('DRAG TO DIG', VIEW_W / 2, physics.sandTop + 255);
    ctx.restore();
  }

  // ======================== MAIN LOOP ========================
  let lastTime = performance.now();

  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;

    if (physics) {
      levelElapsed += dt;
      tutorialTime += dt;

      if (state === 'playing' || state === 'settling') {
        physics.step(dt, {
          truckMoving: false,
          onKeyCollected: () => {
            save.keys = Math.min(3, save.keys + 1);
            persist();
            updateKeySlots();
          },
          onBallCollected: (count) => {
            if (count >= physics.target && state === 'playing') {
              state = 'settling';
              settleTimer = 1.75;
            }
          },
          onBallMissed: (missed) => {
            updateLiveStarsHUD(missed);
          }
        });

        if (state === 'settling') {
          settleTimer -= dt;
          if (settleTimer <= 0 || physics.getActiveColoredBalls() === 0) {
            startVictorySequence();
          }
        } else if (state === 'playing' && levelElapsed > 8) {
          stuckTimer += dt;
          if (stuckTimer > 10 && physics.collectedCount < physics.target && physics.getActiveColoredBalls() < (physics.target - physics.collectedCount)) {
            retryToast.classList.remove('hidden');
          }
        }
      } else if (state === 'truck_leaving') {
        truckSpeed = Math.min(420, truckSpeed + 520 * dt);
        physics.truckX += truckSpeed * dt;
        physics.step(dt, { truckMoving: true });
        if (Math.random() < 0.65 && physics.truckX < VIEW_W + 120) {
          smokePuffs.push({
            x: physics.truckX - 74, y: physics.roadY - 12 + (Math.random() - 0.5) * 10,
            vx: -40 - Math.random() * 40, vy: -12 - Math.random() * 18,
            r: 8 + Math.random() * 11, life: 0.75, maxLife: 0.75
          });
        }
      }

      for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const p = smokePuffs[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 16 * dt;
        if (p.life <= 0) smokePuffs.splice(i, 1);
      }
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i]; c.life -= dt; c.vy += 320 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vrot * dt;
        if (c.life <= 0) confetti.splice(i, 1);
      }

      // Smart Camera Tracking (respects manual slider drag!)
      if (manualScrollTimer > 0) {
        manualScrollTimer -= dt;
        if (manualScrollTimer <= 0) manualScrollLock = false;
      }
      if (!isDraggingSlider && !manualScrollLock) {
        let targetCam = physics.getLeadBallY() - VIEW_H * 0.48;
        if (state === 'settling' || state === 'truck_leaving' || state === 'completed') targetCam = maxCameraY;
        targetCam = Math.max(0, Math.min(maxCameraY, targetCam));
        cameraY += (targetCam - cameraY) * Math.min(1, dt * 4.2);
        updateSliderThumb();
      }

      // Render Frame
      ctx.save();
      const scaleX = canvas.width / VIEW_W;
      const scaleY = canvas.height / VIEW_H;
      ctx.scale(scaleX, scaleY);

      let sx = 0, sy = 0;
      if (physics.shakeTimer > 0) {
        sx = (Math.random() - 0.5) * 10;
        sy = (Math.random() - 0.5) * 10;
      }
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
  loadLevel(save.level);
  requestAnimationFrame(loop);
})();
