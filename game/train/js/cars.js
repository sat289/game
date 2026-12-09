window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Cars = (function() {
  const vehicles = [];
  let spawnTimer = 0;

  const CAR_TYPES = [
    { kind: "auto", color: "#facc15", roof: "#111827", w: 30, h: 18, label: "Auto" },
    { kind: "taxi", color: "#f8fafc", roof: "#f59e0b", w: 42, h: 22, label: "Cab" },
    { kind: "suv",  color: "#ef4444", roof: "#b91c1c", w: 46, h: 24, label: "SUV" },
    { kind: "hatch",color: "#38bdf8", roof: "#0284c7", w: 40, h: 21, label: "Car" }
  ];

  function update(dt, state) {
    spawnTimer -= dt;
    const bays = window.RailTycoon.Parking.getParkingBays(state.rooms.parking.slots);

    if (spawnTimer <= 0 && vehicles.length < 7 + state.rooms.parking.slots) {
      spawnTimer = Math.max(1.4, 3.8 - state.rooms.parking.level * 0.25);
      const spec = CAR_TYPES[Math.floor(Math.random() * CAR_TYPES.length)];
      const freeBay = bays.find(b => !vehicles.some(v => v.bayIndex === b.index));
      const goingRight = Math.random() > 0.35;

      if (freeBay && Math.random() < 0.6) {
        vehicles.push({
          ...spec,
          x: -90,
          y: window.RailTycoon.Parking.ROAD_Y + 14,
          dir: 1,
          speed: 135 + Math.random() * 35,
          mode: "toBay",
          bayIndex: freeBay.index,
          bayX: freeBay.x + 6,
          bayY: freeBay.y + 18,
          parkTimer: 6 + Math.random() * 6,
          dropped: false
        });
      } else {
        vehicles.push({
          ...spec,
          x: goingRight ? -100 : 1650,
          y: window.RailTycoon.Parking.ROAD_Y + (goingRight ? 16 : 78),
          dir: goingRight ? 1 : -1,
          speed: 155 + Math.random() * 55,
          mode: "pass",
          bayIndex: -1
        });
      }
    }

    for (let i = vehicles.length - 1; i >= 0; i--) {
      const v = vehicles[i];
      if (v.mode === "pass") {
        v.x += v.dir * v.speed * dt;
        if (v.x < -160 || v.x > 1750) vehicles.splice(i, 1);
      } else if (v.mode === "toBay") {
        if (v.x < v.bayX) {
          v.x += v.speed * dt;
        } else {
          v.x = v.bayX;
          v.y -= 95 * dt;
          if (v.y <= v.bayY) {
            v.y = v.bayY;
            v.mode = "parked";
            if (!v.dropped && window.RailTycoon.Peoples) {
              v.dropped = true;
              const count = v.kind === "auto" ? 2 : 1 + Math.floor(Math.random() * 2);
              for (let p = 0; p < count; p++) {
                window.RailTycoon.Peoples.spawnAt(v.x + 12, v.y + 40);
              }
              // Parking fee revenue!
              const fee = 15 + state.rooms.parking.level * 12;
              window.RailTycoon.Main.addMoney(fee, v.x, v.y - 10, true);
            }
          }
        }
      } else if (v.mode === "parked") {
        v.parkTimer -= dt;
        if (v.parkTimer <= 0) v.mode = "leaveBay";
      } else if (v.mode === "leaveBay") {
        v.y += 85 * dt;
        if (v.y >= window.RailTycoon.Parking.ROAD_Y + 14) {
          v.y = window.RailTycoon.Parking.ROAD_Y + 14;
          v.mode = "pass";
          v.dir = 1;
          v.bayIndex = -1;
        }
      }
    }
  }

  function draw(ctx, nightAlpha) {
    vehicles.forEach(v => {
      ctx.save();
      const parked = (v.mode === "parked" || v.mode === "leaveBay" || (v.mode === "toBay" && v.y < window.RailTycoon.Parking.ROAD_Y));
      ctx.translate(v.x + v.w / 2, v.y + v.h / 2);
      if (parked) ctx.rotate(-Math.PI / 2);
      else if (v.dir < 0) ctx.rotate(Math.PI);

      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.fillRect(-v.w/2 + 2, -v.h/2 + 4, v.w, v.h);

      // Body
      ctx.fillStyle = v.color;
      ctx.beginPath();
      ctx.roundRect(-v.w/2, -v.h/2, v.w, v.h, 5);
      ctx.fill();

      // Cabin Roof
      ctx.fillStyle = v.roof;
      ctx.beginPath();
      ctx.roundRect(-v.w/2 + 6, -v.h/2 + 3, v.w - 14, v.h - 6, 3);
      ctx.fill();

      // Windshield
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(v.w/2 - 9, -v.h/2 + 3, 5, v.h - 6);

      // Night Headlights
      if (nightAlpha > 0.2) {
        ctx.fillStyle = `rgba(254, 240, 138, ${0.42 * nightAlpha})`;
        ctx.beginPath();
        ctx.moveTo(v.w/2, -v.h/2 + 3);
        ctx.lineTo(v.w/2 + 52, -v.h/2 - 14);
        ctx.lineTo(v.w/2 + 52, v.h/2 + 14);
        ctx.lineTo(v.w/2, v.h/2 - 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });
  }

  return { update, draw };
})();
