window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Peoples = (function() {
  const people = [];
  const SHIRTS = ["#ef4444", "#3b82f6", "#f59e0b", "#10b981", "#ec4899", "#8b5cf6", "#06b6d4", "#f97316"];

  function spawnAt(x, y) {
    if (people.length > 52) return;
    people.push({
      x, y,
      shirt: SHIRTS[Math.floor(Math.random() * SHIRTS.length)],
      skin: "#f1c27d",
      state: "toEntrance",
      tx: 815 + (Math.random() * 40 - 20),
      ty: 575,
      speed: 62 + Math.random() * 22,
      workTimer: 0,
      workMax: 1.5,
      hasReview: false,
      reviewAge: 0,
      waitTimer: 0
    });
  }

  function pickNextActivity(p, state) {
    // Passengers can visit Supermarket, Dining, Cafe, Restroom, or Waiting Hall!
    const options = ["waiting"];
    if (state.rooms.supermarket.unlocked) options.push("supermarket");
    if (state.rooms.dining.unlocked) options.push("dining");
    if (state.rooms.cafe.unlocked) options.push("cafe");
    if (state.rooms.restroom.unlocked) options.push("restroom");
    if (state.rooms.lounge.unlocked) options.push("lounge");

    const choice = options[Math.floor(Math.random() * options.length)];
    const rect = window.RailTycoon.Sites.getRect(choice);
    p.targetRoom = choice;
    p.tx = rect.x + 28 + Math.random() * (rect.w - 56);
    p.ty = rect.y + 48 + Math.random() * (rect.h - 68);
    p.state = "toActivity";
  }

  function clickReview(wx, wy) {
    const state = window.RailTycoon.State;
    for (const p of people) {
      if (p.hasReview) {
        const dx = wx - p.x;
        const dy = wy - (p.y - 24);
        if (dx * dx + dy * dy < 480) {
          p.hasReview = false;
          state.reviewsCollected++;
          state.rating += 1;
          const tip = 45 + state.rating * 4;
          window.RailTycoon.Main.addMoney(tip, p.x, p.y - 24, false);
          window.RailTycoon.Audio.play("gift");
          window.RailTycoon.Notice.toast(`⭐ Passenger Review Collected! +1 Rating & +₹${tip}`, "cash");
          window.RailTycoon.Storage.save(state);
          return true;
        }
      }
    }
    return false;
  }

  function update(dt, state) {
    const boardingTrain = window.RailTycoon.Trains.getBoardingTrain();

    for (let i = people.length - 1; i >= 0; i--) {
      const p = people[i];

      if (p.hasReview) {
        p.reviewAge += dt;
        if (p.reviewAge > 18) p.hasReview = false;
      }

      // If waiting & a train is boarding on an unlocked platform, rush to board!
      if (p.state === "waiting" && boardingTrain && Math.random() < dt * 0.9) {
        const plat = window.RailTycoon.Platforms.PLATFORMS[boardingTrain.platformIndex];
        p.state = "toTrain";
        p.targetTrain = boardingTrain;
        p.tx = boardingTrain.x + 120 + Math.random() * 380;
        p.ty = plat.deckY + 14;
      }

      if (p.state === "usingTicket" || p.state === "usingSecurity" || p.state === "usingActivity") {
        p.workTimer -= dt;
        if (p.workTimer <= 0) {
          if (p.state === "usingTicket") {
            const fee = 25 + state.rooms.ticketing.level * 18;
            window.RailTycoon.Main.addMoney(fee, p.x, p.y - 12, true);
            window.RailTycoon.Audio.play("beep");
            const sec = window.RailTycoon.Sites.getRect("security");
            const slotIdx = Math.floor(Math.random() * Math.min(5, Math.max(1, state.rooms.security.slots)));
            p.tx = sec.x + 46 + slotIdx * 58;
            p.ty = sec.y + 72;
            p.state = "toSecurity";
          } else if (p.state === "usingSecurity") {
            const sub = 15 + state.rooms.security.level * 12;
            window.RailTycoon.Main.addMoney(sub, p.x, p.y - 12, true);
            pickNextActivity(p, state);
          } else if (p.state === "usingActivity") {
            const r = state.rooms[p.targetRoom];
            let earn = 25 + (r ? r.level * 22 : 10);
            if (p.targetRoom === "dining" && r) {
              earn = Math.round(earn * (1 + (r.earningsLv || 1) * 0.35));
            }
            window.RailTycoon.Main.addMoney(earn, p.x, p.y - 14, true);
            // Chance to leave a Golden Passenger Review Star (Matches Video 6!)
            if (Math.random() < 0.24) {
              p.hasReview = true;
              p.reviewAge = 0;
            }
            p.state = "waiting";
            p.waitTimer = 14 + Math.random() * 14;
          }
        }
        continue;
      }

      if (p.state === "waiting") {
        p.waitTimer -= dt;
        if (p.waitTimer <= 0) {
          // Leave station if no train arrived
          p.state = "leaving";
          p.tx = 815;
          p.ty = 770;
        }
        continue;
      }

      // Walk toward target (tx, ty)
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        p.x += (dx / dist) * p.speed * dt;
        p.y += (dy / dist) * p.speed * dt;
      } else {
        if (p.state === "toEntrance") {
          const tick = window.RailTycoon.Sites.getRect("ticketing");
          const slotIdx = Math.floor(Math.random() * Math.min(6, Math.max(1, state.rooms.ticketing.slots)));
          p.tx = tick.x + 40 + slotIdx * 48;
          p.ty = tick.y + 84 + Math.random() * 18;
          p.state = "toTicket";
        } else if (p.state === "toTicket") {
          p.state = "usingTicket";
          p.workMax = Math.max(0.8, 3.2 - state.rooms.ticketing.level * 0.25);
          p.workTimer = p.workMax;
        } else if (p.state === "toSecurity") {
          p.state = "usingSecurity";
          p.workMax = Math.max(0.7, 2.8 - state.rooms.security.level * 0.22);
          p.workTimer = p.workMax;
        } else if (p.state === "toActivity") {
          p.state = "usingActivity";
          let dur = 2.4;
          if (p.targetRoom === "dining") {
            dur = Math.max(0.9, 3.6 - (state.rooms.dining.speedLv || 1) * 0.3);
          }
          p.workMax = dur;
          p.workTimer = dur;
        } else if (p.state === "toTrain") {
          if (p.targetTrain && p.targetTrain.phase === "boarding") {
            window.RailTycoon.Trains.boardPassenger(p.targetTrain);
            people.splice(i, 1);
          } else {
            p.state = "waiting";
            p.waitTimer = 8;
          }
        } else if (p.state === "leaving") {
          people.splice(i, 1);
        }
      }
    }
  }

  function draw(ctx, timeSec) {
    people.forEach(p => {
      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 5, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();

      // Body
      ctx.fillStyle = p.shirt;
      ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2); ctx.fill();
      // Head
      ctx.fillStyle = p.skin;
      ctx.beginPath(); ctx.arc(p.x, p.y - 6, 4, 0, Math.PI * 2); ctx.fill();

      // Circular Radial Green Progress Pie Timer (Exact match to Videos 2 & 3!)
      if (p.state === "usingTicket" || p.state === "usingSecurity" || p.state === "usingActivity") {
        const frac = 1 - Math.max(0, p.workTimer / p.workMax);
        const cx = p.x, cy = p.y - 18;
        ctx.fillStyle = "#0f172a";
        ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, 6.5, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.closePath();
        ctx.fill();
      }

      // Clickable Golden Star Review Bubble (Exact match to Video 6!)
      if (p.hasReview) {
        const bob = Math.sin(timeSec * 6) * 3;
        const rx = p.x, ry = p.y - 26 + bob;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(rx, ry, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#facc15";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("★", rx, ry + 5);
        ctx.textAlign = "left";
      }
    });
  }

  return { people, spawnAt, clickReview, update, draw };
})();
