/* Light Wars AR — Main 60fps Lag-Free AR Engine, Motion + Optical-Flow Tracking & Cover AI (main.js) */
(function () {
  'use strict';

  const Guns = window.LWAR_GUNS;
  const Policies = window.LWAR_POLICIES;
  const SFX = window.LWAR_SFX;
  const VFX = window.LWAR_VFX;
  const Dialogues = window.LWAR_DIALOGUES;
  const Rules = window.LWAR_RULES;
  const Firing = window.LWAR_FIRING;
  const AICover = window.LWAR_AI_COVER;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas ? canvas.getContext('2d', { alpha: true }) : null;
  const radarCanvas = document.getElementById('radar-canvas');
  const radarCtx = radarCanvas ? radarCanvas.getContext('2d') : null;
  const compassCanvas = document.getElementById('compass-canvas');
  const compassCtx = compassCanvas ? compassCanvas.getContext('2d') : null;
  const lumaCanvas = document.getElementById('luma-canvas');
  const lumaCtx = lumaCanvas ? lumaCanvas.getContext('2d', { willReadFrequently: true }) : null;
  const arVideo = document.getElementById('ar-video');

  // Preload transparent Drone PNG sprites (zero runtime GC allocation)
  const SPRITES = {
    scout: new Image(),
    assault: new Image(),
    boss: new Image()
  };
  SPRITES.scout.src = './drone_scout.png';
  SPRITES.assault.src = './drone_assault.png';
  SPRITES.boss.src = './drone_boss.png';

  const STATE = {
    screen: 'home',
    arActive: false,
    gyroActive: false,
    lastGyroEvent: 0,
    lastMotionTime: 0,
    arStream: null,
    camYaw: 0,
    camPitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    hp: 500,
    maxHp: 500,
    ammo: 17,
    maxAmmo: 17,
    reloading: false,
    reloadTimer: 0,
    isFiring: false,
    isADS: false,
    lastShot: 0,
    wave: 1,
    score: 0,
    kills: 0,
    comboStreak: 0,
    shotsFired: 0,
    shotsHit: 0,
    sessionCoins: 0,
    sessionCrates: 0,
    waveDelay: 0,
    lastLumaCheck: 0,
    keys: {},
    drones: [],
    enemyBolts: []
  };

  function showToast(msg) {
    const box = document.getElementById('toast-box');
    const txt = document.getElementById('toast-msg');
    if (!box || !txt) return;
    txt.textContent = msg;
    box.style.opacity = '1';
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { box.style.opacity = '0'; }, 2300);
  }

  /* =========================================================
     FULLSCREEN, LIVE AR CAMERA & LANDSCAPE-COMPENSATED MOTION
  ========================================================= */
  function toggleFullscreen() {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        req.call(el).then(() => {
          if (screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => {});
          }
        }).catch(() => {});
      }
    } else {
      const ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (ex) ex.call(document).catch(() => {});
    }
  }

  async function enableARCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      disableARCamera();
      showToast('Camera unavailable here — Lag-Free 3D Arena Active');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      STATE.arStream = stream;
      arVideo.srcObject = stream;
      arVideo.style.display = 'block';
      await arVideo.play().catch(() => {});
      STATE.arActive = true;
      AICover.reset();
      document.getElementById('btn-hud-cam').textContent = 'AR: ON';
      return true;
    } catch (e) {
      disableARCamera();
      showToast('Camera permission denied — 3D Arena Active');
      return false;
    }
  }

  function disableARCamera() {
    if (STATE.arStream) {
      STATE.arStream.getTracks().forEach(t => t.stop());
      STATE.arStream = null;
    }
    if (arVideo) {
      arVideo.srcObject = null;
      arVideo.style.display = 'none';
    }
    STATE.arActive = false;
    const btn = document.getElementById('btn-hud-cam');
    if (btn) btn.textContent = '3D ARENA';
    Dialogues.clearDarkWarning();
  }

  function checkTooDark() {
    if (!STATE.arActive || !arVideo || arVideo.readyState < 2 || !lumaCtx) return;
    try {
      lumaCtx.drawImage(arVideo, 0, 0, 32, 18);
      const data = lumaCtx.getImageData(0, 0, 32, 18).data;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      const avg = sum / (32 * 18);
      if (avg < 32 && !Dialogues.isDarkLocked()) {
        Dialogues.showBanner('TOO DARK', "Don't play in the dark. Move to a lit flat ground plane.", true);
      } else if (avg >= 38 && Dialogues.isDarkLocked()) {
        Dialogues.clearDarkWarning();
      }
    } catch (e) {}
  }

  /*
    LANDSCAPE-COMPENSATED GYROSCOPE (devicemotion rotationRate):
    Unlike raw compass alpha (which breaks in landscape or locks on Android),
    integrating hardware rotationRate smoothly rotates the 360° world in BOTH
    16:9 landscape and portrait so drones NEVER stick on screen!
  */
  function onDeviceMotion(e) {
    if (!STATE.gyroActive || STATE.screen !== 'playing') return;
    const rr = e.rotationRate;
    if (!rr || (rr.alpha === null && rr.beta === null && rr.gamma === null)) return;

    const now = performance.now();
    const dt = STATE.lastMotionTime ? Math.min(0.05, (now - STATE.lastMotionTime) / 1000) : 0.016;
    STATE.lastMotionTime = now;
    STATE.lastGyroEvent = now;

    // Detect landscape vs portrait screen orientation
    const angle = (screen.orientation && typeof screen.orientation.angle === 'number')
      ? screen.orientation.angle
      : (window.innerWidth > window.innerHeight ? 90 : 0);

    const degToRad = Math.PI / 180;
    let yawRate = 0;
    let pitchRate = 0;

    if (angle === 90) {
      // Landscape-left (standard 16:9 mobile gaming hold)
      yawRate = -(rr.beta || 0) * degToRad;
      pitchRate = -(rr.alpha || 0) * degToRad;
    } else if (angle === 270 || angle === -90) {
      // Landscape-right
      yawRate = (rr.beta || 0) * degToRad;
      pitchRate = (rr.alpha || 0) * degToRad;
    } else {
      // Portrait fallback
      yawRate = -(rr.alpha || 0) * degToRad;
      pitchRate = -(rr.beta || 0) * degToRad;
    }

    // Deadzone filter to eliminate hand tremor
    if (Math.abs(yawRate) > 0.015) {
      STATE.targetYaw = Rules.normalizeAngle(STATE.targetYaw + yawRate * dt * 1.15);
    }
    if (Math.abs(pitchRate) > 0.015) {
      STATE.targetPitch = Math.max(-0.55, Math.min(0.55, STATE.targetPitch + pitchRate * dt * 1.0));
    }
  }

  async function toggleGyro(forceOn) {
    const want = typeof forceOn === 'boolean' ? forceOn : !STATE.gyroActive;
    if (!want) {
      STATE.gyroActive = false;
      window.removeEventListener('devicemotion', onDeviceMotion);
      return;
    }
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      try {
        const res = await DeviceMotionEvent.requestPermission();
        if (res !== 'granted') return;
      } catch (e) { return; }
    }
    STATE.lastMotionTime = 0;
    STATE.gyroActive = true;
    window.addEventListener('devicemotion', onDeviceMotion);
  }

  /* =========================================================
     LOBBY VIEWS & UI SYNC
  ========================================================= */
  function switchMenuView(name) {
    SFX.click();
    STATE.screen = name;
    ['home', 'modes', 'armory', 'standings', 'store', 'policies'].forEach(v => {
      const el = document.getElementById(`view-${v}`);
      if (el) {
        el.classList.toggle('hidden', v !== name);
        el.classList.toggle('flex', v === name);
      }
    });
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-nav') === name);
    });
    if (name === 'armory') renderArmory();
    if (name === 'standings') renderStandings();
    if (name === 'store') renderStore();
    if (name === 'policies') Policies.renderSafetyList(document.getElementById('policies-page-list'));
    updateLobbyHeader();
  }

  function updateLobbyHeader() {
    const profile = Guns.getProfile();
    const w = Guns.getWeapon();
    const r = Rules.getRank(profile.xp);

    document.getElementById('nav-coins').textContent = profile.coins;
    document.getElementById('nav-rank-text').textContent = `Rank ${r.level} • ${r.title}`;
    document.getElementById('home-weapon-title').textContent = w.name;
    document.getElementById('home-weapon-rarity').textContent = w.rarity;
    document.getElementById('home-weapon-skin').textContent = profile.skin;
    document.getElementById('home-weapon-lvl').textContent = `LVL ${profile.levels[w.id] || 1}`;
    document.getElementById('home-best-wave').textContent = profile.bestWave;
    document.getElementById('shaka-tier-lbl').textContent = `TIER ${r.tier}`;
    document.getElementById('home-crate-badge').textContent = profile.crates;
    document.getElementById('home-crate-badge').style.display = profile.crates > 0 ? 'flex' : 'none';
    document.getElementById('store-free-pill').style.display = profile.dailyClaimed ? 'none' : 'inline-block';

    const heroGun = document.getElementById('home-hero-gun');
    if (heroGun) {
      heroGun.style.filter = `${Guns.getCombinedFilter(w)} drop-shadow(0 22px 32px rgba(0,0,0,0.68))`;
    }
  }

  function renderArmory() {
    const profile = Guns.getProfile();
    const list = document.getElementById('armory-weapon-list');
    if (!list) return;
    list.innerHTML = '';
    Guns.WEAPONS.forEach(w => {
      const owned = profile.owned.includes(w.id);
      const eq = profile.equipped === w.id;
      const lvl = profile.levels[w.id] || 1;
      const upgCost = lvl * 120;
      const card = document.createElement('div');
      card.className = `rounded-xl p-3 border transition flex flex-col justify-between ${eq ? 'bg-sky-500/20 border-sky-400' : 'bg-slate-950/75 border-white/15'}`;
      card.innerHTML = `
        <div>
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold tracking-wider text-sky-300">${w.rarity}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">${owned ? 'LVL ' + lvl : 'LOCKED'}</span>
          </div>
          <div class="font-title text-xl font-black text-white mt-0.5">${w.name}</div>
          <div class="text-[11px] text-slate-300 mb-2">${w.desc}</div>
          <div class="text-[11px] text-slate-300 flex justify-between border-t border-white/10 pt-1.5">
            <span>DMG <strong class="text-white">${Guns.getWeaponDamage(w)}${w.pellets > 1 ? 'x' + w.pellets : ''}</strong></span>
            <span>MAG <strong class="text-white">${w.mag}</strong></span>
          </div>
        </div>
        <div class="mt-2.5 flex gap-1.5">
          ${!owned
            ? `<button data-buy="${w.id}" class="flex-1 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-title text-sm font-black">UNLOCK L ${w.price}</button>`
            : `
              <button data-equip="${w.id}" class="flex-1 py-1.5 rounded font-title text-sm font-black ${eq ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50' : 'bg-[#27a85c] hover:bg-[#2ec26b] text-white'}">${eq ? 'EQUIPPED' : 'EQUIP'}</button>
              <button data-upg="${w.id}" class="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-title text-xs font-bold">${lvl >= 5 ? 'MAX' : 'UPG ' + upgCost}</button>
            `}
        </div>
      `;
      list.appendChild(card);
    });


  }

  function renderStandings() {
    const profile = Guns.getProfile();
    const list = document.getElementById('standings-list');
    if (!list) return;
    const rows = [
      { name: 'SHAKA_PRO', wave: 12, score: 14200 },
      { name: 'VIPER_KING', wave: 9, score: 9850 },
      { name: 'CYBER_FOX', wave: 6, score: 5400 },
      { name: 'YOU (SOLO)', wave: profile.bestWave, score: profile.bestScore, isMe: true },
      { name: 'AR_ROOKIE', wave: 2, score: 1100 }
    ].sort((a, b) => b.score - a.score);

    list.innerHTML = rows.map((r, i) => `
      <div class="flex items-center justify-between px-4 py-2.5 rounded-xl border ${r.isMe ? 'bg-sky-500/20 border-sky-400' : 'bg-slate-950/70 border-white/10'}">
        <div class="flex items-center gap-3">
          <span class="font-title text-xl font-black w-6 ${i === 0 ? 'text-amber-400' : 'text-slate-400'}">#${i + 1}</span>
          <span class="font-bold text-sm ${r.isMe ? 'text-sky-200' : 'text-white'}">${r.name}</span>
        </div>
        <div class="flex items-center gap-5 text-xs">
          <span class="text-slate-300">Wave <strong class="text-amber-300">${r.wave}</strong></span>
          <span class="font-title text-base font-black text-white">${r.score.toLocaleString()}</span>
        </div>
      </div>
    `).join('');
  }

  function renderStore() {
    const profile = Guns.getProfile();
    const claimBtn = document.getElementById('btn-claim-daily');
    if (claimBtn) {
      claimBtn.textContent = profile.dailyClaimed ? 'CLAIMED TODAY' : 'CLAIM FREE';
      claimBtn.disabled = profile.dailyClaimed;
      claimBtn.classList.toggle('opacity-50', profile.dailyClaimed);
    }
    document.querySelectorAll('.btn-buy-skin').forEach(btn => {
      const sk = btn.getAttribute('data-skin');
      const price = btn.getAttribute('data-skin-price');
      const owned = profile.ownedSkins.includes(sk);
      const eq = profile.skin === sk;
      btn.textContent = eq ? 'EQUIPPED' : owned ? 'EQUIP SKIN' : `UNLOCK L ${price}`;
    });
  }

  /* =========================================================
     SOLO MODE MATCH FLOW
  ========================================================= */
  function updateHUD() {
    document.getElementById('hud-hp-num').textContent = Math.ceil(STATE.hp);
    document.getElementById('hud-hp-bar').style.height = `${Math.max(0, (STATE.hp / STATE.maxHp) * 100)}%`;
    document.getElementById('hud-wave').textContent = STATE.wave;
    document.getElementById('hud-enemies').textContent = STATE.drones.length;
    document.getElementById('hud-score').textContent = STATE.score;
    const sw = document.getElementById('hud-streak-wrap');
    const st = document.getElementById('hud-streak');
    if (sw && st) {
      const mult = STATE.comboStreak >= 6 ? 'x1.35' : (STATE.comboStreak >= 3 ? 'x1.15' : '');
      sw.classList.toggle('hidden', !mult);
      if (mult) st.textContent = mult;
    }

    const boss = STATE.drones.find(d => d.isBoss);
    const bossWrap = document.getElementById('boss-hp-wrap');
    if (boss) {
      bossWrap.classList.remove('hidden');
      const pct = Math.max(0, Math.round((boss.hp / boss.maxHp) * 100));
      document.getElementById('boss-name-label').textContent = boss.name;
      document.getElementById('boss-hp-pct').textContent = `${pct}%`;
      document.getElementById('boss-hp-bar').style.width = `${pct}%`;
    } else {
      bossWrap.classList.add('hidden');
    }
  }

  function startReload() {
    if (STATE.reloading || STATE.ammo === STATE.maxAmmo || STATE.screen !== 'playing') return;
    const w = Guns.getWeapon();
    STATE.reloading = true;
    STATE.reloadTimer = w.reloadMs / 1000;
    SFX.reload(w.id, w.reloadMs);
    Firing.triggerGunReloadAnim(w.reloadMs);
    Firing.renderMagSegments(STATE.ammo, STATE.maxAmmo, true);
  }

  function onDroneDestroyed(d) {
    const idx = STATE.drones.indexOf(d);
    if (idx === -1) return;
    STATE.drones.splice(idx, 1);

    SFX.explode(d.isBoss);
    VFX.spawnSparks(d.screenX, d.screenY, d.isBoss ? '#f43f5e' : '#fbbf24', d.isBoss ? 30 : 16);
    VFX.addShake(d.isBoss ? 14 : 6);

    const profile = Guns.getProfile();
    STATE.kills += 1;
    STATE.score += d.score;
    STATE.sessionCoins += d.coins;
    profile.coins += d.coins;
    profile.xp += Math.round(d.score * 0.25);
    if (STATE.wave > profile.bestWave) profile.bestWave = STATE.wave;
    if (STATE.score > profile.bestScore) profile.bestScore = STATE.score;

    if (d.isBoss) {
      STATE.sessionCrates += 1;
      profile.crates += 1;
      Dialogues.say('bossDown');
      showToast(`BOSS DOWN! +1 SUPPLY CRATE & +${d.coins} L`);
    }
    Guns.saveProfile();
    VFX.spawnDamageText(d.screenX, d.screenY - 26, `+${d.coins} L`, '#38bdf8');

    if (STATE.drones.length === 0) {
      STATE.waveDelay = 1.8;
      STATE.hp = Math.min(STATE.maxHp, STATE.hp + 60);
    }
    updateHUD();
  }

  function damagePlayer(amt) {
    if (STATE.screen !== 'playing') return;
    SFX.damage();
    VFX.addShake(5);
    VFX.triggerDamageVignette();
    STATE.hp = Math.max(0, STATE.hp - amt);
    updateHUD();
    if (STATE.hp <= 0) endMatch();
  }

  function spawnWave(waveNum) {
    STATE.drones = Rules.spawnWaveDrones(waveNum, STATE.camYaw);
    const isBoss = waveNum % 3 === 0;
    if (isBoss) {
      Dialogues.showBanner('BOSS DETECTED', `Wave ${waveNum} — Pan camera 360° to locate Valkyrie Titan!`, false);
      Dialogues.say('bossIncoming');
    } else {
      Dialogues.showBanner(`WAVE ${waveNum}`, `${STATE.drones.length} Drones Patrolling — Move Camera to Aim!`, false);
      Dialogues.say(waveNum === 1 ? 'groundPlane' : 'waveStart');
    }
    updateHUD();
  }

  async function launchSoloMode() {
    // Request immersive WebXR immediately from the player's tap so Android can grant camera/ARCore access.
    const xrStart = window.LWAR_XR ? window.LWAR_XR.start() : Promise.resolve(false);
    SFX.init();
    VFX.clearAll();
    AICover.reset();
    const profile = Guns.getProfile();
    const w = Guns.getWeapon();

    STATE.screen = 'playing';
    STATE.hp = STATE.maxHp;
    STATE.ammo = w.mag;
    STATE.maxAmmo = w.mag;
    STATE.reloading = false;
    STATE.reloadTimer = 0;
    STATE.isFiring = false;
    STATE.isADS = false;
    STATE.wave = 1;
    STATE.score = 0;
    STATE.kills = 0;
    STATE.comboStreak = 0;
    STATE.shotsFired = 0;
    STATE.shotsHit = 0;
    STATE.sessionCoins = 0;
    STATE.sessionCrates = 0;
    STATE.waveDelay = 0;
    STATE.camYaw = 0;
    STATE.camPitch = 0;
    STATE.targetYaw = 0;
    STATE.targetPitch = 0;
    STATE.enemyBolts = [];

    const fpImg = document.getElementById('fp-gun-img');
    if (fpImg) {
      fpImg.style.filter = `${Guns.getCombinedFilter(w)} drop-shadow(0 12px 24px rgba(0,0,0,0.75))`;
    }

    document.getElementById('lobby-bg-wrap').classList.add('hidden');
    document.getElementById('pause-modal').classList.add('hidden');
    document.getElementById('pause-modal').classList.remove('flex');
    document.getElementById('hud-layer').classList.remove('hidden');
    document.getElementById('fp-gun-wrap').classList.remove('hidden', 'gun-ads');
    document.getElementById('reticle-wrap').classList.remove('ret-ads');
    document.getElementById('btn-aim').classList.remove('aim-active');

    // Always enable hardware motion sensor immediately when entering Solo AR!
    toggleGyro(true);

    const xrReady = await xrStart;
    if (xrReady) {
      disableARCamera();
      showToast('ARCore world tracking active');
    } else if (profile.preferAR) {
      // Explicit camera permission fallback for browsers without immersive WebXR.
      await enableARCamera();
    } else {
      await enableARCamera();
    }

    Firing.renderMagSegments(STATE.ammo, STATE.maxAmmo, false);
    spawnWave(1);
    updateHUD();
  }

  function pauseMatch() {
    if (STATE.screen !== 'playing') return;
    STATE.screen = 'paused';
    STATE.isFiring = false;
    document.getElementById('pause-title').textContent = 'PAUSED';
    document.getElementById('btn-resume').classList.remove('hidden');
    fillSummary();
    const m = document.getElementById('pause-modal');
    m.classList.remove('hidden'); m.classList.add('flex');
  }

  function endMatch() {
    STATE.screen = 'gameover';
    STATE.isFiring = false;
    document.getElementById('pause-title').textContent = 'MISSION COMPLETE';
    document.getElementById('btn-resume').classList.add('hidden');
    fillSummary();
    const m = document.getElementById('pause-modal');
    m.classList.remove('hidden'); m.classList.add('flex');
  }

  function fillSummary() {
    document.getElementById('ov-wave').textContent = STATE.wave;
    document.getElementById('ov-score').textContent = STATE.score;
    document.getElementById('ov-kills').textContent = STATE.kills;
    document.getElementById('ov-coins').textContent = `+${STATE.sessionCoins}`;
    const cm = document.getElementById('ov-crate-msg');
    if (STATE.sessionCrates > 0) {
      cm.textContent = `+${STATE.sessionCrates} Boss Crate(s) saved to Lobby!`;
      cm.classList.remove('hidden');
    } else cm.classList.add('hidden');
  }

  function exitToLobby() {
    STATE.drones = [];
    STATE.enemyBolts = [];
    VFX.clearAll();
    if (window.LWAR_XR && window.LWAR_XR.active) window.LWAR_XR.stop(true);
    disableARCamera();
    toggleGyro(false);
    document.getElementById('hud-layer').classList.add('hidden');
    document.getElementById('fp-gun-wrap').classList.add('hidden');
    document.getElementById('pause-modal').classList.add('hidden');
    document.getElementById('pause-modal').classList.remove('flex');
    document.getElementById('lobby-bg-wrap').classList.remove('hidden');
    switchMenuView('home');
  }

  /* =========================================================
     60FPS LAG-FREE RENDERER WITH OPTICAL FLOW & COVER OCCLUSION
  ========================================================= */
  function drawHolodeckBackground(W, H) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#040917');
    grad.addColorStop(0.5, '#0b1b3d');
    grad.addColorStop(1, '#050c1e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const horizonY = H * 0.5 - STATE.camPitch * H * 0.65;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, horizonY); ctx.lineTo(W, horizonY); ctx.stroke();

    const fovX = 1.15;
    for (let i = -8; i <= 8; i++) {
      const worldAng = i * (Math.PI / 8);
      const rel = Rules.normalizeAngle(worldAng - STATE.camYaw);
      if (Math.abs(rel) < 1.35) {
        const hx = W * 0.5 + (rel / (fovX * 0.5)) * (W * 0.5);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.1)';
        ctx.beginPath();
        ctx.moveTo(hx, horizonY);
        ctx.lineTo(W * 0.5 + (hx - W * 0.5) * 3.8, H + 40);
        ctx.stroke();
      }
    }
    for (let r = 1; r <= 7; r++) {
      const y = horizonY + Math.pow(r / 7, 1.9) * (H - horizonY + 20);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
  }

  function drawRadar() {
    if (!radarCtx) return;
    const w = radarCanvas.width, h = radarCanvas.height, cx = w / 2, cy = h / 2, r = cx - 4;
    radarCtx.clearRect(0, 0, w, h);
    radarCtx.strokeStyle = 'rgba(255,255,255,0.22)';
    radarCtx.beginPath(); radarCtx.arc(cx, cy, r * 0.5, 0, Math.PI * 2); radarCtx.stroke();

    radarCtx.fillStyle = 'rgba(56,189,248,0.22)';
    radarCtx.beginPath();
    radarCtx.moveTo(cx, cy);
    radarCtx.arc(cx, cy, r, -Math.PI / 2 - 0.48, -Math.PI / 2 + 0.48);
    radarCtx.closePath();
    radarCtx.fill();

    radarCtx.fillStyle = '#ffffff';
    radarCtx.beginPath(); radarCtx.arc(cx, cy, 2.5, 0, Math.PI * 2); radarCtx.fill();

    for (let i = 0; i < STATE.drones.length; i++) {
      const d = STATE.drones[i];
      const rel = Rules.normalizeAngle(d.worldYaw - STATE.camYaw);
      const radDist = Math.min(r - 4, (d.dist / 16) * (r - 4));
      const bx = cx + Math.sin(rel) * radDist;
      const by = cy - Math.cos(rel) * radDist;
      radarCtx.fillStyle = d.aiState === 'HIDING' ? '#fbbf24' : d.radarColor;
      radarCtx.beginPath();
      radarCtx.arc(bx, by, d.isBoss ? 4.2 : 2.8, 0, Math.PI * 2);
      radarCtx.fill();
    }
  }

  function drawCompass() {
    if (!compassCtx || !compassCanvas) return;
    const w = compassCanvas.width, h = compassCanvas.height;
    compassCtx.clearRect(0, 0, w, h);

    // Center tick
    compassCtx.fillStyle = 'rgba(255,255,255,0.85)';
    compassCtx.fillRect(w * 0.5 - 1, 0, 2, 5);

    // Cardinal ticks
    const dirs = [
      { ang: 0, lbl: 'N' }, { ang: Math.PI * 0.5, lbl: 'E' },
      { ang: Math.PI, lbl: 'S' }, { ang: -Math.PI * 0.5, lbl: 'W' }
    ];
    compassCtx.font = '700 9px Orbitron, sans-serif';
    compassCtx.textAlign = 'center';
    for (let i = 0; i < dirs.length; i++) {
      const rel = Rules.normalizeAngle(dirs[i].ang - STATE.camYaw);
      if (Math.abs(rel) < 1.35) {
        const x = w * 0.5 + (rel / 1.35) * (w * 0.46);
        compassCtx.fillStyle = 'rgba(226,232,240,0.6)';
        compassCtx.fillText(dirs[i].lbl, x, 14);
      }
    }

    // Drone bearing blips on compass
    for (let i = 0; i < STATE.drones.length; i++) {
      const d = STATE.drones[i];
      const rel = Rules.normalizeAngle(d.worldYaw - STATE.camYaw);
      const clamped = Math.max(-1.32, Math.min(1.32, rel));
      const x = w * 0.5 + (clamped / 1.35) * (w * 0.46);
      compassCtx.fillStyle = d.aiState === 'HIDING' ? '#fbbf24' : (d.isBoss ? '#f43f5e' : '#38bdf8');
      compassCtx.beginPath();
      compassCtx.arc(x, 8, d.isBoss ? 3.5 : 2.5, 0, Math.PI * 2);
      compassCtx.fill();
    }
  }

  let lastTime = performance.now();
  let animId = null;

  function loop(now) {
    animId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (STATE.screen !== 'playing' || !ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // 1. Live Camera Optical Flow + Real-World Obstacle/Furniture Scanner
    if (STATE.arActive && arVideo.readyState >= 2) {
      const flow = AICover.scanLiveCamera(arVideo, now);
      // If hardware gyro isn't firing (e.g. phone without gyro or desktop webcam),
      // Optical Flow automatically pans the 360° world as you physically move the camera!
      if (now - STATE.lastGyroEvent > 250) {
        STATE.targetYaw = Rules.normalizeAngle(STATE.targetYaw + flow.dYaw);
        STATE.targetPitch = Math.max(-0.36, Math.min(0.36, STATE.targetPitch + flow.dPitch));
        // Gentle horizon drift stabilization so drones never float permanently off-screen
        STATE.targetPitch *= (1 - dt * 0.35);
      }
    }

    // 2. Keyboard Aim (WASD / Arrows)
    const turnSpd = 2.2;
    if (STATE.keys['ArrowLeft'] || STATE.keys['KeyA']) STATE.targetYaw = Rules.normalizeAngle(STATE.targetYaw - turnSpd * dt);
    if (STATE.keys['ArrowRight'] || STATE.keys['KeyD']) STATE.targetYaw = Rules.normalizeAngle(STATE.targetYaw + turnSpd * dt);
    if (STATE.keys['ArrowUp'] || STATE.keys['KeyW']) STATE.targetPitch = Math.max(-0.55, STATE.targetPitch - turnSpd * 0.65 * dt);
    if (STATE.keys['ArrowDown'] || STATE.keys['KeyS']) STATE.targetPitch = Math.min(0.55, STATE.targetPitch + turnSpd * 0.65 * dt);

    const yawDiff = Rules.normalizeAngle(STATE.targetYaw - STATE.camYaw);
    STATE.camYaw = Rules.normalizeAngle(STATE.camYaw + yawDiff * Math.min(1, dt * 16));
    STATE.camPitch += (STATE.targetPitch - STATE.camPitch) * Math.min(1, dt * 16);

    // 3. Reload & Firing
    if (STATE.reloading) {
      STATE.reloadTimer -= dt;
      if (STATE.reloadTimer <= 0) {
        STATE.reloading = false;
        STATE.ammo = STATE.maxAmmo;
        Firing.renderMagSegments(STATE.ammo, STATE.maxAmmo, false);
      }
    }

    if (STATE.isFiring) {
      Firing.fireShot(STATE, W, H, {
        onStartReload: startReload,
        onDroneDestroyed,
        onHudUpdate: updateHUD
      });
    }



    if (STATE.waveDelay > 0) {
      STATE.waveDelay -= dt;
      if (STATE.waveDelay <= 0 && STATE.drones.length === 0) {
        STATE.wave += 1;
        spawnWave(STATE.wave);
      }
    }

    if (STATE.arActive && now - STATE.lastLumaCheck > 750) {
      STATE.lastLumaCheck = now;
      checkTooDark();
    }

    Dialogues.update(dt);

    // 4. Update Fixed-Speed Realistic Cover-Hiding Drone AI (Zero Powers, Real Object Hiding)
    const fovX = STATE.isADS ? 0.82 : 1.18;
    const fovY = fovX * (H / W);

    for (let i = 0; i < STATE.drones.length; i++) {
      const d = STATE.drones[i];
      if (d.hitFlash > 0) d.hitFlash = Math.max(0, d.hitFlash - dt);
      const isAimedAt = d.visible && Math.hypot(d.screenX - W * 0.5, d.screenY - H * 0.5) < d.screenRadius * 1.25;

      AICover.updateDroneAI(d, dt, STATE.camYaw, STATE.camPitch, fovX, isAimedAt, STATE.reloading, STATE.drones, shooter => {
        const rel = Math.abs(Rules.normalizeAngle(shooter.worldYaw - STATE.camYaw));
        if (rel < 1.35) {
          STATE.enemyBolts.push({
            worldYaw: shooter.worldYaw,
            worldPitch: shooter.worldPitch,
            dist: shooter.dist,
            dmg: shooter.dmg,
            color: shooter.isBoss ? '#f43f5e' : '#fb923c'
          });
        }
      });
    }

    // 5. Render Crystal-Clear World-Anchored Drones (Near vs Far Depth, Zero Screen Blur!)
    ctx.clearRect(0, 0, W, H);
    if (!STATE.arActive) {
      drawHolodeckBackground(W, H);
      AICover.drawHolodeckCovers(ctx, W, H, STATE.camYaw, STATE.camPitch, fovX, fovY);
    }

    const shake = VFX.getShakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    let anyLocked = false;
    STATE.drones.sort((a, b) => b.dist - a.dist);

    for (let i = 0; i < STATE.drones.length; i++) {
      const d = STATE.drones[i];
      const relYaw = Rules.normalizeAngle(d.worldYaw - STATE.camYaw);
      const relPitch = d.worldPitch - STATE.camPitch;
      const inView = Math.abs(relYaw) < fovX * 0.68 && Math.abs(relPitch) < fovY * 0.72;

      if (inView) {
        const sx = W * 0.5 + (relYaw / (fovX * 0.5)) * (W * 0.5);
        const sy = H * 0.5 + (relPitch / (fovY * 0.5)) * (H * 0.5) + Math.sin(now * 0.004 + i) * 4;
        // True Near (3.8m -> large) vs Far (13m -> small) perspective scale
        const size = (d.baseSize * (STATE.isADS ? 1.28 : 1.0)) * (6.2 / Math.max(2.4, d.dist));
        d.screenX = sx;
        d.screenY = sy;
        d.screenRadius = size * 0.45;
        d.visible = true;

        const isLocked = !AICover.isDroneProtectedByCover(d) && Math.hypot(sx - W * 0.5, sy - H * 0.5) < d.screenRadius * 0.95;
        if (isLocked) anyLocked = true;

        const img = SPRITES[d.imgKey] || SPRITES.scout;
        AICover.drawDroneWithCoverClip(ctx, img, d, sx, sy, size, isLocked);

        // Floating HP bar
        if (!d.isBoss && d.hp < d.maxHp && !AICover.isDroneProtectedByCover(d)) {
          const bw = Math.max(46, size * 0.55);
          ctx.fillStyle = 'rgba(0,0,0,0.7)';
          ctx.fillRect(sx - bw * 0.5, sy - size * 0.54, bw, 5);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(sx - bw * 0.5, sy - size * 0.54, bw * Math.max(0, d.hp / d.maxHp), 5);
        }
      } else {
        d.visible = false;
        const ang = Math.atan2(relPitch, relYaw);
        const ex = Math.max(42, Math.min(W - 42, W * 0.5 + Math.cos(ang) * W * 0.44));
        const ey = Math.max(54, Math.min(H - 54, H * 0.5 + Math.sin(ang) * H * 0.41));
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(ang);
        ctx.fillStyle = d.isBoss ? '#f43f5e' : '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(13, 0); ctx.lineTo(-7, -7); ctx.lineTo(-3, 0); ctx.lineTo(-7, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    document.getElementById('reticle-wrap').classList.toggle('ret-locked', anyLocked);

    // Incoming Enemy Bolts
    for (let i = STATE.enemyBolts.length - 1; i >= 0; i--) {
      const b = STATE.enemyBolts[i];
      b.dist -= dt * 8.5;
      if (b.dist <= 1.2) {
        damagePlayer(b.dmg);
        STATE.enemyBolts.splice(i, 1);
        continue;
      }
      const relYaw = Rules.normalizeAngle(b.worldYaw - STATE.camYaw);
      const relPitch = b.worldPitch - STATE.camPitch;
      if (Math.abs(relYaw) < fovX * 0.7) {
        const bx = W * 0.5 + (relYaw / (fovX * 0.5)) * (W * 0.5);
        const by = H * 0.5 + (relPitch / (fovY * 0.5)) * (H * 0.5);
        const rad = Math.max(4, 34 / b.dist);
        ctx.fillStyle = b.color;
        ctx.beginPath(); ctx.arc(bx, by, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(bx, by, rad * 0.45, 0, Math.PI * 2); ctx.fill();
      }
    }

    VFX.updateAndDraw(ctx, dt);
    ctx.restore();

    drawRadar();
    drawCompass();
  }

  /* =========================================================
     EVENT WIRING
  ========================================================= */
  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => switchMenuView(btn.getAttribute('data-nav')));
    });

    document.getElementById('btn-home-play').addEventListener('click', () => {
      SFX.click();
      Policies.renderSafetyList(document.getElementById('safety-modal-list'));
      const m = document.getElementById('safety-modal');
      m.classList.remove('hidden'); m.classList.add('flex');
    });
    document.getElementById('btn-safety-back').addEventListener('click', () => {
      SFX.click();
      const m = document.getElementById('safety-modal');
      m.classList.add('hidden'); m.classList.remove('flex');
    });
    document.getElementById('btn-safety-agree').addEventListener('click', () => {
      SFX.click();
      Policies.markAgreed();
      const m = document.getElementById('safety-modal');
      m.classList.add('hidden'); m.classList.remove('flex');
      switchMenuView('modes');
    });

    document.getElementById('btn-modes-back').addEventListener('click', () => switchMenuView('home'));
    document.getElementById('btn-mode-solo').addEventListener('click', () => {
      if (!document.fullscreenElement && 'ontouchstart' in window) toggleFullscreen();
      launchSoloMode();
    });
    document.getElementById('btn-mode-ffa').addEventListener('click', () => showToast('FREE FOR ALL unlocks in Phase 2 — Solo Mode is ready!'));
    document.getElementById('btn-mode-teams').addEventListener('click', () => showToast('TEAMS 3v3 unlocks in Phase 2 — Solo Mode is ready!'));

    document.getElementById('btn-fullscreen-top').addEventListener('click', toggleFullscreen);
    document.getElementById('btn-set-fs').addEventListener('click', toggleFullscreen);
    document.getElementById('btn-lbucks-plus').addEventListener('click', () => switchMenuView('store'));
    document.getElementById('nav-rank-badge').addEventListener('click', () => switchMenuView('standings'));

    const sModal = document.getElementById('settings-modal');
    document.getElementById('btn-open-settings').addEventListener('click', () => {
      SFX.click(); sModal.classList.remove('hidden'); sModal.classList.add('flex');
    });
    document.getElementById('btn-close-settings').addEventListener('click', () => {
      sModal.classList.add('hidden'); sModal.classList.remove('flex');
    });
    document.getElementById('btn-set-sound').addEventListener('click', e => {
      const m = SFX.toggleMute();
      e.target.textContent = m ? 'OFF' : 'ON';
      e.target.className = m ? 'px-3 py-1 rounded bg-rose-500 text-white font-bold text-xs' : 'px-3 py-1 rounded bg-emerald-500 text-slate-950 font-bold text-xs';
    });
    document.getElementById('btn-set-ar').addEventListener('click', e => {
      const p = Guns.getProfile();
      p.preferAR = !p.preferAR; Guns.saveProfile();
      e.target.textContent = p.preferAR ? 'ON' : '3D ONLY';
    });
    document.getElementById('btn-set-gyro').addEventListener('click', e => {
      toggleGyro(); e.target.textContent = STATE.gyroActive ? 'ON' : 'OFF';
    });

    const shModal = document.getElementById('shaka-modal');
    document.getElementById('btn-shaka-pass').addEventListener('click', () => {
      SFX.click();
      const p = Guns.getProfile();
      const r = Rules.getRank(p.xp);
      document.getElementById('shaka-modal-xp').textContent = `Tier ${r.tier} • ${p.xp} XP Earned`;
      const tiers = [{ t: 1, rew: 'VIPER' }, { t: 2, rew: '+100 L' }, { t: 3, rew: 'CRATE' }, { t: 4, rew: '+250 L' }, { t: 5, rew: 'FOX SKIN' }];
      document.getElementById('shaka-tiers-list').innerHTML = tiers.map(x => `
        <div class="p-2 rounded-lg border ${r.tier >= x.t ? 'bg-purple-500/25 border-purple-400 text-white' : 'bg-slate-900/80 border-white/10 text-slate-400'}">
          <div class="font-title text-sm font-black">T${x.t}</div>
          <div class="text-[10px] mt-0.5">${x.rew}</div>
        </div>
      `).join('');
      shModal.classList.remove('hidden'); shModal.classList.add('flex');
    });
    document.getElementById('btn-close-shaka').addEventListener('click', () => {
      shModal.classList.add('hidden'); shModal.classList.remove('flex');
    });

    const cModal = document.getElementById('crates-modal');
    document.getElementById('btn-open-crates-home').addEventListener('click', () => {
      SFX.click();
      document.getElementById('modal-crate-count').textContent = Guns.getProfile().crates;
      document.getElementById('crate-reward-result').textContent = '';
      cModal.classList.remove('hidden'); cModal.classList.add('flex');
    });
    document.getElementById('btn-close-crates').addEventListener('click', () => {
      cModal.classList.add('hidden'); cModal.classList.remove('flex');
      updateLobbyHeader();
    });
    document.getElementById('btn-open-one-crate').addEventListener('click', () => {
      const p = Guns.getProfile();
      if (p.crates <= 0) { showToast('Defeat a Boss in Solo Mode for more crates!'); return; }
      p.crates -= 1;
      const coins = 90 + Math.floor(Math.random() * 140);
      p.coins += coins;
      Guns.saveProfile();
      SFX.fanfare();
      document.getElementById('modal-crate-count').textContent = p.crates;
      document.getElementById('crate-reward-result').textContent = `CRATE OPENED! +${coins} L-BUCKS`;
      updateLobbyHeader();
    });

    document.getElementById('view-armory').addEventListener('click', e => {
      const p = Guns.getProfile();
      const buy = e.target.getAttribute('data-buy');
      const eq = e.target.getAttribute('data-equip');
      const upg = e.target.getAttribute('data-upg');
      if (buy) {
        const w = Guns.getWeapon(buy);
        if (p.coins >= w.price) {
          p.coins -= w.price; p.owned.push(w.id); p.equipped = w.id;
          Guns.saveProfile(); SFX.fanfare(); showToast(`${w.name} unlocked!`); renderArmory(); updateLobbyHeader();
        } else showToast(`Need ${w.price - p.coins} more L-Bucks`);
      } else if (eq) {
        p.equipped = eq; Guns.saveProfile(); SFX.click(); showToast(`${Guns.getWeapon(eq).name} equipped`); renderArmory(); updateLobbyHeader();
      } else if (upg) {
        const lvl = p.levels[upg] || 1;
        if (lvl >= 5) { showToast('Already MAX Level!'); return; }
        const cost = lvl * 120;
        if (p.coins >= cost) {
          p.coins -= cost; p.levels[upg] = lvl + 1;
          Guns.saveProfile(); SFX.fanfare(); showToast(`Upgraded to LVL ${lvl + 1}!`); renderArmory(); updateLobbyHeader();
        } else showToast(`Need ${cost - p.coins} more L-Bucks`);
      }
    });

    document.getElementById('btn-claim-daily').addEventListener('click', () => {
      const p = Guns.getProfile();
      if (p.dailyClaimed) return;
      p.dailyClaimed = true; p.crates += 1; p.coins += 100;
      Guns.saveProfile(); SFX.fanfare(); showToast('Daily Free Crate + 100 L-Bucks claimed!');
      renderStore(); updateLobbyHeader();
    });
    document.querySelectorAll('.btn-buy-skin').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = Guns.getProfile();
        const sk = btn.getAttribute('data-skin');
        const price = Number(btn.getAttribute('data-skin-price'));
        if (p.ownedSkins.includes(sk)) {
          p.skin = sk; Guns.saveProfile(); SFX.click(); showToast(`${sk} skin equipped!`); renderStore(); updateLobbyHeader();
        } else if (p.coins >= price) {
          p.coins -= price; p.ownedSkins.push(sk); p.skin = sk;
          Guns.saveProfile(); SFX.fanfare(); showToast(`${sk} unlocked & equipped!`); renderStore(); updateLobbyHeader();
        } else showToast(`Need ${price - p.coins} more L-Bucks`);
      });
    });

    // In-Game HUD Buttons
    const fireBtn = document.getElementById('btn-fire');
    fireBtn.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); SFX.init();
      STATE.isFiring = true; fireBtn.classList.add('active');
      Firing.fireShot(STATE, canvas.width, canvas.height, { onStartReload: startReload, onDroneDestroyed, onHudUpdate: updateHUD });
    });
    const stopFire = () => { STATE.isFiring = false; fireBtn.classList.remove('active'); };
    fireBtn.addEventListener('pointerup', stopFire);
    fireBtn.addEventListener('pointerleave', stopFire);
    fireBtn.addEventListener('pointercancel', stopFire);

    const aimBtn = document.getElementById('btn-aim');
    aimBtn.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      STATE.isADS = !STATE.isADS;
      document.getElementById('reticle-wrap').classList.toggle('ret-ads', STATE.isADS);
      document.getElementById('fp-gun-wrap').classList.toggle('gun-ads', STATE.isADS);
      aimBtn.classList.toggle('aim-active', STATE.isADS);
    });

    document.getElementById('btn-reload').addEventListener('click', startReload);
    document.getElementById('btn-recenter').addEventListener('click', () => {
      SFX.click();
      STATE.targetPitch = 0;
      if (STATE.drones.length > 0) {
        STATE.targetYaw = STATE.drones[0].worldYaw;
      }
    });
    document.getElementById('btn-hud-cam').addEventListener('click', () => STATE.arActive ? disableARCamera() : enableARCamera());
    document.getElementById('btn-pause').addEventListener('click', pauseMatch);
    document.getElementById('btn-resume').addEventListener('click', () => {
      STATE.screen = 'playing';
      const m = document.getElementById('pause-modal'); m.classList.add('hidden'); m.classList.remove('flex');
    });
    document.getElementById('btn-toggle-gyro-pause').addEventListener('click', () => {
      toggleGyro(); showToast(STATE.gyroActive ? 'Gyro Aim ON' : 'Gyro Aim OFF');
    });
    document.getElementById('btn-restart').addEventListener('click', launchSoloMode);
    document.getElementById('btn-quit-lobby').addEventListener('click', exitToLobby);

    // Natural Drag-to-Aim (dragging right aims crosshair right onto right-side drones!)
    let dragging = false, lx = 0, ly = 0, pid = null;
    canvas.addEventListener('pointerdown', e => {
      if (STATE.screen !== 'playing') return;
      SFX.init();
      if (e.button === 2) {
        STATE.isADS = !STATE.isADS;
        document.getElementById('reticle-wrap').classList.toggle('ret-ads', STATE.isADS);
        document.getElementById('fp-gun-wrap').classList.toggle('gun-ads', STATE.isADS);
        aimBtn.classList.toggle('aim-active', STATE.isADS);
        return;
      }
      dragging = true; pid = e.pointerId; lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointermove', e => {
      if (!dragging || e.pointerId !== pid || STATE.screen !== 'playing') return;
      const sens = STATE.isADS ? 0.003 : 0.0055;
      STATE.targetYaw = Rules.normalizeAngle(STATE.targetYaw - (e.clientX - lx) * sens);
      STATE.targetPitch = Math.max(-0.36, Math.min(0.36, STATE.targetPitch - (e.clientY - ly) * sens));
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointerup', e => { if (e.pointerId === pid) { dragging = false; pid = null; } });
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    window.addEventListener('keydown', e => {
      STATE.keys[e.code] = true;
      if (STATE.screen === 'playing') {
        if (e.code === 'Space') { e.preventDefault(); STATE.isFiring = true; }
        if (e.code === 'KeyR') startReload();
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
          STATE.isADS = true;
          document.getElementById('reticle-wrap').classList.add('ret-ads');
          document.getElementById('fp-gun-wrap').classList.add('gun-ads');
          aimBtn.classList.add('aim-active');
        }
        if (e.code === 'Escape' || e.code === 'KeyP') pauseMatch();
      }
    });
    window.addEventListener('keyup', e => {
      STATE.keys[e.code] = false;
      if (e.code === 'Space') STATE.isFiring = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        STATE.isADS = false;
        document.getElementById('reticle-wrap').classList.remove('ret-ads');
        document.getElementById('fp-gun-wrap').classList.remove('gun-ads');
        aimBtn.classList.remove('aim-active');
      }
    });
  }

  function onResize() {
    if (!canvas) return;
    const stage = document.getElementById('app-stage');
    const rect = stage ? stage.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
    canvas.width = Math.max(1, Math.round(rect.width * Math.min(devicePixelRatio || 1, 2)));
    canvas.height = Math.max(1, Math.round(rect.height * Math.min(devicePixelRatio || 1, 2)));
    canvas.style.width = '100%'; canvas.style.height = '100%';
  }
  window.addEventListener('resize', onResize);

  window.addEventListener('load', () => {
    Guns.loadProfile();
    onResize();
    bindEvents();
    updateLobbyHeader();
    if (animId) cancelAnimationFrame(animId);
    lastTime = performance.now();
    loop(lastTime);
  });


  /* ===================================================================== */
  /* REAL AR UPGRADE v2: GUN SWAP, BUTTON-ONLY ROTATION, SURFACE SCAN & SFX */
  /* ===================================================================== */
  (function initRealARUpgradesV2() {
    const stageEl = document.getElementById('app-stage');
    const swapBtn = document.getElementById('btn-swap-gun');
    const rotBtn = document.getElementById('btn-rotate-ui');
    const aimBtn = document.getElementById('btn-aim');
    const weaponPill = document.getElementById('hud-weapon-pill');
    const fpImg = document.getElementById('fp-gun-img');
    const scanBanner = document.getElementById('surface-scan-banner');
    const scanSub = document.getElementById('surface-scan-sub');

    function syncActiveWeaponHUD(playSwap) {
      const w = Guns.getWeapon();
      if (!w) return;
      if (fpImg) {
        fpImg.src = w.imgFP;
        fpImg.style.filter = Guns.getCombinedFilter(w);
      }
      if (weaponPill) weaponPill.textContent = w.name;
      STATE.maxAmmo = w.mag;
      STATE.ammo = w.mag;
      STATE.reloading = false;
      STATE.reloadTimer = 0;
      Firing.renderMagSegments(STATE.ammo, STATE.maxAmmo, false);
      if (playSwap) {
        if (SFX.weaponSwap) SFX.weaponSwap();
        if (Firing.triggerGunSwapAnim) Firing.triggerGunSwapAnim();
        showToast(`EQUIPPED: ${w.name} (${w.category || 'BLASTER'})`);
      }
    }

    if (swapBtn) {
      swapBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        Guns.cycleOwnedWeapon(1);
        syncActiveWeaponHUD(true);
      });
    }

    // Button-Only Rotation Toggle — NEVER rotates #ar-video!
    if (rotBtn && stageEl) {
      rotBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        SFX.click();
        const active = stageEl.classList.toggle('ui-buttons-rotated');
        rotBtn.textContent = active ? 'UI 90°' : 'ROT UI';
        showToast(active ? 'Buttons Rotated 90° (Camera Upright)' : 'Buttons Normal (Camera Upright)');
      });
    }

    // Add ADS servo SFX when pressing AIM
    if (aimBtn) {
      aimBtn.addEventListener('pointerdown', () => {
        if (SFX.ads) SFX.ads(!STATE.isADS);
      });
    }

    // Keyboard shortcuts: Q to cycle guns, 1-7 to pick specific gun, R to reload
    window.addEventListener('keydown', (e) => {
      if (STATE.screen !== 'playing') return;
      if (e.key === 'q' || e.key === 'Q') {
        Guns.cycleOwnedWeapon(1);
        syncActiveWeaponHUD(true);
      } else if (e.key >= '1' && e.key <= '7') {
        const idx = parseInt(e.key, 10) - 1;
        const w = Guns.WEAPONS[idx];
        if (w) {
          const prof = Guns.getProfile();
          if (!prof.owned.includes(w.id)) prof.owned.push(w.id);
          prof.equipped = w.id;
          Guns.saveProfile();
          syncActiveWeaponHUD(true);
        }
      }
    });

    // Light Wars AR Surface Scan Banner when entering playing state
    let lastScreen = STATE.screen;
    setInterval(() => {
      if (STATE.screen === 'playing' && lastScreen !== 'playing') {
        syncActiveWeaponHUD(false);
        if (SFX.waveStart) SFX.waveStart();
        if (scanBanner) {
          scanBanner.classList.remove('hidden');
          scanBanner.style.opacity = '1';
          if (scanSub) scanSub.textContent = 'Move your phone slowly from side to side';
          if (SFX.surfacePing) SFX.surfacePing();
          setTimeout(() => {
            if (scanSub) scanSub.textContent = 'Surface locked — Hostiles detected!';
            if (SFX.surfaceLocked) SFX.surfaceLocked();
          }, 1800);
          setTimeout(() => {
            scanBanner.style.opacity = '0';
            setTimeout(() => scanBanner.classList.add('hidden'), 380);
          }, 3000);
        }
      }
      lastScreen = STATE.screen;
    }, 250);
  })();

})();
