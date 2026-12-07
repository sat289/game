// Idle Bank Tycoon - Complete 2.5D Isometric Web Engine
(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  let W = window.innerWidth;
  let H = window.innerHeight;
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
  }
  window.addEventListener('resize', resize);
  resize();

  // Format currency (e.g. 1.5K)
  function fmtMoney(n) {
    n = Math.floor(n);
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return String(n);
  }

  // ==================== GAME STATE ====================
  const DEFAULT_STATE = {
    cash: 1500,
    gems: 0,
    level: 1,
    xp: 0,
    xpMax: 24,
    missionStep: 0,
    gemsClaimed: false,
    vipScooter: false,
    goldVisor: false,
    // Upgrades
    playerSpeedLv: 1,
    playerCapLv: 1,
    playerProfitLv: 1,
    hrSpeedLv: 1,
    hrCapLv: 1,
    hrCount: 0,
    // Built structures & paid amounts
    built: {
      desk1: false,
      counter1: false,
      safeDoor: false,
      zoneHR: false,
      hrDesk: false,
      upgradeDesk: false,
      cashier1: false,
      zoneWing2: false,
      desk2: false
    },
    paid: {
      desk1: 0,
      counter1: 0,
      safeDoor: 0,
      zoneHR: 0,
      hrDesk: 0,
      upgradeDesk: 0,
      cashier1: 0,
      zoneWing2: 0,
      desk2: 0
    }
  };

  let state = loadState();
  function loadState() {
    try {
      const raw = localStorage.getItem('idle_bank_tycoon_save_v1');
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        built: { ...DEFAULT_STATE.built, ...(parsed.built || {}) },
        paid: { ...DEFAULT_STATE.paid, ...(parsed.paid || {}) }
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }
  function saveState() {
    try {
      localStorage.setItem('idle_bank_tycoon_save_v1', JSON.stringify(state));
    } catch {}
  }

  // ==================== WORLD LAYOUT ====================
  // World coordinates: Main Hall (0..760, 0..520), Vault (540..760, -240..0),
  // HR & Upgrade Room (0..440, -240..0), Wing 2 (0..760, 520..820)
  const PADS = [
    { id: 'desk1', x: 260, y: 270, cost: 100, label: 'CASHIER DESK', req: () => true, xp: 6 },
    { id: 'counter1', x: 520, y: 150, cost: 200, label: 'BANKNOTE COUNTER', req: () => state.built.desk1, xp: 6 },
    { id: 'safeDoor', x: 650, y: 65, cost: 300, label: 'SAFE DOOR', req: () => state.built.counter1, xp: 6 },
    { id: 'zoneHR', x: 220, y: 75, cost: 600, label: 'NEW ZONE', req: () => state.level >= 2, xp: 4 },
    { id: 'hrDesk', x: 130, y: -110, cost: 200, label: 'HR OFFICE', req: () => state.built.zoneHR, xp: 4 },
    { id: 'upgradeDesk', x: 330, y: -110, cost: 300, label: 'UPGRADE OFFICE', req: () => state.built.hrDesk, xp: 4 },
    { id: 'cashier1', x: 325, y: 310, cost: 400, label: 'HIRE CASHIER', req: () => state.built.upgradeDesk, xp: 5 },
    { id: 'zoneWing2', x: 420, y: 470, cost: 1500, label: 'NEW ZONE', req: () => state.level >= 3, xp: 8 },
    { id: 'desk2', x: 260, y: 650, cost: 800, label: 'CASHIER DESK 2', req: () => state.built.zoneWing2, xp: 10 }
  ];

  // Dynamic gameplay entities
  const player = {
    x: 170, y: 360,
    vx: 0, vy: 0,
    angle: 0,
    looseCash: 0,
    packedCash: 0,
    walkPhase: 0,
    inHRZone: false,
    inUpgradeZone: false
  };

  const bank = {
    desk1Loose: 0,
    desk2Loose: 0,
    counterQueue: 0,
    counterTimer: 0,
    counterPacked: 0,
    vaultStacks: 0,
    vaultDoorOpen: 0
  };

  const customers = [];
  const workers = [];
  const particles = [];
  const floatingTexts = [];
  let coffeeTimer = 35; // seconds until coffee break bonus appears

  function syncWorkers() {
    while (workers.length < state.hrCount) {
      workers.push({
        x: 130 + workers.length * 25,
        y: -60,
        looseCash: 0,
        packedCash: 0,
        state: 'idle',
        walkPhase: 0
      });
    }
  }
  syncWorkers();

  // ==================== INPUT (JOYSTICK + KEYBOARD) ====================
  const keys = {};
  window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    window.SFX.init();
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

  const joyBase = document.getElementById('joystick-base');
  const joyKnob = document.getElementById('joystick-knob');
  const joy = { active: false, sx: 0, sy: 0, dx: 0, dy: 0, id: null };

  canvas.addEventListener('pointerdown', e => {
    window.SFX.init();
    if (joy.active) return;
    joy.active = true;
    joy.id = e.pointerId;
    joy.sx = e.clientX;
    joy.sy = e.clientY;
    joy.dx = 0;
    joy.dy = 0;
    joyBase.style.left = joy.sx + 'px';
    joyBase.style.top = joy.sy + 'px';
    joyKnob.style.transform = 'translate(-50%, -50%)';
    joyBase.classList.remove('hidden');
  });

  window.addEventListener('pointermove', e => {
    if (!joy.active || e.pointerId !== joy.id) return;
    const dx = e.clientX - joy.sx;
    const dy = e.clientY - joy.sy;
    const maxR = 42;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    joy.dx = dist > 6 ? (Math.cos(ang) * clamped) / maxR : 0;
    joy.dy = dist > 6 ? (Math.sin(ang) * clamped) / maxR : 0;
    joyKnob.style.transform = `translate(calc(-50% + ${Math.cos(ang) * clamped}px), calc(-50% + ${Math.sin(ang) * clamped}px))`;
  });

  function endJoy(e) {
    if (!joy.active || e.pointerId !== joy.id) return;
    joy.active = false;
    joy.dx = 0;
    joy.dy = 0;
    joyBase.classList.add('hidden');
  }
  window.addEventListener('pointerup', endJoy);
  window.addEventListener('pointercancel', endJoy);

  // ==================== VFX HELPERS ====================
  function spawnParticles(x, y, color, count = 10, speed = 80) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = (0.4 + Math.random() * 0.8) * speed;
      particles.push({
        x, y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 30,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 4 + Math.random() * 5,
        color
      });
    }
  }

  function spawnText(x, y, text, color = '#2ecc71', size = 18) {
    floatingTexts.push({ x, y, text, color, size, life: 1.0 });
  }

  // ==================== XP & LEVEL UP ====================
  function addXP(amount) {
    state.xp += amount;
    if (state.xp >= state.xpMax) {
      state.xp -= state.xpMax;
      state.level += 1;
      state.xpMax = state.level === 2 ? 12 : 30;
      window.SFX.playLevelUp();
      showLevelUpModal();
    }
    updateHUD();
    saveState();
  }

  function showLevelUpModal() {
    const reward = state.level * 200;
    document.getElementById('lu-level').textContent = state.level;
    document.getElementById('lu-reward-amt').textContent = '+' + fmtMoney(reward);
    document.getElementById('modal-levelup').classList.remove('hidden');

    const claim = (mult) => {
      state.cash += reward * mult;
      window.SFX.playCash();
      document.getElementById('modal-levelup').classList.add('hidden');
      updateHUD();
      saveState();
    };
    document.getElementById('btn-lu-x2').onclick = () => claim(2);
    document.getElementById('btn-lu-claim').onclick = () => claim(1);
  }

  // ==================== MISSION & OBJECTIVE ====================
  function getCurrentObjective() {
    if (!state.built.desk1) return { text: 'Create a cashier desk!', x: 260, y: 270 };
    if (!state.built.counter1) return { text: 'Create a banknote counter!', x: 520, y: 150 };
    if (!state.built.safeDoor) return { text: 'Create a safe door!', x: 650, y: 65 };
    if (state.level === 1) {
      if (player.packedCash > 0) return { text: 'Take money to the safe!', x: 650, y: 85 };
      if (bank.counterPacked > 0) return { text: 'Collect packed money!', x: 575, y: 155 };
      if (player.looseCash > 0) return { text: 'Put it in the banknote counter!', x: 470, y: 155 };
      return { text: 'Collect money!', x: 260, y: 225 };
    }
    if (!state.built.zoneHR) return { text: 'Open a new zone!', x: 220, y: 75 };
    if (!state.built.hrDesk) return { text: 'Open an HR office!', x: 130, y: -110 };
    if (!state.built.upgradeDesk) return { text: 'Open an Upgrade Office!', x: 330, y: -110 };
    if (!state.built.cashier1) return { text: 'Hire a cashier!', x: 325, y: 310 };
    if (state.level >= 3 && !state.built.zoneWing2) return { text: 'Open a new zone!', x: 420, y: 470 };
    if (state.built.zoneWing2 && !state.built.desk2) return { text: 'Create a cashier desk!', x: 260, y: 650 };
    return { text: 'Grow your Bank Empire!', x: 650, y: 85 };
  }

  // ==================== UPGRADE MODALS ====================
  function renderHRModal() {
    const grid = document.getElementById('hr-grid');
    const items = [
      {
        title: 'SPEED', icon: '🏃', lv: state.hrSpeedLv, max: 5,
        cost: state.hrSpeedLv * 250,
        buy: () => { state.hrSpeedLv++; }
      },
      {
        title: 'CAPACITY', icon: '📦', lv: state.hrCapLv, max: 5,
        cost: state.hrCapLv * 250,
        buy: () => { state.hrCapLv++; }
      },
      {
        title: 'HIRE', icon: '👔', lv: state.hrCount, max: 4,
        cost: state.hrCount === 0 ? 0 : state.hrCount * 400,
        buy: () => { state.hrCount++; syncWorkers(); addXP(3); }
      }
    ];
    grid.innerHTML = '';
    items.forEach(it => {
      const maxed = it.lv >= it.max;
      const canAfford = state.cash >= it.cost;
      const dots = Array.from({ length: it.max }, (_, i) =>
        `<span class="upg-dot ${i < it.lv ? 'filled' : ''}"></span>`
      ).join('');
      const card = document.createElement('div');
      card.className = 'upg-card';
      card.innerHTML = `
        <h4>${it.title}</h4>
        <div class="upg-icon">${it.icon}</div>
        <div class="upg-dots">${dots}</div>
        <button class="upg-btn" ${maxed || !canAfford ? 'disabled' : ''}>
          ${maxed ? 'MAX' : (it.cost === 0 ? 'FREE' : '$' + fmtMoney(it.cost))}
        </button>
      `;
      card.querySelector('button').onclick = () => {
        if (maxed || state.cash < it.cost) return;
        state.cash -= it.cost;
        it.buy();
        window.SFX.playBuild();
        updateHUD();
        renderHRModal();
        saveState();
      };
      grid.appendChild(card);
    });
  }

  function renderPlayerModal() {
    const grid = document.getElementById('player-grid');
    const items = [
      {
        title: 'SPEED', icon: '⚡', lv: state.playerSpeedLv, max: 5,
        cost: state.playerSpeedLv * 200,
        buy: () => { state.playerSpeedLv++; }
      },
      {
        title: 'CAPACITY', icon: '💵', lv: state.playerCapLv, max: 5,
        cost: state.playerCapLv === 1 ? 0 : state.playerCapLv * 250,
        buy: () => { state.playerCapLv++; addXP(3); }
      },
      {
        title: 'PROFIT', icon: '📈', lv: state.playerProfitLv, max: 5,
        cost: state.playerProfitLv * 300,
        buy: () => { state.playerProfitLv++; }
      }
    ];
    grid.innerHTML = '';
    items.forEach(it => {
      const maxed = it.lv >= it.max;
      const canAfford = state.cash >= it.cost;
      const dots = Array.from({ length: it.max }, (_, i) =>
        `<span class="upg-dot ${i < it.lv ? 'filled' : ''}"></span>`
      ).join('');
      const card = document.createElement('div');
      card.className = 'upg-card';
      card.innerHTML = `
        <h4>${it.title}</h4>
        <div class="upg-icon">${it.icon}</div>
        <div class="upg-dots">${dots}</div>
        <button class="upg-btn" ${maxed || !canAfford ? 'disabled' : ''}>
          ${maxed ? 'MAX' : (it.cost === 0 ? 'FREE' : '$' + fmtMoney(it.cost))}
        </button>
      `;
      card.querySelector('button').onclick = () => {
        if (maxed || state.cash < it.cost) return;
        state.cash -= it.cost;
        it.buy();
        window.SFX.playBuild();
        updateHUD();
        renderPlayerModal();
        saveState();
      };
      grid.appendChild(card);
    });
  }

  // ==================== UI EVENTS ====================
  document.querySelectorAll('.btn-close').forEach(btn => {
    btn.onclick = () => {
      window.SFX.playClick();
      document.getElementById(btn.dataset.close).classList.add('hidden');
    };
  });

  document.getElementById('btn-shop').onclick = () => {
    window.SFX.playClick();
    updateShopButtons();
    document.getElementById('modal-shop').classList.remove('hidden');
  };

  function updateShopButtons() {
    const bScooter = document.getElementById('btn-buy-scooter');
    bScooter.textContent = state.vipScooter ? 'OWNED' : '💎 3';
    bScooter.disabled = state.vipScooter || state.gems < 3;

    const bGold = document.getElementById('btn-buy-gold');
    bGold.textContent = state.goldVisor ? 'OWNED' : '$2.5K';
    bGold.disabled = state.goldVisor || state.cash < 2500;

    const bCash = document.getElementById('btn-buy-cash');
    bCash.disabled = state.gems < 2;
  }

  document.getElementById('btn-buy-scooter').onclick = () => {
    if (state.gems < 3 || state.vipScooter) return;
    state.gems -= 3;
    state.vipScooter = true;
    window.SFX.playLevelUp();
    updateHUD();
    updateShopButtons();
    saveState();
  };
  document.getElementById('btn-buy-gold').onclick = () => {
    if (state.cash < 2500 || state.goldVisor) return;
    state.cash -= 2500;
    state.goldVisor = true;
    window.SFX.playLevelUp();
    updateHUD();
    updateShopButtons();
    saveState();
  };
  document.getElementById('btn-buy-cash').onclick = () => {
    if (state.gems < 2) return;
    state.gems -= 2;
    state.cash += 1000;
    window.SFX.playCash();
    updateHUD();
    updateShopButtons();
    saveState();
  };

  document.getElementById('btn-bonus').onclick = () => {
    window.SFX.playClick();
    document.getElementById('coffee-amt').textContent = '$' + (100 * state.level);
    document.getElementById('modal-coffee').classList.remove('hidden');
  };
  document.getElementById('btn-coffee-get').onclick = () => {
    state.cash += 100 * state.level;
    window.SFX.playCash();
    document.getElementById('modal-coffee').classList.add('hidden');
    document.getElementById('btn-bonus').classList.add('hidden');
    coffeeTimer = 45;
    updateHUD();
    saveState();
  };

  document.getElementById('btn-gems-claim').onclick = () => {
    state.gems += 3;
    state.gemsClaimed = true;
    window.SFX.playLevelUp();
    document.getElementById('modal-gems').classList.add('hidden');
    updateHUD();
    saveState();
  };

  document.getElementById('btn-settings').onclick = () => {
    window.SFX.playClick();
    document.getElementById('modal-settings').classList.remove('hidden');
  };
  document.getElementById('toggle-sfx').onclick = function () {
    window.SFX.sfxEnabled = !window.SFX.sfxEnabled;
    this.textContent = window.SFX.sfxEnabled ? 'ON' : 'OFF';
    this.className = 'toggle-btn ' + (window.SFX.sfxEnabled ? 'on' : 'off');
  };
  document.getElementById('toggle-bgm').onclick = function () {
    window.SFX.bgmEnabled = !window.SFX.bgmEnabled;
    this.textContent = window.SFX.bgmEnabled ? 'ON' : 'OFF';
    this.className = 'toggle-btn ' + (window.SFX.bgmEnabled ? 'on' : 'off');
  };
  document.getElementById('btn-reset-save').onclick = () => {
    localStorage.removeItem('idle_bank_tycoon_save_v1');
    location.reload();
  };

  document.getElementById('btn-compass').onclick = () => {
    window.SFX.playPop();
    const obj = getCurrentObjective();
    spawnText(player.x, player.y - 40, '➜ ' + obj.text, '#f1c40f', 16);
  };

  function updateHUD() {
    document.getElementById('hud-cash').textContent = fmtMoney(state.cash);
    document.getElementById('hud-gems').textContent = state.gems;
    document.getElementById('hud-level').textContent = state.level;
    document.getElementById('hud-xp-text').textContent = `${state.xp}/${state.xpMax}`;
    document.getElementById('xp-bar-fill').style.width = `${Math.min(100, (state.xp / state.xpMax) * 100)}%`;
    document.getElementById('mission-text').textContent = getCurrentObjective().text;
  }
  updateHUD();

  // ==================== UPDATE LOOP ====================
  let lastTime = performance.now();
  let spawnTimer = 0;

  function getPlayerMaxCap() {
    return 4 + (state.playerCapLv - 1) * 3 + (state.vipScooter ? 4 : 0);
  }
  function getPlayerSpeed() {
    return (180 + (state.playerSpeedLv - 1) * 30) * (state.vipScooter ? 1.55 : 1);
  }
  function getBillValue() {
    return Math.round((45 + (state.playerProfitLv - 1) * 25) * (state.goldVisor ? 1.5 : 1));
  }

  function clampPlayerPosition() {
    player.x = Math.max(35, Math.min(725, player.x));
    const minY = state.built.zoneHR ? -200 : 35;
    const maxY = state.built.zoneWing2 ? 780 : 485;
    player.y = Math.max(minY, Math.min(maxY, player.y));
    // Wall between main hall and upper rooms except doorways
    if (!state.built.zoneHR && player.y < 35) player.y = 35;
    if (player.y < 25 && player.x > 440) player.x = 440;
  }

  function update(dt) {
    // 1. Player Movement
    let ix = joy.dx;
    let iy = joy.dy;
    if (keys['w'] || keys['arrowup']) iy -= 1;
    if (keys['s'] || keys['arrowdown']) iy += 1;
    if (keys['a'] || keys['arrowleft']) ix -= 1;
    if (keys['d'] || keys['arrowright']) ix += 1;
    const mag = Math.hypot(ix, iy);
    if (mag > 0.05) {
      ix /= Math.max(1, mag);
      iy /= Math.max(1, mag);
      const sp = getPlayerSpeed();
      player.x += ix * sp * dt;
      player.y += iy * sp * dt;
      player.angle = Math.atan2(iy, ix);
      player.walkPhase += dt * 14;
      if (Math.random() < 0.25) {
        particles.push({
          x: player.x, y: player.y + 12,
          vx: -ix * 15, vy: -iy * 15,
          life: 0.3, maxLife: 0.3, size: 5, color: 'rgba(255,255,255,0.65)'
        });
      }
    }
    clampPlayerPosition();

    // 2. Build Pads
    for (const pad of PADS) {
      if (state.built[pad.id] || !pad.req()) continue;
      if (Math.hypot(player.x - pad.x, player.y - pad.y) < 42) {
        const remaining = pad.cost - state.paid[pad.id];
        if (remaining > 0 && state.cash > 0) {
          const pay = Math.min(remaining, state.cash, Math.max(10, pad.cost * dt * 1.4));
          state.cash -= pay;
          state.paid[pad.id] += pay;
          if (Math.random() < 0.3) window.SFX.playPop();
          if (state.paid[pad.id] >= pad.cost - 0.5) {
            state.paid[pad.id] = pad.cost;
            state.built[pad.id] = true;
            window.SFX.playBuild();
            spawnParticles(pad.x, pad.y, '#f1c40f', 22, 130);
            spawnText(pad.x, pad.y - 30, pad.label + ' BUILT!', '#f1c40f', 18);
            addXP(pad.xp);
            if (pad.id === 'upgradeDesk' && !state.gemsClaimed) {
              setTimeout(() => document.getElementById('modal-gems').classList.remove('hidden'), 600);
            }
          }
          updateHUD();
        }
      }
    }

    // 3. HR & Upgrade Office Trigger Zones
    if (state.built.hrDesk) {
      const inHR = Math.hypot(player.x - 130, player.y - (-60)) < 36;
      if (inHR && !player.inHRZone) {
        renderHRModal();
        document.getElementById('modal-hr').classList.remove('hidden');
      }
      player.inHRZone = inHR;
    }
    if (state.built.upgradeDesk) {
      const inUpg = Math.hypot(player.x - 330, player.y - (-60)) < 36;
      if (inUpg && !player.inUpgradeZone) {
        renderPlayerModal();
        document.getElementById('modal-player').classList.remove('hidden');
      }
      player.inUpgradeZone = inUpg;
    }

    // 4. Customers Spawning & Queue
    if (state.built.desk1) {
      spawnTimer -= dt;
      const maxCust = state.built.desk2 ? 7 : 4;
      if (spawnTimer <= 0 && customers.length < maxCust) {
        const useDesk2 = state.built.desk2 && customers.filter(c => c.desk === 2).length < 3;
        customers.push({
          x: 60, y: useDesk2 ? 690 : 320,
          desk: useDesk2 ? 2 : 1,
          state: 'queue',
          progress: 0,
          color: ['#3498db', '#e74c3c', '#9b59b6', '#e67e22'][Math.floor(Math.random() * 4)]
        });
        spawnTimer = 2.6;
      }
    }

    [1, 2].forEach(deskNum => {
      const q = customers.filter(c => c.desk === deskNum && c.state === 'queue');
      const deskX = 260;
      const deskY = deskNum === 1 ? 270 : 650;
      const playerAtDesk = Math.hypot(player.x - deskX, player.y - (deskY - 45)) < 48;
      const hasAutoCashier = deskNum === 1 && state.built.cashier1;

      q.forEach((c, idx) => {
        const tx = deskX - 55 - idx * 42;
        const ty = deskY + 25;
        const dx = tx - c.x, dy = ty - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          c.x += (dx / dist) * 110 * dt;
          c.y += (dy / dist) * 110 * dt;
        } else if (idx === 0 && (playerAtDesk || hasAutoCashier)) {
          c.progress += dt * (hasAutoCashier ? 0.9 : 1.35);
          if (c.progress >= 1) {
            c.state = 'leaving';
            if (deskNum === 1) bank.desk1Loose += 2;
            else bank.desk2Loose += 2;
            window.SFX.playCash();
            spawnText(c.x, c.y - 32, '😊', '#f1c40f', 24);
            spawnParticles(deskX, deskY, '#2ecc71', 8, 70);
          }
        }
      });
    });

    for (let i = customers.length - 1; i >= 0; i--) {
      const c = customers[i];
      if (c.state === 'leaving') {
        c.x -= 140 * dt;
        if (c.x < -30) customers.splice(i, 1);
      }
    }

    // 5. Player Cash Pickup / Dropoff
    const maxCap = getPlayerMaxCap();
    // Pick up loose cash from desk 1
    if (state.built.desk1 && bank.desk1Loose > 0 && player.packedCash === 0 && player.looseCash < maxCap) {
      if (Math.hypot(player.x - 260, player.y - 235) < 55) {
        const take = Math.min(bank.desk1Loose, maxCap - player.looseCash);
        bank.desk1Loose -= take;
        player.looseCash += take;
        window.SFX.playPop();
        if (state.level === 1 && state.xp < 15) addXP(3);
      }
    }
    // Pick up loose cash from desk 2
    if (state.built.desk2 && bank.desk2Loose > 0 && player.packedCash === 0 && player.looseCash < maxCap) {
      if (Math.hypot(player.x - 260, player.y - 615) < 55) {
        const take = Math.min(bank.desk2Loose, maxCap - player.looseCash);
        bank.desk2Loose -= take;
        player.looseCash += take;
        window.SFX.playPop();
      }
    }
    // Drop loose cash into Banknote Counter
    if (state.built.counter1 && player.looseCash > 0) {
      if (Math.hypot(player.x - 470, player.y - 155) < 48) {
        bank.counterQueue += player.looseCash;
        player.looseCash = 0;
        window.SFX.playPop();
        if (state.level === 1 && state.xp < 18) addXP(3);
      }
    }
    // Process Banknote Counter
    if (state.built.counter1 && bank.counterQueue > 0) {
      bank.counterTimer += dt;
      if (bank.counterTimer >= 0.7) {
        bank.counterTimer = 0;
        bank.counterQueue--;
        bank.counterPacked++;
        spawnParticles(525, 150, '#2ecc71', 5, 50);
      }
    }
    // Pick up packed cash from Counter Tray
    if (state.built.counter1 && bank.counterPacked > 0 && player.looseCash === 0 && player.packedCash < maxCap) {
      if (Math.hypot(player.x - 575, player.y - 155) < 48) {
        const take = Math.min(bank.counterPacked, maxCap - player.packedCash);
        bank.counterPacked -= take;
        player.packedCash += take;
        window.SFX.playPop();
        if (state.level === 1 && state.xp < 21) addXP(3);
      }
    }
    // Deposit packed cash into Safe
    if (state.built.safeDoor && player.packedCash > 0) {
      if (Math.hypot(player.x - 650, player.y - 85) < 52) {
        const earned = player.packedCash * getBillValue();
        state.cash += earned;
        bank.vaultStacks = Math.min(24, bank.vaultStacks + player.packedCash);
        bank.vaultDoorOpen = 1.0;
        player.packedCash = 0;
        window.SFX.playVault();
        spawnText(650, 45, '+$' + fmtMoney(earned), '#2ecc71', 22);
        spawnParticles(650, 65, '#f1c40f', 16, 100);
        addXP(3);
      }
    }
    if (bank.vaultDoorOpen > 0) bank.vaultDoorOpen = Math.max(0, bank.vaultDoorOpen - dt * 1.5);

    // 6. AI Workers (HR Staff)
    const wSpeed = 125 + (state.hrSpeedLv - 1) * 28;
    const wCap = 2 + state.hrCapLv;
    workers.forEach(w => {
      let tx = 360, ty = 170;
      if (w.packedCash > 0 && state.built.safeDoor) {
        tx = 650; ty = 85;
        if (Math.hypot(w.x - tx, w.y - ty) < 25) {
          const earned = w.packedCash * getBillValue();
          state.cash += earned;
          bank.vaultStacks = Math.min(24, bank.vaultStacks + w.packedCash);
          w.packedCash = 0;
          spawnText(650, 45, '+$' + fmtMoney(earned), '#2ecc71', 16);
          updateHUD();
        }
      } else if (w.looseCash > 0 && state.built.counter1) {
        tx = 470; ty = 155;
        if (Math.hypot(w.x - tx, w.y - ty) < 25) {
          bank.counterQueue += w.looseCash;
          w.looseCash = 0;
        }
      } else if (bank.counterPacked > 0 && state.built.safeDoor) {
        tx = 575; ty = 155;
        if (Math.hypot(w.x - tx, w.y - ty) < 25) {
          const take = Math.min(bank.counterPacked, wCap);
          bank.counterPacked -= take;
          w.packedCash += take;
        }
      } else if (bank.desk1Loose > 0) {
        tx = 260; ty = 235;
        if (Math.hypot(w.x - tx, w.y - ty) < 25) {
          const take = Math.min(bank.desk1Loose, wCap);
          bank.desk1Loose -= take;
          w.looseCash += take;
        }
      }
      const dx = tx - w.x, dy = ty - w.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        w.x += (dx / dist) * wSpeed * dt;
        w.y += (dy / dist) * wSpeed * dt;
        w.walkPhase += dt * 12;
      }
    });

    // 7. Coffee Break Bonus Timer
    if (state.level >= 2) {
      coffeeTimer -= dt;
      if (coffeeTimer <= 0) {
        document.getElementById('btn-bonus').classList.remove('hidden');
      }
    }

    // 8. Particles & Floating Text
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 42 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  // ==================== RENDERING ====================
  const cam = { x: player.x, y: player.y };

  function drawRoundedRect(x, y, w, h, r, fill, stroke = null) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
  }

  function drawCashStack(x, y, count, packed = false) {
    const visible = Math.min(count, 10);
    for (let i = 0; i < visible; i++) {
      const oy = y - i * 5;
      drawRoundedRect(x - 12, oy - 7, 24, 14, 3, packed ? '#27ae60' : '#2ecc71', '#145a32');
      if (packed) {
        ctx.fillStyle = '#f1c40f';
        ctx.fillRect(x - 3, oy - 7, 6, 14);
      }
    }
  }

  function drawCharacter(x, y, colorShirt, hatColor, walkPhase, loose, packed, isScooter = false, isMax = false) {
    const bob = Math.abs(Math.sin(walkPhase)) * 4;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Scooter if VIP
    if (isScooter) {
      drawRoundedRect(x - 20, y + 2, 40, 12, 6, '#e74c3c', '#c0392b');
      ctx.fillStyle = '#2c3e50';
      ctx.beginPath();
      ctx.arc(x - 14, y + 13, 6, 0, Math.PI * 2);
      ctx.arc(x + 14, y + 13, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body
    drawRoundedRect(x - 11, y - 14 - bob, 22, 24, 8, colorShirt, '#2c3e50');
    // Head
    ctx.fillStyle = '#2c3e50';
    ctx.beginPath();
    ctx.arc(x, y - 22 - bob, 11, 0, Math.PI * 2);
    ctx.fill();
    // Visor / Hat
    if (hatColor) {
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.arc(x, y - 26 - bob, 11, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x - 13, y - 27 - bob, 26, 4);
    }

    // Carried Cash
    if (loose > 0) drawCashStack(x + 16, y - 4 - bob, loose, false);
    if (packed > 0) drawCashStack(x + 16, y - 4 - bob, packed, true);

    if (isMax) {
      ctx.font = '900 13px sans-serif';
      ctx.fillStyle = '#e74c3c';
      ctx.textAlign = 'center';
      ctx.fillText('MAX', x, y - 44 - bob);
    }
  }

  function render() {
    // Smooth camera
    cam.x += (player.x - cam.x) * 0.1;
    cam.y += (player.y - cam.y) * 0.1;

    // Background grass
    ctx.fillStyle = '#78b848';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2 - cam.x, H / 2 - cam.y);

    // Road outside entrance
    ctx.fillStyle = '#7f8c8d';
    ctx.fillRect(-160, -300, 120, 1200);

    // Main Bank Hall Floor
    drawRoundedRect(0, 0, 760, 520, 14, '#fff3b0', '#8d6e63');
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#6d4c41';
    ctx.strokeRect(0, 0, 760, 520);

    // Golden entrance carpet
    drawRoundedRect(0, 275, 220, 68, 6, '#f1c40f', '#d4ac0d');

    // Vault Room (Top Right)
    drawRoundedRect(540, -240, 220, 240, 8, '#cceeff', '#5d6d7e');
    // Vault Shelves & Gold/Cash stacks
    drawRoundedRect(560, -210, 180, 32, 4, '#d35400', '#a04000');
    for (let i = 0; i < bank.vaultStacks; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      drawCashStack(578 + col * 28, -160 + row * 30, 2, true);
    }

    // HR & Upgrade Room (Top Left)
    drawRoundedRect(0, -240, 440, 240, 8, state.built.zoneHR ? '#fff3b0' : '#d7ccc8', '#6d4c41');
    if (!state.built.zoneHR) {
      // Cardboard boxes in locked room
      drawRoundedRect(80, -160, 64, 54, 6, '#c89b6e', '#8d6e63');
      drawRoundedRect(240, -140, 64, 54, 6, '#c89b6e', '#8d6e63');
    } else {
      ctx.fillStyle = '#5d4037';
      ctx.font = '900 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲ HR & UPGRADES', 220, 34);
    }

    // Wing 2 (Bottom)
    if (state.built.zoneWing2) {
      drawRoundedRect(0, 520, 760, 300, 12, '#fff3b0', '#6d4c41');
      drawRoundedRect(0, 655, 220, 68, 6, '#f1c40f', '#d4ac0d');
    }

    // Entrance Pillars
    drawRoundedRect(-18, 250, 28, 28, 4, '#fdf2e9', '#bdc3c7');
    drawRoundedRect(-18, 340, 28, 28, 4, '#fdf2e9', '#bdc3c7');

    // Potted Plants
    [[45, 45], [715, 475], [45, 475]].forEach(([px, py]) => {
      ctx.fillStyle = '#d35400';
      ctx.beginPath(); ctx.arc(px, py, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#27ae60';
      ctx.beginPath(); ctx.arc(px, py - 4, 20, 0, Math.PI * 2); ctx.fill();
    });

    // Draw Built Structures
    if (state.built.desk1) {
      drawRoundedRect(225, 245, 90, 52, 8, '#3498db', '#1f618d');
      drawRoundedRect(240, 256, 26, 18, 3, '#ecf0f1', '#95a5a6'); // Monitor
      if (bank.desk1Loose > 0) drawCashStack(288, 272, bank.desk1Loose, false);
      if (state.built.cashier1) {
        drawCharacter(270, 228, '#2980b9', '#f1c40f', 0, 0, 0);
      }
    }
    if (state.built.desk2) {
      drawRoundedRect(225, 625, 90, 52, 8, '#3498db', '#1f618d');
      if (bank.desk2Loose > 0) drawCashStack(288, 652, bank.desk2Loose, false);
    }

    if (state.built.counter1) {
      // Input circle
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(470, 155, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Machine
      drawRoundedRect(495, 125, 58, 56, 8, '#2980b9', '#1b4f72');
      drawRoundedRect(508, 134, 32, 24, 4, '#bdc3c7', '#7f8c8d');
      // Output tray
      drawRoundedRect(560, 138, 42, 34, 6, '#95a5a6', '#5d6d7e');
      if (bank.counterPacked > 0) drawCashStack(581, 156, bank.counterPacked, true);
    }

    if (state.built.safeDoor) {
      // Vault Door
      drawRoundedRect(615, -14, 72, 30, 6, '#7f8c8d', '#2c3e50');
      ctx.fillStyle = '#bdc3c7';
      ctx.beginPath(); ctx.arc(651, 2, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2c3e50';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Drop zone
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(650, 85, 28, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    if (state.built.hrDesk) {
      drawRoundedRect(85, -135, 90, 48, 8, '#2ecc71', '#1e8449');
      drawCharacter(130, -148, '#2c3e50', null, 0, 0, 0);
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = '#2ecc71';
      ctx.beginPath(); ctx.arc(130, -60, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (state.built.upgradeDesk) {
      drawRoundedRect(285, -135, 90, 48, 8, '#2ecc71', '#1e8449');
      drawCharacter(330, -148, '#2c3e50', null, 0, 0, 0);
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = '#3498db';
      ctx.beginPath(); ctx.arc(330, -60, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw Unbuilt Pads
    for (const pad of PADS) {
      if (state.built[pad.id] || !pad.req()) continue;
      const rem = Math.max(0, Math.ceil(pad.cost - state.paid[pad.id]));
      const ratio = state.paid[pad.id] / pad.cost;
      drawRoundedRect(pad.x - 42, pad.y - 26, 84, 52, 12, '#e67e22', '#fff');
      if (ratio > 0) {
        drawRoundedRect(pad.x - 42, pad.y - 26, 84 * ratio, 52, 12, '#2ecc71');
      }
      ctx.fillStyle = '#fff';
      ctx.font = '900 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pad.label, pad.x, pad.y - 4);
      ctx.font = '900 15px sans-serif';
      ctx.fillText('$' + fmtMoney(rem), pad.x, pad.y + 16);
    }

    // Draw Customers
    customers.forEach(c => {
      drawCharacter(c.x, c.y, c.color, null, performance.now() * 0.008, 0, 0);
      if (c.progress > 0 && c.state === 'queue') {
        ctx.beginPath();
        ctx.arc(c.x, c.y - 46, 12, -Math.PI / 2, -Math.PI / 2 + c.progress * Math.PI * 2);
        ctx.strokeStyle = '#2ecc71';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    });

    // Draw AI Workers
    workers.forEach(w => {
      drawCharacter(w.x, w.y, '#34495e', '#3498db', w.walkPhase, w.looseCash, w.packedCash);
    });

    // Draw Directional Objective Arrow around Player
    const obj = getCurrentObjective();
    const ang = Math.atan2(obj.y - player.y, obj.x - player.x);
    if (Math.hypot(obj.x - player.x, obj.y - player.y) > 75) {
      ctx.save();
      ctx.translate(player.x + Math.cos(ang) * 44, player.y + Math.sin(ang) * 44);
      ctx.rotate(ang);
      ctx.fillStyle = '#ff7675';
      ctx.strokeStyle = '#2c3e50';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -10);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Draw Player
    const isMax = (player.looseCash + player.packedCash) >= getPlayerMaxCap();
    drawCharacter(
      player.x, player.y,
      '#ffffff',
      state.goldVisor ? '#f1c40f' : '#2ecc71',
      player.walkPhase,
      player.looseCash,
      player.packedCash,
      state.vipScooter,
      isMax
    );

    // Draw Particles
    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Draw Floating Texts
    floatingTexts.forEach(ft => {
      ctx.globalAlpha = Math.max(0, ft.life);
      ctx.font = `900 ${ft.size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#2c3e50';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
