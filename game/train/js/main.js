window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Main = (function() {
  const glCanvas = document.getElementById("gameCanvas");
  const ovCanvas = document.getElementById("overlayCanvas");
  const ovCtx = ovCanvas.getContext("2d");

  window.RailTycoon.State = window.RailTycoon.Storage.load();

  // ===== THREE.JS 3D ISOMETRIC ENGINE SETUP =====
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const daySky = new THREE.Color(0x6fb1e8);
  const nightSky = new THREE.Color(0x0d1629);
  scene.background = daySky.clone();

  // True 45° Isometric Orthographic Camera (Exact look of Idle Train Empire videos!)
  const cam = {
    x: 6, z: 12,
    targetX: 6, targetZ: 12,
    zoom: 1.05,
    angleIdx: 0, // 0..3 for 90° rotation
    yaw: Math.PI / 4,
    targetYaw: Math.PI / 4,
    frustumSize: 44
  };

  let aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const camera = new THREE.OrthographicCamera(
    (-cam.frustumSize * aspect) / 2, (cam.frustumSize * aspect) / 2,
    cam.frustumSize / 2, -cam.frustumSize / 2,
    -150, 260
  );

  // Day/Night 3D Lighting
  const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x334155, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
  sunLight.position.set(36, 56, 32);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 160;
  sunLight.shadow.camera.left = -52;
  sunLight.shadow.camera.right = 52;
  sunLight.shadow.camera.top = 52;
  sunLight.shadow.camera.bottom = -52;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Build All Separate 3D Modules
  const initState = window.RailTycoon.State;
  window.RailTycoon.Parking.init3D(scene, initState);
  window.RailTycoon.Buildings.init3D(scene);
  window.RailTycoon.Platforms.init3D(scene, initState);
  window.RailTycoon.Rooms.init3D(scene, initState);
  window.RailTycoon.TVs.init3D(scene);
  window.RailTycoon.Trains.init3D(scene);
  window.RailTycoon.Cars.init3D(scene);
  window.RailTycoon.Buses.init3D(scene);
  window.RailTycoon.Peoples.init3D(scene);

  const floatingTexts = [];
  let lastFrame = performance.now();
  let saveTimer = 0;

  function resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    aspect = w / h;
    renderer.setSize(w, h, false);
    camera.left = (-cam.frustumSize * aspect) / 2;
    camera.right = (cam.frustumSize * aspect) / 2;
    camera.top = cam.frustumSize / 2;
    camera.bottom = -cam.frustumSize / 2;
    camera.updateProjectionMatrix();

    ovCanvas.width = w * window.devicePixelRatio;
    ovCanvas.height = h * window.devicePixelRatio;
    ovCtx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function updateCameraTransform() {
    const dist = 62;
    const elev = 46;
    camera.position.set(
      cam.x + Math.sin(cam.yaw) * dist,
      elev,
      cam.z + Math.cos(cam.yaw) * dist
    );
    camera.lookAt(cam.x, 0, cam.z);
    camera.zoom = cam.zoom;
    camera.updateProjectionMatrix();
  }
  updateCameraTransform();

  // Project 3D world point -> 2D screen pixel for crisp HUD overlays
  const _projVec = new THREE.Vector3();
  function projectToScreen(wx, wy, wz) {
    _projVec.set(wx, wy, wz).project(camera);
    if (_projVec.z > 1) return null;
    return {
      x: (_projVec.x * 0.5 + 0.5) * window.innerWidth,
      y: (-_projVec.y * 0.5 + 0.5) * window.innerHeight
    };
  }

  // Raycast screen tap onto the y=0 ground plane
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const hitPt = new THREE.Vector3();

  function screenToGround3D(sx, sy) {
    ndc.x = (sx / window.innerWidth) * 2 - 1;
    ndc.y = -(sy / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
      return { x: hitPt.x, z: hitPt.z };
    }
    return null;
  }

  // Intro Video Fallback Canvas Animation
  function startIntroFallback() {
    const vid = document.getElementById("introVideo");
    const fc = document.getElementById("introFallbackCanvas");
    if (!fc) return;
    const fctx = fc.getContext("2d");
    let tx = -260;

    function anim() {
      if (document.getElementById("introOverlay").classList.contains("hidden")) return;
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
      fctx.fillStyle = "#fde047"; fctx.beginPath(); fctx.arc(490, 120, 34, 0, Math.PI * 2); fctx.fill();
      fctx.fillStyle = "#1e293b"; fctx.fillRect(0, 210, w, 14);
      fctx.strokeStyle = "#334155"; fctx.lineWidth = 3;
      for (let bx = 0; bx < w; bx += 64) {
        fctx.beginPath(); fctx.moveTo(bx, 210); fctx.lineTo(bx + 32, 165); fctx.lineTo(bx + 64, 210); fctx.stroke();
      }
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

    const state = window.RailTycoon.State;
    const offline = window.RailTycoon.Storage.computeOfflineEarnings(state);
    if (offline > 0) {
      state.money += offline;
      state.totalEarned += offline;
      window.RailTycoon.Notice.toast(`🌙 Offline Station Earnings: +₹${offline.toLocaleString("en-IN")}!`, "cash");
      window.RailTycoon.Storage.save(state);
    }

    window.RailTycoon.Missions.checkStoryProgress(state);
    window.RailTycoon.Missions.updateObjectiveBar(state);
  };

  function addMoney(amount, wx, wy, silent = false) {
    const state = window.RailTycoon.State;
    const boosted = Date.now() < state.boostEndTime ? Math.round(amount * 1.5) : Math.round(amount);
    state.money += boosted;
    state.totalEarned += boosted;
    if (!silent) window.RailTycoon.Audio.play("coin");
    if (wx !== undefined && wy !== undefined) {
      const p3 = window.RailTycoon.Sites.to3D(wx, wy, 2.2);
      floatingTexts.push({ x3: p3.x, y3: p3.y, z3: p3.z, text: `+₹${boosted}`, life: 1.35 });
    }
  }

  function jumpCamera(zone) {
    const S = window.RailTycoon.Sites;
    let p = S.to3D(720, 410, 0);
    if (zone === "parking") p = S.to3D(320, 680, 0);
    else if (zone === "entrance") p = S.to3D(810, 560, 0);
    else if (zone === "ticketing") p = S.to3D(780, 420, 0);
    else if (zone === "waiting") p = S.to3D(500, 300, 0);
    else if (zone === "dining") p = S.to3D(260, 460, 0);
    else if (zone === "platforms") p = S.to3D(680, -25, 0);
    cam.targetX = p.x;
    cam.targetZ = p.z;
  }

  function focusRoom(roomId) {
    const S = window.RailTycoon.Sites;
    const r = S.getRect(roomId);
    if (r) {
      const p = S.to3D(r.x + r.w / 2, r.y + r.h / 2, 0);
      cam.targetX = p.x;
      cam.targetZ = p.z;
    }
  }

  function openModal(html) {
    if (window.RailTycoon.Trains) window.RailTycoon.Trains.stopModalPreview3D();
    document.getElementById("modalContainer").innerHTML = html;
    document.getElementById("modalBackdrop").classList.remove("hidden");
  }

  function closeModal() {
    if (window.RailTycoon.Trains) window.RailTycoon.Trains.stopModalPreview3D();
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
  document.getElementById("btnShopChest").onclick = () => window.RailTycoon.Trains.openShopChestModal();
  document.getElementById("btnDailyGift").onclick = () => window.RailTycoon.Gifts.claimDailyGift();
  document.getElementById("btnBoost").onclick = () => window.RailTycoon.Gifts.activateBoost();
  document.getElementById("btnCashTruck").onclick = () => window.RailTycoon.Gifts.collectCashTruck();
  document.getElementById("btnSeasonPass").onclick = () => window.RailTycoon.Gifts.openSeasonPassModal();
  document.getElementById("btnAnnounce").onclick = () => window.RailTycoon.Notice.triggerSCRAnnouncement();
  document.getElementById("btnRotateCam").onclick = () => {
    cam.angleIdx = (cam.angleIdx + 1) % 4;
    cam.targetYaw = Math.PI / 4 + cam.angleIdx * (Math.PI / 2);
    window.RailTycoon.Audio.play("beep");
  };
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

  // 3D Isometric Pan, Pinch Zoom & Raycast Tap
  let dragging = false, moved = false;
  let startX = 0, startY = 0, lastX = 0, lastY = 0;
  let pinchDist = 0;

  glCanvas.addEventListener("pointerdown", (e) => {
    dragging = true; moved = false;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 7) moved = true;

    // Screen-aligned isometric ground pan (respects current camera yaw!)
    const panScale = (cam.frustumSize / Math.max(300, window.innerHeight)) / cam.zoom;
    const cosY = Math.cos(cam.yaw);
    const sinY = Math.sin(cam.yaw);
    const worldDx = (-dx * cosY - dy * sinY * 1.35) * panScale;
    const worldDz = (dx * sinY - dy * cosY * 1.35) * panScale;

    cam.x += worldDx;
    cam.z += worldDz;
    cam.targetX = cam.x;
    cam.targetZ = cam.z;
    lastX = e.clientX; lastY = e.clientY;
  });

  window.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved && e.target === glCanvas) {
      // 1. Check clickable Passenger Gold Star Review Bubble first
      if (window.RailTycoon.Peoples.clickReviewScreen(e.clientX, e.clientY, projectToScreen)) return;

      // 2. Raycast onto ground plane -> convert to logical coords
      const gPt = screenToGround3D(e.clientX, e.clientY);
      if (!gPt) return;
      const w2 = window.RailTycoon.Sites.from3D(gPt.x, gPt.z);

      const roomId = window.RailTycoon.Sites.hitTest(w2.x, w2.y);
      if (roomId) {
        window.RailTycoon.Audio.play("beep");
        window.RailTycoon.Upgrades.openRoomModal(roomId);
        return;
      }
      const plat = window.RailTycoon.Platforms.hitTestPlatform(w2.x, w2.y);
      if (plat) {
        window.RailTycoon.Audio.play("beep");
        window.RailTycoon.Platforms.openPlatformModal(plat);
      }
    }
  });

  glCanvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    cam.zoom = Math.max(0.55, Math.min(2.4, cam.zoom * factor));
  }, { passive: false });

  glCanvas.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (pinchDist > 0) {
        cam.zoom = Math.max(0.55, Math.min(2.4, cam.zoom * (d / pinchDist)));
      }
      pinchDist = d;
    }
  }, { passive: true });
  glCanvas.addEventListener("touchend", () => { pinchDist = 0; });

  function getNightAlpha(state) {
    if (state.settings.forceNight) return 0.82;
    const hr = (state.gameMinutes / 60) % 24;
    if (hr >= 7 && hr <= 17) return 0;
    if (hr > 17 && hr < 20) return ((hr - 17) / 3) * 0.82;
    if (hr >= 20 || hr <= 5) return 0.82;
    return ((7 - hr) / 2) * 0.82;
  }

  function updateHUD(state, nightAlpha) {
    document.getElementById("hudRating").textContent = state.rating;
    document.getElementById("hudMoney").textContent = window.RailTycoon.Storage.formatCash(state.money);
    document.getElementById("hudGems").textContent = state.gems;
    const usedP = window.RailTycoon.Rooms.getPowerUsed(state);
    const maxP = window.RailTycoon.Rooms.getPowerMax(state);
    document.getElementById("hudPower").textContent = `${usedP}/${maxP}`;

    const hh = String(Math.floor(state.gameMinutes / 60) % 24).padStart(2, "0");
    const mm = String(Math.floor(state.gameMinutes % 60)).padStart(2, "0");
    document.getElementById("hudClock").textContent = `${hh}:${mm}`;
    document.getElementById("hudDayIcon").textContent = nightAlpha > 0.35 ? "🌙" : "☀️";

    const cBadge = document.getElementById("chestBadge");
    if (cBadge) {
      if (state.freeChestsLeft > 0) { cBadge.textContent = state.freeChestsLeft; cBadge.classList.remove("hidden"); }
      else cBadge.classList.add("hidden");
    }
    window.RailTycoon.Missions.updateObjectiveBar(state);
    const badge = document.getElementById("missionBadge");
    const claimable = window.RailTycoon.Missions.countClaimable(state);
    if (claimable > 0) {
      badge.textContent = claimable;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  // ===== MAIN 60FPS 3D LOOP =====
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const state = window.RailTycoon.State;
    const dt = rawDt * (state.speedMultiplier || 1);
    const timeSec = now / 1000;

    // Smooth camera pan & rotation lerp
    cam.x += (cam.targetX - cam.x) * 0.14;
    cam.z += (cam.targetZ - cam.z) * 0.14;
    cam.x = Math.max(-42, Math.min(44, cam.x));
    cam.z = Math.max(-36, Math.min(36, cam.z));
    cam.yaw += (cam.targetYaw - cam.yaw) * 0.14;
    updateCameraTransform();

    // Advance 24h Station Clock
    state.gameMinutes += dt * 5.0;
    if (state.gameMinutes >= 24 * 60) {
      state.gameMinutes -= 24 * 60;
      state.day++;
      window.RailTycoon.Notice.toast(`🌅 Day ${state.day} Begins at Vijayawada 3D Junction!`, "train");
    }

    const nightAlpha = getNightAlpha(state);

    // Smooth 3D Day/Night Atmosphere & Sun Lighting
    scene.background.copy(daySky).lerp(nightSky, nightAlpha);
    hemiLight.intensity = 0.88 - nightAlpha * 0.56;
    sunLight.intensity = 1.18 - nightAlpha * 0.92;
    sunLight.color.setHex(nightAlpha > 0.45 ? 0x93c5fd : 0xfffbeb);

    // Update all 3D modular subsystems
    window.RailTycoon.Parking.update3D(state, nightAlpha);
    window.RailTycoon.Buildings.update3D(state, nightAlpha);
    window.RailTycoon.Platforms.update3D(state);
    window.RailTycoon.Rooms.update(dt, state, timeSec);
    window.RailTycoon.TVs.update3D(state, timeSec);
    window.RailTycoon.Cars.update(dt, state, nightAlpha);
    window.RailTycoon.Buses.update(dt, state, nightAlpha);
    window.RailTycoon.Schedule.update(state);
    window.RailTycoon.Trains.update(dt, state, nightAlpha);
    window.RailTycoon.Peoples.update(dt, state);
    window.RailTycoon.Gifts.update(rawDt, state);
    window.RailTycoon.Notice.update(state);
    window.RailTycoon.Missions.updateConfetti(rawDt);

    // Auto-Save to localStorage every 5s
    saveTimer += rawDt;
    if (saveTimer >= 5) {
      saveTimer = 0;
      window.RailTycoon.Storage.save(state);
    }

    // 1. Render True 3D Three.js Scene
    renderer.render(scene, camera);

    // 2. Render Crisp 2D Projected HUD Overlays (Timers, Reviews, Badges, Floating +₹)
    ovCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    window.RailTycoon.Rooms.drawOverlay(ovCtx, state, projectToScreen, timeSec);
    window.RailTycoon.Platforms.drawOverlay(ovCtx, state, projectToScreen);
    window.RailTycoon.Trains.drawOverlay(ovCtx, projectToScreen);
    window.RailTycoon.Peoples.drawOverlay(ovCtx, projectToScreen, timeSec);

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const f = floatingTexts[i];
      f.life -= rawDt;
      f.y3 += 1.6 * rawDt;
      if (f.life <= 0) { floatingTexts.splice(i, 1); continue; }
      const pt = projectToScreen(f.x3, f.y3, f.z3);
      if (!pt) continue;
      ovCtx.globalAlpha = Math.min(1, f.life);
      ovCtx.font = "bold 14px sans-serif";
      ovCtx.textAlign = "center";
      ovCtx.fillStyle = "#052e16";
      ovCtx.fillText(f.text, pt.x + 1, pt.y + 1);
      ovCtx.fillStyle = "#4ade80";
      ovCtx.fillText(f.text, pt.x, pt.y);
      ovCtx.globalAlpha = 1;
      ovCtx.textAlign = "left";
    }

    updateHUD(state, nightAlpha);
    requestAnimationFrame(loop);
  }

  window.addEventListener("beforeunload", () => {
    window.RailTycoon.Storage.save(window.RailTycoon.State);
  });

  requestAnimationFrame(loop);

  return { addMoney, jumpCamera, focusRoom, openModal, closeModal };
})();
