/**
 * Electron Rush AR — Transparent 16:9 Real-Camera AR Gameplay Engine
 * Renders futuristic AR combat bots, lasers, particles, and radar over the real mobile camera feed.
 */
window.ElectronGame = (function () {
  const canvas = document.getElementById("ar-game-canvas");
  const ctx = canvas.getContext("2d");
  const radarCanvas = document.getElementById("hud-radar");
  const rctx = radarCanvas.getContext("2d");

  const hudBlueScore = document.getElementById("hud-blue-score");
  const hudRedScore = document.getElementById("hud-red-score");
  const hudLeftLabel = document.getElementById("hud-left-label");
  const hudRightLabel = document.getElementById("hud-right-label");
  const hudTimer = document.getElementById("hud-timer");
  const hudHpFill = document.getElementById("hud-hp-fill");
  const hudHpText = document.getElementById("hud-hp-text");
  const hudAmmoMag = document.getElementById("hud-ammo-mag");
  const hudAmmoReserve = document.getElementById("hud-ammo-reserve");
  const hudWeaponName = document.getElementById("hud-weapon-name");
  const hudCrosshair = document.getElementById("hud-crosshair");
  const hudHitmarker = document.getElementById("hud-hitmarker");
  const damageFlash = document.getElementById("damage-flash");

  const W = 1280;
  const H = 720;

  let running = false;
  let rafId = null;
  let lastTime = 0;

  let state = {
    mode: "teams",
    weapon: null,
    blueScore: 0,
    redScore: 0,
    elims: 0,
    hp: 100,
    ammoMag: 30,
    ammoReserve: 90,
    reloading: false,
    shieldActiveUntil: 0,
    timeLeft: 120,
    spawnTimer: 0,
    aimX: W / 2,
    aimY: H / 2,
    bots: [],
    lasers: [],
    particles: [],
    floatTexts: []
  };

  function spawnBot() {
    const isRed = state.mode === "teams" ? true : Math.random() > 0.2;
    const scale = 0.65 + Math.random() * 0.5;
    state.bots.push({
      id: Math.random(),
      x: 160 + Math.random() * (W - 320),
      y: 200 + Math.random() * (H - 360),
      vx: (Math.random() - 0.5) * 140,
      vy: (Math.random() - 0.5) * 65,
      scale,
      hp: state.mode === "solo" ? 60 : 100,
      maxHp: state.mode === "solo" ? 60 : 100,
      fireCooldown: 1.5 + Math.random() * 2.2,
      color: isRed ? "#ff384c" : "#ff9d00",
      hitFlash: 0
    });
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 240;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 3 + Math.random() * 4,
        color
      });
    }
  }

  function updateHUD() {
    hudBlueScore.textContent = state.blueScore;
    hudRedScore.textContent = state.redScore;
    hudHpText.textContent = Math.max(0, Math.round(state.hp));
    hudHpFill.style.width = `${Math.max(0, state.hp)}%`;
    hudAmmoMag.textContent = state.reloading ? ".." : state.ammoMag;
    hudAmmoReserve.textContent = state.ammoReserve;

    const mins = Math.floor(Math.max(0, state.timeLeft) / 60);
    const secs = Math.floor(Math.max(0, state.timeLeft) % 60);
    hudTimer.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function fireAt(tx, ty) {
    if (!running || state.reloading) return;
    if (state.ammoMag <= 0) {
      reload();
      return;
    }

    state.ammoMag--;
    window.ElectronAudio.shoot();

    hudCrosshair.classList.add("firing");
    setTimeout(() => hudCrosshair.classList.remove("firing"), 90);

    // Add glowing cyan laser bolt from bottom-left/center blaster to target
    state.lasers.push({
      x1: W * 0.44,
      y1: H * 0.88,
      x2: tx,
      y2: ty,
      color: "#00e5ff",
      life: 0.14
    });

    // Check hit against bots
    let hitAny = false;
    const dmg = state.weapon ? state.weapon.damage : 34;

    for (let i = state.bots.length - 1; i >= 0; i--) {
      const b = state.bots[i];
      const hitW = 54 * b.scale;
      const hitH = 92 * b.scale;
      if (Math.abs(tx - b.x) <= hitW && Math.abs(ty - b.y) <= hitH) {
        hitAny = true;
        b.hp -= dmg;
        b.hitFlash = 0.14;
        spawnParticles(tx, ty, "#00e5ff", 10);
        state.floatTexts.push({ x: b.x, y: b.y - 45 * b.scale, text: `-${dmg}`, color: "#ffcc00", life: 0.65 });

        if (b.hp <= 0) {
          spawnParticles(b.x, b.y, b.color, 26);
          state.bots.splice(i, 1);
          state.elims++;
          state.blueScore += 1;
          state.floatTexts.push({ x: b.x, y: b.y - 70 * b.scale, text: "+1 ELIM", color: "#00e5ff", life: 0.9 });
        }
        break;
      }
    }

    if (hitAny) {
      window.ElectronAudio.hit();
      hudHitmarker.classList.add("show");
      setTimeout(() => hudHitmarker.classList.remove("show"), 130);
    }

    if (state.ammoMag === 0 && state.ammoReserve > 0) {
      reload();
    }
    updateHUD();
  }

  function reload() {
    if (!running || state.reloading || state.ammoReserve <= 0) return;
    const magMax = state.weapon ? state.weapon.mag : 30;
    if (state.ammoMag >= magMax) return;
    state.reloading = true;
    window.ElectronAudio.reload();
    updateHUD();
    setTimeout(() => {
      if (!running) return;
      const need = magMax - state.ammoMag;
      const take = Math.min(need, state.ammoReserve);
      state.ammoMag += take;
      state.ammoReserve -= take;
      state.reloading = false;
      updateHUD();
    }, 850);
  }

  function activateDash() {
    if (!running) return;
    state.shieldActiveUntil = performance.now() + 1800;
    state.hp = Math.min(100, state.hp + 8);
    window.ElectronAudio.click();
    state.floatTexts.push({ x: W / 2, y: H * 0.62, text: "SHIELD BOOST!", color: "#00e5ff", life: 0.8 });
    updateHUD();
  }

  function drawBot(b) {
    const s = b.scale;
    ctx.save();
    ctx.translate(b.x, b.y);

    // Holographic AR ring beneath bot
    ctx.strokeStyle = b.hitFlash > 0 ? "#ffffff" : b.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 62 * s, 36 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Futuristic Armored AR Trooper silhouette
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = b.hitFlash > 0 ? "#ffffff" : "rgba(18, 22, 34, 0.88)";
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 3;

    // Torso
    ctx.beginPath();
    ctx.moveTo(-26 * s, -28 * s);
    ctx.lineTo(26 * s, -28 * s);
    ctx.lineTo(18 * s, 24 * s);
    ctx.lineTo(-18 * s, 24 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Helmet
    ctx.beginPath();
    ctx.arc(0, -48 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing Visor
    ctx.fillStyle = b.color;
    ctx.fillRect(-12 * s, -52 * s, 24 * s, 7 * s);

    // Core Chest Reactor
    ctx.beginPath();
    ctx.arc(0, -6 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(-10 * s, 24 * s);
    ctx.lineTo(-16 * s, 58 * s);
    ctx.moveTo(10 * s, 24 * s);
    ctx.lineTo(16 * s, 58 * s);
    ctx.stroke();

    // Health bar above bot
    ctx.shadowBlur = 0;
    const bw = 64 * s;
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(-bw / 2, -80 * s, bw, 7);
    ctx.fillStyle = b.color;
    ctx.fillRect(-bw / 2, -80 * s, bw * Math.max(0, b.hp / b.maxHp), 7);

    ctx.restore();
  }

  function drawRadar() {
    const rw = radarCanvas.width;
    const rh = radarCanvas.height;
    const cx = rw / 2;
    const cy = rh / 2;

    rctx.clearRect(0, 0, rw, rh);

    // Concentric rings
    rctx.strokeStyle = "rgba(0, 229, 255, 0.28)";
    rctx.lineWidth = 1;
    [18, 34, 48].forEach((r) => {
      rctx.beginPath();
      rctx.arc(cx, cy, r, 0, Math.PI * 2);
      rctx.stroke();
    });

    // Player center dot
    rctx.fillStyle = "#00e5ff";
    rctx.beginPath();
    rctx.arc(cx, cy, 4, 0, Math.PI * 2);
    rctx.fill();

    // Enemy blips
    state.bots.forEach((b) => {
      const bx = cx + ((b.x - W / 2) / (W / 2)) * 42;
      const by = cy + ((b.y - H / 2) / (H / 2)) * 42;
      rctx.fillStyle = b.color;
      rctx.beginPath();
      rctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      rctx.fill();
    });
  }

  function loop(ts) {
    if (!running) return;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;

    // Timer countdown
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      finishMatch();
      return;
    }

    // Spawn bots over real camera
    state.spawnTimer -= dt;
    const maxBots = state.mode === "solo" ? 3 : 4;
    if (state.spawnTimer <= 0 && state.bots.length < maxBots) {
      spawnBot();
      state.spawnTimer = 1.6;
    }

    // Clear transparent overlay canvas (so live mobile video shines through 100%)
    ctx.clearRect(0, 0, W, H);

    // Update & Draw Bots
    for (const b of state.bots) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < 130 || b.x > W - 130) b.vx *= -1;
      if (b.y < 160 || b.y > H - 170) b.vy *= -1;
      if (b.hitFlash > 0) b.hitFlash -= dt;

      // Bot shoots back
      b.fireCooldown -= dt;
      if (b.fireCooldown <= 0) {
        b.fireCooldown = state.mode === "solo" ? 3.4 : 2.3 + Math.random() * 1.4;
        state.lasers.push({
          x1: b.x,
          y1: b.y - 10 * b.scale,
          x2: W * 0.5 + (Math.random() - 0.5) * 140,
          y2: H * 0.92,
          color: b.color,
          life: 0.16
        });

        if (performance.now() > state.shieldActiveUntil) {
          state.hp -= state.mode === "solo" ? 5 : 9;
          window.ElectronAudio.hurt();
          damageFlash.classList.add("hit");
          setTimeout(() => damageFlash.classList.remove("hit"), 180);

          if (state.hp <= 0) {
            state.redScore += 1;
            state.hp = 100;
            state.floatTexts.push({ x: W / 2, y: H / 2, text: "SHIELD REBOOTED!", color: "#ff5252", life: 1.0 });
          }
        }
      }

      drawBot(b);
    }

    // Update & Draw Lasers
    for (let i = state.lasers.length - 1; i >= 0; i--) {
      const l = state.lasers[i];
      l.life -= dt;
      if (l.life <= 0) {
        state.lasers.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = l.color;
      ctx.shadowColor = l.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Update & Draw Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Floating combat numbers
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const f = state.floatTexts[i];
      f.life -= dt;
      f.y -= 48 * dt;
      if (f.life <= 0) {
        state.floatTexts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.5);
      ctx.font = "900 22px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    drawRadar();
    updateHUD();
    rafId = requestAnimationFrame(loop);
  }

  function finishMatch() {
    stop();
    window.ElectronAudio.victory();
    const won = state.blueScore >= state.redScore;
    const reward = 50 + state.elims * 15;
    if (typeof window.onElectronMatchComplete === "function") {
      window.onElectronMatchComplete({
        won,
        mode: state.mode,
        score: state.blueScore * 100,
        elims: state.elims,
        reward
      });
    }
  }

  // Tap directly anywhere on the real camera AR canvas to aim & fire!
  canvas.addEventListener("pointerdown", (e) => {
    if (!running) return;
    const pt = window.ElectronViewport.clientToStage(e.clientX, e.clientY);
    state.aimX = pt.x;
    state.aimY = pt.y;
    hudCrosshair.style.left = `${(pt.x / W) * 100}%`;
    hudCrosshair.style.top = `${(pt.y / H) * 100}%`;
    fireAt(pt.x, pt.y);
  });

  document.getElementById("btn-fire").addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    fireAt(state.aimX, state.aimY);
  });

  document.getElementById("btn-reload").addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    reload();
  });

  document.getElementById("btn-dash").addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    activateDash();
  });

  function start(mode, weapon) {
    state = {
      mode,
      weapon,
      blueScore: 0,
      redScore: 0,
      elims: 0,
      hp: 100,
      ammoMag: weapon.mag,
      ammoReserve: weapon.reserve,
      reloading: false,
      shieldActiveUntil: 0,
      timeLeft: 120,
      spawnTimer: 0.4,
      aimX: W / 2,
      aimY: H / 2,
      bots: [],
      lasers: [],
      particles: [],
      floatTexts: []
    };

    hudCrosshair.style.left = "50%";
    hudCrosshair.style.top = "50%";
    hudWeaponName.textContent = weapon.name;

    if (mode === "teams") {
      hudLeftLabel.textContent = "BLUE TEAM";
      hudRightLabel.textContent = "RED TEAM";
    } else if (mode === "ffa") {
      hudLeftLabel.textContent = "YOU";
      hudRightLabel.textContent = "RIVALS";
    } else {
      hudLeftLabel.textContent = "HITS";
      hudRightLabel.textContent = "BOTS";
    }

    running = true;
    lastTime = performance.now();
    spawnBot();
    spawnBot();
    updateHUD();
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    ctx.clearRect(0, 0, W, H);
  }

  return { start, stop };
})();
