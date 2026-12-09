window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Upgrades = (function() {
  function openRoomModal(roomId) {
    const state = window.RailTycoon.State;
    const room = state.rooms[roomId];
    if (!room) return;
    const now = Date.now();

    // Case 1: Under Construction -> show countdown + instant finish with Diamonds (Matches Video 5!)
    if (room.buildingUntil > now) {
      const remSec = Math.ceil((room.buildingUntil - now) / 1000);
      const gemCost = Math.max(2, Math.ceil(remSec / 4));
      window.RailTycoon.Main.openModal(`
        <div class="modal-header">
          <div class="modal-title">${room.icon} ${room.name} (Building)</div>
          <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="upgrade-box">
            <div class="upgrade-info">
              <h4>🔨 Construction in Progress</h4>
              <p>Finishing in <strong>${remSec} seconds</strong>. Or complete instantly with Diamonds!</p>
            </div>
            <button class="btn-gem" onclick="RailTycoon.Upgrades.finishInstant('${roomId}', ${gemCost})">💎 ${gemCost} FINISH</button>
          </div>
        </div>
      `);
      return;
    }

    // Case 2: Locked Room -> check prerequisite & offer to build (Matches Video 5!)
    if (!room.unlocked) {
      let reqOk = true;
      let reqMsg = "Ready to build!";
      if (room.reqRoom) {
        const reqR = state.rooms[room.reqRoom];
        if (!reqR || !reqR.unlocked || reqR.level < room.reqLevel) {
          reqOk = false;
          reqMsg = `Require: ${reqR.name} Level ${room.reqLevel}`;
          window.RailTycoon.Notice.showPrereq(reqR.name, room.reqLevel, room.reqRoom);
        }
      }
      window.RailTycoon.Main.openModal(`
        <div class="modal-header">
          <div class="modal-title">${room.icon} Build ${room.name}</div>
          <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="upgrade-box">
            <div class="upgrade-info">
              <h4>${reqOk ? "✅ Blueprint Ready" : "🔒 Prerequisite Needed"}</h4>
              <p>${reqMsg} • Build Time: ${room.buildSec || 12}s • Power: ⚡${room.powerBase}</p>
            </div>
            ${reqOk
              ? `<button class="btn-green" onclick="RailTycoon.Upgrades.startBuild('${roomId}')">BUILD ₹${room.baseCost.toLocaleString("en-IN")}</button>`
              : `<button class="btn-red" onclick="RailTycoon.Upgrades.openRoomModal('${room.reqRoom}')">GO NOW</button>`
            }
          </div>
        </div>
      `);
      return;
    }

    // Case 3: Unlocked Room -> Full Upgrade + Machine/Sofa/Table Slots + Dining Specials (Matches Videos 1, 2, 3, 7!)
    const upCost = window.RailTycoon.Rooms.getUpgradeCost(room);
    const slotCost = window.RailTycoon.Rooms.getSlotCost(room);
    const sub = window.RailTycoon.Rooms.getRoomSubsidy(room);
    const usedP = window.RailTycoon.Rooms.getPowerUsed(state);
    const maxP = window.RailTycoon.Rooms.getPowerMax(state);

    let slotTiles = "";
    for (let i = 0; i < room.maxSlots; i++) {
      const owned = i < room.slots;
      slotTiles += `
        <div class="slot-tile ${owned ? "owned" : "locked"}" onclick="${!owned && i === room.slots ? `RailTycoon.Upgrades.buySlot('${roomId}')` : ""}">
          <div class="slot-tile-icon">${owned ? room.icon : (i === room.slots ? "➕" : "🔒")}</div>
          <div class="slot-tile-lbl">${owned ? `Slot ${i+1}` : (i === room.slots ? `₹${slotCost.toLocaleString("en-IN")}` : "Locked")}</div>
        </div>
      `;
    }

    // Extra Dining Area Controls from Video 1 (Earnings & Eating Time upgrades!)
    let diningExtra = "";
    if (roomId === "dining") {
      const earnCost = Math.round(1400 * Math.pow(1.45, room.earningsLv || 1));
      const spdCost = Math.round(1200 * Math.pow(1.45, room.speedLv || 1));
      diningExtra = `
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>🍛 Dining Earnings Lv.${room.earningsLv || 1}</h4>
            <p>Increases Tiffin & Biryani income per customer (+35% per level)</p>
          </div>
          <button class="btn-green" onclick="RailTycoon.Upgrades.upgradeDiningStat('earnings', ${earnCost})">UP ₹${earnCost.toLocaleString("en-IN")}</button>
        </div>
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>⏱️ Eating Time & Conveyor Speed Lv.${room.speedLv || 1}</h4>
            <p>Faster food conveyor & shorter dining time for faster table turnover</p>
          </div>
          <button class="btn-blue" onclick="RailTycoon.Upgrades.upgradeDiningStat('speed', ${spdCost})">UP ₹${spdCost.toLocaleString("en-IN")}</button>
        </div>
      `;
    }

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">${room.icon} ${room.name} — Level ${room.level}</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="stat-strip">
          <div class="stat-card">
            <div class="stat-lbl">${roomId === "power" ? "MAX POWER" : "SUBSIDY"}</div>
            <div class="stat-num">${roomId === "power" ? `⚡ ${maxP}` : `₹${sub}`} <span class="stat-delta">+${roomId === "power" ? "14" : "28"}</span></div>
          </div>
          <div class="stat-card">
            <div class="stat-lbl">UNITS / SEATS</div>
            <div class="stat-num">${room.slots}/${room.maxSlots}</div>
          </div>
          <div class="stat-card">
            <div class="stat-lbl">STATION POWER</div>
            <div class="stat-num">⚡ ${usedP}/${maxP}</div>
          </div>
        </div>

        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>⬆️ Upgrade ${room.name} to Lv.${room.level + 1}</h4>
            <p>${roomId === "power" ? "Adds +14 Max Station Power ⚡ for more rooms & machines." : "Boosts speed, passenger subsidy & Station Rating (+5★). Uses +2⚡ Power."}</p>
          </div>
          <button class="btn-green" onclick="RailTycoon.Upgrades.upgradeRoom('${roomId}')">₹${upCost.toLocaleString("en-IN")}</button>
        </div>

        ${diningExtra}

        <div style="font-size:11.5px;font-weight:800;color:#93c5fd;">ADD ${roomId === "waiting" ? "WAITING SOFAS / CHAIRS" : roomId === "dining" ? "DINING TABLES" : "MACHINES / UNITS"} (Tap ➕)</div>
        <div class="slot-grid">${slotTiles}</div>
      </div>
    `);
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
      window.RailTycoon.Notice.toast("Not enough cash!", "warn");
      return;
    }
    state.money -= room.baseCost;
    room.buildingUntil = Date.now() + (room.buildSec || 12) * 1000;
    window.RailTycoon.Audio.play("beep");
    window.RailTycoon.Notice.toast(`🔨 Building ${room.name} (${room.buildSec || 12}s)...`, "train");
    window.RailTycoon.Storage.save(state);
    openRoomModal(roomId);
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
    window.RailTycoon.Rooms.update(0, state);
    openRoomModal(roomId);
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

  return { openRoomModal, startBuild, finishInstant, upgradeRoom, buySlot, upgradeDiningStat };
})();
