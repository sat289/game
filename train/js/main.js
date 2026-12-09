window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Main = (function() {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // Camera State (Pan & Zoom)
  const cam = { x: 690, y: 390, zoom: 0.72, targetX: 690, targetY: 390 };
  const floatingTexts = [];
  let lastFrame = performance.now();
  let saveTimer = 0;

  // Load saved state from localStorage
  window.RailTycoon.State = window.RailTycoon.Storage.load();

  function resize() {
    canvas.width = window.innerWidth * window.devicePixelRatio;
    canvas.height = window.innerHeight * window.devicePixelRatio;
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  // Intro Video Fallback Canvas Animation (runs smoothly if browser doesn't decode mp4v)
  function startIntroFallback() {
    const vid = document.getElementById("introVideo");
    const fc = document.getElementById("introFallbackCanvas");
    if (!fc) return;
    const fctx = fc.getContext("2d");
    let tx = -260;

    function anim() {
      if (document.getElementById("introOverlay").classList.contains("hidden")) return;
      // If video is playing cleanly, hide fallback canvas
      if (vid && !vid.paused && vid.readyState >= 2 && vid.videoWidth > 0) {
        fc.style.display = "none";
        requestAnimationFrame(anim);
        return;
      }
      fc.style.display = "block";
      const w = fc.width, h = fc.height;
      const g = fctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1e3a5f"); g.addColorStop(0.6, "#ea580c"); g.addColorStop(1, "#0f172a");
      fctx.fillStyle = g; fctx.fillRect(0, 0, w, h);
      // Sun
      fctx.fillStyle = "#fde047"; fctx.beginPath(); fctx.arc(490, 120, 34, 0, Math.PI*2); fctx.fill();
      // Godavari Railway Bridge
      fctx.fillStyle = "#1e293b"; fctx.fillRect(0, 210, w, 14);
      fctx.strokeStyle = "#334155"; fctx.lineWidth = 3;
      for (let bx = 0; bx < w; bx += 64) {
        fctx.beginPath(); fctx.moveTo(bx, 210); fctx.lineTo(bx + 32, 165); fctx.lineTo(bx + 64, 210); fctx.stroke();
      }
      // Vande Bharat Express
      tx += 4.5;
      if (tx > w + 120) tx = -320;
      fctx.fillStyle = "#f8fafc"; fctx.fillRect(tx, 184, 260, 24);
      fctx.fillStyle = "#f97316"; fctx.fillRect(tx, 200, 260, 5);
      fctx.fillStyle = "#1e293b"; fctx.fillRect(tx + 8, 190, 240, 7);
      requestAnimationFrame(anim);
    }
    anim();
  }
  startIntroFallback();

  // Start Game Button
  document.getElementById("btnStartGame").onclick = () => {
    document.getElementById("introOverlay").classList.add("hidden");
    window.RailTycoon.Audio.init();
    window.RailTycoon.Audio.play("chime");

    // Check Offline Earnings from localStorage!
    const state = window.RailTycoon.State;
    const offline = window.RailTycoon.Storage.computeOfflineEarnings(state);
    if (offline > 0) {
      state.money += offline;
      state.totalEarned += offline;
      window.RailTycoon.Notice.toast(`🌙 Offline Station Earnings: +₹${offline.toLocaleString("en-IN")}!`, "cash");
      window.RailTycoon.Storage.save(state);
    }

    // Spawn initial lively passengers
    for (let i = 0; i < 6; i++) {
      window.RailTycoon.Peoples.spawnAt(740 + i * 24, 640);
    }
    window.RailTycoon.Missions.startGuideIfNeeded(state);
  };

  // Money helper with +50% boost & floating popup
  function addMoney(amount, wx, wy, silent = false) {
    const state = window.RailTycoon.State;
    const boosted = Date.now() < state.boostEndTime ? Math.round(amount * 1.5) : Math.round(amount);
    state.money += boosted;
    state.totalEarned += boosted;
    if (!silent) window.RailTycoon.Audio.play("coin");
    if (wx !== undefined && wy !== undefined) {
      floatingTexts.push({ x: wx, y: wy, text: `+₹${boosted}`, life: 1.25 });
    }
  }

  function screenToWorld(sx, sy) {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    return {
      x: (sx - cx) / cam.zoom + cam.x,
      y: (sy - cy) / cam.zoom + cam.y
    };
  }

  function jumpCamera(zone) {
    if (zone === "parking") { cam.targetX = 480; cam.targetY = 740; }
    else if (zone === "entrance") { cam.targetX = 760; cam.targetY = 410; }
    else if (zone === "dining") { cam.targetX = 280; cam.targetY = 450; }
    else if (zone === "platforms") { cam.targetX = 700; cam.targetY = 10; }
  }

  function focusRoom(roomId) {
    const r = window.RailTycoon.Sites.getRect(roomId);
    if (r) {
      cam.targetX = r.x + r.w / 2;
      cam.targetY = r.y + r.h / 2;
    }
  }

  function openModal(html) {
    document.getElementById("modalContainer").innerHTML = html;
    document.getElementById("modalBackdrop").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modalBackdrop").classList.add("hidden");
  }

  document.getElementById("modalBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "modalBackdrop") closeModal();
  });

  // Wire HUD Buttons
  document.getElementById("btnSettings").onclick = () => window.RailTycoon.Settings.openModal();
  document.getElementById("btnStats").onclick = () => window.RailTycoon.Settings.openStatsModal();
  document.getElementById("btnPowerPill").onclick = () => window.RailTycoon.Upgrades.openRoomModal("power");
  document.getElementById("btnMissions").onclick = () => window.RailTycoon.Missions.openModal();
  document.getElementById("btnRoutes").onclick = () => window.RailTycoon.Trains.openRoutesModal();
  document.getElementById("btnSchedule").onclick = () => window.RailTycoon.Schedule.openModal();
  document.getElementById("btnTrains").onclick = () => window.RailTycoon.Trains.openTrainsModal();
  document.getElementById("btnDailyGift").onclick = () => window.RailTycoon.Gifts.claimDailyGift();
  document.getElementById("btnBoost").onclick = () => window.RailTycoon.Gifts.activateBoost();
  document.getElementById("btnCashTruck").onclick = () => window.RailTycoon.Gifts.collectCashTruck();
  document.getElementById("btnSeasonPass").onclick = () => window.RailTycoon.Gifts.openSeasonPassModal();
  document.getElementById("btnAnnounce").onclick = () => window.RailTycoon.Notice.triggerSCRAnnouncement();
  document.getElementById("btnSpeed").onclick = () => {
    const s = window.RailTycoon.State;
    s.speedMultiplier = s.speedMultiplier === 1 ? 2 : (s.speedMultiplier === 2 ? 3 : 1);
    document.getElementById("btnSpeed").textContent = s.speedMultiplier + "x";
    window.RailTycoon.Audio.play("beep");
  };
  document.querySelectorAll(".nav-chip[data-jump]").forEach(btn => {
    btn.onclick = () => {
      jumpCamera(btn.dataset.jump);
      window.RailTycoon.Audio.play("beep");
    };
  });

  // Pointer Pan, Pinch Zoom & Tap Hit-Test
  let dragging = false, moved = false;
  let startX = 0, startY = 0, lastX = 0, lastY = 0;
  let pinchDist = 0;

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true; moved = false;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 7) moved = true;
    cam.x -= dx / cam.zoom;
    cam.y -= dy / cam.zoom;
    cam.targetX = cam.x;
    cam.targetY = cam.y;
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved && e.target === canvas) {
      const w = screenToWorld(e.clientX, e.clientY);
      // 1. Check Passenger Star Review Bubble first
      if (window.RailTycoon.Peoples.clickReview(w.x, w.y)) return;
      // 2. Check Station Rooms & Sites
      const roomId = window.RailTycoon.Sites.hitTest(w.x, w.y);
      if (roomId) {
        window.RailTycoon.Audio.play("beep");
        window.RailTycoon.Upgrades.openRoomModal(roomId);
        return;
      }
      // 3. Check Railway Platforms
      const plat = window.RailTycoon.Platforms.hitTestPlatform(w.x, w.y);
      if (plat) {
        window.RailTycoon.Audio.play("beep");
        window.RailTycoon.Platforms.openPlatformModal(plat);
      }
    }
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    cam.zoom = Math.max(0.38, Math.min(1.65, cam.zoom * factor));
  }, { passive: false });

  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (pinchDist > 0) {
        cam.zoom = Math.max(0.38, Math.min(1.65, cam.zoom * (d / pinchDist)));
      }
      pinchDist = d;
    }
  }, { passive: true });
  canvas.addEventListener("touchend", () => { pinchDist = 0; });

  // Compute Day/Night darkness factor (0 = bright noon, 0.72 = deep night)
  function getNightAlpha(state) {
    if (state.settings.forceNight) return 0.68;
    const hr = (state.gameMinutes / 60) % 24;
    if (hr >= 7 && hr <= 17) return 0;
    if (hr > 17 && hr < 20) return ((hr - 17) / 3) * 0.68;
    if (hr >= 20 || hr <= 5) return 0.68;
    return ((7 - hr) / 2) * 0.68;
  }

  function updateHUD(state) {
    document.getElementById("hudRating").textContent = state.rating;
    document.getElementById("hudMoney").textContent = Math.floor(state.money).toLocaleString("en-IN");
    document.getElementById("hudGems").textContent = state.gems;
    const usedP = window.RailTycoon.Rooms.getPowerUsed(state);
    const maxP = window.RailTycoon.Rooms.getPowerMax(state);
    document.getElementById("hudPower").textContent = `${usedP}/${maxP}`;

    const hh = String(Math.floor(state.gameMinutes / 60) % 24).padStart(2, "0");
    const mm = String(Math.floor(state.gameMinutes % 60)).padStart(2, "0");
    document.getElementById("hudClock").textContent = `${hh}:${mm}`;
    const nightA = getNightAlpha(state);
    document.getElementById("hudDayIcon").textContent = nightA > 0.35 ? "🌙" : "☀️";

    const badge = document.getElementById("missionBadge");
    const claimable = window.RailTycoon.Missions.countClaimable(state);
    if (claimable > 0) {
      badge.textContent = claimable;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  // Main 60fps Loop
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const state = window.RailTycoon.State;
    const dt = rawDt * (state.speedMultiplier || 1);
    const timeSec = now / 1000;

    // Smooth camera pan lerp & bounds
    cam.x += (cam.targetX - cam.x) * 0.14;
    cam.y += (cam.targetY - cam.y) * 0.14;
    cam.x = Math.max(-40, Math.min(1480, cam.x));
    cam.y = Math.max(-240, Math.min(860, cam.y));

    // Advance Station Clock (1 game hour = 12 real seconds at 1x)
    state.gameMinutes += dt * 5.0;
    if (state.gameMinutes >= 24 * 60) {
      state.gameMinutes -= 24 * 60;
      state.day++;
      window.RailTycoon.Notice.toast(`🌅 Day ${state.day} Begins at Vijayawada Junction!`, "train");
    }

    // Update all modular subsystems
    window.RailTycoon.Rooms.update(dt, state);
    window.RailTycoon.Cars.update(dt, state);
    window.RailTycoon.Buses.update(dt, state);
    window.RailTycoon.Schedule.update(state);
    window.RailTycoon.Trains.update(dt, state);
    window.RailTycoon.Peoples.update(dt, state);
    window.RailTycoon.Gifts.update(rawDt, state);
    window.RailTycoon.Notice.update(state);
    window.RailTycoon.Missions.updateConfetti(rawDt);

    // Auto-Save to localStorage every 5 seconds
    saveTimer += rawDt;
    if (saveTimer >= 5) {
      saveTimer = 0;
      window.RailTycoon.Storage.save(state);
    }

    // ===== RENDER SCENE =====
    const nightAlpha = getNightAlpha(state);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.fillStyle = nightAlpha > 0.4 ? "#151f2e" : "#3a7d44";
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    ctx.save();
    ctx.translate(window.innerWidth / 2, window.innerHeight / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    // Layered World Drawing
    window.RailTycoon.Platforms.draw(ctx, state, nightAlpha);
    window.RailTycoon.Trains.draw(ctx, nightAlpha);
    window.RailTycoon.Parking.draw(ctx, state, nightAlpha);
    window.RailTycoon.Buildings.draw(ctx, state, nightAlpha);
    window.RailTycoon.Rooms.draw(ctx, state, timeSec);
    window.RailTycoon.TVs.draw(ctx, state, timeSec);
    window.RailTycoon.Peoples.draw(ctx, timeSec);
    window.RailTycoon.Cars.draw(ctx, nightAlpha);
    window.RailTycoon.Buses.draw(ctx, nightAlpha);

    // Floating +₹ Cash Popups
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const f = floatingTexts[i];
      f.life -= rawDt;
      f.y -= 28 * rawDt;
      if (f.life <= 0) { floatingTexts.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.fillStyle = "#052e16";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = "#4ade80";
      ctx.fillText(f.text, f.x, f.y);
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // Subtle Night Atmosphere Overlay
    if (nightAlpha > 0.05) {
      ctx.fillStyle = `rgba(10, 18, 40, ${nightAlpha * 0.42})`;
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    }

    updateHUD(state);
    requestAnimationFrame(loop);
  }

  window.addEventListener("beforeunload", () => {
    window.RailTycoon.Storage.save(window.RailTycoon.State);
  });

  requestAnimationFrame(loop);

  return { addMoney, jumpCamera, focusRoom, openModal, closeModal };
})();
