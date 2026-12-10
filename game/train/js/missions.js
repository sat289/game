window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Missions = (function() {
  // Ordered Step-by-Step Build Progression (Exact Real Tycoon Flow!)
  const MISSIONS = [
    { id: "m1", title: "Step 1: Build Main Gate & Bus Stop", rewardCash: 600, rewardGems: 5,
      go: { type: "room", id: "entrance" },
      check: s => s.rooms.entrance.unlocked, prog: s => s.rooms.entrance.unlocked ? "1/1" : "0/1" },
    { id: "m2", title: "Step 2: Build Ticket Taker & Counter", rewardCash: 800, rewardGems: 5,
      go: { type: "room", id: "ticketing" },
      check: s => s.rooms.ticketing.unlocked, prog: s => s.rooms.ticketing.unlocked ? "1/1" : "0/1" },
    { id: "m3", title: "Step 3: Build Security Check (RPF)", rewardCash: 900, rewardGems: 5,
      go: { type: "room", id: "security" },
      check: s => s.rooms.security.unlocked, prog: s => s.rooms.security.unlocked ? "1/1" : "0/1" },
    { id: "m4", title: "Step 4: Build Waiting Hall & Sofas", rewardCash: 1000, rewardGems: 6,
      go: { type: "room", id: "waiting" },
      check: s => s.rooms.waiting.unlocked, prog: s => s.rooms.waiting.unlocked ? "1/1" : "0/1" },
    { id: "m5", title: "Step 5: Claim/Buy Your First 3D Indian Train", rewardCash: 1200, rewardGems: 8,
      go: { type: "shop" },
      check: s => s.ownedTrains.length >= 1, prog: s => `${Math.min(1, s.ownedTrains.length)}/1` },
    { id: "m6", title: "Step 6: Schedule Train on Platform 1", rewardCash: 1500, rewardGems: 8,
      go: { type: "schedule" },
      check: s => Object.keys(s.schedule).length >= 1, prog: s => `${Math.min(1, Object.keys(s.schedule).length)}/1` },
    { id: "m7", title: "Step 7: Build Station Supermarket", rewardCash: 1800, rewardGems: 10,
      go: { type: "room", id: "supermarket" },
      check: s => s.rooms.supermarket.unlocked, prog: s => s.rooms.supermarket.unlocked ? "1/1" : "0/1" },
    { id: "m8", title: "Step 8: Open Parking & Auto Stand", rewardCash: 2000, rewardGems: 10,
      go: { type: "room", id: "parking" },
      check: s => s.rooms.parking.unlocked, prog: s => s.rooms.parking.unlocked ? "1/1" : "0/1" },
    { id: "m9", title: "Step 9: Build Andhra Tiffin & Dining Hall", rewardCash: 3500, rewardGems: 12,
      go: { type: "room", id: "dining" },
      check: s => s.rooms.dining.unlocked, prog: s => s.rooms.dining.unlocked ? "1/1" : "0/1" },
    { id: "m10", title: "Step 10: Unlock Secunderabad (SC) Line", rewardCash: 4500, rewardGems: 15,
      go: { type: "routes" },
      check: s => s.routesUnlocked.includes("secunderabad"), prog: s => s.routesUnlocked.includes("secunderabad") ? "1/1" : "0/1" },
    { id: "m11", title: "Step 11: Upgrade Ticketing Hall to Lv.2", rewardCash: 4000, rewardGems: 15,
      go: { type: "room", id: "ticketing" },
      check: s => s.rooms.ticketing.level >= 2, prog: s => `${s.rooms.ticketing.level}/2` },
    { id: "m12", title: "Step 12: Unlock Platform 2 for Multi-Trains", rewardCash: 8000, rewardGems: 25,
      go: { type: "platform", idx: 1 },
      check: s => s.platformsUnlocked >= 2, prog: s => `${s.platformsUnlocked}/2` }
  ];

  // Story Beat Dialogues by Station Master Rao Garu (Triggers automatically as you finish each step!)
  const STORY_DIALOGUES = {
    0: "Namaskaram! I am Station Master Rao Garu. The first step in station operation is getting passengers coming in! Tap the glowing + at Main Gate & Bus Stop to build it!",
    1: "Awesome! APSRTC buses are bringing passengers! Now build our Ticket Taker & Counters so passengers can buy railway tickets!",
    2: "Great work! Next, tap Security Check to install X-Ray Baggage Scanners and deploy RPF Security Officers.",
    3: "Security is active! Now build the Waiting Hall & Sofas so travelers can sit comfortably while waiting for trains.",
    4: "Your station is ready for its first real 3D Indian Train! Tap SHOP (🛒) on the left to open your FREE Starter Train Chest!",
    5: "Superb! Your new 3D Indian Train is in the depot — now tap TIMES (🕒) on the right to schedule it on Platform 1 and watch it arrive!",
    6: "🎉 Your Vijayawada Junction is officially LIVE! Keep building Supermarket, Parking, Andhra Tiffin Dining, new Telugu States Lines & Platforms 2–4!"
  };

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

  function computeStoryStep(s) {
    if (!s.rooms.entrance.unlocked) return 0;
    if (!s.rooms.ticketing.unlocked) return 1;
    if (!s.rooms.security.unlocked) return 2;
    if (!s.rooms.waiting.unlocked) return 3;
    if (s.ownedTrains.length === 0) return 4;
    if (Object.keys(s.schedule).length === 0) return 5;
    return 6;
  }

  function getGuidedRoomId(s) {
    const step = computeStoryStep(s);
    if (step === 0) return "entrance";
    if (step === 1) return "ticketing";
    if (step === 2) return "security";
    if (step === 3) return "waiting";
    if (step === 6 && !s.rooms.supermarket.unlocked) return "supermarket";
    return null;
  }

  function showDialogue(msg, onDismiss) {
    const overlay = document.getElementById("guideOverlay");
    const txt = document.getElementById("guideText");
    if (!overlay || !txt) return;
    txt.textContent = msg;
    overlay.classList.remove("hidden");
    overlay.onclick = () => {
      overlay.classList.add("hidden");
      window.RailTycoon.Audio.play("beep");
      if (onDismiss) onDismiss();
    };
  }

  function checkStoryProgress(state) {
    const step = computeStoryStep(state);
    state.storyStep = step;
    updateObjectiveBar(state);

    if (step > state.guideShownStep && STORY_DIALOGUES[step]) {
      state.guideShownStep = step;
      window.RailTycoon.Storage.save(state);
      showDialogue(STORY_DIALOGUES[step], () => {
        if (step === 0) window.RailTycoon.Main.focusRoom("entrance");
        else if (step === 1) window.RailTycoon.Main.focusRoom("ticketing");
        else if (step === 2) window.RailTycoon.Main.focusRoom("security");
        else if (step === 3) window.RailTycoon.Main.focusRoom("waiting");
        else if (step === 4) window.RailTycoon.Trains.openShopChestModal();
        else if (step === 5) window.RailTycoon.Schedule.openModal();
      });
    }
  }

  function getCurrentObjective(state) {
    return MISSIONS.find(m => !state.missionsClaimed.includes(m.id)) || null;
  }

  function updateObjectiveBar(state) {
    const bar = document.getElementById("objectiveBar");
    const txt = document.getElementById("objectiveText");
    const btn = document.getElementById("btnObjectiveGo");
    if (!bar || !txt || !btn) return;
    const obj = getCurrentObjective(state);
    if (!obj) {
      bar.classList.add("hidden");
      return;
    }
    bar.classList.remove("hidden");
    const ready = obj.check(state);
    txt.textContent = ready ? `✅ READY TO CLAIM: ${obj.title}` : obj.title;
    btn.textContent = ready ? "CLAIM!" : "GO ▶";
    btn.onclick = () => {
      if (ready) claimMission(obj.id, false);
      else executeGoTarget(obj.go);
    };
  }

  // Real working GO button navigation (Closes modal -> jumps 3D camera -> opens exact room/panel!)
  function executeGoTarget(go) {
    window.RailTycoon.Main.closeModal();
    window.RailTycoon.Audio.play("beep");
    if (!go) return;
    if (go.type === "room") {
      window.RailTycoon.Main.focusRoom(go.id);
      window.RailTycoon.Upgrades.openRoomModal(go.id);
    } else if (go.type === "shop") {
      window.RailTycoon.Trains.openShopChestModal();
    } else if (go.type === "schedule") {
      window.RailTycoon.Schedule.openModal();
    } else if (go.type === "routes") {
      window.RailTycoon.Trains.openRoutesModal();
    } else if (go.type === "platform") {
      window.RailTycoon.Main.jumpCamera("platforms");
      const p = window.RailTycoon.Platforms.PLATFORMS[go.idx || 1];
      if (p) window.RailTycoon.Platforms.openPlatformModal(p);
    }
  }

  function goToMission(id) {
    const m = MISSIONS.find(x => x.id === id);
    if (m) executeGoTarget(m.go);
  }

  function countClaimable(state) {
    return MISSIONS.filter(m => !state.missionsClaimed.includes(m.id) && m.check(state)).length;
  }

  function claimMission(id, reopenModal = true) {
    const state = window.RailTycoon.State;
    const m = MISSIONS.find(x => x.id === id);
    if (!m || state.missionsClaimed.includes(id) || !m.check(state)) return;
    state.missionsClaimed.push(id);
    state.money += m.rewardCash;
    state.totalEarned += m.rewardCash;
    state.gems += m.rewardGems;
    state.rating += 5;
    window.RailTycoon.Audio.play("gift");
    burstConfetti();
    window.RailTycoon.Notice.toast(`✅ Claimed +₹${m.rewardCash.toLocaleString("en-IN")} & +💎${m.rewardGems}!`, "cash");
    window.RailTycoon.Storage.save(state);
    updateObjectiveBar(state);
    if (reopenModal) openModal();
  }

  function openModal() {
    const state = window.RailTycoon.State;
    const htmlRows = MISSIONS.map(m => {
      const claimed = state.missionsClaimed.includes(m.id);
      const ready = !claimed && m.check(state);
      return `
        <div class="mission-card" style="opacity:${claimed ? 0.5 : 1};border-color:${ready ? "#22c55e" : "#334e78"}">
          <div>
            <div style="font-size:12.5px;font-weight:900;">${claimed ? "✅" : "📋"} ${m.title}</div>
            <div style="font-size:11px;color:#93c5fd;margin-top:2px;">Progress: ${m.prog(state)} • Reward: ₹${m.rewardCash.toLocaleString("en-IN")} + 💎${m.rewardGems}</div>
          </div>
          ${claimed
            ? `<span style="color:#4ade80;font-weight:900;font-size:12px;">DONE</span>`
            : (ready
                ? `<button class="btn-gold" onclick="RailTycoon.Missions.claimMission('${m.id}', true)">CLAIM</button>`
                : `<button class="btn-blue" onclick="RailTycoon.Missions.goToMission('${m.id}')">GO</button>`
              )
          }
        </div>
      `;
    }).join("");

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">📋 Station Master Build Tasks</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">${htmlRows}</div>
    `);
  }

  return {
    MISSIONS, burstConfetti, updateConfetti, getGuidedRoomId,
    checkStoryProgress, updateObjectiveBar, goToMission, countClaimable, claimMission, openModal
  };
})();
