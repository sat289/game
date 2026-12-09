window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Trains = (function() {
  // Real Telugu States Railway Routes
  const ROUTES = [
    { id: "vijayawada",   name: "Vijayawada (BZA)",    code: "BZA", ticketPrice: 80,  unlockCost: 0,      ratingReq: 0,   color: "#facc15" },
    { id: "secunderabad", name: "Secunderabad (SC)",   code: "SC",  ticketPrice: 125, unlockCost: 2200,   ratingReq: 20,  color: "#38bdf8" },
    { id: "vizag",        name: "Visakhapatnam (VSKP)",code: "VSKP",ticketPrice: 185, unlockCost: 12000,  ratingReq: 45,  color: "#4ade80" },
    { id: "tirupati",     name: "Tirupati (TPTY)",     code: "TPTY",ticketPrice: 250, unlockCost: 35000,  ratingReq: 75,  color: "#fb923c" },
    { id: "kakinada",     name: "Kakinada Town (CCT)", code: "CCT", ticketPrice: 330, unlockCost: 85000,  ratingReq: 110, color: "#f472b6" },
    { id: "warangal",     name: "Warangal (WL)",       code: "WL",  ticketPrice: 430, unlockCost: 165000, ratingReq: 150, color: "#c084fc" }
  ];

  // Authentic Real Indian Railways Train Models!
  const MODELS = {
    godavari_icf: {
      id: "godavari_icf", name: "Godavari Express (ICF)", trainNo: "12727",
      locoName: "WAP-4 Electric", bonusPct: 100, capacity: 16, cost: 1800,
      locoColor: "#b91c1c", coachColor: "#1d4ed8", stripeColor: "#fef08a", aero: false
    },
    vande_bharat: {
      id: "vande_bharat", name: "Vande Bharat Express", trainNo: "20833",
      locoName: "Train-18 EMU", bonusPct: 140, capacity: 24, cost: 5500,
      locoColor: "#f8fafc", coachColor: "#f8fafc", stripeColor: "#f97316", aero: true
    },
    rajdhani_lhb: {
      id: "rajdhani_lhb", name: "Secunderabad Rajdhani", trainNo: "12437",
      locoName: "WAP-7 White King", bonusPct: 165, capacity: 28, cost: 14000,
      locoColor: "#f1f5f9", coachColor: "#dc2626", stripeColor: "#cbd5e1", aero: false
    },
    shatabdi_lhb: {
      id: "shatabdi_lhb", name: "Jan Shatabdi Express", trainNo: "12077",
      locoName: "WAP-5 Speedster", bonusPct: 130, capacity: 22, cost: 8500,
      locoColor: "#e2e8f0", coachColor: "#0284c7", stripeColor: "#e2e8f0", aero: false
    },
    tejas_lhb: {
      id: "tejas_lhb", name: "Tejas Superfast", trainNo: "22119",
      locoName: "WAP-7 Tejas", bonusPct: 185, capacity: 32, cost: 28000,
      locoColor: "#f59e0b", coachColor: "#fbbf24", stripeColor: "#ea580c", aero: false
    },
    garib_rath: {
      id: "garib_rath", name: "Visakha Garib Rath", trainNo: "12739",
      locoName: "WAP-7 SCR", bonusPct: 150, capacity: 30, cost: 19500,
      locoColor: "#f8fafc", coachColor: "#15803d", stripeColor: "#facc15", aero: false
    },
    mmts_local: {
      id: "mmts_local", name: "MMTS / MEMU Local", trainNo: "47152",
      locoName: "MEMU Cab", bonusPct: 95, capacity: 26, cost: 3200,
      locoColor: "#cbd5e1", coachColor: "#e2e8f0", stripeColor: "#991b1b", aero: false
    }
  };

  // Active trains currently arriving / boarding / departing on platforms
  const activeTrains = [];

  function getRoute(id) { return ROUTES.find(r => r.id === id) || ROUTES[0]; }
  function getModel(id) { return MODELS[id] || MODELS.godavari_icf; }

  function getActiveDisplayCode(state) {
    if (activeTrains.length > 0) {
      const m = getModel(activeTrains[0].modelId);
      return m.trainNo;
    }
    const first = state.ownedTrains[0];
    return first ? getModel(first.modelId).trainNo : "20833";
  }

  function dispatchTrain(trainObj, platformIndex) {
    // Avoid double-spawning on same platform
    if (activeTrains.some(t => t.platformIndex === platformIndex)) return false;
    const plat = window.RailTycoon.Platforms.PLATFORMS[platformIndex];
    if (!plat) return false;
    const model = getModel(trainObj.modelId);
    const route = getRoute(trainObj.routeId);

    activeTrains.push({
      uid: trainObj.uid,
      modelId: trainObj.modelId,
      routeId: trainObj.routeId,
      level: trainObj.level || 1,
      platformIndex,
      y: plat.trackY - 17,
      x: -760,
      stopX: 290,
      phase: "arriving", // arriving -> boarding -> departing
      boardTimer: 9.5,
      boardedCount: 0,
      maxCap: model.capacity + (trainObj.level - 1) * 4
    });

    window.RailTycoon.Audio.play("arrive");
    window.RailTycoon.Notice.setLiveAnnouncement(
      `🔔 Yatrikulaku Mukhya Gamanika: Train No. ${model.trainNo} ${model.name} (${route.name}) Platform ${platformIndex + 1} pai vastondi!`,
      true
    );
    return true;
  }

  function getBoardingTrain() {
    return activeTrains.find(t => t.phase === "boarding" && t.boardedCount < t.maxCap) || null;
  }

  function boardPassenger(train) {
    if (!train) return;
    train.boardedCount++;
  }

  function update(dt, state) {
    for (let i = activeTrains.length - 1; i >= 0; i--) {
      const t = activeTrains[i];
      if (t.phase === "arriving") {
        t.x += 270 * dt;
        if (t.x >= t.stopX) {
          t.x = t.stopX;
          t.phase = "boarding";
          window.RailTycoon.Audio.play("beep");
        }
      } else if (t.phase === "boarding") {
        t.boardTimer -= dt;
        if (t.boardTimer <= 0) {
          t.phase = "departing";
          window.RailTycoon.Audio.play("horn");

          // Payout Revenue + Station Subsidy!
          const model = getModel(t.modelId);
          const route = getRoute(t.routeId);
          const pax = Math.max(4, t.boardedCount + Math.floor(state.rating * 0.14));
          const mult = (model.bonusPct / 100) * (1 + (t.level - 1) * 0.2);
          const fareRev = Math.round(pax * route.ticketPrice * mult);
          const subsidy = Math.round(
            Object.values(state.rooms).reduce((s, r) => s + window.RailTycoon.Rooms.getRoomSubsidy(r), 0) * 0.45
          );

          window.RailTycoon.Main.addMoney(fareRev, t.x + 360, t.y - 10, false);
          window.RailTycoon.Main.addMoney(subsidy, t.x + 260, t.y + 12, true);
          state.trainsDispatched++;
          state.totalPassengersServed += pax;
          state.rating += 1;

          window.RailTycoon.Notice.toast(`🚆 +₹${fareRev.toLocaleString("en-IN")} | ${pax} Pax • ${model.name} Departed!`, "train");
          if (subsidy > 0) {
            window.RailTycoon.Notice.toast(`🏛️ +₹${subsidy.toLocaleString("en-IN")} SCR Station Subsidy`, "cash");
          }
          window.RailTycoon.Storage.save(state);
        }
      } else if (t.phase === "departing") {
        t.x += 340 * dt;
        if (t.x > 1950) {
          activeTrains.splice(i, 1);
        }
      }
    }
  }

  // Detailed Indian Railways Train Renderer (4 LHB/ICF Coaches + WAP-7 / Vande Bharat Aerodynamic Nose)
  function draw(ctx, nightAlpha) {
    activeTrains.forEach(t => {
      const m = getModel(t.modelId);
      const coachW = 135;
      const coachH = 38;
      const gap = 5;

      ctx.save();
      // Draw 4 Coaches + Front Locomotive (Left to Right -> moving East)
      for (let c = 0; c < 5; c++) {
        const cx = t.x + c * (coachW + gap);
        const isLoco = (c === 4);

        // Track Shadow
        ctx.fillStyle = "rgba(0,0,0,0.38)";
        ctx.fillRect(cx + 4, t.y + 6, coachW, coachH);

        // Coach / Loco Shell
        ctx.fillStyle = isLoco ? m.locoColor : m.coachColor;
        ctx.beginPath();
        if (isLoco && m.aero) {
          // Sleek Vande Bharat Bullet Nose!
          ctx.moveTo(cx, t.y);
          ctx.lineTo(cx + coachW - 26, t.y);
          ctx.quadraticCurveTo(cx + coachW + 14, t.y + coachH / 2, cx + coachW - 26, t.y + coachH);
          ctx.lineTo(cx, t.y + coachH);
          ctx.closePath();
        } else {
          ctx.roundRect(cx, t.y, coachW, coachH, isLoco ? 7 : 4);
        }
        ctx.fill();

        // Roof AC Pods / Pantograph
        ctx.fillStyle = "rgba(15,23,42,0.18)";
        ctx.fillRect(cx + 8, t.y + 4, coachW - 22, coachH - 8);

        // Iconic Indian Railway Livery Stripe
        ctx.fillStyle = m.stripeColor;
        ctx.fillRect(cx + 2, t.y + coachH - 8, isLoco && m.aero ? coachW - 14 : coachW - 4, 4);
        ctx.fillRect(cx + 2, t.y + 4, isLoco && m.aero ? coachW - 20 : coachW - 4, 3);

        if (!isLoco) {
          // Coach Windows (Lit warm gold at night!)
          ctx.fillStyle = nightAlpha > 0.25 ? "#fde047" : "#1e293b";
          for (let wx = cx + 12; wx < cx + coachW - 16; wx += 18) {
            ctx.fillRect(wx, t.y + 11, 12, 14);
          }
          // Doors (Open green glow while boarding!)
          ctx.fillStyle = t.phase === "boarding" ? "#4ade80" : "#64748b";
          ctx.fillRect(cx + 3, t.y + coachH - 4, 7, 4);
          ctx.fillRect(cx + coachW - 10, t.y + coachH - 4, 7, 4);
        } else {
          // Locomotive Windshield + Pantograph + Train Number
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(cx + coachW - 32, t.y + 8, 16, coachH - 16);
          // Electric Pantograph diamond on roof
          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx + 35, t.y + 19);
          ctx.lineTo(cx + 52, t.y + 8);
          ctx.lineTo(cx + 68, t.y + 19);
          ctx.lineTo(cx + 52, t.y + 30);
          ctx.closePath();
          ctx.stroke();

          ctx.fillStyle = m.aero ? "#111" : "#fff";
          ctx.font = "bold 9px sans-serif";
          ctx.fillText(m.trainNo, cx + 10, t.y + 23);

          // Powerful Locomotive Twin Headlight Beam at Night!
          if (nightAlpha > 0.15 || t.phase !== "boarding") {
            const beamA = Math.max(0.22, nightAlpha * 0.65);
            const grd = ctx.createLinearGradient(cx + coachW, t.y, cx + coachW + 170, t.y);
            grd.addColorStop(0, `rgba(254, 249, 195, ${beamA})`);
            grd.addColorStop(1, "rgba(254, 249, 195, 0)");
            ctx.fillStyle = grd;
            ctx.beginPath();
            ctx.moveTo(cx + coachW - 4, t.y + 10);
            ctx.lineTo(cx + coachW + 170, t.y - 22);
            ctx.lineTo(cx + coachW + 170, t.y + coachH + 22);
            ctx.lineTo(cx + coachW - 4, t.y + coachH - 10);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Boarding Progress Pill above Train
      if (t.phase === "boarding") {
        const px = t.x + 280;
        const py = t.y - 26;
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.beginPath(); ctx.roundRect(px, py, 195, 22, 7); ctx.fill();
        ctx.fillStyle = "#4ade80";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText(`🚆 ${m.name} • ${t.boardedCount}/${t.maxCap} (${Math.ceil(t.boardTimer)}s)`, px + 8, py + 15);
      }
      ctx.restore();
    });
  }

  // ===== RAILWAY ROUTES MODAL (Matches Video 2 & Video 8) =====
  function openRoutesModal() {
    const state = window.RailTycoon.State;
    const rows = ROUTES.map(r => {
      const unlocked = state.routesUnlocked.includes(r.id);
      const assigned = state.ownedTrains.filter(t => t.routeId === r.id);
      return `
        <div class="route-card ${unlocked ? "unlocked" : ""}">
          <div>
            <span class="route-badge" style="background:${r.color}">${r.code}</span>
            <strong style="margin-left:6px;font-size:14px">${r.name}</strong>
            <div style="font-size:11px;color:#cbd5e1;margin-top:4px;">
              Ticket Fare: ₹${r.ticketPrice} • Trains Assigned: ${assigned.length}
              ${!unlocked ? ` • Req Rating ★${r.ratingReq}` : ""}
            </div>
          </div>
          ${unlocked
            ? `<button class="btn-blue" onclick="RailTycoon.Schedule.openModal()">SCHEDULE</button>`
            : `<button class="btn-green" onclick="RailTycoon.Trains.unlockRoute('${r.id}')">UNLOCK ₹${r.unlockCost.toLocaleString("en-IN")}</button>`
          }
        </div>
      `;
    }).join("");

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">🗺️ Telugu States Railway Lines</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        ${rows}
        <button class="btn-primary-xl" style="margin-top:6px" onclick="RailTycoon.Schedule.openModal()">🚆 OPEN 24H TRAIN SCHEDULE</button>
      </div>
    `);
  }

  function unlockRoute(routeId) {
    const state = window.RailTycoon.State;
    const r = getRoute(routeId);
    if (state.routesUnlocked.includes(routeId)) return;
    if (state.rating < r.ratingReq) {
      window.RailTycoon.Notice.toast(`Need Station Rating ★${r.ratingReq} for ${r.name}!`, "warn");
      return;
    }
    if (state.money < r.unlockCost) {
      window.RailTycoon.Notice.toast(`Need ₹${r.unlockCost.toLocaleString("en-IN")}!`, "warn");
      return;
    }
    state.money -= r.unlockCost;
    state.routesUnlocked.push(routeId);
    state.rating += 12;
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Missions.burstConfetti();
    window.RailTycoon.Notice.toast(`🎉 New Route Unlocked: ${r.name}!`, "train");
    window.RailTycoon.Storage.save(state);
    openRoutesModal();
  }

  // ===== INDIAN TRAINS FLEET & SHOP MODAL (Matches Video 4) =====
  function openTrainsModal() {
    const state = window.RailTycoon.State;
    const ownedHtml = state.ownedTrains.map(t => {
      const m = getModel(t.modelId);
      const r = getRoute(t.routeId);
      const upCost = Math.round(m.cost * 0.6 * t.level);
      const routeOpts = state.routesUnlocked.map(rid => {
        const ro = getRoute(rid);
        return `<option value="${rid}" ${rid === t.routeId ? "selected" : ""}>${ro.name} (₹${ro.ticketPrice})</option>`;
      }).join("");
      return `
        <div class="route-card unlocked" style="flex-direction:column;align-items:stretch;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div style="width:90px;height:8px;border-radius:4px;background:${m.coachColor};border-bottom:3px solid ${m.stripeColor};margin-bottom:4px;"></div>
              <strong>${m.trainNo} ${m.name}</strong> <span style="color:#facc15;font-size:11px;">Lv.${t.level}</span>
              <div style="font-size:11px;color:#cbd5e1;">Loco: ${m.locoName} • Bonus ${m.bonusPct + (t.level-1)*20}% • Cap ${m.capacity + (t.level-1)*4}</div>
            </div>
            <button class="btn-green" onclick="RailTycoon.Trains.upgradeTrain('${t.uid}')">UP ₹${upCost.toLocaleString("en-IN")}</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;margin-top:6px;">
            <span style="font-size:11px;color:#93c5fd;">Route:</span>
            <select onchange="RailTycoon.Trains.setTrainRoute('${t.uid}', this.value)" style="flex:1;background:#0f172a;color:#fff;padding:5px;border-radius:7px;border:1px solid #38bdf8;">
              ${routeOpts}
            </select>
            <button class="btn-blue" onclick="RailTycoon.Trains.dispatchNow('${t.uid}')">▶ SEND</button>
          </div>
        </div>
      `;
    }).join("");

    const shopHtml = Object.values(MODELS).map(m => `
      <div class="route-card">
        <div>
          <div style="width:76px;height:8px;border-radius:4px;background:${m.coachColor};border-bottom:3px solid ${m.stripeColor};margin-bottom:4px;"></div>
          <strong>${m.trainNo} ${m.name}</strong>
          <div style="font-size:11px;color:#cbd5e1;">${m.locoName} • Bonus ${m.bonusPct}% • Cap ${m.capacity}</div>
        </div>
        <button class="btn-green" onclick="RailTycoon.Trains.buyTrain('${m.id}')">BUY ₹${m.cost.toLocaleString("en-IN")}</button>
      </div>
    `).join("");

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">🚆 Indian Railways Fleet (${state.ownedTrains.length})</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div style="font-size:12px;font-weight:800;color:#facc15;">YOUR TRAINS IN SERVICE</div>
        ${ownedHtml}
        <div style="font-size:12px;font-weight:800;color:#38bdf8;margin-top:8px;">BUY NEW REAL INDIAN TRAINS</div>
        ${shopHtml}
      </div>
    `);
  }

  function buyTrain(modelId) {
    const state = window.RailTycoon.State;
    const m = getModel(modelId);
    if (state.money < m.cost) {
      window.RailTycoon.Notice.toast(`Need ₹${m.cost.toLocaleString("en-IN")} to buy ${m.name}!`, "warn");
      return;
    }
    state.money -= m.cost;
    const uid = "t" + (Date.now() % 100000);
    state.ownedTrains.push({
      uid,
      modelId,
      routeId: state.routesUnlocked[state.routesUnlocked.length - 1] || "vijayawada",
      level: 1
    });
    state.rating += 10;
    window.RailTycoon.Audio.play("horn");
    window.RailTycoon.Missions.burstConfetti();
    window.RailTycoon.Notice.toast(`🚆 Purchased ${m.name}! Assign it in Schedule!`, "train");
    window.RailTycoon.Storage.save(state);
    openTrainsModal();
  }

  function upgradeTrain(uid) {
    const state = window.RailTycoon.State;
    const t = state.ownedTrains.find(x => x.uid === uid);
    if (!t) return;
    const m = getModel(t.modelId);
    const upCost = Math.round(m.cost * 0.6 * t.level);
    if (state.money < upCost) {
      window.RailTycoon.Notice.toast("Not enough cash!", "warn");
      return;
    }
    state.money -= upCost;
    t.level++;
    state.rating += 4;
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Storage.save(state);
    openTrainsModal();
  }

  function setTrainRoute(uid, routeId) {
    const state = window.RailTycoon.State;
    const t = state.ownedTrains.find(x => x.uid === uid);
    if (t) {
      t.routeId = routeId;
      window.RailTycoon.Storage.save(state);
      window.RailTycoon.Audio.play("beep");
    }
  }

  function dispatchNow(uid) {
    const state = window.RailTycoon.State;
    const t = state.ownedTrains.find(x => x.uid === uid);
    if (!t) return;
    for (let p = 0; p < state.platformsUnlocked; p++) {
      if (dispatchTrain(t, p)) {
        window.RailTycoon.Main.closeModal();
        window.RailTycoon.Main.jumpCamera("platforms");
        return;
      }
    }
    window.RailTycoon.Notice.toast("All unlocked platforms are busy right now!", "warn");
  }

  return {
    ROUTES, MODELS, activeTrains, getRoute, getModel, getActiveDisplayCode,
    dispatchTrain, getBoardingTrain, boardPassenger, update, draw,
    openRoutesModal, unlockRoute, openTrainsModal, buyTrain, upgradeTrain, setTrainRoute, dispatchNow
  };
})();
