// Main Game Controller, Renderer, Camera, Truck Animations, Garage & Progression for stgames.online
(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Refs
  const levelLabel = document.getElementById('level-label');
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

  // Preload Icon PNGs
  const iconBomb = new Image(); iconBomb.src = 'assets/icons/bomb.png';
  const iconKey  = new Image(); iconKey.src  = 'assets/icons/key.png';

  // Persistent Save State
  const SAVE_KEY = 'st_sandballs_save_v1';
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

  // Logical Viewport
  const VIEW_W = 360;
  const VIEW_H = 640;

  let physics = null;
  let currentLevelData = null;
  let cameraY = 0;
  let maxCameraY = 0;
  let manualScrollTimer = 0;

  // Game States: 'playing' | 'settling' | 'truck_leaving' | 'completed'
  let state = 'playing';
  let settleTimer = 0;
  let stuckTimer = 0;
  let levelElapsed = 0;
  let earnedStarsThisLevel = 0;
  let truckX = VIEW_W / 2;
  let truckSpeed = 0;
  let smokePuffs = [];
  let confetti = [];
  let tutorialTime = 0;

  // Input state
  let isDigging = false;
  let lastDigPt = null;
  let isDraggingSlider = false;

  // Resize crisp canvas
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * VIEW_W;
    const ly = ((clientY - rect.top) / rect.height) * VIEW_H;
    return { x: lx, y: ly + cameraY };
  }

  // Load Level
  function loadLevel(lvlNum) {
    save.level = lvlNum;
    persist();
    currentLevelData = window.LEVELS.get(lvlNum);
    physics = new window.SandPhysics(currentLevelData);

    levelLabel.textContent = currentLevelData.name;
    maxCameraY = Math.max(0, physics.worldH - VIEW_H);
    cameraY = 0;
    manualScrollTimer = 0;
    state = 'playing';
    settleTimer = 0;
    stuckTimer = 0;
    levelElapsed = 0;
    earnedStarsThisLevel = 0;
    truckX = VIEW_W / 2;
    truckSpeed = 0;
    smokePuffs = [];
    confetti = [];
    tutorialTime = 0;

    // UI visibility
    inlineWinBar.classList.add('hidden');
    completeOverlay.classList.add('hidden');
    retryToast.classList.add('hidden');
    btnSkip.classList.toggle('hidden', lvlNum < 3);

    // Keys HUD
    if (currentLevelData.keys && currentLevelData.keys.length > 0) {
      keysRow.classList.remove('hidden');
      updateKeySlots();
    } else {
      keysRow.classList.add('hidden');
    }

    // Show right-side scroll slider on tall levels
    scrollWrap.classList.toggle('hidden', maxCameraY < 40);
    updateSliderThumb();
  }

  function updateKeySlots() {
    keySlots.forEach((el, i) => {
      el.classList.toggle('collected', i < save.keys);
    });
  }

  function updateSliderThumb() {
    if (maxCameraY <= 0) return;
    const pct = Math.max(0, Math.min(1, cameraY / maxCameraY));
    scrollThumb.style.top = `${pct * 100}%`;
  }

  // Trigger Victory Sequence
  function startVictorySequence() {
    if (state !== 'playing' && state !== 'settling') return;
    state = 'truck_leaving';
    retryToast.classList.add('hidden');

    const ratio = physics.collectedCount / Math.max(1, physics.target);
    let stars = 1;
    let dialogue = 'GREAT!';
    if (ratio >= 1.35) { stars = 3; dialogue = 'PERFECT!'; }
    else if (ratio >= 1.12) { stars = 2; dialogue = 'AWESOME!'; }
    else { stars = 1; dialogue = 'NICE!'; }

    earnedStarsThisLevel = stars;
    winDialogue.textContent = dialogue;

    // Show inline win bar with animated stars
    inlineWinBar.classList.remove('hidden');
    inlineStars.forEach((img, idx) => {
      img.src = idx < stars ? 'assets/icons/star_gold.png' : 'assets/icons/star_empty.png';
    });

    // Confetti cannon!
    const colors = ['#ff55a3', '#29d3ff', '#ffe033', '#7be838', '#a864ff', '#ff8c2e'];
    for (let i = 0; i < 65; i++) {
      confetti.push({
        x: VIEW_W / 2 + (Math.random() - 0.5) * 140,
        y: physics.roadY - 90 + (Math.random() - 0.5) * 50,
        vx: (Math.random() - 0.5) * 260,
        vy: -140 - Math.random() * 240,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        color: colors[i % colors.length],
        life: 2.8
      });
    }

    window.SFX.playWinFanfare();
    setTimeout(() => window.SFX.playTruckDepart(), 450);

    // After truck drives off, show full Level Completed overlay
    setTimeout(() => {
      if (state === 'truck_leaving') showCompletedOverlay();
    }, 2200);
  }

  function getNextLockedVehicle() {
    return window.VEHICLES.find(v => !save.unlockedCars.includes(v.id)) || null;
  }

  function showCompletedOverlay() {
    state = 'completed';
    inlineWinBar.classList.add('hidden');
    completeOverlay.classList.remove('hidden');
    completeLevelSub.textContent = `LEVEL ${save.level}`;

    // Award stars
    save.stars += earnedStarsThisLevel;

    // Advance next vehicle unlock progress on pedestal
    const nextCar = getNextLockedVehicle();
    const prevPct = save.unlockProgress;
    let newPct = prevPct;
    let newlyUnlocked = null;

    if (nextCar) {
      pedestalSil.src = `assets/cars/${nextCar.id}_sil.png`;
      pedestalColor.src = `assets/cars/${nextCar.id}.png`;
      newPct = Math.min(100, prevPct + 25 + earnedStarsThisLevel * 5);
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
    } else {
      const golden = window.VEHICLES[window.VEHICLES.length - 1];
      pedestalSil.src = `assets/cars/${golden.id}_sil.png`;
      pedestalColor.src = `assets/cars/${golden.id}.png`;
      newPct = 100;
      pedestalLabel.textContent = '🏆 ALL 12 VEHICLES UNLOCKED!';
    }

    persist();

    // Animate pedestal fill & percentage counter
    pedestalFillMask.style.transition = 'none';
    pedestalFillMask.style.height = `${prevPct}%`;
    pedestalPct.textContent = `${prevPct}%`;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        pedestalFillMask.style.transition = 'height 0.95s cubic-bezier(0.22, 1, 0.36, 1)';
        pedestalFillMask.style.height = `${newPct}%`;
        let stepVal = prevPct;
        const iv = setInterval(() => {
          stepVal += 2;
          if (stepVal >= newPct) {
            stepVal = newPct;
            clearInterval(iv);
          }
          pedestalPct.textContent = `${stepVal}%`;
        }, 24);
      });
    });

    // Animate 3 big golden stars popping in sequentially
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

    // Check 3-Key Bonus Chest
    if (save.keys >= 3) {
      setTimeout(() => {
        chestModal.classList.remove('hidden');
      }, 1250);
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

      let btnHtml = '';
      if (selected) {
        btnHtml = `<button class="car-btn equipped">✓ EQUIPPED</button>`;
      } else if (unlocked) {
        btnHtml = `<button class="car-btn select">SELECT</button>`;
      } else {
        btnHtml = `<button class="car-btn buy">⭐ ${v.cost} UNLOCK</button>`;
      }

      card.innerHTML = `
        <img src="assets/cars/${v.id}.png" alt="${v.name}" />
        <div class="car-name">${v.name}</div>
        ${btnHtml}
      `;

      card.addEventListener('click', () => {
        window.SFX.unlock();
        if (unlocked) {
          save.selectedCar = v.id;
          window.SFX.playClick();
          persist();
          renderGarage();
        } else if (save.stars >= v.cost) {
          save.stars -= v.cost;
          save.unlockedCars.push(v.id);
          save.selectedCar = v.id;
          window.SFX.playWinFanfare();
          persist();
          renderGarage();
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

  btnInlineNext.addEventListener('click', () => {
    window.SFX.unlock();
    window.SFX.playClick();
    showCompletedOverlay();
  });

  btnOverlayNext.addEventListener('click', () => {
    window.SFX.unlock();
    window.SFX.playClick();
    loadLevel(save.level + 1);
  });

  btnSkip.addEventListener('click', () => {
    window.SFX.unlock();
    window.SFX.playClick();
    loadLevel(save.level + 1);
  });

  btnSound.addEventListener('click', () => {
    window.SFX.unlock();
    const muted = window.SFX.toggleMute();
    btnSound.textContent = muted ? '🔇' : '🔊';
  });
  btnSound.textContent = window.SFX.isMuted() ? '🔇' : '🔊';

  btnGarage.addEventListener('click', () => {
    window.SFX.unlock();
    window.SFX.playClick();
    renderGarage();
    garageModal.classList.remove('hidden');
  });

  btnOverlayGarage.addEventListener('click', () => {
    window.SFX.unlock();
    window.SFX.playClick();
    renderGarage();
    garageModal.classList.remove('hidden');
  });

  btnCloseGarage.addEventListener('click', () => {
    window.SFX.playClick();
    garageModal.classList.add('hidden');
  });

  btnClaimChest.addEventListener('click', () => {
    window.SFX.playWinFanfare();
    save.keys = 0;
    save.stars += 50;
    persist();
    updateKeySlots();
    chestModal.classList.add('hidden');
  });

  // Canvas Pointer Input (Digging)
  canvas.addEventListener('pointerdown', e => {
    window.SFX.unlock();
    if (state !== 'playing' && state !== 'settling') return;
    isDigging = true;
    canvas.setPointerCapture(e.pointerId);
    const pt = clientToWorld(e.clientX, e.clientY);
    lastDigPt = pt;
    physics.carveCircle(pt.x, pt.y, 26, false);
  });

  canvas.addEventListener('pointermove', e => {
    if (!isDigging || (state !== 'playing' && state !== 'settling')) return;
    const pt = clientToWorld(e.clientX, e.clientY);
    if (lastDigPt) {
      physics.carveSegment(lastDigPt.x, lastDigPt.y, pt.x, pt.y, 26);
    }
    lastDigPt = pt;
  });

  function stopDig() {
    isDigging = false;
    lastDigPt = null;
  }
  canvas.addEventListener('pointerup', stopDig);
  canvas.addEventListener('pointercancel', stopDig);

  // Right-side Scroll Slider Input
  function handleSliderPointer(clientY) {
    const rect = scrollTrack.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    cameraY = pct * maxCameraY;
    manualScrollTimer = 2.0;
    updateSliderThumb();
  }

  scrollWrap.addEventListener('pointerdown', e => {
    e.stopPropagation();
    isDraggingSlider = true;
    scrollWrap.setPointerCapture(e.pointerId);
    handleSliderPointer(e.clientY);
  });
  scrollWrap.addEventListener('pointermove', e => {
    if (!isDraggingSlider) return;
    handleSliderPointer(e.clientY);
  });
  scrollWrap.addEventListener('pointerup', () => { isDraggingSlider = false; });
  scrollWrap.addEventListener('pointercancel', () => { isDraggingSlider = false; });

  // Mouse wheel support on desktop
  canvas.addEventListener('wheel', e => {
    if (maxCameraY <= 0) return;
    cameraY = Math.max(0, Math.min(maxCameraY, cameraY + e.deltaY * 0.6));
    manualScrollTimer = 1.6;
    updateSliderThumb();
  }, { passive: true });

  // ======================== RENDERING ========================
  function drawBackgroundCanyon() {
    // Warm brown layered canyon background behind dug sand (matches videos!)
    ctx.fillStyle = '#a38268';
    ctx.fillRect(0, 0, VIEW_W, physics.sandBottom + 20);

    const bands = ['#97765c', '#8b6b52', '#ab8a6f', '#927158'];
    for (let y = 0; y < physics.sandBottom; y += 64) {
      ctx.fillStyle = bands[(y / 64) % bands.length];
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= VIEW_W; x += 60) {
        const wave = Math.sin(x * 0.02 + y * 0.05) * 14;
        ctx.lineTo(x, y + wave);
      }
      ctx.lineTo(VIEW_W, y + 64);
      ctx.lineTo(0, y + 64);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawSideWalls() {
    const wallW = physics.wallW;
    // Teal base
    ctx.fillStyle = '#2d7a6c';
    ctx.fillRect(0, 0, wallW, physics.sandBottom + 20);
    ctx.fillRect(VIEW_W - wallW, 0, wallW, physics.sandBottom + 20);

    // Chevron/zigzag stripe pattern (matches videos!)
    ctx.strokeStyle = '#3e9987';
    ctx.lineWidth = 4;
    for (let y = -20; y < physics.sandBottom + 40; y += 22) {
      // Left wall
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(wallW * 0.5, y + 10);
      ctx.lineTo(wallW, y);
      ctx.stroke();
      // Right wall
      ctx.beginPath();
      ctx.moveTo(VIEW_W - wallW, y);
      ctx.lineTo(VIEW_W - wallW * 0.5, y + 10);
      ctx.lineTo(VIEW_W, y);
      ctx.stroke();
    }

    // Inner wall border shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(wallW - 3, 0, 3, physics.sandBottom);
    ctx.fillRect(VIEW_W - wallW, 0, 3, physics.sandBottom);
  }

  function drawBottomZone() {
    // Turquoise drop sky/water area
    ctx.fillStyle = '#5fc0c4';
    ctx.fillRect(0, physics.sandBottom, VIEW_W, physics.roadY - physics.sandBottom + 40);

    // Subtle water wave highlight
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, physics.sandBottom + 18, VIEW_W, 24);

    // Green mechanical funnel flaps with white rivets (exact match to videos!)
    const sb = physics.sandBottom;
    // Left flap
    ctx.fillStyle = '#277a63';
    ctx.beginPath();
    ctx.moveTo(physics.wallW, sb - 12);
    ctx.lineTo(VIEW_W / 2 - 36, sb + 12);
    ctx.lineTo(VIEW_W / 2 - 36, sb + 28);
    ctx.lineTo(physics.wallW, sb + 16);
    ctx.closePath();
    ctx.fill();
    // Right flap
    ctx.beginPath();
    ctx.moveTo(VIEW_W - physics.wallW, sb - 12);
    ctx.lineTo(VIEW_W / 2 + 36, sb + 12);
    ctx.lineTo(VIEW_W / 2 + 36, sb + 28);
    ctx.lineTo(VIEW_W - physics.wallW, sb + 16);
    ctx.closePath();
    ctx.fill();

    // White rivets on flaps
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(VIEW_W / 2 - 58, sb + 10, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(VIEW_W / 2 + 58, sb + 10, 4.5, 0, Math.PI * 2); ctx.fill();

    // Dark grey road & pedestal platform
    ctx.fillStyle = '#606472';
    ctx.fillRect(0, physics.roadY, VIEW_W, 180);

    // Center raised stage
    ctx.fillStyle = '#535766';
    ctx.fillRect(VIEW_W / 2 - 92, physics.roadY - 8, 184, 188);
    ctx.fillStyle = '#737888';
    ctx.fillRect(VIEW_W / 2 - 92, physics.roadY - 8, 184, 7);

    // Big white countdown number on the front of the platform!
    const remaining = Math.max(0, physics.target - physics.collectedCount);
    if (state === 'playing' || state === 'settling') {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 44px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(remaining > 0 ? String(remaining) : '✓', VIEW_W / 2, physics.roadY + 56);
    }
  }

  function drawObstacles() {
    // Ramps (3D green planks)
    for (const r of physics.ramps) {
      if (!r.alive) continue;
      ctx.save();
      ctx.lineCap = 'round';
      // Drop shadow
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = r.t + 2;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1 + 5); ctx.lineTo(r.x2, r.y2 + 5); ctx.stroke();
      // Main green beam
      ctx.strokeStyle = r.destructible ? '#1d7a5e' : '#258a6a';
      ctx.lineWidth = r.t;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke();
      // Highlight edge
      ctx.strokeStyle = r.destructible ? '#38b58d' : '#3fb58f';
      ctx.lineWidth = r.t * 0.35;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1 - 2); ctx.lineTo(r.x2, r.y2 - 2); ctx.stroke();
      ctx.restore();
    }

    // Plinko Pegs
    for (const p of physics.pegs) {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.arc(p.x, p.y + 4, p.r, 0, Math.PI * 2); ctx.fill();
      // Cylinder side
      ctx.fillStyle = '#1b634b';
      ctx.beginPath(); ctx.arc(p.x, p.y + 2, p.r, 0, Math.PI * 2); ctx.fill();
      // Top cap
      ctx.fillStyle = p.hitTimer > 0 ? '#6effb3' : '#2d8f6e';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      // Specular dot
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(p.x - 3, p.y - 3, p.r * 0.3, 0, Math.PI * 2); ctx.fill();
    }

    // Rotating Turbines
    for (const t of physics.turbines) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.angle);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1d6952';
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(-t.r, 0); ctx.lineTo(t.r, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -t.r); ctx.lineTo(0, t.r); ctx.stroke();
      ctx.strokeStyle = '#38b58d';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-t.r, 0); ctx.lineTo(t.r, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -t.r); ctx.lineTo(0, t.r); ctx.stroke();
      // Center hub
      ctx.fillStyle = '#ffd533';
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b57b00';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Golden Keys
    const pulse = Math.sin(performance.now() * 0.006) * 0.08 + 1;
    for (const k of physics.keys) {
      if (k.collected) continue;
      ctx.save();
      ctx.translate(k.x, k.wy);
      ctx.scale(pulse, pulse);
      if (iconKey.complete && iconKey.naturalWidth > 0) {
        ctx.drawImage(iconKey, -20, -20, 40, 40);
      }
      ctx.restore();
    }

    // Cute Blue Cartoon Bombs (from video_4!)
    for (const b of physics.bombs) {
      if (b.state === 'exploded') continue;
      ctx.save();
      ctx.translate(b.x, b.y);
      if (b.state === 'fusing') {
        const s = 1 + Math.sin(performance.now() * 0.06) * 0.16;
        ctx.scale(s, s);
      }
      if (iconBomb.complete && iconBomb.naturalWidth > 0) {
        ctx.drawImage(iconBomb, -b.r * 1.25, -b.r * 1.35, b.r * 2.5, b.r * 2.5);
      }
      ctx.restore();
    }
  }

  function drawBalls() {
    for (const b of physics.balls) {
      if (b.inTruck) continue;
      const r = b.r * b.popScale;
      // Soft shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.arc(b.x + 1.5, b.y + 2.5, r, 0, Math.PI * 2);
      ctx.fill();
      // Ball body
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      ctx.fill();
      // Subtle 3D glossy specular highlight
      ctx.fillStyle = b.isWhite ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.48)';
      ctx.beginPath();
      ctx.arc(b.x - r * 0.32, b.y - r * 0.32, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTruck() {
    const vObj = window.VEHICLES.find(v => v.id === save.selectedCar) || window.VEHICLES[0];
    const sprite = window.VEHICLE_IMAGES[vObj.id]?.img;
    const drawW = 148;
    const drawH = 84;
    const tx = truckX - drawW / 2;
    const ty = physics.roadY - drawH + 4;

    // Draw exhaust smoke puffs behind truck when departing (matches video_1!)
    for (const p of smokePuffs) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.85;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw collected colorful balls piled inside the truck's cargo bed!
    for (const b of physics.truckBedBalls) {
      const bx = truckX + b.bedOffsetX;
      const by = physics.roadY + b.bedOffsetY;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(bx, by, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(bx - 2, by - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw high-res PNG vehicle sprite
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      // Subtle suspension bounce when driving
      const bounce = state === 'truck_leaving' ? Math.sin(performance.now() * 0.04) * 2.2 : 0;
      ctx.drawImage(sprite, tx, ty + bounce, drawW, drawH);
    }
  }

  function drawParticlesAndVFX() {
    // Shockwaves
    for (const sw of physics.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = '#fff59d';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sand crumbs & pop particles
    for (const p of physics.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Confetti
    for (const c of confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.min(1, c.life);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
  }

  function drawTutorialOverlay() {
    if (!currentLevelData.tutorial || levelElapsed > 5.5 || physics.collectedCount > 0) return;
    const t = (tutorialTime % 1.8) / 1.8;
    const hx = VIEW_W / 2 + Math.sin(t * Math.PI * 2) * 32;
    const hy = physics.sandTop + 70 + t * 140;

    ctx.save();
    ctx.globalAlpha = Math.sin(t * Math.PI);
    ctx.font = '34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👆', hx, hy);
    ctx.restore();

    ctx.save();
    ctx.font = '900 24px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1c2430';
    ctx.lineWidth = 5;
    ctx.strokeText('DRAG TO DIG', VIEW_W / 2, physics.sandTop + 260);
    ctx.fillText('DRAG TO DIG', VIEW_W / 2, physics.sandTop + 260);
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
        physics.step(
          dt,
          () => {
            save.keys = Math.min(3, save.keys + 1);
            persist();
            updateKeySlots();
          },
          (count) => {
            if (count >= physics.target && state === 'playing') {
              state = 'settling';
              settleTimer = 1.65;
            }
          }
        );

        if (state === 'settling') {
          settleTimer -= dt;
          if (settleTimer <= 0 || physics.getActiveColoredBalls() === 0) {
            startVictorySequence();
          }
        } else if (state === 'playing' && levelElapsed > 8) {
          // Check if player got stuck (few/no balls moving and countdown > 0)
          stuckTimer += dt;
          if (stuckTimer > 12 && physics.collectedCount < physics.target && physics.getActiveColoredBalls() < (physics.target - physics.collectedCount)) {
            retryToast.classList.remove('hidden');
          }
        }
      } else if (state === 'truck_leaving') {
        physics.step(dt);
        truckSpeed = Math.min(420, truckSpeed + 520 * dt);
        truckX += truckSpeed * dt;
        // Spawn white cartoon exhaust smoke puffs!
        if (Math.random() < 0.65 && truckX < VIEW_W + 120) {
          smokePuffs.push({
            x: truckX - 74,
            y: physics.roadY - 12 + (Math.random() - 0.5) * 10,
            vx: -40 - Math.random() * 40,
            vy: -12 - Math.random() * 18,
            r: 8 + Math.random() * 11,
            life: 0.75,
            maxLife: 0.75
          });
        }
      }

      // Update smoke puffs & confetti
      for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const p = smokePuffs[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += 16 * dt;
        if (p.life <= 0) smokePuffs.splice(i, 1);
      }
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.life -= dt;
        c.vy += 320 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vrot * dt;
        if (c.life <= 0) confetti.splice(i, 1);
      }

      // Camera smooth follow
      if (manualScrollTimer > 0) {
        manualScrollTimer -= dt;
      } else if (!isDraggingSlider) {
        let targetCam = physics.getLeadBallY() - VIEW_H * 0.48;
        if (state === 'settling' || state === 'truck_leaving' || state === 'completed') {
          targetCam = maxCameraY;
        }
        targetCam = Math.max(0, Math.min(maxCameraY, targetCam));
        cameraY += (targetCam - cameraY) * Math.min(1, dt * 4.5);
        updateSliderThumb();
      }

      // Render Frame
      ctx.save();
      const scaleX = canvas.width / VIEW_W;
      const scaleY = canvas.height / VIEW_H;
      ctx.scale(scaleX, scaleY);

      // Screen shake on bomb explosion
      let sx = 0, sy = 0;
      if (physics.shakeTimer > 0) {
        sx = (Math.random() - 0.5) * 10;
        sy = (Math.random() - 0.5) * 10;
      }
      ctx.translate(sx, -cameraY + sy);

      drawBackgroundCanyon();
      // Draw 3D sand bevel shadow (shifted +6px down)
      ctx.drawImage(physics.bevelCanvas, 0, physics.sandTop + 6);
      // Draw main golden sand layer
      ctx.drawImage(physics.sandCanvas, 0, physics.sandTop);

      drawSideWalls();
      drawBottomZone();
      drawObstacles();
      drawBalls();
      drawTruck();
      drawParticlesAndVFX();
      drawTutorialOverlay();

      ctx.restore();
    }

    requestAnimationFrame(loop);
  }

  // Boot game
  persist();
  loadLevel(save.level);
  requestAnimationFrame(loop);
})();
