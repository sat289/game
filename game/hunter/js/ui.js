window.HDUI = (function () {
  let activeTab = "basics";
  let toastTimer = null;
  let modalGuardUntil = 0;
  function isGuarded() { return performance.now() < modalGuardUntil; }
  const $ = (id) => document.getElementById(id);

  function showScreen(name) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    $("screen-" + name).classList.add("active");
  }
  function openModal(id) {
    modalGuardUntil = performance.now() + 340;
    $("modal-backdrop").classList.remove("hidden");
    document.querySelectorAll(".game-modal").forEach((m) => m.classList.add("hidden"));
    $(id).classList.remove("hidden");
  }
  function closeModals() {
    $("modal-backdrop").classList.add("hidden");
    document.querySelectorAll(".game-modal").forEach((m) => m.classList.add("hidden"));
    if (window.onModalClosed) window.onModalClosed();
  }
  function showToast(msg, ms = 2400) {
    const el = $("event-toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), ms);
  }
  function flashDanger() {
    const el = $("danger-vignette");
    el.classList.add("flash");
    setTimeout(() => el.classList.remove("flash"), 170);
  }

  function renderCharacterGrid(selectedIndex, onSelect) {
    const grid = $("char-grid");
    grid.innerHTML = "";
    HDConfig.CHARACTERS.forEach((ch, idx) => {
      const card = document.createElement("div");
      card.className = "char-card" + (idx === selectedIndex ? " selected" : "");
      card.innerHTML = `<img src="assets/${ch.sprite}.png" alt="${ch.name}" /><span>${idx === selectedIndex ? "Using" : ch.name}</span>`;
      card.onclick = () => { HDAudio.play("button_click"); onSelect(idx); };
      grid.appendChild(card);
    });
    $("home-preview-char").src = `assets/${HDConfig.CHARACTERS[selectedIndex].sprite}.png`;
  }

  function renderStore(saveData, onBuy) {
    $("store-badger-balance").textContent = saveData.badgerCoins;
    const list = $("store-list");
    list.innerHTML = "";
    HDConfig.STORE_ITEMS.forEach((item) => {
      const owned = !!saveData.perks[item.id];
      const div = document.createElement("div");
      div.className = "build-item";
      div.innerHTML = `
        <div class="build-icon-box"><img src="${item.img}" alt="" /></div>
        <div class="build-info">
          <div class="build-name">${item.name} ${owned ? "✅" : ""}</div>
          <div class="build-desc">${item.desc}</div>
        </div>
        <button class="cost-btn" ${owned || saveData.badgerCoins < item.cost ? "disabled" : ""}>
          ${owned ? "Owned" : `<span class="cost-line"><img src="assets/badger_coin.png" />${item.cost}</span>`}
        </button>`;
      div.querySelector("button").onclick = () => {
        if (!owned && saveData.badgerCoins >= item.cost) { HDAudio.play("upgrade"); onBuy(item); }
      };
      list.appendChild(div);
    });
    openModal("modal-store");
  }

  function renderHud(game) {
    const p = game.player;
    if (!p) return;
    $("hud-gold").textContent = Math.floor(p.gold);
    $("hud-power").textContent = Math.floor(p.power);
    $("hud-hunter-lv").textContent = `LV.${game.hunter.lv}`;

    // 6 Survivors Strip with real 3-claw red scratch marks on eliminated players!
    const bar = $("hud-survivors-bar");
    bar.innerHTML = "";
    game.survivors.forEach((s) => {
      const ch = HDConfig.CHARACTERS[s.charIndex] || HDConfig.CHARACTERS[0];
      const chip = document.createElement("div");
      const isUnderAttack = s.alive && game.hunter && game.hunter.spawned && s.roomId !== null && game.hunter.targetRoomId === s.roomId;
      chip.className = "hud-surv-chip" + (s.isPlayer ? " is-me" : "") + (!s.alive ? " dead" : "") + (isUnderAttack ? " under-attack" : "");
      chip.innerHTML = `<img class="char-ic" src="assets/${ch.sprite}.png" alt="" />` +
        (!s.alive ? `<img class="dead-claw" src="assets/dead_claw.png" alt="Dead" />` : "") +
        (s.isPlayer ? `<span class="you-tag">YOU</span>` : "");
      bar.appendChild(chip);
    });

    const m = HDConfig.MISSIONS[Math.min(game.missionIndex, HDConfig.MISSIONS.length - 1)];
    $("hud-mission-text").textContent = m.text;
    const st = $("hud-mission-status");
    st.textContent = game.missionDoneFlash > 0 ? "Complete" : "Undone";
    st.className = game.missionDoneFlash > 0 ? "mission-done" : "mission-undone";

    const btn = $("btn-repair-skill");
    if (p.sleeping && p.alive) {
      btn.classList.remove("hidden");
      if (p.repairCooldown > 0) {
        $("repair-cd-overlay").classList.remove("hidden");
        $("repair-cd-text").textContent = Math.ceil(p.repairCooldown);
      } else {
        $("repair-cd-overlay").classList.add("hidden");
        $("repair-cd-text").textContent = "";
      }
    } else btn.classList.add("hidden");
  }

  function openArchitectureModal(game, room, slot) {
    const renderList = () => {
      const list = $("arch-list");
      list.innerHTML = "";
      const p = game.player;
      Object.values(HDConfig.BUILDINGS).filter((b) => b.tab === activeTab).forEach((b) => {
        const count = room.slots.filter((s) => s.building && s.building.type === b.id).length;
        const maxed = count >= b.maxCount;
        const can = p.gold >= b.gold && p.power >= b.power && !maxed;
        const row = document.createElement("div");
        row.className = "build-item";
        row.innerHTML = `
          <div class="build-icon-box"><img src="${b.img}" alt="" /></div>
          <div class="build-info">
            <div class="build-name">${b.name} <small style="color:#8fa3b0">(${count}/${b.maxCount})</small></div>
            <div class="build-desc">${b.desc}</div>
          </div>
          <button class="cost-btn" ${can ? "" : "disabled"}>
            ${maxed ? "MAX" : `
              ${b.gold > 0 ? `<span class="cost-line"><img src="assets/coin_icon.png" />${b.gold}</span>` : ""}
              ${b.power > 0 ? `<span class="cost-line"><img src="assets/power_icon.png" />${b.power}</span>` : ""}
            `}
          </button>`;
        row.querySelector("button").onclick = () => {
          if (isGuarded()) return;
          if (game.buildInSlot(p, room, slot, b.id)) { HDAudio.play("build"); closeModals(); }
        };
        list.appendChild(row);
      });
    };

    document.querySelectorAll("#arch-tabs .tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === activeTab);
      btn.onclick = () => {
        HDAudio.play("button_click");
        activeTab = btn.dataset.tab;
        document.querySelectorAll("#arch-tabs .tab-btn").forEach((x) => x.classList.toggle("active", x.dataset.tab === activeTab));
        renderList();
      };
    });
    renderList();
    openModal("modal-architecture");
  }

  function openBedUpgradeModal(game, room) {
    const p = game.player;
    const cur = HDConfig.BEDS[room.bed.lv - 1], next = HDConfig.BEDS[room.bed.lv];
    $("upgrade-modal-title").textContent = "Upgrade Bed";
    const body = $("upgrade-modal-body");
    if (!next) {
      body.innerHTML = `<div class="build-item"><div class="build-icon-box"><img src="assets/${cur.img}.png" /></div><div class="build-info"><div class="build-name">${cur.name} (MAX)</div><div class="build-desc">Output: +${cur.income} Gold Coins/s</div></div></div>`;
    } else {
      const doorOk = room.door.lv >= next.reqDoor;
      const reqName = HDConfig.DOORS[next.reqDoor - 1].name;
      const can = doorOk && p.gold >= next.gold && p.power >= next.power;
      body.innerHTML = `
        <div class="build-item">
          <div class="build-icon-box"><img src="assets/${next.img}.png" /></div>
          <div class="build-info">
            <div class="build-name">${next.name} (Lv.${next.lv})</div>
            <div class="build-desc">Output: +${next.income} Gold Coins/s</div>
            ${!doorOk ? `<div class="build-req">Need: ${reqName}</div>` : ""}
          </div>
          <button id="btn-do-bed-up" class="cost-btn" ${can ? "" : "disabled"}>
            ${next.gold ? `<span class="cost-line"><img src="assets/coin_icon.png" />${next.gold}</span>` : ""}
            ${next.power ? `<span class="cost-line"><img src="assets/power_icon.png" />${next.power}</span>` : ""}
          </button>
        </div>`;
      $("btn-do-bed-up").onclick = () => { if (isGuarded()) return; if (game.upgradeBed(p, room)) { HDAudio.play("upgrade"); closeModals(); } };
    }
    openModal("modal-upgrade");
  }

  function openDoorUpgradeModal(game, room) {
    const p = game.player;
    const cur = HDConfig.DOORS[room.door.lv - 1], next = HDConfig.DOORS[room.door.lv];
    $("upgrade-modal-title").textContent = "Upgrade 3D Door";
    const body = $("upgrade-modal-body");
    if (!next) {
      body.innerHTML = `<div class="build-item"><div class="build-icon-box"><img src="assets/${cur.img}.png" /></div><div class="build-info"><div class="build-name">${cur.name} (MAX)</div><div class="build-desc">HP: ${Math.ceil(room.door.hp)} / ${room.door.maxHp}</div></div></div>`;
    } else {
      const can = p.gold >= next.gold && p.power >= next.power;
      body.innerHTML = `
        <div class="build-item">
          <div class="build-icon-box"><img src="assets/${next.img}.png" /></div>
          <div class="build-info">
            <div class="build-name">${next.name}</div>
            <div class="build-desc">Max HP: ${next.hp} (Instant Full Repair!)</div>
          </div>
          <button id="btn-do-door-up" class="cost-btn" ${can ? "" : "disabled"}>
            ${next.gold ? `<span class="cost-line"><img src="assets/coin_icon.png" />${next.gold}</span>` : ""}
            ${next.power ? `<span class="cost-line"><img src="assets/power_icon.png" />${next.power}</span>` : ""}
          </button>
        </div>
        ${!room.door.freeUpgradeUsed ? `
        <div class="build-item">
          <div class="build-icon-box"><img src="assets/${next.img}.png" /></div>
          <div class="build-info">
            <div class="build-name">ST GAMES Free Upgrade</div>
            <div class="build-desc">Only one chance per match!</div>
          </div>
          <button id="btn-free-door-up" class="cost-btn free-upgrade-btn">Free Upgrade</button>
        </div>` : ""}`;
      $("btn-do-door-up").onclick = () => { if (isGuarded()) return; if (game.upgradeDoor(p, room, false)) { HDAudio.play("upgrade"); closeModals(); } };
      const fb = $("btn-free-door-up");
      if (fb) fb.onclick = () => { if (isGuarded()) return; if (game.upgradeDoor(p, room, true)) { HDAudio.play("upgrade"); closeModals(); } };
    }
    openModal("modal-upgrade");
  }

  function openBuildingUpgradeModal(game, room, slot) {
    const p = game.player;
    const b = slot.building, def = HDConfig.BUILDINGS[b.type];
    $("upgrade-modal-title").textContent = def.name;
    const body = $("upgrade-modal-body");

    let html = "";
    if (b.type === "turret" && HDConfig.TURRETS[b.lv]) {
      const nt = HDConfig.TURRETS[b.lv];
      const can = p.gold >= nt.gold && p.power >= nt.power;
      html = `
        <div class="build-item">
          <div class="build-icon-box"><img src="assets/${nt.img}.png" /></div>
          <div class="build-info">
            <div class="build-name">${nt.name} (Lv.${nt.lv})</div>
            <div class="build-desc">Damage: ${nt.dmg} | Range: ${(nt.range / 64).toFixed(1)} tiles</div>
          </div>
          <button id="btn-do-bldg-up" class="cost-btn" ${can ? "" : "disabled"}>
            ${nt.gold ? `<span class="cost-line"><img src="assets/coin_icon.png" />${nt.gold}</span>` : ""}
            ${nt.power ? `<span class="cost-line"><img src="assets/power_icon.png" />${nt.power}</span>` : ""}
          </button>
        </div>`;
    } else if (b.type === "console" && HDConfig.CONSOLES[b.lv]) {
      const nc = HDConfig.CONSOLES[b.lv];
      const can = p.gold >= nc.gold && p.power >= nc.power;
      html = `
        <div class="build-item">
          <div class="build-icon-box"><img src="assets/console.png" /></div>
          <div class="build-info">
            <div class="build-name">${nc.name} (Lv.${nc.lv})</div>
            <div class="build-desc">Output: +${nc.powerRate} Lightning/s</div>
          </div>
          <button id="btn-do-bldg-up" class="cost-btn" ${can ? "" : "disabled"}>
            ${nc.gold ? `<span class="cost-line"><img src="assets/coin_icon.png" />${nc.gold}</span>` : ""}
            ${nc.power ? `<span class="cost-line"><img src="assets/power_icon.png" />${nc.power}</span>` : ""}
          </button>
        </div>`;
    } else {
      html = `<div class="build-item"><div class="build-icon-box"><img src="${def.img}" /></div><div class="build-info"><div class="build-name">${def.name} (Lv.${b.lv})</div><div class="build-desc">${def.desc}</div></div></div>`;
    }

    const rGold = Math.floor((b.investedGold || def.gold) * 0.5);
    const rPow = Math.floor((b.investedPower || def.power) * 0.5);
    body.innerHTML = html + `<button id="btn-sell-bldg" class="sell-btn">Sell (+${rGold} Gold${rPow ? ` +${rPow} Power` : ""})</button>`;
    const upBtn = $("btn-do-bldg-up");
    if (upBtn) upBtn.onclick = () => { if (isGuarded()) return; if (game.upgradeBuilding(p, b)) { HDAudio.play("upgrade"); closeModals(); } };
    $("btn-sell-bldg").onclick = () => { if (isGuarded()) return; p.gold += rGold; p.power += rPow; slot.building = null; HDAudio.play("coin"); closeModals(); };
    openModal("modal-upgrade");
  }


  function openAbandonedLootModal(game, room, slot) {
    const p = game.player;
    const b = slot.building;
    const def = HDConfig.BUILDINGS[b.type];
    const iconSrc = b.type === "turret" ? `assets/${HDConfig.TURRETS[b.lv - 1].img}.png` : def.img;
    const sellGold = Math.max(4, Math.floor((b.investedGold || def.gold || 16) * 0.6));
    const sellPow = Math.floor((b.investedPower || def.power || 0) * 0.6);

    $("upgrade-modal-title").textContent = "Loot Abandoned Room";
    const body = $("upgrade-modal-body");
    body.innerHTML = `
      <div class="build-item">
        <div class="build-icon-box"><img src="${iconSrc}" /></div>
        <div class="build-info">
          <div class="build-name">${def.name} (Lv.${b.lv})</div>
          <div class="build-desc">Owner eliminated! Sell this item to claim coins.</div>
        </div>
      </div>
      <button id="btn-loot-sell" class="cost-btn free-upgrade-btn" style="width:100%;padding:12px;">
        Sell &amp; Take +${sellGold} Gold${sellPow ? ` +${sellPow} Power` : ""}
      </button>`;
    $("btn-loot-sell").onclick = () => {
      if (isGuarded()) return;
      p.gold += sellGold;
      p.power += sellPow;
      slot.building = null;
      HDAudio.play("coin");
      const T = HDConfig.TILE_SIZE;
      HDEffects.spawnFloat((slot.c + 0.5) * T, slot.r * T, `+${sellGold}`, "#ffca3a", "coin_icon");
      closeModals();
    };
    openModal("modal-upgrade");
  }

  function showResult(won, coins, charIndex, onClaim) {
    const title = $("result-title");
    title.textContent = won ? "Successfully evaded the dream hunter" : "Caught by the Dream Hunter";
    title.className = "result-title " + (won ? "win" : "lose");
    $("result-subtitle").textContent = won ? "Victory! You defended the Haunted Dorm." : "Upgrade your 3D door & guns faster next round!";
    const ch = HDConfig.CHARACTERS[charIndex] || HDConfig.CHARACTERS[0];
    $("result-char-img").src = `assets/${ch.sprite}.png`;
    $("result-coins").textContent = "+" + coins;
    $("btn-result-claim").onclick = () => { HDAudio.play("coin"); closeModals(); onClaim(coins); };
    $("btn-result-triple").onclick = () => { HDAudio.play("upgrade"); closeModals(); onClaim(coins * 3); };
    openModal("modal-result");
  }

  return {
    $, showScreen, openModal, closeModals, showToast, flashDanger,
    renderCharacterGrid, renderStore, renderHud,
    openArchitectureModal, openBedUpgradeModal, openDoorUpgradeModal, openBuildingUpgradeModal, openAbandonedLootModal, isGuarded,
    showResult
  };
})();
