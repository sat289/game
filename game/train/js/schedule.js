window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Schedule = (function() {
  let selectedTrainUid = null;
  let lastTriggeredHour = -1;

  function update(state) {
    const curHour = Math.floor(state.gameMinutes / 60) % 24;
    if (curHour !== lastTriggeredHour) {
      lastTriggeredHour = curHour;
      for (let p = 0; p < state.platformsUnlocked; p++) {
        const key = `${curHour}_${p}`;
        const uid = state.schedule[key];
        if (uid) {
          const train = state.ownedTrains.find(t => t.uid === uid);
          if (train) window.RailTycoon.Trains.dispatchTrain(train, p);
        }
      }
    }
  }

  function getNextTrainSummary(state) {
    if (state.ownedTrains.length === 0) return "🚧 Build station rooms & open your Starter Train Chest to launch Indian Trains!";
    const curHour = Math.floor(state.gameMinutes / 60) % 24;
    for (let offset = 0; offset < 24; offset++) {
      const h = (curHour + offset) % 24;
      for (let p = 0; p < state.platformsUnlocked; p++) {
        const uid = state.schedule[`${h}_${p}`];
        if (uid) {
          const t = state.ownedTrains.find(x => x.uid === uid);
          if (t) {
            const m = window.RailTycoon.Trains.getModel(t.modelId);
            const r = window.RailTycoon.Trains.getRoute(t.routeId);
            const hh = String(h).padStart(2, "0") + ":00";
            return `🚆 Next: ${hh} | PF-${p + 1} | ${m.trainNo} ${m.name} → ${r.name} (₹${r.ticketPrice})`;
          }
        }
      }
    }
    return "🕒 No departures scheduled! Tap TIMES to assign your train on Platform 1!";
  }

  function selectTrain(uid) {
    selectedTrainUid = uid;
    window.RailTycoon.Audio.play("beep");
    openModal();
  }

  function toggleSlot(hour, platIdx) {
    const state = window.RailTycoon.State;
    if (platIdx >= state.platformsUnlocked) {
      window.RailTycoon.Notice.toast(`Unlock Platform ${platIdx + 1} first!`, "warn");
      return;
    }
    if (state.ownedTrains.length === 0) {
      window.RailTycoon.Notice.toast("Buy or claim a train first!", "warn");
      window.RailTycoon.Trains.openShopChestModal();
      return;
    }
    const key = `${hour}_${platIdx}`;
    const wasEmpty = Object.keys(state.schedule).length === 0;
    if (state.schedule[key]) {
      delete state.schedule[key];
      window.RailTycoon.Audio.play("beep");
    } else {
      const uid = selectedTrainUid || state.ownedTrains[0].uid;
      state.schedule[key] = uid;
      window.RailTycoon.Audio.play("coin");

      // First ever scheduled train? Dispatch it right away onto Platform 1 so player watches it arrive!
      if (wasEmpty) {
        const train = state.ownedTrains.find(x => x.uid === uid);
        if (train) {
          window.RailTycoon.Notice.showTaskComplete("First Train Scheduled! Arriving on Platform 1!");
          window.RailTycoon.Trains.dispatchTrain(train, platIdx);
        }
      }
    }
    window.RailTycoon.Storage.save(state);
    if (window.RailTycoon.Missions) window.RailTycoon.Missions.checkStoryProgress(state);
    openModal();
  }

  function confirmAndWatch() {
    window.RailTycoon.Main.closeModal();
    window.RailTycoon.Main.jumpCamera("platforms");
  }

  function openModal() {
    const state = window.RailTycoon.State;
    if (state.ownedTrains.length === 0) {
      window.RailTycoon.Main.openModal(`
        <div class="modal-header">
          <div class="modal-title">🕒 24-Hour Train Schedule</div>
          <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="blueprint-card">
            <div class="blueprint-emoji">🚆</div>
            <div class="blueprint-desc">You don't have any trains yet! Build your station rooms and claim your FREE Starter 3D Indian Train first.</div>
            <button class="btn-gold" onclick="RailTycoon.Trains.openShopChestModal()">🛒 OPEN TRAIN CHEST SHOP</button>
          </div>
        </div>
      `);
      return;
    }

    if (!selectedTrainUid || !state.ownedTrains.some(t => t.uid === selectedTrainUid)) {
      selectedTrainUid = state.ownedTrains[0].uid;
    }
    const curHour = Math.floor(state.gameMinutes / 60) % 24;

    let gridRows = "";
    for (let h = 0; h < 24; h++) {
      const hh = String(h).padStart(2, "0") + ":00";
      let cells = "";
      for (let p = 0; p < 4; p++) {
        const locked = p >= state.platformsUnlocked;
        const uid = state.schedule[`${h}_${p}`];
        if (locked) {
          cells += `<div class="sched-cell locked" onclick="RailTycoon.Schedule.toggleSlot(${h},${p})">🔒</div>`;
        } else if (uid) {
          const t = state.ownedTrains.find(x => x.uid === uid);
          const m = t ? window.RailTycoon.Trains.getModel(t.modelId) : null;
          const r = t ? window.RailTycoon.Trains.getRoute(t.routeId) : null;
          cells += `
            <div class="sched-cell ${h === curHour ? "boarding" : "assigned"}" onclick="RailTycoon.Schedule.toggleSlot(${h},${p})">
              <div style="color:#fde047;font-size:9px;">${r ? r.code : ""}</div>
              <div style="font-size:9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;">${m ? m.name.split(" ")[0] : "Train"}</div>
            </div>
          `;
        } else {
          cells += `<div class="sched-cell" onclick="RailTycoon.Schedule.toggleSlot(${h},${p})">+</div>`;
        }
      }
      gridRows += `
        <div class="sched-row ${h === curHour ? "current-hour" : ""}">
          <div class="sched-hour">${hh}</div>
          ${cells}
        </div>
      `;
    }

    const trainChips = state.ownedTrains.map(t => {
      const m = window.RailTycoon.Trains.getModel(t.modelId);
      const r = window.RailTycoon.Trains.getRoute(t.routeId);
      return `
        <div class="train-chip ${t.uid === selectedTrainUid ? "selected" : ""}" onclick="RailTycoon.Schedule.selectTrain('${t.uid}')">
          <div class="train-swatch" style="background:${m.coachColor};border-bottom:3px solid ${m.stripeColor};"></div>
          <div style="font-size:10px;font-weight:900;">${m.name.split(" ")[0]} ${m.trainNo}</div>
          <div style="font-size:9px;color:#93c5fd;">→ ${r.code}</div>
        </div>
      `;
    }).join("");

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">🕒 24-Hour Train Schedule (Times)</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div style="display:grid;grid-template-columns:52px repeat(4,1fr);gap:5px;font-size:10px;font-weight:900;text-align:center;color:#94a3b8;">
          <div>TIME</div><div>PF-1</div><div>PF-2</div><div>PF-3</div><div>PF-4</div>
        </div>
        <div class="sched-grid">${gridRows}</div>
        <div style="font-size:11px;color:#cbd5e1;text-align:center;">Tap a train below, then tap any <strong>+</strong> time slot on PF-1 to schedule:</div>
        <div class="train-picker-bar">${trainChips}</div>
        <button class="btn-green" onclick="RailTycoon.Schedule.confirmAndWatch()">✓ CONFIRM &amp; WATCH PLATFORM</button>
      </div>
    `);
  }

  return { update, getNextTrainSummary, selectTrain, toggleSlot, confirmAndWatch, openModal };
})();
