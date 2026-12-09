window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Buildings = (function() {
  // Station main architectural footprint
  const STATION = { x: 100, y: 175, w: 1220, h: 425 };

  function drawTree(ctx, x, y, r = 20) {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath(); ctx.ellipse(x + 4, y + 8, r, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#15803d";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#22c55e";
    ctx.beginPath(); ctx.arc(x - 4, y - 4, r * 0.72, 0, Math.PI * 2); ctx.fill();
  }

  function draw(ctx, state, nightAlpha) {
    // Outer station concrete plaza
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(60, 155, 1300, 470);

    // Station Main Floor (Polished Granite Tiles)
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(STATION.x, STATION.y, STATION.w, STATION.h);

    // Subtle floor tile grid
    ctx.strokeStyle = "rgba(148,163,184,0.32)";
    ctx.lineWidth = 1;
    for (let x = STATION.x; x <= STATION.x + STATION.w; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, STATION.y); ctx.lineTo(x, STATION.y + STATION.h); ctx.stroke();
    }
    for (let y = STATION.y; y <= STATION.y + STATION.h; y += 40) {
      ctx.beginPath(); ctx.moveTo(STATION.x, y); ctx.lineTo(STATION.x + STATION.w, y); ctx.stroke();
    }

    // Thick 2.5D Isometric-style Station Perimeter Walls
    ctx.fillStyle = "#475569";
    ctx.fillRect(STATION.x - 10, STATION.y - 10, STATION.w + 20, 14); // North wall (platform side)
    ctx.fillRect(STATION.x - 10, STATION.y - 10, 14, STATION.h + 20); // West wall
    ctx.fillRect(STATION.x + STATION.w - 4, STATION.y - 10, 14, STATION.h + 20); // East wall

    // South Facade Wall (Indian Railways Red-Terracotta & Cream Heritage Arch!)
    ctx.fillStyle = "#b91c1c";
    ctx.fillRect(STATION.x - 10, STATION.y + STATION.h - 4, STATION.w + 20, 22);
    ctx.fillStyle = "#f97316";
    ctx.fillRect(STATION.x - 10, STATION.y + STATION.h - 4, STATION.w + 20, 5);

    // Entrance Automatic Glass Doors (Center-Right around x=760..875)
    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(760, STATION.y + STATION.h - 6, 115, 24);
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2;
    ctx.strokeRect(760, STATION.y + STATION.h - 6, 57, 24);
    ctx.strokeRect(817, STATION.y + STATION.h - 6, 58, 24);

    // Iconic Yellow South Central Railway Name Board above Entrance
    ctx.fillStyle = "#facc15";
    ctx.fillRect(670, STATION.y + STATION.h - 32, 295, 26);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 2;
    ctx.strokeRect(670, STATION.y + STATION.h - 32, 295, 26);
    ctx.fillStyle = "#111827";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("🚉 VIJAYAWADA JN • SCR ENTRANCE", 704, STATION.y + STATION.h - 15);

    // Analog Station Clock above Entrance
    const cx = 818, cy = STATION.y + STATION.h - 44;
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2.5; ctx.stroke();
    const ang = ((state.gameMinutes % 720) / 720) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang)*8, cy + Math.sin(ang)*8); ctx.stroke();

    // Platform Gate Openings on North Wall
    [320, 620, 920].forEach(gx => {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(gx, STATION.y - 10, 68, 14);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 9px sans-serif";
      ctx.fillText("PLATFORM →", gx + 5, STATION.y);
    });

    // Trees around plaza
    [[45, 520], [45, 620], [1395, 520], [1395, 640], [1060, 650], [1220, 650]].forEach(([tx, ty]) => {
      drawTree(ctx, tx, ty, 22);
    });

    // Warm Indoor Illumination at Night
    if (nightAlpha > 0.25) {
      ctx.fillStyle = `rgba(255, 241, 184, ${0.14 * nightAlpha})`;
      ctx.fillRect(STATION.x, STATION.y, STATION.w, STATION.h);
    }
  }

  return { STATION, draw };
})();
