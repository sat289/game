window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Sofas = (function() {
  // Renders Waiting Hall chairs/sofas, VIP Lounge sofas, and Dining Area tables+chairs
  function drawWaitingSeating(ctx, rect, room) {
    const count = Math.min(8, Math.max(1, room.slots));
    const isPremium = room.level >= 3;
    for (let i = 0; i < count; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const sx = rect.x + 22 + col * 62;
      const sy = rect.y + 44 + row * 48;

      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.fillRect(sx + 2, sy + 20, 48, 6);

      // Sofa / Railway Bench Backrest
      ctx.fillStyle = isPremium ? "#7c3aed" : "#0284c7";
      ctx.beginPath();
      ctx.roundRect(sx, sy, 48, 11, 3);
      ctx.fill();

      // Seat Cushion (3 seats per bench)
      ctx.fillStyle = isPremium ? "#a78bfa" : "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(sx, sy + 9, 48, 13, 3);
      ctx.fill();

      // Cushion dividers
      ctx.strokeStyle = "rgba(15,23,42,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + 16, sy + 9); ctx.lineTo(sx + 16, sy + 22);
      ctx.moveTo(sx + 32, sy + 9); ctx.lineTo(sx + 32, sy + 22);
      ctx.stroke();
    }
  }

  function drawDiningTables(ctx, rect, room, timeSec) {
    const count = Math.min(8, Math.max(2, room.slots));
    // Food Conveyor Belt (inspired by Video 1!)
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.roundRect(rect.x + 14, rect.y + 34, rect.w - 28, 20, 8);
    ctx.fill();
    // Moving food plates on conveyor
    const plateOffset = (timeSec * 32) % 44;
    for (let px = rect.x + 22 + plateOffset; px < rect.x + rect.w - 28; px += 44) {
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath(); ctx.arc(px, rect.y + 44, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f97316"; // Idli/Dosa/Biryani highlight
      ctx.beginPath(); ctx.arc(px, rect.y + 44, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    // Dining Round Tables & Chairs
    for (let i = 0; i < count; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const tx = rect.x + 36 + col * 58;
      const ty = rect.y + 82 + row * 48;
      // Chairs
      ctx.fillStyle = "#b45309";
      ctx.fillRect(tx - 16, ty - 5, 7, 10);
      ctx.fillRect(tx + 9, ty - 5, 7, 10);
      // Table
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath(); ctx.arc(tx, ty, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#d97706"; ctx.lineWidth = 2; ctx.stroke();
    }
  }

  function drawVipSofas(ctx, rect, room) {
    const count = Math.min(6, Math.max(2, room.slots));
    for (let i = 0; i < count; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const sx = rect.x + 22 + col * 62;
      const sy = rect.y + 48 + row * 48;
      ctx.fillStyle = "#92400e";
      ctx.beginPath(); ctx.roundRect(sx, sy, 42, 22, 6); ctx.fill();
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath(); ctx.roundRect(sx + 4, sy + 5, 34, 13, 4); ctx.fill();
    }
  }

  return { drawWaitingSeating, drawDiningTables, drawVipSofas };
})();
