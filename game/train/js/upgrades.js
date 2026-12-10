window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Upgrades = (function() {
  function openRoomModal(roomId) {
    const state = window.RailTycoon.State;
    const room = state.rooms[roomId];
    if (!room) return;
    const now = Date.now();

    // Case 1: Under Construction -> show countdown + instant finish
    if (room.buildingUntil > now) {
      const remSec = Math.ceil((room.buildingUntil - now) / 1000);
      const gemCost = Math.max(1, Math.ceil(remSec / 5));
      window.RailTycoon.Main.openModal(`
        <div class="modal-header">
          <div class="modal-title">${room.icon} ${room.name} (Building)</div>
          <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="blueprint-card">
            <div class="blueprint-emoji">🔨</div>
            <div class="blueprint-desc">Construction finishing in <strong>${remSec}s</strong>...</div>
            <button class="btn-gem" onclick="RailTycoon.Upgrades.finishInstant('${roomId}', ${gemCost})">💎 ${gemCost} COMPLETE NOW</button>
          </div>
        </div>
      `);
      return;
    }

    // Case 2: Locked Room -> Blueprint Preview Card (Matches Video 13457 00:58 & Video 13461 00:26!)
    if (!room.unlocked) {
      let reqOk = true;
      let reqMsg = "Ready to construct!";
      let reqRoomObj = null;
      if (room.reqRoom) {
        reqRoomObj = state.rooms[room.reqRoom];
        if (!reqRoomObj || !reqRoomObj.unlocked || reqRoomObj.level < (room.reqLevel || 1)) {
          reqOk = false;
          reqMsg = `Require: ${reqRoomObj.name} (Lv.${room.reqLevel || 1})`;
          window.RailTycoon.Notice.showPrereq(reqRoomObj.name, room.reqLevel || 1, room.reqRoom);
        }
      }
      window.RailTycoon.Main.openModal(`
        <div class="modal-header">
          <div class="modal-title">${room.icon} Build ${room.name}</div>
          <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="blueprint-card">
            <div class="blueprint-emoji">${room.icon}</div>
            <div class="blueprint-desc">${room.desc || "Build this station room to serve more passengers!"}</div>
            <div style="font-size:11px;color:${reqOk ? "#4ade80" : "#fca5a5"};font-weight:900;margin-bottom:10px;">
              ${reqOk ? `✅ ${reqMsg}` : `🔒 ${reqMsg}`} • ⚡ ${room.powerBase} Power • ⏱️ ${room.buildSec || 6}s
            </div>
            ${reqOk
              ? `<button class="btn-green" style="width:100%;padding:12px;font-size:14px;" onclick="RailTycoon.Upgrades.startBuild('${roomId}')">🔨 BUILD NOW — ₹${room.baseCost.toLocaleString("en-IN")}</button>`
              : `<button class="btn-red" style="width:100%;padding:11px;" onclick="RailTycoon.Upgrades.goToRoom('${room.reqRoom}')">GO NOW → ${reqRoomObj ? reqRoomObj.name : ""}</button>`
            }
          </div>
        </div>
      `);
      return;
    }

    // Case 3: Unlocked Room -> Upgrade + Hire/Build Extra Units (Ticket Counters, Sofas, Scanners, Tables)
    const upCost = window.RailTycoon.Rooms.getUpgradeCost(room);
    const slotCost = window.RailTycoon.Rooms.getSlotCost(room);
    const sub = window.RailTycoon.Rooms.getRoomSubsidy(room);
    const usedP = window.RailTycoon.Rooms.getPowerUsed(state);
    const maxP = window.RailTycoon.Rooms.getPowerMax(state);

    let slotTiles = "";
    for (let i = 0; i < room.maxSlots; i++) {
      const owned = i < room.slots;
      const isNext = (i === room.slots);
      slotTiles += `
        <div class="slot-tile ${owned ? "owned" : (isNext ? "next-build" : "locked")}" onclick="${isNext ? `RailTycoon.Upgrades.buySlot('${roomId}')` : ""}">
          <div class="slot-tile-icon">${owned ? room.icon : (isNext ? "➕" : "🔒")}</div>
          <div class="slot-tile-lbl">${owned ? `#${i + 1} Built` : (isNext ? `₹${slotCost.toLocaleString("en-IN")}` : "Locked")}</div>
        </div>
      `;
    }

    let diningExtra = "";
    if (roomId === "dining") {
      const earnCost = Math.round(1400 * Math.pow(1.45, room.earningsLv || 1));
      const spdCost = Math.round(1200 * Math.pow(1.45, room.speedLv || 1));
      diningExtra = `
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>🍛 Dining Earnings Lv.${room.earningsLv || 1}</h4>
            <p>Boosts Idli, Dosa &amp; Biryani earnings (+35% per level)</p>
          </div>
          <button class="btn-green" onclick="RailTycoon.Upgrades.upgradeDiningStat('earnings', ${earnCost})">UP ₹${earnCost.toLocaleString("en-IN")}</button>
        </div>
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>⏱️ Conveyor Speed Lv.${room.speedLv || 1}</h4>
            <p>Faster food belt &amp; quicker dining turnaround</p>
          </div>
          <button class="btn-blue" onclick="RailTycoon.Upgrades.upgradeDiningStat('speed', ${spdCost})">UP ₹${spdCost.toLocaleString("en-IN")}</button>
        </div>
      `;
    }

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">${room.icon} ${room.name} — Lv.${room.level}</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="stat-strip">
          <div class="stat-card">
            <div class="stat-lbl">${roomId === "power" ? "MAX POWER" : "SUBSIDY"}</div>
            <div class="stat-num">${roomId === "power" ? `⚡ ${maxP}` : `₹${sub}`} <span class="stat-delta">+${roomId === "power" ? "12" : "24"}</span></div>
          </div>
          <div class="stat-card">
            <div class="stat-lbl">${(room.unitName || "UNITS").toUpperCase()}</div>
            <div class="stat-num">${room.slots}/${room.maxSlots}</div>
          </div>
          <div class="stat-card">
            <div class="stat-lbl">POWER</div>
            <div class="stat-num">⚡ ${usedP}/${maxP}</div>
          </div>
        </div>

        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>⬆️ Upgrade ${room.name} to Lv.${room.level + 1}</h4>
            <p>${roomId === "power" ? "Adds +12 Max Power ⚡ for more station rooms." : "Faster service, higher revenue & +5★ Station Rating. Uses +2⚡."}</p>
          </div>
          <button class="btn-green" onclick="RailTycoon.Upgrades.upgradeRoom('${roomId}')">₹${upCost.toLocaleString("en-IN")}</button>
        </div>

        ${diningExtra}

        <div style="font-size:11.5px;font-weight:800;color:#93c5fd;">BUILD MORE ${(room.unitName || "UNIT").toUpperCase()}S (Tap glowing ➕)</div>
        <div class="slot-grid">${slotTiles}</div>
      </div>
    `);
  }

  function goToRoom(roomId) {
    window.RailTycoon.Main.focusRoom(roomId);
    openRoomModal(roomId);
  }

  function startBuild(roomId) {
    const state = window.RailTycoon.State;
    const room = state.rooms[roomId];
    const usedP = window.RailTycoon.Rooms.getPowerUsed(state);
    const maxP = window.RailTycoon.Rooms.getPowerMax(state);
    if (usedP + room.powerBase > maxP) {
      window.RailTycoon.Notice.toast("⚡ Not enough Power! Upgrade Power Substation first!", "warn");
      window.RailTycoon.Notice.showPrereq("Power Substation", state.rooms.power.level + 1, "power");
      return;
    }
    if (state.money < room.baseCost) {
      window.RailTycoon.Notice.toast(`Need ₹${room.baseCost.toLocaleString("en-IN")}!`, "warn");
      return;
    }
    state.money -= room.baseCost;
    room.buildingUntil = Date.now() + (room.buildSec || 6) * 1000;
    window.RailTycoon.Audio.play("beep");
    window.RailTycoon.Notice.toast(`🔨 Building ${room.name} (${room.buildSec || 6}s)...`, "train");
    window.RailTycoon.Storage.save(state);
    window.RailTycoon.Main.closeModal();
    window.RailTycoon.Main.focusRoom(roomId);
  }

  function finishInstant(roomId, gemCost) {
    const state = window.RailTycoon.State;
    const room = state.rooms[roomId];
    if (state.gems < gemCost) {
      window.RailTycoon.Notice.toast("Not enough Diamonds 💎!", "warn");
      return;
    }
    state.gems -= gemCost;
    room.buildingUntil = Date.now() - 10;
    window.RailTycoon.Rooms.update(0, state, 0);
    window.RailTycoon.Main.closeModal();
  }

  function upgradeRoom(roomId) {
    const state = window.RailTycoon.State;
    const room = state.rooms[roomId];
    const cost = window.RailTycoon.Rooms.getUpgradeCost(room);
    if (roomId !== "power") {
      const usedP = window.RailTycoon.Rooms.getPowerUsed(state);
      const maxP = window.RailTycoon.Rooms.getPowerMax(state);
      if (usedP + 2 > maxP) {
        window.RailTycoon.Notice.toast("⚡ Low Power! Upgrade Power Substation!", "warn");
        window.RailTycoon.Notice.showPrereq("Power Substation", state.rooms.power.level + 1, "power");
        return;
      }
    }
    if (state.money < cost) {
      window.RailTycoon.Notice.toast("Not enough cash!", "warn");
      return;
    }
    state.money -= cost;
    room.level++;
    state.rating += 5;
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Storage.save(state);
    openRoomModal(roomId);
  }

  function buySlot(roomId) {
    const state = window.RailTycoon.State;
    const room = state.rooms[roomId];
    if (room.slots >= room.maxSlots) return;
    const cost = window.RailTycoon.Rooms.getSlotCost(room);
    if (roomId !== "power") {
      const usedP = window.RailTycoon.Rooms.getPowerUsed(state);
      const maxP = window.RailTycoon.Rooms.getPowerMax(state);
      if (usedP + 1 > maxP) {
        window.RailTycoon.Notice.toast("⚡ Low Power! Upgrade Power Substation!", "warn");
        return;
      }
    }
    if (state.money < cost) {
      window.RailTycoon.Notice.toast("Not enough cash!", "warn");
      return;
    }
    state.money -= cost;
    room.slots++;
    state.rating += 3;
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Storage.save(state);
    openRoomModal(roomId);
  }

  function upgradeDiningStat(stat, cost) {
    const state = window.RailTycoon.State;
    const d = state.rooms.dining;
    if (state.money < cost) {
      window.RailTycoon.Notice.toast("Not enough cash!", "warn");
      return;
    }
    state.money -= cost;
    if (stat === "earnings") d.earningsLv = (d.earningsLv || 1) + 1;
    else d.speedLv = (d.speedLv || 1) + 1;
    state.rating += 3;
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Storage.save(state);
    openRoomModal("dining");
  }

  return { openRoomModal, goToRoom, startBuild, finishInstant, upgradeRoom, buySlot, upgradeDiningStat };
})();
