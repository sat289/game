window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Parking = (function() {
  // World coordinates for outer highway, parking bays, and bus stop
  const ROAD_Y = 790;
  const PARKING_ZONE = { x: 110, y: 615, w: 390, h: 140 };
  const BUS_STOP = { x: 560, y: 748, w: 190, h: 38 };

  function getParkingBays(slotCount) {
    const bays = [];
    const maxBays = Math.min(8, Math.max(3, slotCount));
    for (let i = 0; i < maxBays; i++) {
      bays.push({
        index: i,
        x: PARKING_ZONE.x + 28 + i * 46,
        y: PARKING_ZONE.y + 38,
        w: 36,
        h: 72
      });
    }
    return bays;
  }

  function draw(ctx, state, nightAlpha) {
    // Grass surrounding road
    ctx.fillStyle = nightAlpha > 0.4 ? "#234a2d" : "#4ea854";
    ctx.fillRect(-300, 560, 2100, 480);

    // Asphalt Highway (4-lane Indian Road)
    ctx.fillStyle = "#333c4a";
    ctx.fillRect(-300, ROAD_Y, 2100, 128);
    // Road borders
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(-300, ROAD_Y + 4, 2100, 3);
    ctx.fillRect(-300, ROAD_Y + 121, 2100, 3);
    // Yellow median divider
    ctx.fillStyle = "#facc15";
    ctx.fillRect(-300, ROAD_Y + 62, 2100, 4);
    // Dashed lane lines
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    for (let x = -260; x < 1750; x += 52) {
      ctx.fillRect(x, ROAD_Y + 32, 28, 3);
      ctx.fillRect(x, ROAD_Y + 93, 28, 3);
    }

    // Pedestrian Zebra Crossing near Entrance
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(790, ROAD_Y + 10 + i * 19, 54, 10);
    }

    // Parking Lot Concrete Pad
    ctx.fillStyle = "#4b5563";
    ctx.fillRect(PARKING_ZONE.x, PARKING_ZONE.y, PARKING_ZONE.w, PARKING_ZONE.h);
    ctx.strokeStyle = "#9ca3af";
    ctx.lineWidth = 3;
    ctx.strokeRect(PARKING_ZONE.x, PARKING_ZONE.y, PARKING_ZONE.w, PARKING_ZONE.h);

    // Parking Slots Painted Lines
    const room = state.rooms.parking;
    const bays = getParkingBays(room.slots);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2;
    bays.forEach((b) => {
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("P", b.x + 13, b.y + 42);
    });

    // Parking Signboard
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(PARKING_ZONE.x + 8, PARKING_ZONE.y + 6, 130, 22);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText(`🅿️ PARKING LV.${room.level}`, PARKING_ZONE.x + 16, PARKING_ZONE.y + 21);

    // APSRTC / TSRTC Bus Stop Shelter
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(BUS_STOP.x, BUS_STOP.y - 26, BUS_STOP.w, 60);
    ctx.fillStyle = "#1e3a8a";
    ctx.fillRect(BUS_STOP.x + 12, BUS_STOP.y - 22, 166, 22);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("🚌 APSRTC / TSRTC STOP", BUS_STOP.x + 20, BUS_STOP.y - 7);

    // Decorative Sidewalk Trees & Street Lamps
    const lampXs = [150, 380, 540, 770, 960, 1180];
    lampXs.forEach(lx => {
      // Pole
      ctx.fillStyle = "#334155";
      ctx.fillRect(lx, ROAD_Y - 22, 5, 22);
      ctx.fillStyle = nightAlpha > 0.25 ? "#fef08a" : "#cbd5e1";
      ctx.beginPath();
      ctx.arc(lx + 2.5, ROAD_Y - 22, 5, 0, Math.PI * 2);
      ctx.fill();
      if (nightAlpha > 0.2) {
        const grd = ctx.createRadialGradient(lx + 2.5, ROAD_Y - 12, 4, lx + 2.5, ROAD_Y + 12, 62);
        grd.addColorStop(0, `rgba(253, 224, 71, ${0.42 * nightAlpha})`);
        grd.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(lx + 2.5, ROAD_Y + 6, 62, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  return { ROAD_Y, PARKING_ZONE, BUS_STOP, getParkingBays, draw };
})();
