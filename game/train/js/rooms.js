window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Rooms = (function() {
  function getPowerUsed(state) {
    let used = 0;
    Object.values(state.rooms).forEach(r => {
      if (r.id === "power" || !r.unlocked) return;
      used += r.powerBase + (r.level - 1) * 2 + Math.max(0, r.slots - 1);
    });
    return used;
  }

  function getPowerMax(state) {
    const p = state.rooms.power;
    return 40 + p.level * 14 + p.slots * 6;
  }

  function getRoomSubsidy(room) {
    if (!room.unlocked) return 0;
    return Math.round((35 + room.level * 28 + room.slots * 15));
  }

  function getUpgradeCost(room) {
    return Math.round(room.baseCost * Math.pow(1.48, Math.max(0, room.level)));
  }

  function getSlotCost(room) {
    return Math.round(room.baseCost * 0.65 * Math.pow(1.38, room.slots));
  }

  function update(dt, state) {
    const now = Date.now();
    let changed = false;
    Object.values(state.rooms).forEach(r => {
      if (r.buildingUntil > 0 && now >= r.buildingUntil) {
        r.buildingUntil = 0;
        r.unlocked = true;
        if (r.level === 0) r.level = 1;
        if (r.slots === 0) r.slots = 2;
        state.rating += 8;
        changed = true;
        window.RailTycoon.Audio.play("upgrade");
        window.RailTycoon.Notice.toast(`🎉 ${r.name} Construction Complete! (+8 Rating)`, "cash");
        window.RailTycoon.Missions.burstConfetti();
      }
    });
    if (changed) window.RailTycoon.Storage.save(state);
  }

  function drawHeaderTag(ctx, rect, room) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.beginPath();
    ctx.roundRect(rect.x + 6, rect.y + 5, Math.min(rect.w - 12, 178), 21, 6);
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 10.5px sans-serif";
    ctx.fillText(`${room.icon} ${room.name} Lv.${room.level}`, rect.x + 11, rect.y + 19);
  }

  function draw(ctx, state, timeSec) {
    const now = Date.now();
    const rects = window.RailTycoon.Sites.SITE_RECTS;

    Object.keys(state.rooms).forEach(id => {
      if (id === "parking") return; // Drawn by parking.js
      const room = state.rooms[id];
      const rect = rects[id];
      if (!rect) return;

      const shellState = window.RailTycoon.Sites.drawSiteShell(ctx, room, rect, now, timeSec);
      if (shellState !== "open") return;

      // Room Floor Carpet / Tiles
      ctx.save();
      ctx.fillStyle = id === "dining" ? "#fef3c7" :
                      id === "supermarket" ? "#ecfdf5" :
                      id === "cafe" ? "#fff7ed" :
                      id === "lounge" ? "#f5f3ff" :
                      id === "power" ? "#fef9c3" :
                      id === "restroom" ? "#f0fdfa" : "#f1f5f9";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

      // Room-Specific Props & Visuals
      if (id === "ticketing") {
        // Queue barriers + Smart Ticket Vending Machines
        for (let i = 0; i < Math.min(6, room.slots); i++) {
          const mx = rect.x + 28 + i * 48;
          const my = rect.y + 42;
          ctx.fillStyle = "#1d4ed8";
          ctx.beginPath(); ctx.roundRect(mx, my, 24, 30, 4); ctx.fill();
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(mx + 4, my + 5, 16, 11);
          // Queue lane lines
          ctx.strokeStyle = "#22c55e";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(mx + 2, my + 34, 20, 46);
        }
      } else if (id === "security") {
        // X-Ray Conveyor Scanners & Metal Detector Gates
        for (let i = 0; i < Math.min(5, room.slots); i++) {
          const sx = rect.x + 30 + i * 58;
          const sy = rect.y + 42;
          ctx.fillStyle = "#334155";
          ctx.fillRect(sx, sy, 34, 52);
          ctx.fillStyle = "#6366f1";
          ctx.fillRect(sx + 4, sy + 16, 26, 20);
          ctx.fillStyle = "#4ade80";
          ctx.beginPath(); ctx.arc(sx + 17, sy + 8, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (id === "waiting") {
        window.RailTycoon.Sofas.drawWaitingSeating(ctx, rect, room);
      } else if (id === "dining") {
        window.RailTycoon.Sofas.drawDiningTables(ctx, rect, room, timeSec);
      } else if (id === "lounge") {
        window.RailTycoon.Sofas.drawVipSofas(ctx, rect, room);
      } else if (id === "supermarket") {
        // Shelves & Checkout Counter
        ctx.fillStyle = "#047857";
        ctx.fillRect(rect.x + 16, rect.y + 36, 90, 22);
        for (let s = 0; s < Math.min(4, room.slots); s++) {
          const rx = rect.x + 24 + (s % 2) * 135;
          const ry = rect.y + 82 + Math.floor(s / 2) * 48;
          ctx.fillStyle = "#d97706";
          ctx.fillRect(rx, ry, 105, 22);
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(rx + 6, ry + 4, 24, 14);
          ctx.fillStyle = "#f87171";
          ctx.fillRect(rx + 38, ry + 4, 24, 14);
          ctx.fillStyle = "#60a5fa";
          ctx.fillRect(rx + 70, ry + 4, 24, 14);
        }
      } else if (id === "restroom") {
        // Stalls + Washbasins
        for (let k = 0; k < Math.min(5, room.slots); k++) {
          ctx.fillStyle = "#0d9488";
          ctx.fillRect(rect.x + 14 + k * 38, rect.y + 38, 30, 40);
          ctx.fillStyle = "#ccfbf1";
          ctx.fillRect(rect.x + 18 + k * 38, rect.y + 42, 22, 12);
        }
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(rect.x + 16, rect.y + 115, rect.w - 32, 22);
      } else if (id === "cafe") {
        // Irani Chai Bar & Stools
        ctx.fillStyle = "#78350f";
        ctx.fillRect(rect.x + 18, rect.y + 40, rect.w - 36, 26);
        for (let k = 0; k < Math.min(4, room.slots); k++) {
          ctx.fillStyle = "#fb923c";
          ctx.beginPath(); ctx.arc(rect.x + 36 + k * 42, rect.y + 92, 12, 0, Math.PI * 2); ctx.fill();
        }
      } else if (id === "power") {
        // Electric Transformers & Pulsing Energy Core
        const glow = 0.6 + 0.4 * Math.sin(timeSec * 6);
        for (let g = 0; g < Math.min(4, room.slots); g++) {
          const gx = rect.x + 18 + (g % 2) * 92;
          const gy = rect.y + 42 + Math.floor(g / 2) * 56;
          ctx.fillStyle = "#475569";
          ctx.fillRect(gx, gy, 74, 42);
          ctx.fillStyle = `rgba(250, 204, 21, ${glow})`;
          ctx.fillRect(gx + 10, gy + 12, 54, 18);
          ctx.fillStyle = "#111";
          ctx.font = "bold 11px sans-serif";
          ctx.fillText("⚡ GEN", gx + 17, gy + 25);
        }
      } else if (id === "entrance") {
        // Welcome Mats & Floor Arrows
        ctx.fillStyle = "rgba(14, 165, 233, 0.25)";
        ctx.beginPath(); ctx.arc(rect.x + rect.w/2, rect.y + rect.h/2, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0369a1";
        ctx.font = "bold 20px sans-serif";
        ctx.fillText("↑", rect.x + rect.w/2 - 6, rect.y + rect.h/2 + 7);
      }

      drawHeaderTag(ctx, rect, room);
      ctx.restore();
    });
  }

  return { getPowerUsed, getPowerMax, getRoomSubsidy, getUpgradeCost, getSlotCost, update, draw };
})();
