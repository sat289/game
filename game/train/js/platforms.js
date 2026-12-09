window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Platforms = (function() {
  // 4 Railway Platforms north of the station building (y from 110 up to -310)
  const PLATFORMS = [
    { index: 0, name: "Platform 1", trackY: 70,   deckY: 108, unlockCost: 0,     ratingReq: 0  },
    { index: 1, name: "Platform 2", trackY: -45,  deckY: -8,  unlockCost: 6500,  ratingReq: 25 },
    { index: 2, name: "Platform 3", trackY: -160, deckY: -123, unlockCost: 28000, ratingReq: 60 },
    { index: 3, name: "Platform 4", trackY: -275, deckY: -238, unlockCost: 95000, ratingReq: 110 }
  ];

  function hitTestPlatform(wx, wy) {
    if (wx < 80 || wx > 1360) return null;
    for (const p of PLATFORMS) {
      if (wy >= p.trackY - 22 && wy <= p.deckY + 42) {
        return p;
      }
    }
    return null;
  }

  function unlockPlatform(idx) {
    const state = window.RailTycoon.State;
    const p = PLATFORMS[idx];
    if (!p || idx < state.platformsUnlocked) return;
    if (idx > state.platformsUnlocked) {
      window.RailTycoon.Notice.toast("Unlock previous platform first!", "warn");
      return;
    }
    if (state.rating < p.ratingReq) {
      window.RailTycoon.Notice.toast(`Need Station Rating ★${p.ratingReq} to unlock ${p.name}!`, "warn");
      return;
    }
    if (state.money < p.unlockCost) {
      window.RailTycoon.Notice.toast(`Need ₹${p.unlockCost.toLocaleString("en-IN")} to build ${p.name}!`, "warn");
      return;
    }
    state.money -= p.unlockCost;
    state.platformsUnlocked = idx + 1;
    state.rating += 15;
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Missions.burstConfetti();
    window.RailTycoon.Notice.toast(`🚉 ${p.name} Opened! Schedule more Indian Trains!`, "train");
    window.RailTycoon.Storage.save(state);
    window.RailTycoon.Main.closeModal();
  }

  function openPlatformModal(p) {
    const state = window.RailTycoon.State;
    const unlocked = p.index < state.platformsUnlocked;
    const html = `
      <div class="modal-header">
        <div class="modal-title">🚉 ${p.name} — South Central Railway</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>${unlocked ? "✅ Active Broad-Gauge Track (1676mm)" : "🚧 Track Under Development"}</h4>
            <p>${unlocked ? "Ready for Vande Bharat, WAP-7 Rajdhani & Superfast trains. Assign departures in the 24h Schedule!"
                          : `Requires Rating ★${p.ratingReq} and ₹${p.unlockCost.toLocaleString("en-IN")} to open this track column in the Train Schedule.`}</p>
          </div>
          ${unlocked
            ? `<button class="btn-blue" onclick="RailTycoon.Schedule.openModal()">🕒 SCHEDULE</button>`
            : `<button class="btn-green" onclick="RailTycoon.Platforms.unlockPlatform(${p.index})">BUILD ₹${p.unlockCost.toLocaleString("en-IN")}</button>`
          }
        </div>
      </div>
    `;
    window.RailTycoon.Main.openModal(html);
  }

  function draw(ctx, state, nightAlpha) {
    // Railway Yard Gravel Ballast Background
    ctx.fillStyle = nightAlpha > 0.4 ? "#2e3138" : "#5c5a57";
    ctx.fillRect(-300, -340, 2100, 505);

    PLATFORMS.forEach(p => {
      const unlocked = p.index < state.platformsUnlocked;

      // Sleepers (Ties)
      ctx.fillStyle = "#3f3833";
      for (let x = -280; x < 1760; x += 22) {
        ctx.fillRect(x, p.trackY - 14, 7, 36);
      }
      // Twin Broad-Gauge Steel Rails
      ctx.fillStyle = unlocked ? "#cbd5e1" : "#64748b";
      ctx.fillRect(-300, p.trackY - 10, 2100, 4);
      ctx.fillRect(-300, p.trackY + 14, 2100, 4);

      // Platform Concrete Deck
      ctx.fillStyle = unlocked ? "#94a3b8" : "#6b7280";
      ctx.fillRect(80, p.deckY, 1260, 44);

      // Iconic Yellow Safety Tactile Strip
      ctx.fillStyle = unlocked ? "#facc15" : "#9ca3af";
      ctx.fillRect(80, p.deckY + 2, 1260, 5);

      // Yellow Indian Railway Platform Name Board
      ctx.fillStyle = "#facc15";
      ctx.fillRect(140, p.deckY + 14, 150, 20);
      ctx.strokeStyle = "#111"; ctx.lineWidth = 1.5;
      ctx.strokeRect(140, p.deckY + 14, 150, 20);
      ctx.fillStyle = "#111";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(`PF-${p.index + 1} • VIJAYAWADA`, 150, p.deckY + 28);

      // Railway Signal Post at East End
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(1300, p.deckY - 10, 12, 32);
      ctx.fillStyle = unlocked ? "#22c55e" : "#ef4444";
      ctx.beginPath(); ctx.arc(1306, p.deckY - 2, 4, 0, Math.PI * 2); ctx.fill();

      // Locked Construction Debris (Matches Videos 2, 5, 7!)
      if (!unlocked) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
        ctx.fillRect(80, p.deckY, 1260, 44);
        // Steel pipes & crates
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(520, p.deckY + 12, 70, 8);
        ctx.fillRect(525, p.deckY + 22, 62, 8);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(640, p.deckY + 10, 26, 22);
        // Unlock Badge
        ctx.fillStyle = "#1e3a8a";
        ctx.beginPath(); ctx.roundRect(700, p.deckY + 8, 220, 28, 8); ctx.fill();
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(`🔒 UNLOCK PF-${p.index+1} (₹${p.unlockCost.toLocaleString("en-IN")})`, 714, p.deckY + 26);
      }
    });

    // Foot Overbridge (FOB) connecting Station Building across all Platforms (Matches Video 7!)
    ctx.fillStyle = "#475569";
    ctx.fillRect(1020, -250, 56, 420);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(1028, -245, 40, 410);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.strokeRect(1028, -245, 40, 410);
    ctx.save();
    ctx.translate(1052, -40);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("FOOT OVERBRIDGE", -55, 0);
    ctx.restore();
  }

  return { PLATFORMS, hitTestPlatform, unlockPlatform, openPlatformModal, draw };
})();
