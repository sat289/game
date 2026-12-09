window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.TVs = (function() {
  // LED Departure Display TVs in Waiting Hall & Platforms
  const TV_POSITIONS = [
    { x: 560, y: 185, label: "PF-1" },
    { x: 760, y: 185, label: "PF-2" },
    { x: 430, y: 138, label: "DEP"  },
    { x: 960, y: 138, label: "ARR"  }
  ];

  function draw(ctx, state, timeSec) {
    const blink = Math.floor(timeSec * 2) % 2 === 0;
    const activeTrain = window.RailTycoon.Trains ? window.RailTycoon.Trains.getActiveDisplayCode(state) : "20833 VB";

    TV_POSITIONS.forEach((tv, idx) => {
      // Only show extra TVs as waiting hall upgrades
      if (idx === 1 && state.rooms.waiting.level < 2) return;
      ctx.save();
      // Casing
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(tv.x, tv.y, 76, 26, 4);
      ctx.fill();
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glowing LED Screen
      ctx.fillStyle = "#042f2e";
      ctx.fillRect(tv.x + 3, tv.y + 3, 70, 20);

      ctx.fillStyle = blink ? "#4ade80" : "#facc15";
      ctx.font = "bold 8px monospace";
      ctx.fillText(tv.label + " " + activeTrain, tv.x + 6, tv.y + 12);
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(blink ? "ON TIME" : "BOARDING", tv.x + 6, tv.y + 21);
      ctx.restore();
    });
  }

  return { draw };
})();
