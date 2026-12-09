window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Missions = (function() {
  const MISSIONS = [
    { id: "m1", title: "Upgrade Waiting Hall Sofas (3 Units)", rewardCash: 1200, rewardGems: 5,
      check: s => s.rooms.waiting.slots >= 3, prog: s => `${s.rooms.waiting.slots}/3` },
    { id: "m2", title: "Build Station Supermarket", rewardCash: 2000, rewardGems: 8,
      check: s => s.rooms.supermarket.unlocked, prog: s => s.rooms.supermarket.unlocked ? "1/1" : "0/1" },
    { id: "m3", title: "Dispatch 2 Indian Trains", rewardCash: 2500, rewardGems: 10,
      check: s => s.trainsDispatched >= 2, prog: s => `${Math.min(2, s.trainsDispatched)}/2` },
    { id: "m4", title: "Upgrade Ticketing Hall to Level 2", rewardCash: 3500, rewardGems: 10,
      check: s => s.rooms.ticketing.level >= 2, prog: s => `${s.rooms.ticketing.level}/2` },
    { id: "m5", title: "Unlock Secunderabad (SC) Route", rewardCash: 4500, rewardGems: 15,
      check: s => s.routesUnlocked.includes("secunderabad"), prog: s => s.routesUnlocked.includes("secunderabad") ? "1/1" : "0/1" },
    { id: "m6", title: "Build Andhra Tiffin & Dining Area", rewardCash: 6000, rewardGems: 15,
      check: s => s.rooms.dining.unlocked, prog: s => s.rooms.dining.unlocked ? "1/1" : "0/1" },
    { id: "m7", title: "Collect 5 Passenger Review Stars (⭐)", rewardCash: 5000, rewardGems: 18,
      check: s => s.reviewsCollected >= 5, prog: s => `${Math.min(5, s.reviewsCollected)}/5` },
    { id: "m8", title: "Unlock Platform 2 for Multi-Train Arrivals", rewardCash: 9000, rewardGems: 25,
      check: s => s.platformsUnlocked >= 2, prog: s => `${s.platformsUnlocked}/2` },
    { id: "m9", title: "Own 3 Real Indian Trains", rewardCash: 12000, rewardGems: 30,
      check: s => s.ownedTrains.length >= 3, prog: s => `${Math.min(3, s.ownedTrains.length)}/3` }
  ];

  const GUIDE_LINES = [
    "Namaskaram! I am Station Master Rao Garu. Welcome to our Telugu States Railway Junction!",
    "APSRTC & TSRTC buses are bringing passengers! Tap any room (Ticketing, Waiting Hall, Supermarket) to upgrade or build.",
    "Tap the 🕒 TIMES button on the right to manage your 24-Hour Indian Train Schedule and dispatch Vande Bharat & Godavari Express!",
    "Tap glowing Gold Stars (⭐) above passengers to earn Reviews, raise Station Rating & unlock Railway Pass rewards. All progress auto-saves!"
  ];

  // Confetti Particle System
  let confettiParticles = [];
  function burstConfetti() {
    const colors = ["#facc15", "#ef4444", "#38bdf8", "#4ade80", "#f472b6", "#fb923c"];
    for (let i = 0; i < 65; i++) {
      confettiParticles.push({
        x: window.innerWidth / 2 + (Math.random() * 140 - 70),
        y: window.innerHeight * 0.4,
        vx: (Math.random() - 0.5) * 14,
        vy: -Math.random() * 13 - 4,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1.8 + Math.random() * 0.8
      });
    }
  }

  function updateConfetti(dt) {
    const canvas = document.getElementById("confettiCanvas");
    if (!canvas) return;
    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.life -= dt;
      if (p.life <= 0) { confettiParticles.splice(i, 1); continue; }
      p.vy += 22 * dt;
      p.x += p.vx;
      p.y += p.vy;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size * 0.6);
    }
  }

  function startGuideIfNeeded(state) {
    if (state.guideStep < GUIDE_LINES.length) {
      showGuide(state.guideStep);
    }
  }

  function showGuide(step) {
    const overlay = document.getElementById("guideOverlay");
    const txt = document.getElementById("guideText");
    if (!overlay || !txt) return;
    txt.textContent = GUIDE_LINES[step];
    overlay.classList.remove("hidden");
    overlay.onclick = () => {
      const state = window.RailTycoon.State;
      state.guideStep = step + 1;
      window.RailTycoon.Audio.play("beep");
      if (state.guideStep < GUIDE_LINES.length) {
        showGuide(state.guideStep);
      } else {
        overlay.classList.add("hidden");
        window.RailTycoon.Storage.save(state);
      }
    };
  }

  function countClaimable(state) {
    return MISSIONS.filter(m => !state.missionsClaimed.includes(m.id) && m.check(state)).length;
  }

  function claimMission(id) {
    const state = window.RailTycoon.State;
    const m = MISSIONS.find(x => x.id === id);
    if (!m || state.missionsClaimed.includes(id) || !m.check(state)) return;
    state.missionsClaimed.push(id);
    state.money += m.rewardCash;
    state.totalEarned += m.rewardCash;
    state.gems += m.rewardGems;
    state.rating += 6;
    window.RailTycoon.Audio.play("gift");
    burstConfetti();
    window.RailTycoon.Notice.toast(`✅ Mission Done! +₹${m.rewardCash.toLocaleString("en-IN")} & +💎${m.rewardGems}`, "cash");
    window.RailTycoon.Storage.save(state);
    openModal();
  }

  function openModal() {
    const state = window.RailTycoon.State;
    const htmlRows = MISSIONS.map(m => {
      const claimed = state.missionsClaimed.includes(m.id);
      const ready = !claimed && m.check(state);
      return `
        <div class="mission-card" style="opacity:${claimed ? 0.55 : 1};border-color:${ready ? "#22c55e" : "#334e78"}">
          <div>
            <div style="font-size:13px;font-weight:900;">${claimed ? "✅" : "📋"} ${m.title}</div>
            <div style="font-size:11px;color:#93c5fd;margin-top:2px;">Progress: ${m.prog(state)} • Reward: ₹${m.rewardCash.toLocaleString("en-IN")} + 💎${m.rewardGems}</div>
          </div>
          ${claimed
            ? `<span style="color:#4ade80;font-weight:900;font-size:12px;">DONE</span>`
            : `<button class="btn-green" ${ready ? "" : "disabled"} onclick="RailTycoon.Missions.claimMission('${m.id}')">${ready ? "CLAIM" : "GO"}</button>`
          }
        </div>
      `;
    }).join("");

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">📋 Station Master Tasks & Missions</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">${htmlRows}</div>
    `);
  }

  return { MISSIONS, burstConfetti, updateConfetti, startGuideIfNeeded, countClaimable, claimMission, openModal };
})();
