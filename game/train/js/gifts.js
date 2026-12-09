window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Gifts = (function() {
  const GIFT_COOLDOWN_MS = 180000; // 3 minutes free gift box
  let cashTruckTimer = 35;

  const SEASON_TIERS = [
    { tier: 1, stars: 2,  freeCash: 1500, vipCash: 3500, vipGems: 15 },
    { tier: 2, stars: 5,  freeCash: 3000, vipCash: 6500, vipGems: 20 },
    { tier: 3, stars: 10, freeCash: 6000, vipCash: 12000, vipGems: 30 },
    { tier: 4, stars: 18, freeCash: 12000, vipCash: 25000, vipGems: 45 },
    { tier: 5, stars: 30, freeCash: 25000, vipCash: 55000, vipGems: 80 }
  ];

  function update(dt, state) {
    const now = Date.now();
    // Gift Timer label
    const giftEl = document.getElementById("giftTimerLbl");
    if (giftEl) {
      const rem = Math.max(0, Math.ceil((state.lastGiftClaimTime + GIFT_COOLDOWN_MS - now) / 1000));
      giftEl.textContent = rem === 0 ? "FREE!" : `${Math.floor(rem/60)}:${String(rem%60).padStart(2,"0")}`;
    }

    // +50% Boost Timer label
    const boostEl = document.getElementById("boostTimerLbl");
    if (boostEl) {
      const bRem = Math.max(0, Math.ceil((state.boostEndTime - now) / 1000));
      boostEl.textContent = bRem > 0 ? `${bRem}s 🔥` : "+50%";
    }

    // Periodic Bonus Cash Truck appearance (Matches Video 5 & 7!)
    cashTruckTimer -= dt;
    const truckBtn = document.getElementById("btnCashTruck");
    if (cashTruckTimer <= 0 && truckBtn && truckBtn.classList.contains("hidden")) {
      truckBtn.classList.remove("hidden");
    }

    // Season pass mini progress
    const nextTier = SEASON_TIERS.find(t => state.reviewsCollected < t.stars) || SEASON_TIERS[SEASON_TIERS.length - 1];
    const pct = Math.min(100, Math.round((state.reviewsCollected / nextTier.stars) * 100));
    const bar = document.getElementById("seasonMiniBar");
    const txt = document.getElementById("seasonMiniTxt");
    if (bar) bar.style.width = pct + "%";
    if (txt) txt.textContent = `${state.reviewsCollected}/${nextTier.stars} ⭐`;
  }

  function claimDailyGift() {
    const state = window.RailTycoon.State;
    const now = Date.now();
    if (now < state.lastGiftClaimTime + GIFT_COOLDOWN_MS) {
      const rem = Math.ceil((state.lastGiftClaimTime + GIFT_COOLDOWN_MS - now) / 1000);
      window.RailTycoon.Notice.toast(`🎁 Next free gift ready in ${rem}s!`, "warn");
      return;
    }
    state.lastGiftClaimTime = now;
    const cash = 1200 + state.rating * 65;
    const gems = 6 + Math.floor(Math.random() * 6);
    state.money += cash;
    state.totalEarned += cash;
    state.gems += gems;
    window.RailTycoon.Audio.play("gift");
    window.RailTycoon.Missions.burstConfetti();
    window.RailTycoon.Notice.toast(`🎁 Railway Gift Box: +₹${cash.toLocaleString("en-IN")} & +💎${gems}!`, "cash");
    window.RailTycoon.Storage.save(state);
  }

  function activateBoost() {
    const state = window.RailTycoon.State;
    state.boostEndTime = Date.now() + 90000; // 90 seconds +50% earnings boost
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Notice.toast("⚡ +50% Station Revenue Boost Active for 90s!", "train");
    window.RailTycoon.Storage.save(state);
  }

  function collectCashTruck() {
    const state = window.RailTycoon.State;
    const bonus = 850 + state.rating * 45;
    state.money += bonus;
    state.totalEarned += bonus;
    cashTruckTimer = 55;
    document.getElementById("btnCashTruck").classList.add("hidden");
    window.RailTycoon.Audio.play("coin");
    window.RailTycoon.Notice.toast(`💵 SCR Revenue Bonus Collected: +₹${bonus.toLocaleString("en-IN")}!`, "cash");
    window.RailTycoon.Storage.save(state);
  }

  function claimSeasonReward(tier, isVip) {
    const state = window.RailTycoon.State;
    const t = SEASON_TIERS.find(x => x.tier === tier);
    if (!t || state.reviewsCollected < t.stars) return;
    if (isVip) {
      if (!state.seasonVipUnlocked || state.seasonClaimedVip.includes(tier)) return;
      state.seasonClaimedVip.push(tier);
      state.money += t.vipCash;
      state.gems += t.vipGems;
    } else {
      if (state.seasonClaimedFree.includes(tier)) return;
      state.seasonClaimedFree.push(tier);
      state.money += t.freeCash;
    }
    window.RailTycoon.Audio.play("gift");
    window.RailTycoon.Missions.burstConfetti();
    window.RailTycoon.Storage.save(state);
    openSeasonPassModal();
  }

  function unlockVipPass() {
    const state = window.RailTycoon.State;
    if (state.gems < 30) {
      window.RailTycoon.Notice.toast("Need 💎30 Diamonds to unlock VIP Season Track!", "warn");
      return;
    }
    state.gems -= 30;
    state.seasonVipUnlocked = true;
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Missions.burstConfetti();
    window.RailTycoon.Storage.save(state);
    openSeasonPassModal();
  }

  function openSeasonPassModal() {
    const state = window.RailTycoon.State;
    const rows = SEASON_TIERS.map(t => {
      const unlocked = state.reviewsCollected >= t.stars;
      const freeDone = state.seasonClaimedFree.includes(t.tier);
      const vipDone = state.seasonClaimedVip.includes(t.tier);
      return `
        <div class="pass-row">
          <div style="text-align:center;min-width:52px;">
            <div style="font-weight:900;color:#facc15;">LV ${t.tier}</div>
            <div style="font-size:10px;color:#93c5fd;">⭐ ${t.stars}</div>
          </div>
          <button class="btn-green" ${unlocked && !freeDone ? "" : "disabled"} onclick="RailTycoon.Gifts.claimSeasonReward(${t.tier}, false)">
            ${freeDone ? "✅ FREE" : `FREE ₹${t.freeCash.toLocaleString("en-IN")}`}
          </button>
          <button class="btn-gem" ${unlocked && state.seasonVipUnlocked && !vipDone ? "" : "disabled"} onclick="RailTycoon.Gifts.claimSeasonReward(${t.tier}, true)">
            ${vipDone ? "✅ VIP" : `VIP ₹${t.vipCash.toLocaleString("en-IN")} + 💎${t.vipGems}`}
          </button>
        </div>
      `;
    }).join("");

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">🏆 SCR Railway Season Pass (⭐ ${state.reviewsCollected})</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>Collect Passenger Review Stars (⭐)</h4>
            <p>Tap golden star bubbles above happy passengers in your station to unlock milestones!</p>
          </div>
          ${state.seasonVipUnlocked
            ? `<span style="color:#4ade80;font-weight:900;">VIP ACTIVE</span>`
            : `<button class="btn-gem" onclick="RailTycoon.Gifts.unlockVipPass()">VIP 💎30</button>`
          }
        </div>
        ${rows}
      </div>
    `);
  }

  return { update, claimDailyGift, activateBoost, collectCashTruck, claimSeasonReward, unlockVipPass, openSeasonPassModal };
})();
