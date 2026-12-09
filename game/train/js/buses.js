window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Buses = (function() {
  const buses = [];
  let timer = 1.5;

  const LIVERIES = [
    { name: "APSRTC", body: "#1d4ed8", stripe: "#f8fafc", roof: "#60a5fa" }, // Blue Express
    { name: "TSRTC",  body: "#dc2626", stripe: "#fef08a", roof: "#f87171" }, // Red/Yellow Metro
    { name: "GARUDA", body: "#0f766e", stripe: "#facc15", roof: "#2dd4bf" }  // AC Garuda Plus
  ];

  function update(dt, state) {
    timer -= dt;
    if (timer <= 0 && buses.length < 2) {
      timer = Math.max(5.5, 11.5 - state.rooms.entrance.level * 0.6);
      const liv = LIVERIES[Math.floor(Math.random() * LIVERIES.length)];
      buses.push({
        ...liv,
        x: -170,
        y: window.RailTycoon.Parking.ROAD_Y + 6,
        w: 112,
        h: 34,
        speed: 115,
        state: "approach",
        stopTimer: 3.4,
        stopX: window.RailTycoon.Parking.BUS_STOP.x + 24
      });
    }

    for (let i = buses.length - 1; i >= 0; i--) {
      const b = buses[i];
      if (b.state === "approach") {
        b.x += b.speed * dt;
        if (b.x >= b.stopX) {
          b.x = b.stopX;
          b.state = "unload";
          if (Math.random() < 0.35 && window.RailTycoon.Audio) {
            window.RailTycoon.Audio.play("bus");
          }
          // Spawn a batch of passengers from the bus!
          const batch = 2 + Math.min(4, Math.floor(state.rooms.entrance.level / 2) + 1);
          if (window.RailTycoon.Peoples) {
            for (let k = 0; k < batch; k++) {
              window.RailTycoon.Peoples.spawnAt(b.x + 75 + k * 10, b.y - 14);
            }
          }
        }
      } else if (b.state === "unload") {
        b.stopTimer -= dt;
        if (b.stopTimer <= 0) b.state = "depart";
      } else {
        b.x += (b.speed * 1.2) * dt;
        if (b.x > 1750) buses.splice(i, 1);
      }
    }
  }

  function draw(ctx, nightAlpha) {
    buses.forEach(b => {
      ctx.save();
      // Drop shadow
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(b.x + 4, b.y + 6, b.w, b.h);

      // Bus Body
      ctx.fillStyle = b.body;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 6);
      ctx.fill();

      // Roof & AC units
      ctx.fillStyle = b.roof;
      ctx.fillRect(b.x + 8, b.y + 4, b.w - 22, b.h - 8);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(b.x + 28, b.y + 9, 26, 16);
      ctx.fillRect(b.x + 62, b.y + 9, 22, 16);

      // Stripe & Label
      ctx.fillStyle = b.stripe;
      ctx.fillRect(b.x + 3, b.y + b.h - 6, b.w - 6, 3);
      ctx.fillStyle = "#111";
      ctx.font = "bold 9px sans-serif";
      ctx.fillText(b.name, b.x + 32, b.y + 20);

      // Front windshield
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(b.x + b.w - 11, b.y + 4, 8, b.h - 8);

      // Night Headlight Beams (Matches Video 7 night scene!)
      if (nightAlpha > 0.2) {
        const grd = ctx.createLinearGradient(b.x + b.w, b.y, b.x + b.w + 95, b.y);
        grd.addColorStop(0, `rgba(254, 240, 138, ${0.62 * nightAlpha})`);
        grd.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.moveTo(b.x + b.w, b.y + 5);
        ctx.lineTo(b.x + b.w + 95, b.y - 16);
        ctx.lineTo(b.x + b.w + 95, b.y + b.h + 16);
        ctx.lineTo(b.x + b.w, b.y + b.h - 5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });
  }

  return { update, draw };
})();
