/**
 * Electron Rush AR — Loading Screen, Lobby, Armory, Store, Standings & Navigation
 */
(function () {
  const WEAPONS = [
    {
      id: "viper",
      name: "VIPER",
      rarity: "UNCOMMON",
      skin: "FACTORY",
      desc: "Precision tactical AR sidearm with crisp cyan sights and rapid handling.",
      damage: 35,
      fireRate: 78,
      range: 70,
      mag: 15,
      reserve: 90,
      accent: "#ff8c24"
    },
    {
      id: "pulse",
      name: "PULSE-X",
      rarity: "RARE",
      skin: "NEON STRIKE",
      desc: "Standard-issue Electron Rush AR rifle built for Blue vs Red team skirmishes.",
      damage: 42,
      fireRate: 85,
      range: 88,
      mag: 30,
      reserve: 90,
      accent: "#00e5ff"
    },
    {
      id: "volt",
      name: "VOLT-9",
      rarity: "EPIC",
      skin: "HYPERCHARGE",
      desc: "High-capacity plasma SMG engineered for close-quarters living-room AR battles.",
      damage: 30,
      fireRate: 96,
      range: 64,
      mag: 40,
      reserve: 120,
      accent: "#ffcc00"
    }
  ];

  const STORE_ITEMS = [
    {
      id: "daily-free",
      badge: "FREE DAILY DROP",
      title: "ELECTRON SUPPLY",
      desc: "Claim +150 free Electron Credits to upgrade your AR arsenal.",
      price: 0,
      rewardCredits: 150
    },
    {
      id: "skin-cyber",
      badge: "WEAPON FINISH",
      title: "CYBER COBALT",
      desc: "Apply an electrified cobalt finish across your active weapon showcase.",
      price: 200,
      skinName: "CYBER COBALT"
    },
    {
      id: "skin-gold",
      badge: "LEGENDARY FINISH",
      title: "STGAMES GOLD",
      desc: "Limited STGames championship gold plating for your equipped blaster.",
      price: 400,
      skinName: "STGAMES GOLD"
    }
  ];

  let credits = Number(localStorage.getItem("er_credits") || 250);
  let equippedId = localStorage.getItem("er_weapon") || "viper";
  let bestScore = Number(localStorage.getItem("er_best_score") || 0);
  let bestElims = Number(localStorage.getItem("er_best_elims") || 0);
  let activeMode = "teams";
  let dailyClaimed = false;

  const screens = {
    loading: document.getElementById("screen-loading"),
    lobby: document.getElementById("screen-lobby"),
    mode: document.getElementById("screen-mode"),
    game: document.getElementById("screen-game")
  };

  const modals = {
    safety: document.getElementById("modal-safety"),
    settings: document.getElementById("modal-settings"),
    gameover: document.getElementById("modal-gameover"),
    cameraFallback: document.getElementById("camera-fallback-overlay")
  };

  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2400);
  }

  function showScreen(name) {
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  function getEquippedWeapon() {
    return WEAPONS.find((w) => w.id === equippedId) || WEAPONS[0];
  }

  function syncCreditsUI() {
    localStorage.setItem("er_credits", String(credits));
    document.getElementById("lobby-credits").textContent = credits;
    document.getElementById("mode-credits").textContent = credits;
  }

  function syncWeaponUI() {
    const w = getEquippedWeapon();
    document.getElementById("home-weapon-name").textContent = w.name;
    document.getElementById("home-weapon-rarity").textContent = w.rarity;
    document.getElementById("home-weapon-skin").textContent = w.skin;
    renderArmory();
  }

  /* ---------- 1. LOADING SCREEN SEQUENCE ---------- */
  function runLoadingSequence() {
    const fill = document.getElementById("loading-bar-fill");
    const pct = document.getElementById("loading-percent");
    const status = document.getElementById("loading-status");
    const steps = [
      { p: 24, t: "LOADING ELECTRON RUSH ASSETS..." },
      { p: 52, t: "LOCKING 16:9 LANDSCAPE VIEWPORT..." },
      { p: 81, t: "CALIBRATING MOBILE AR OPTICS..." },
      { p: 100, t: "READY FOR DEPLOYMENT!" }
    ];

    let progress = 0;
    const timer = setInterval(() => {
      progress += 4;
      if (progress > 100) progress = 100;
      fill.style.width = `${progress}%`;
      pct.textContent = `${progress}%`;
      const step = steps.find((s) => progress <= s.p) || steps[steps.length - 1];
      status.textContent = step.t;

      if (progress >= 100) {
        clearInterval(timer);
        setTimeout(() => showScreen("lobby"), 320);
      }
    }, 55);
  }

  /* ---------- 2. INTERACTIVE 3D-STYLE WEAPON SHOWCASE (Matches Video) ---------- */
  const wpCanvas = document.getElementById("weapon-preview-canvas");
  const wpCtx = wpCanvas.getContext("2d");
  let rotAngle = 0.25;
  let dragging = false;
  let lastDragX = 0;

  wpCanvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastDragX = e.clientX;
  });
  window.addEventListener("pointerup", () => { dragging = false; });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    rotAngle += (e.clientX - lastDragX) * 0.012;
    lastDragX = e.clientX;
  });

  function drawWeaponShowcase() {
    requestAnimationFrame(drawWeaponShowcase);
    if (!screens.lobby.classList.contains("active")) return;
    if (!dragging) rotAngle += 0.012;

    const w = getEquippedWeapon();
    const cw = wpCanvas.width;
    const ch = wpCanvas.height;
    wpCtx.clearRect(0, 0, cw, ch);

    const cos = Math.cos(rotAngle);
    const scaleX = Math.max(0.28, Math.abs(cos));
    const flip = cos >= 0 ? 1 : -1;

    wpCtx.save();
    wpCtx.translate(cw / 2, ch / 2 + Math.sin(rotAngle * 2) * 5);

    // Subtle glowing platform aura
    const grad = wpCtx.createRadialGradient(0, 120, 10, 0, 120, 190);
    grad.addColorStop(0, "rgba(0, 229, 255, 0.28)");
    grad.addColorStop(1, "rgba(0, 229, 255, 0)");
    wpCtx.fillStyle = grad;
    wpCtx.fillRect(-200, 75, 400, 90);

    wpCtx.scale(scaleX * flip, 1);

    // Slide / Main Barrel (Dark tactical steel with orange/cyan accents like Viper)
    wpCtx.fillStyle = "#262d3d";
    wpCtx.strokeStyle = "#485670";
    wpCtx.lineWidth = 3;
    wpCtx.beginPath();
    wpCtx.roundRect(-190, -82, 340, 72, 8);
    wpCtx.fill();
    wpCtx.stroke();

    // Accent vents & sight
    wpCtx.fillStyle = w.accent;
    wpCtx.shadowColor = w.accent;
    wpCtx.shadowBlur = 14;
    wpCtx.fillRect(-145, -70, 56, 14);
    wpCtx.fillRect(108, -90, 22, 10);
    wpCtx.fillRect(-186, -54, 16, 18);
    wpCtx.shadowBlur = 0;

    // Lower receiver & trigger guard
    wpCtx.fillStyle = "#171d29";
    wpCtx.fillRect(-155, -12, 275, 34);

    wpCtx.strokeStyle = "#39465e";
    wpCtx.lineWidth = 7;
    wpCtx.beginPath();
    wpCtx.roundRect(-36, 18, 66, 44, 10);
    wpCtx.stroke();

    // Ergonomic angled grip
    wpCtx.save();
    wpCtx.translate(46, 16);
    wpCtx.rotate(0.24);
    wpCtx.fillStyle = "#1d2433";
    wpCtx.strokeStyle = "#3f4d66";
    wpCtx.lineWidth = 3;
    wpCtx.beginPath();
    wpCtx.roundRect(0, 0, 74, 142, 10);
    wpCtx.fill();
    wpCtx.stroke();

    // Grip texture stripes
    wpCtx.fillStyle = "rgba(0, 229, 255, 0.28)";
    for (let y = 24; y < 118; y += 18) {
      wpCtx.fillRect(14, y, 46, 6);
    }
    wpCtx.restore();

    // Extended barrel for Pulse-X / Volt-9
    if (w.id !== "viper") {
      wpCtx.fillStyle = "#121826";
      wpCtx.fillRect(-235, -66, 50, 36);
      wpCtx.fillStyle = w.accent;
      wpCtx.fillRect(-242, -56, 12, 16);
    }

    wpCtx.restore();
  }

  /* ---------- 3. RENDER ARMORY, STANDINGS, STORE ---------- */
  function renderArmory() {
    const grid = document.getElementById("armory-grid");
    grid.innerHTML = "";
    WEAPONS.forEach((w) => {
      const isEq = w.id === equippedId;
      const card = document.createElement("div");
      card.className = `game-card ${isEq ? "equipped" : ""}`;
      card.innerHTML = `
        <div>
          <span class="card-badge">${w.rarity} • ${w.skin}</span>
          <div class="card-title" style="margin-top:10px">${w.name}</div>
          <p class="card-desc" style="margin-top:6px">${w.desc}</p>
        </div>
        <div>
          <div class="stat-row"><span>DAMAGE</span><div class="stat-bar"><div class="stat-bar-fill" style="width:${w.damage * 2}%"></div></div></div>
          <div class="stat-row"><span>FIRE RATE</span><div class="stat-bar"><div class="stat-bar-fill" style="width:${w.fireRate}%"></div></div></div>
          <div class="stat-row"><span>RANGE</span><div class="stat-bar"><div class="stat-bar-fill" style="width:${w.range}%"></div></div></div>
        </div>
        <button class="${isEq ? "btn-muted" : "btn-green"}" data-equip="${w.id}">
          ${isEq ? "EQUIPPED" : "EQUIP WEAPON"}
        </button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        window.ElectronAudio.click();
        equippedId = w.id;
        localStorage.setItem("er_weapon", equippedId);
        syncWeaponUI();
        showToast(`${w.name} EQUIPPED!`);
      });
      grid.appendChild(card);
    });
  }

  function renderStandings() {
    const rows = [
      { name: "ST_NOVA", mode: "TEAMS", elims: 24, score: 2400 },
      { name: "ELECTRON_PRO", mode: "FFA", elims: 19, score: 1900 },
      { name: "VIPER_KING", mode: "TEAMS", elims: 15, score: 1500 },
      { name: "YOU (OPERATIVE)", mode: activeMode.toUpperCase(), elims: bestElims, score: bestScore, isYou: true }
    ].sort((a, b) => b.score - a.score);

    const tbody = document.getElementById("standings-tbody");
    tbody.innerHTML = rows.map((r, i) => `
      <tr class="${r.isYou ? "is-you" : ""}">
        <td>#${i + 1}</td>
        <td>${r.name}</td>
        <td>${r.mode}</td>
        <td>${r.elims}</td>
        <td>${r.score}</td>
      </tr>
    `).join("");
  }

  function renderStore() {
    const grid = document.getElementById("store-grid");
    grid.innerHTML = "";
    STORE_ITEMS.forEach((item) => {
      const card = document.createElement("div");
      card.className = "game-card";
      const isFreeDone = item.price === 0 && dailyClaimed;
      card.innerHTML = `
        <div>
          <span class="card-badge">${item.badge}</span>
          <div class="card-title" style="margin-top:10px">${item.title}</div>
          <p class="card-desc" style="margin-top:8px">${item.desc}</p>
        </div>
        <button class="${isFreeDone ? "btn-muted" : "btn-green"}">
          ${isFreeDone ? "CLAIMED" : item.price === 0 ? "CLAIM FREE" : `BUY ⚡ ${item.price}`}
        </button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        window.ElectronAudio.click();
        if (item.price === 0) {
          if (dailyClaimed) return;
          dailyClaimed = true;
          credits += item.rewardCredits;
          syncCreditsUI();
          renderStore();
          showToast(`+${item.rewardCredits} ⚡ CREDITS CLAIMED!`);
          return;
        }
        if (credits < item.price) {
          showToast("NOT ENOUGH CREDITS — PLAY A MATCH!");
          return;
        }
        credits -= item.price;
        getEquippedWeapon().skin = item.skinName;
        syncCreditsUI();
        syncWeaponUI();
        showToast(`${item.title} APPLIED!`);
      });
      grid.appendChild(card);
    });
  }

  /* ---------- 4. START REAL CAMERA AR MATCH ---------- */
  async function launchARMatch(mode) {
    activeMode = mode;
    showScreen("game");
    modals.cameraFallback.classList.add("hidden");

    const camRes = await window.ElectronCamera.start();
    if (camRes.ok) {
      window.ElectronGame.start(activeMode, getEquippedWeapon());
    } else {
      document.getElementById("camera-error-msg").textContent = camRes.reason;
      modals.cameraFallback.classList.remove("hidden");
    }
  }

  /* ---------- 5. EVENT BINDINGS ---------- */
  // Lobby Tabs
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.ElectronAudio.click();
      document.querySelectorAll(".nav-tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".lobby-tab").forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
      if (btn.dataset.tab === "standings") renderStandings();
    });
  });

  // Play -> Safety Modal -> Choose Mode
  document.getElementById("btn-lobby-play").addEventListener("click", () => {
    window.ElectronAudio.click();
    modals.safety.classList.remove("hidden");
  });

  document.getElementById("btn-safety-back").addEventListener("click", () => {
    window.ElectronAudio.click();
    modals.safety.classList.add("hidden");
  });

  document.getElementById("btn-safety-agree").addEventListener("click", () => {
    window.ElectronAudio.click();
    modals.safety.classList.add("hidden");
    showScreen("mode");
  });

  document.getElementById("btn-mode-back").addEventListener("click", () => {
    window.ElectronAudio.click();
    showScreen("lobby");
  });

  // Mode cards -> Launch Real Mobile Camera AR Match
  document.querySelectorAll(".mode-card").forEach((card) => {
    card.addEventListener("click", () => {
      window.ElectronAudio.click();
      launchARMatch(card.dataset.mode);
    });
  });

  // In-game controls
  document.getElementById("btn-switch-cam").addEventListener("click", async () => {
    window.ElectronAudio.click();
    const res = await window.ElectronCamera.switchCamera();
    if (!res.ok) showToast("UNABLE TO SWITCH CAMERA");
  });

  document.getElementById("btn-mute-game").addEventListener("click", (e) => {
    const on = window.ElectronAudio.toggle();
    e.currentTarget.textContent = on ? "🔊" : "🔇";
  });

  document.getElementById("btn-exit-game").addEventListener("click", () => {
    window.ElectronAudio.click();
    window.ElectronGame.stop();
    window.ElectronCamera.stop();
    modals.cameraFallback.classList.add("hidden");
    showScreen("lobby");
  });

  // Camera Fallback Overlay buttons
  document.getElementById("btn-retry-rear").addEventListener("click", async () => {
    const res = await window.ElectronCamera.start("environment");
    if (res.ok) {
      modals.cameraFallback.classList.add("hidden");
      window.ElectronGame.start(activeMode, getEquippedWeapon());
    } else {
      document.getElementById("camera-error-msg").textContent = res.reason;
    }
  });

  document.getElementById("btn-retry-front").addEventListener("click", async () => {
    const res = await window.ElectronCamera.start("user");
    if (res.ok) {
      modals.cameraFallback.classList.add("hidden");
      window.ElectronGame.start(activeMode, getEquippedWeapon());
    } else {
      document.getElementById("camera-error-msg").textContent = res.reason;
    }
  });

  document.getElementById("input-real-video").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const res = await window.ElectronCamera.loadRealVideoFile(file);
    if (res.ok) {
      modals.cameraFallback.classList.add("hidden");
      window.ElectronGame.start(activeMode, getEquippedWeapon());
    } else {
      showToast("COULD NOT LOAD VIDEO FILE");
    }
  });

  document.getElementById("btn-cam-back").addEventListener("click", () => {
    window.ElectronCamera.stop();
    modals.cameraFallback.classList.add("hidden");
    showScreen("lobby");
  });

  // Settings Modal
  document.getElementById("btn-settings").addEventListener("click", () => {
    window.ElectronAudio.click();
    modals.settings.classList.remove("hidden");
  });

  document.getElementById("btn-settings-close").addEventListener("click", () => {
    window.ElectronAudio.click();
    modals.settings.classList.add("hidden");
  });

  document.getElementById("toggle-sfx").addEventListener("click", (e) => {
    const on = window.ElectronAudio.toggle();
    e.currentTarget.textContent = on ? "ON" : "OFF";
  });

  document.getElementById("btn-force-fs").addEventListener("click", () => {
    window.ElectronViewport.forceLock();
    showToast("LANDSCAPE LOCK APPLIED");
  });

  document.getElementById("toggle-cam-facing").addEventListener("click", (e) => {
    const next = window.ElectronCamera.getFacing() === "environment" ? "user" : "environment";
    window.ElectronCamera.setPreferredFacing(next);
    e.currentTarget.textContent = next === "environment" ? "REAR" : "FRONT";
  });

  // Misc lobby buttons
  document.getElementById("btn-electron-pass").addEventListener("click", () => {
    window.ElectronAudio.click();
    showToast("ELECTRON PASS TIER 1 ACTIVE!");
  });

  document.getElementById("btn-supply-crate").addEventListener("click", () => {
    window.ElectronAudio.click();
    credits += 25;
    syncCreditsUI();
    showToast("+25 ⚡ BONUS FROM SUPPLY CRATE!");
  });

  document.getElementById("btn-add-credits").addEventListener("click", () => {
    document.querySelector('[data-tab="store"]').click();
  });

  // Match Complete Callback
  window.onElectronMatchComplete = function ({ won, score, elims, reward }) {
    credits += reward;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem("er_best_score", String(bestScore));
    }
    if (elims > bestElims) {
      bestElims = elims;
      localStorage.setItem("er_best_elims", String(bestElims));
    }
    syncCreditsUI();

    document.getElementById("gameover-title").textContent = won ? "VICTORY!" : "MATCH COMPLETE";
    document.getElementById("go-score").textContent = score;
    document.getElementById("go-elims").textContent = elims;
    document.getElementById("go-reward").textContent = `+${reward} ⚡`;
    modals.gameover.classList.remove("hidden");
  };

  document.getElementById("btn-go-lobby").addEventListener("click", () => {
    window.ElectronAudio.click();
    window.ElectronCamera.stop();
    modals.gameover.classList.add("hidden");
    showScreen("lobby");
  });

  document.getElementById("btn-go-replay").addEventListener("click", () => {
    window.ElectronAudio.click();
    modals.gameover.classList.add("hidden");
    launchARMatch(activeMode);
  });

  // Boot
  syncCreditsUI();
  syncWeaponUI();
  renderStore();
  renderStandings();
  drawWeaponShowcase();
  runLoadingSequence();
})();
