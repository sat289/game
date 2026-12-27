/* ============================================================================
   SUPER HOOP ARC — COMPLETE LANDSCAPE ARCADE ENGINE (30 LEVELS + AD MANAGER)
   ============================================================================ */
(() => {
  "use strict";

  // --------------------------------------------------------------------------
  // 1. AD MANAGER (Strict Main-Menu-Top-Only Enforcement for nap5k zone 12574529)
  // --------------------------------------------------------------------------
  const AdManager = (() => {
    let scriptInjected = false;
    let adsVisible = false;
    const trackedNodes = new Set();

    function isProtectedNode(node) {
      if (!node || node.nodeType !== 1) return true;
      if (node.id === "game-viewport") return true;
      if (node.tagName === "SCRIPT" || node.tagName === "STYLE" || node.tagName === "LINK") return true;
      return false;
    }

    function applyNodeVisibility(node, show) {
      if (!node || node.nodeType !== 1) return;
      if (show) {
        if (node.dataset.prevDisplay !== undefined) {
          node.style.display = node.dataset.prevDisplay;
        } else {
          node.style.removeProperty("display");
        }
        node.style.removeProperty("visibility");
        node.style.removeProperty("opacity");
        node.style.removeProperty("pointer-events");
      } else {
        if (node.dataset.prevDisplay === undefined) {
          node.dataset.prevDisplay = node.style.display || "";
        }
        node.style.setProperty("display", "none", "important");
        node.style.setProperty("visibility", "hidden", "important");
        node.style.setProperty("opacity", "0", "important");
        node.style.setProperty("pointer-events", "none", "important");
      }
    }

    function setupObserver() {
      const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (!isProtectedNode(node)) {
              // Any third-party element injected outside #game-viewport
              if (!document.getElementById("game-viewport").contains(node)) {
                trackedNodes.add(node);
                applyNodeVisibility(node, adsVisible);
              }
            }
          }
        }
      });
      observer.observe(document.documentElement, { childList: true });
      observer.observe(document.body, { childList: true });
    }

    function injectAdScriptOnce() {
      if (scriptInjected) return;
      scriptInjected = true;
      const slot = document.getElementById("menu-ad-top-slot");
      try {
        (function (s) {
          s.dataset.zone = "12574529";
          s.src = "https://nap5k.com/tag.min.js";
        })(
          (slot || [document.documentElement, document.body].filter(Boolean).pop())
            .appendChild(document.createElement("script"))
        );
      } catch (err) {
        console.warn("Ad script load skipped:", err);
      }
    }

    function setVisible(show) {
      adsVisible = !!show;
      if (adsVisible) {
        document.body.classList.add("ads-visible");
        document.body.classList.remove("ads-hidden");
        injectAdScriptOnce();
      } else {
        document.body.classList.remove("ads-visible");
        document.body.classList.add("ads-hidden");
      }
      // Enforce visibility on all tracked external ad nodes
      for (const node of trackedNodes) {
        if (document.contains(node)) {
          applyNodeVisibility(node, adsVisible);
        } else {
          trackedNodes.delete(node);
        }
      }
    }

    setupObserver();
    return { setVisible };
  })();

  // --------------------------------------------------------------------------
  // 2. SOUND ENGINE (Procedural Web Audio API SFX)
  // --------------------------------------------------------------------------
  const SFX = (() => {
    let ctx = null;
    let enabled = true;

    function ensure() {
      if (!enabled) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, endFreq, dur, type = "sine", vol = 0.22) {
      const c = ensure();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur);
    }

    return {
      isEnabled: () => enabled,
      toggle: () => {
        enabled = !enabled;
        return enabled;
      },
      click: () => tone(520, 680, 0.06, "triangle", 0.14),
      shoot: () => tone(240, 440, 0.12, "sine", 0.18),
      bounce: (strength = 1) => tone(150, 72, 0.1, "triangle", Math.min(0.25, 0.08 + strength * 0.14)),
      rim: () => tone(420, 210, 0.11, "square", 0.12),
      board: () => tone(220, 110, 0.09, "triangle", 0.16),
      swish: () => {
        tone(560, 880, 0.16, "sine", 0.18);
        setTimeout(() => tone(880, 1180, 0.18, "triangle", 0.15), 70);
      },
      win: () => {
        [523, 659, 784, 1046].forEach((f, i) => {
          setTimeout(() => tone(f, f * 1.02, 0.22, "triangle", 0.18), i * 95);
        });
      },
      fail: () => {
        [330, 277, 220].forEach((f, i) => {
          setTimeout(() => tone(f, f * 0.94, 0.24, "sawtooth", 0.12), i * 130);
        });
      }
    };
  })();

  // --------------------------------------------------------------------------
  // 3. LEVEL DEFINITIONS (30 Progressive Levels)
  //    Level 1: 5 balls / 3 goals
  //    Level 2: 7 balls / 5 goals
  //    Level 3: 10 balls / 6 goals
  //    Levels 4-30: Growing challenge (moving hoop, wind, shorter guide)
  // --------------------------------------------------------------------------
  const LEVELS = [];
  for (let i = 1; i <= 30; i++) {
    let balls, target;
    if (i === 1) {
      balls = 5; target = 3;
    } else if (i === 2) {
      balls = 7; target = 5;
    } else if (i === 3) {
      balls = 10; target = 6;
    } else {
      balls = Math.min(18, 9 + Math.floor(i * 0.35));
      target = Math.min(balls - 2, Math.max(6, Math.round(balls * (0.62 + (i / 30) * 0.16))));
    }

    const hoopX = 950 + ((i % 4) * 32);
    const hoopY = 270 + ((i % 3) - 1) * 42;
    const moveY = i >= 5 ? Math.min(95, 22 + (i - 5) * 3.2) : 0;
    const moveX = i >= 12 ? Math.min(70, (i - 12) * 3.8) : 0;
    const moveSpeed = i >= 5 ? Math.min(2.2, 0.85 + (i - 5) * 0.055) : 0;
    const wind = i >= 7 ? ((i % 2 === 0 ? 1 : -1) * Math.min(180, 35 + (i - 7) * 6.5)) : 0;
    const guideDots = Math.max(6, 18 - Math.floor(i * 0.38));

    LEVELS.push({
      id: i,
      balls,
      target,
      hoopX,
      hoopY,
      moveX,
      moveY,
      moveSpeed,
      wind,
      guideDots
    });
  }

  // --------------------------------------------------------------------------
  // 4. STORAGE (localStorage for unlocked level & stars)
  // --------------------------------------------------------------------------
  const STORAGE_KEY = "super_hoop_arc_save_v1";
  let saveData = { unlocked: 1, stars: {} };

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.unlocked === "number") {
          saveData.unlocked = Math.max(1, Math.min(30, parsed.unlocked));
          saveData.stars = parsed.stars || {};
        }
      }
    } catch (_) {}
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (_) {}
  }

  function getTotalStars() {
    return Object.values(saveData.stars).reduce((a, b) => a + (Number(b) || 0), 0);
  }

  loadSave();

  // --------------------------------------------------------------------------
  // 5. DOM REFERENCES & AUTO-LANDSCAPE ROTATION
  // --------------------------------------------------------------------------
  const viewportEl = document.getElementById("game-viewport");
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const CW = 1280;
  const CH = 720;
  const FLOOR_Y = 635;

  const screens = {
    loading: document.getElementById("screen-loading"),
    menu: document.getElementById("screen-menu"),
    levels: document.getElementById("screen-levels"),
    game: document.getElementById("screen-game")
  };

  let currentScreen = "loading";
  let isRotatedLandscape = false;

  function updateViewportOrientation() {
    const portrait = window.innerHeight > window.innerWidth;
    isRotatedLandscape = portrait;
    viewportEl.classList.toggle("rotated-landscape", portrait);
  }

  window.addEventListener("resize", updateViewportOrientation);
  window.addEventListener("orientationchange", updateViewportOrientation);
  updateViewportOrientation();

  function showScreen(name) {
    currentScreen = name;
    Object.keys(screens).forEach((k) => {
      screens[k].classList.toggle("active", k === name);
    });
    // STRICT AD RULE: Visible ONLY on Main Menu ('menu'), hidden everywhere else
    AdManager.setVisible(name === "menu");

    if (name === "menu") {
      refreshMenuStats();
    } else if (name === "levels") {
      renderLevelsGrid();
    }
  }

  function refreshMenuStats() {
    document.getElementById("menu-unlocked-lvl").textContent = saveData.unlocked;
    document.getElementById("menu-total-stars").textContent = getTotalStars();
  }

  function updateSoundButtons() {
    const icon = SFX.isEnabled() ? "🔊" : "🔇";
    document.getElementById("btn-sound-menu").textContent = icon;
    document.getElementById("btn-hud-sound").textContent = icon;
  }

  // --------------------------------------------------------------------------
  // 6. GAMEPLAY STATE & PHYSICS CONSTANTS
  // --------------------------------------------------------------------------
  const GRAVITY = 1220;
  const BALL_RADIUS = 24;
  const RIM_WIDTH = 106;
  const RIM_THICK = 7;
  const BOARD_W = 14;
  const BOARD_H = 126;

  let activeLevel = LEVELS[0];
  let ballsLeft = 5;
  let goalsScored = 0;
  let streak = 0;
  let levelEnded = false;
  let timeSec = 0;
  let netRipple = 0;

  const hoop = {
    baseX: 980,
    baseY: 280,
    x: 980,
    y: 280,
    rimLeftX: 927,
    rimRightX: 1033,
    boardX: 1036,
    boardTopY: 186
  };

  const ball = {
    spawnX: 250,
    spawnY: 470,
    x: 250,
    y: 470,
    vx: 0,
    vy: 0,
    angle: 0,
    angVel: 0,
    state: "ready", // 'ready' | 'flying' | 'settled'
    flightTime: 0,
    scoredThisShot: false,
    hitRim: false,
    hitBoard: false,
    trail: []
  };

  const drag = {
    active: false,
    startX: 0,
    startY: 0,
    currX: 0,
    currY: 0,
    launchVx: 0,
    launchVy: 0
  };

  const particles = [];
  const popups = [];

  function spawnParticles(x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 340;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 140,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        life: 0.75 + Math.random() * 0.55,
        maxLife: 1.3,
        rot: Math.random() * 6.28,
        vrot: (Math.random() - 0.5) * 10
      });
    }
  }

  function addPopup(text, x, y, color = "#ffea00") {
    popups.push({ text, x, y, vy: -75, life: 1.15, maxLife: 1.15, color });
  }

  function updateHUD() {
    document.getElementById("hud-level-num").textContent = activeLevel.id;
    document.getElementById("hud-goals-val").textContent = `${goalsScored} / ${activeLevel.target}`;
    document.getElementById("hud-balls-val").textContent = ballsLeft;

    const windVal = Math.round(activeLevel.wind);
    const windText = document.getElementById("hud-wind-val");
    const windArrow = document.getElementById("hud-wind-arrow");
    if (windVal === 0) {
      windArrow.textContent = "💨";
      windText.textContent = "CALM";
    } else if (windVal > 0) {
      windArrow.textContent = "➡";
      windText.textContent = `+${Math.round(windVal / 10)}`;
    } else {
      windArrow.textContent = "⬅";
      windText.textContent = `${Math.round(windVal / 10)}`;
    }
  }

  function resetBallForShot() {
    const variedX = 210 + ((activeLevel.balls - ballsLeft) % 3) * 48;
    const variedY = 445 + ((activeLevel.balls - ballsLeft) % 2) * 35;
    ball.spawnX = variedX;
    ball.spawnY = variedY;
    ball.x = variedX;
    ball.y = variedY;
    ball.vx = 0;
    ball.vy = 0;
    ball.angle = 0;
    ball.angVel = 0;
    ball.state = "ready";
    ball.flightTime = 0;
    ball.scoredThisShot = false;
    ball.hitRim = false;
    ball.hitBoard = false;
    ball.trail = [];
    drag.active = false;
  }

  function startLevel(levelId) {
    const lvl = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    activeLevel = lvl;
    ballsLeft = lvl.balls;
    goalsScored = 0;
    streak = 0;
    levelEnded = false;
    netRipple = 0;
    particles.length = 0;
    popups.length = 0;

    hoop.baseX = lvl.hoopX;
    hoop.baseY = lvl.hoopY;
    updateHoopPosition(0);

    document.getElementById("result-modal").classList.add("hidden");
    const hint = document.getElementById("aim-hint");
    hint.classList.toggle("hidden", lvl.id > 2);

    resetBallForShot();
    updateHUD();
    showScreen("game");
  }

  function updateHoopPosition(t) {
    hoop.x = hoop.baseX + Math.sin(t * activeLevel.moveSpeed) * activeLevel.moveX;
    hoop.y = hoop.baseY + Math.cos(t * activeLevel.moveSpeed * 1.15) * activeLevel.moveY;
    hoop.rimLeftX = hoop.x - RIM_WIDTH * 0.5;
    hoop.rimRightX = hoop.x + RIM_WIDTH * 0.5;
    hoop.boardX = hoop.rimRightX + 6;
    hoop.boardTopY = hoop.y - 92;
  }

  function finishLevel(won) {
    if (levelEnded) return;
    levelEnded = true;

    const modal = document.getElementById("result-modal");
    const badge = document.getElementById("modal-badge");
    const starsEl = document.getElementById("modal-stars");
    const summary = document.getElementById("modal-summary");
    const nextBtn = document.getElementById("btn-modal-next");

    if (won) {
      SFX.win();
      const ratio = goalsScored / activeLevel.balls;
      let earned = 1;
      if (ballsLeft >= 2 || ratio >= 0.72) earned = 2;
      if (ballsLeft >= 3 || goalsScored >= activeLevel.target + 1 || ratio >= 0.85) earned = 3;

      const prev = saveData.stars[activeLevel.id] || 0;
      if (earned > prev) saveData.stars[activeLevel.id] = earned;
      if (activeLevel.id >= saveData.unlocked && activeLevel.id < 30) {
        saveData.unlocked = activeLevel.id + 1;
      }
      persistSave();

      badge.textContent = activeLevel.id === 30 ? "CHAMPION! ALL 30 CLEARED!" : `LEVEL ${activeLevel.id} COMPLETE!`;
      badge.classList.remove("fail");
      starsEl.textContent = "★".repeat(earned) + "☆".repeat(3 - earned);
      summary.textContent = `Goals: ${goalsScored} / ${activeLevel.target}  •  Balls Left: ${ballsLeft}`;
      nextBtn.classList.toggle("hidden", activeLevel.id >= 30);
      spawnParticles(CW * 0.5, CH * 0.4, 50, ["#ffea00", "#00e676", "#ff5252", "#40c4ff", "#ffffff"]);
    } else {
      SFX.fail();
      badge.textContent = "OUT OF BALLS!";
      badge.classList.add("fail");
      starsEl.textContent = "☆☆☆";
      summary.textContent = `Goals: ${goalsScored} / ${activeLevel.target} — Try Again!`;
      nextBtn.classList.add("hidden");
    }

    modal.classList.remove("hidden");
  }

  function advanceAfterShot() {
    if (levelEnded) return;
    if (goalsScored >= activeLevel.target) {
      finishLevel(true);
      return;
    }
    const maxPossible = goalsScored + ballsLeft;
    if (ballsLeft <= 0 || maxPossible < activeLevel.target) {
      finishLevel(false);
      return;
    }
    resetBallForShot();
  }

  // --------------------------------------------------------------------------
  // 7. INPUT HANDLING (Accurate mapping in both native & rotated landscape)
  // --------------------------------------------------------------------------
  function getCanvasPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (isRotatedLandscape) {
      // Viewport rotated 90deg clockwise:
      // Screen Y (top->bottom) maps to Logical X (0->CW)
      // Screen X (right->left) maps to Logical Y (0->CH)
      const nx = (clientY - rect.top) / rect.height;
      const ny = (rect.right - clientX) / rect.width;
      return { x: nx * CW, y: ny * CH };
    }
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    return { x: nx * CW, y: ny * CH };
  }

  function computeLaunchVelocity(dx, dy) {
    // Pull-back slingshot style (drag left/down to launch right/up)
    const maxPull = 220;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxPull);
    if (dist < 8) return { vx: 0, vy: 0, power: 0 };
    const nx = dx / dist;
    const ny = dy / dist;
    const speed = clamped * 6.35;
    return { vx: nx * speed, vy: ny * speed, power: clamped / maxPull };
  }

  function onPointerDown(e) {
    if (currentScreen !== "game" || levelEnded || ball.state !== "ready") return;
    if (e.target !== canvas) return;
    const pt = getCanvasPos(e.clientX, e.clientY);
    drag.active = true;
    drag.startX = pt.x;
    drag.startY = pt.y;
    drag.currX = pt.x;
    drag.currY = pt.y;
    drag.launchVx = 0;
    drag.launchVy = 0;
  }

  function onPointerMove(e) {
    if (!drag.active) return;
    const pt = getCanvasPos(e.clientX, e.clientY);
    drag.currX = pt.x;
    drag.currY = pt.y;
    const dx = drag.startX - drag.currX;
    const dy = drag.startY - drag.currY;
    const res = computeLaunchVelocity(dx, dy);
    drag.launchVx = res.vx;
    drag.launchVy = res.vy;
  }

  function onPointerUp() {
    if (!drag.active) return;
    drag.active = false;
    const speed = Math.hypot(drag.launchVx, drag.launchVy);
    if (speed < 180) return;

    document.getElementById("aim-hint").classList.add("hidden");
    ball.vx = drag.launchVx;
    ball.vy = drag.launchVy;
    ball.angVel = (ball.vx > 0 ? 1 : -1) * (4 + speed * 0.008);
    ball.state = "flying";
    ball.flightTime = 0;
    ballsLeft = Math.max(0, ballsLeft - 1);
    updateHUD();
    SFX.shoot();
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  // --------------------------------------------------------------------------
  // 8. 8-SUBSTEP PHYSICS ENGINE
  // --------------------------------------------------------------------------
  function resolveCirclePointCollision(px, py, radius) {
    const dx = ball.x - px;
    const dy = ball.y - py;
    const dist = Math.hypot(dx, dy);
    const minDist = BALL_RADIUS + radius;
    if (dist < minDist && dist > 0.0001) {
      const nx = dx / dist;
      const ny = dy / dist;
      ball.x = px + nx * minDist;
      ball.y = py + ny * minDist;

      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        const restitution = 0.68;
        ball.vx -= (1 + restitution) * vn * nx;
        ball.vy -= (1 + restitution) * vn * ny;
        ball.angVel = (ball.vx * 0.025);
        ball.hitRim = true;
        SFX.rim();
      }
    }
  }

  function stepPhysics(dt) {
    if (currentScreen !== "game") return;

    timeSec += dt;
    updateHoopPosition(timeSec);
    if (netRipple > 0) netRipple = Math.max(0, netRipple - dt * 2.4);

    // Update particles & popups
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += 680 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y += pop.vy * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    if (ball.state !== "flying") return;

    ball.flightTime += dt;
    const SUBSTEPS = 8;
    const subDt = dt / SUBSTEPS;

    for (let s = 0; s < SUBSTEPS; s++) {
      const prevY = ball.y;

      ball.vx += activeLevel.wind * subDt;
      ball.vy += GRAVITY * subDt;
      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;
      ball.angle += ball.angVel * subDt;

      // Backboard collision
      const bx1 = hoop.boardX;
      const bx2 = hoop.boardX + BOARD_W;
      const by1 = hoop.boardTopY;
      const by2 = hoop.boardTopY + BOARD_H;
      const closestX = Math.max(bx1, Math.min(ball.x, bx2));
      const closestY = Math.max(by1, Math.min(ball.y, by2));
      const bdx = ball.x - closestX;
      const bdy = ball.y - closestY;
      const bdist = Math.hypot(bdx, bdy);
      if (bdist < BALL_RADIUS && bdist > 0.0001) {
        const nx = bdx / bdist;
        const ny = bdy / bdist;
        ball.x = closestX + nx * BALL_RADIUS;
        ball.y = closestY + ny * BALL_RADIUS;
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn < 0) {
          ball.vx -= (1 + 0.72) * vn * nx;
          ball.vy -= (1 + 0.72) * vn * ny;
          ball.hitBoard = true;
          SFX.board();
        }
      }

      // Front & Back Rim endpoints
      resolveCirclePointCollision(hoop.rimLeftX, hoop.y, RIM_THICK * 0.85);
      resolveCirclePointCollision(hoop.rimRightX, hoop.y, RIM_THICK * 0.85);

      // Goal detection (ball crosses downward through rim opening)
      if (
        !ball.scoredThisShot &&
        prevY < hoop.y + 6 &&
        ball.y >= hoop.y + 6 &&
        ball.vy > 0 &&
        ball.x > hoop.rimLeftX + 12 &&
        ball.x < hoop.rimRightX - 12
      ) {
        ball.scoredThisShot = true;
        goalsScored++;
        streak++;
        netRipple = 1.0;
        ball.vx *= 0.45;
        ball.vy *= 0.72;
        SFX.swish();
        updateHUD();

        const label = !ball.hitRim && !ball.hitBoard
          ? "SWISH! 🔥"
          : ball.hitBoard
          ? "BANK SHOT! 💥"
          : "GOAL! 🏀";
        addPopup(label, hoop.x, hoop.y - 45, !ball.hitRim ? "#00e676" : "#ffea00");
        if (streak >= 2) {
          addPopup(`COMBO x${streak}!`, hoop.x, hoop.y - 88, "#ff6d00");
        }
        spawnParticles(hoop.x, hoop.y + 16, 26, ["#ffea00", "#00e676", "#ffffff", "#ff6d00"]);
      }

      // Floor collision
      if (ball.y + BALL_RADIUS > FLOOR_Y) {
        ball.y = FLOOR_Y - BALL_RADIUS;
        if (Math.abs(ball.vy) > 95) {
          SFX.bounce(Math.abs(ball.vy) / 800);
          ball.vy = -ball.vy * 0.58;
          ball.vx *= 0.84;
          ball.angVel = ball.vx * 0.03;
        } else {
          ball.vy = 0;
          ball.vx *= 0.9;
        }
      }

      // Left / Right walls
      if (ball.x - BALL_RADIUS < 0) {
        ball.x = BALL_RADIUS;
        ball.vx = Math.abs(ball.vx) * 0.65;
      } else if (ball.x + BALL_RADIUS > CW) {
        ball.x = CW - BALL_RADIUS;
        ball.vx = -Math.abs(ball.vx) * 0.65;
      }
    }

    // Record smooth trail
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 16) ball.trail.shift();

    // Check if shot has settled or timed out
    const speed = Math.hypot(ball.vx, ball.vy);
    const settledOnFloor = ball.y >= FLOOR_Y - BALL_RADIUS - 2 && speed < 85 && ball.flightTime > 0.7;
    if (settledOnFloor || ball.flightTime > 4.2) {
      if (!ball.scoredThisShot) streak = 0;
      ball.state = "settled";
      setTimeout(advanceAfterShot, 260);
    }
  }

  // --------------------------------------------------------------------------
  // 9. RENDERING (Warm Bright Indoor Court + Depth-Layered Hoop & Ball)
  // --------------------------------------------------------------------------
  function drawCourtBackground() {
    // Upper sunlit warm brick wall
    const wallGrad = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    wallGrad.addColorStop(0, "#ffe0b2");
    wallGrad.addColorStop(0.55, "#ffcc80");
    wallGrad.addColorStop(1, "#f5a664");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, CW, FLOOR_Y);

    // Subtle brick texture pattern
    ctx.strokeStyle = "rgba(180, 90, 30, 0.12)";
    ctx.lineWidth = 2;
    const brickH = 32;
    const brickW = 74;
    for (let row = 0; row * brickH < FLOOR_Y - 70; row++) {
      const y = row * brickH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CW, y);
      ctx.stroke();
      const offset = (row % 2) * (brickW * 0.5);
      for (let x = offset; x < CW; x += brickW) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + brickH);
        ctx.stroke();
      }
    }

    // Painted court accent banner along lower wall
    ctx.fillStyle = "#1b8a5a";
    ctx.fillRect(0, FLOOR_Y - 76, CW, 76);
    ctx.fillStyle = "#ffb300";
    ctx.fillRect(0, FLOOR_Y - 82, CW, 8);

    // Stadium ceiling floodlights
    for (let i = 0; i < 4; i++) {
      const lx = 180 + i * 310;
      const beam = ctx.createRadialGradient(lx, 0, 10, lx, 120, 260);
      beam.addColorStop(0, "rgba(255, 255, 235, 0.45)");
      beam.addColorStop(1, "rgba(255, 255, 235, 0)");
      ctx.fillStyle = beam;
      ctx.fillRect(lx - 260, 0, 520, 360);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(lx - 38, 0, 76, 12);
    }

    // Glossy emerald-green indoor court floor
    const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, CH);
    floorGrad.addColorStop(0, "#26a65b");
    floorGrad.addColorStop(0.4, "#1e8449");
    floorGrad.addColorStop(1, "#145a32");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, FLOOR_Y, CW, CH - FLOOR_Y);

    // Crisp white court lines
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.fillRect(0, FLOOR_Y, CW, 5);
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(140, FLOOR_Y + 26, CW - 280, 4);
  }

  function drawHoopBackLayer() {
    // Support pole & bracket
    ctx.fillStyle = "#455a64";
    ctx.fillRect(hoop.boardX + BOARD_W, hoop.y - 16, CW - hoop.boardX, 18);
    ctx.fillStyle = "#263238";
    ctx.fillRect(hoop.boardX + BOARD_W, hoop.y + 2, CW - hoop.boardX, 6);

    // Translucent glass backboard
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.strokeStyle = "#d84315";
    ctx.lineWidth = 4;
    ctx.fillRect(hoop.boardX, hoop.boardTopY, BOARD_W, BOARD_H);
    ctx.strokeRect(hoop.boardX, hoop.boardTopY, BOARD_W, BOARD_H);
    ctx.restore();

    // Back half of rim
    ctx.strokeStyle = "#bf360c";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hoop.rimLeftX, hoop.y);
    ctx.lineTo(hoop.rimRightX, hoop.y);
    ctx.stroke();
  }

  function drawHoopFrontLayer() {
    // Animated diamond-mesh net
    const netH = 74;
    const sway = Math.sin(timeSec * 14) * netRipple * 14;
    const cols = 6;
    const topL = hoop.rimLeftX + 6;
    const topR = hoop.rimRightX - 6;
    const botL = hoop.rimLeftX + 20 + sway;
    const botR = hoop.rimRightX - 20 + sway;

    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = 2.6;

    for (let i = 0; i <= cols; i++) {
      const t = i / cols;
      const xTop = topL + (topR - topL) * t;
      const xBot = botL + (botR - botL) * t;
      ctx.beginPath();
      ctx.moveTo(xTop, hoop.y + 3);
      ctx.lineTo(xBot, hoop.y + netH);
      ctx.stroke();
    }

    // Cross diamond lines
    const rows = 4;
    for (let r = 1; r <= rows; r++) {
      const rt = r / rows;
      const y = hoop.y + 3 + netH * rt;
      const lx = topL + (botL - topL) * rt;
      const rx = topR + (botR - topR) * rt;
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(rx, y);
      ctx.stroke();
    }
    ctx.restore();

    // Bright front rim bar
    ctx.strokeStyle = "#ff5722";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hoop.rimLeftX, hoop.y);
    ctx.lineTo(hoop.rimRightX, hoop.y);
    ctx.stroke();

    // Rim specular highlight
    ctx.strokeStyle = "#ffcc80";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(hoop.rimLeftX + 4, hoop.y - 2);
    ctx.lineTo(hoop.rimRightX - 4, hoop.y - 2);
    ctx.stroke();
  }

  function drawAimTrajectory() {
    if (!drag.active || ball.state !== "ready") return;
    const speed = Math.hypot(drag.launchVx, drag.launchVy);
    if (speed < 120) return;

    const dots = activeLevel.guideDots;
    for (let i = 1; i <= dots; i++) {
      const t = i * 0.058;
      const px = ball.x + drag.launchVx * t + 0.5 * activeLevel.wind * t * t;
      const py = ball.y + drag.launchVy * t + 0.5 * GRAVITY * t * t;
      if (py > FLOOR_Y) break;

      const alpha = Math.max(0.15, 1 - i / (dots + 2));
      const r = Math.max(3.5, 8.5 - i * 0.3);
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(230, 81, 0, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function drawBall() {
    // Ground shadow
    const heightRatio = Math.max(0, Math.min(1, (FLOOR_Y - ball.y) / 500));
    const shadowW = BALL_RADIUS * (1.25 - heightRatio * 0.65);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.32 - heightRatio * 0.2})`;
    ctx.beginPath();
    ctx.ellipse(ball.x, FLOOR_Y + 4, shadowW, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Motion trail
    for (let i = 0; i < ball.trail.length; i++) {
      const tp = ball.trail[i];
      const frac = (i + 1) / ball.trail.length;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, BALL_RADIUS * frac * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 167, 38, ${frac * 0.28})`;
      ctx.fill();
    }

    // 3D-shaded ball
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.angle);

    const grad = ctx.createRadialGradient(-7, -8, 3, 0, 0, BALL_RADIUS);
    grad.addColorStop(0, "#ffcc80");
    grad.addColorStop(0.45, "#f57c00");
    grad.addColorStop(1, "#bf360c");

    ctx.beginPath();
    ctx.arc(0, 0, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Seams
    ctx.strokeStyle = "rgba(45, 16, 0, 0.72)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-BALL_RADIUS, 0);
    ctx.lineTo(BALL_RADIUS, 0);
    ctx.moveTo(0, -BALL_RADIUS);
    ctx.lineTo(0, BALL_RADIUS);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-BALL_RADIUS * 0.68, 0, BALL_RADIUS * 0.72, -0.95, 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(BALL_RADIUS * 0.68, 0, BALL_RADIUS * 0.72, Math.PI - 0.95, Math.PI + 0.95);
    ctx.stroke();

    // Outer crisp rim
    ctx.strokeStyle = "rgba(70, 20, 0, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, BALL_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawEffects() {
    for (const p of particles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size * 0.7);
      ctx.restore();
    }

    for (const pop of popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = "900 34px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#1b2a1f";
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function render() {
    ctx.clearRect(0, 0, CW, CH);
    drawCourtBackground();
    drawHoopBackLayer();
    if (currentScreen === "game") {
      drawAimTrajectory();
      drawBall();
    }
    drawHoopFrontLayer();
    if (currentScreen === "game") {
      drawEffects();
    }
  }

  // --------------------------------------------------------------------------
  // 10. LEVELS GRID UI
  // --------------------------------------------------------------------------
  function renderLevelsGrid() {
    const grid = document.getElementById("levels-grid");
    grid.innerHTML = "";
    document.getElementById("levels-total-stars").textContent = getTotalStars();

    for (const lvl of LEVELS) {
      const unlocked = lvl.id <= saveData.unlocked;
      const earned = saveData.stars[lvl.id] || 0;

      const card = document.createElement("button");
      card.type = "button";
      card.className = "level-card" + (unlocked ? (earned > 0 ? " completed" : "") : " locked");

      const num = document.createElement("div");
      num.className = "level-num";
      num.textContent = unlocked ? lvl.id : "🔒";

      const req = document.createElement("div");
      req.className = "level-req";
      req.textContent = `${lvl.target}/${lvl.balls} Goals`;

      const stars = document.createElement("div");
      stars.className = "level-stars";
      stars.textContent = unlocked ? "★".repeat(earned) + "☆".repeat(3 - earned) : "Locked";

      card.append(num, req, stars);
      if (unlocked) {
        card.addEventListener("click", () => {
          SFX.click();
          startLevel(lvl.id);
        });
      }
      grid.appendChild(card);
    }
  }

  // --------------------------------------------------------------------------
  // 11. BUTTON EVENTS
  // --------------------------------------------------------------------------
  document.getElementById("btn-play").addEventListener("click", () => {
    SFX.click();
    startLevel(saveData.unlocked);
  });

  document.getElementById("btn-levels").addEventListener("click", () => {
    SFX.click();
    showScreen("levels");
  });

  document.getElementById("btn-levels-back").addEventListener("click", () => {
    SFX.click();
    showScreen("menu");
  });

  document.getElementById("btn-sound-menu").addEventListener("click", () => {
    SFX.toggle();
    updateSoundButtons();
    SFX.click();
  });

  document.getElementById("btn-hud-sound").addEventListener("click", () => {
    SFX.toggle();
    updateSoundButtons();
    SFX.click();
  });

  document.getElementById("btn-hud-menu").addEventListener("click", () => {
    SFX.click();
    showScreen("menu");
  });

  document.getElementById("btn-hud-levels").addEventListener("click", () => {
    SFX.click();
    showScreen("levels");
  });

  document.getElementById("btn-hud-restart").addEventListener("click", () => {
    SFX.click();
    startLevel(activeLevel.id);
  });

  document.getElementById("btn-modal-levels").addEventListener("click", () => {
    SFX.click();
    showScreen("levels");
  });

  document.getElementById("btn-modal-retry").addEventListener("click", () => {
    SFX.click();
    startLevel(activeLevel.id);
  });

  document.getElementById("btn-modal-next").addEventListener("click", () => {
    SFX.click();
    startLevel(Math.min(30, activeLevel.id + 1));
  });

  // --------------------------------------------------------------------------
  // 12. 0% - 100% ANIMATED LOADING SEQUENCE
  // --------------------------------------------------------------------------
  function runLoadingSequence() {
    showScreen("loading");
    const fill = document.getElementById("progress-fill");
    const miniBall = document.getElementById("progress-mini-ball");
    const pctText = document.getElementById("progress-text");
    const tipText = document.getElementById("loading-tip");

    const tips = [
      "Polishing the indoor court...",
      "Inflating match balls...",
      "Setting up 30 arcade levels...",
      "Calibrating hoop physics...",
      "Ready to play!"
    ];

    let pct = 0;
    const timer = setInterval(() => {
      pct += 2;
      if (pct > 100) pct = 100;
      fill.style.width = `${pct}%`;
      miniBall.style.left = `${pct}%`;
      pctText.textContent = `${pct}%`;

      const tipIdx = Math.min(tips.length - 1, Math.floor(pct / 22));
      tipText.textContent = tips[tipIdx];

      if (pct >= 100) {
        clearInterval(timer);
        setTimeout(() => {
          showScreen("menu");
        }, 280);
      }
    }, 34);
  }

  // --------------------------------------------------------------------------
  // 13. MAIN ANIMATION LOOP
  // --------------------------------------------------------------------------
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    stepPhysics(dt);
    render();
    requestAnimationFrame(loop);
  }

  updateSoundButtons();
  runLoadingSequence();
  requestAnimationFrame(loop);
})();
