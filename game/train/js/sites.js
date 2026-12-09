window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Sites = (function() {
  // Interactive Room Site Bounds & Visual Overlays (Locked "+" Sites, Purple Construction Blueprints)
  const SITE_RECTS = {
    parking:     { x: 110,  y: 615, w: 390, h: 140, color: "#64748b" },
    entrance:    { x: 700,  y: 530, w: 240, h: 85,  color: "#0ea5e9" },
    ticketing:   { x: 640,  y: 385, w: 320, h: 135, color: "#3b82f6" },
    security:    { x: 640,  y: 235, w: 320, h: 135, color: "#6366f1" },
    waiting:     { x: 350,  y: 215, w: 275, h: 170, color: "#0284c7" },
    supermarket: { x: 980,  y: 385, w: 320, h: 195, color: "#10b981" },
    dining:      { x: 115,  y: 400, w: 275, h: 185, color: "#f59e0b" },
    restroom:    { x: 115,  y: 215, w: 220, h: 170, color: "#14b8a6" },
    cafe:        { x: 980,  y: 215, w: 210, h: 155, color: "#d97706" },
    lounge:      { x: 1200, y: 215, w: 110, h: 155, color: "#8b5cf6" },
    power:       { x: 405,  y: 415, w: 215, h: 165, color: "#eab308" }
  };

  function getRect(roomId) {
    return SITE_RECTS[roomId];
  }

  function hitTest(wx, wy) {
    for (const id of Object.keys(SITE_RECTS)) {
      const r = SITE_RECTS[id];
      if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
        return id;
      }
    }
    return null;
  }

  function drawSiteShell(ctx, room, rect, nowMs, timeSec) {
    // Under construction? Show Video 5 purple blueprint overlay & timer!
    if (room.buildingUntil > nowMs) {
      const remSec = Math.ceil((room.buildingUntil - nowMs) / 1000);
      ctx.fillStyle = "rgba(147, 51, 234, 0.38)";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.setLineDash([]);

      // Timer Pill
      ctx.fillStyle = "#581c87";
      ctx.beginPath();
      ctx.roundRect(rect.x + rect.w/2 - 52, rect.y + rect.h/2 - 16, 104, 32, 10);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`🔨 ${remSec}s`, rect.x + rect.w/2, rect.y + rect.h/2 + 5);
      ctx.textAlign = "left";
      return "building";
    }

    // Locked Site (Empty Room with Crates & Glowing "+" Icon like Video 5!)
    if (!room.unlocked) {
      ctx.fillStyle = "rgba(100, 116, 139, 0.25)";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

      // Wooden construction crates
      ctx.fillStyle = "#b45309";
      ctx.fillRect(rect.x + 16, rect.y + 20, 24, 20);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(rect.x + 44, rect.y + 24, 18, 16);

      // Pulsing Build "+" Badge
      const pulse = 1 + Math.sin(timeSec * 4) * 0.08;
      ctx.save();
      ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "#334155";
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 24px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("+", 0, 8);
      ctx.restore();

      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${room.icon} ${room.name}`, rect.x + rect.w / 2, rect.y + rect.h - 10);
      ctx.textAlign = "left";
      return "locked";
    }

    return "open";
  }

  return { SITE_RECTS, getRect, hitTest, drawSiteShell };
})();
