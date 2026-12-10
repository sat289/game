window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Peoples = (function() {
  const people = [];
  let rootGroup = null;
  const SHIRTS = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899, 0x8b5cf6, 0x06b6d4, 0xf97316];
  const PANTS = [0x1e293b, 0x334155, 0x1e3a8a, 0x44403c];

  function createPassengerMesh(shirtHex) {
    const g = new THREE.Group();
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.65 });
    const pantMat = new THREE.MeshStandardMaterial({ color: PANTS[Math.floor(Math.random() * PANTS.length)], roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b88a, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });

    // Legs
    const legGeo = new THREE.BoxGeometry(0.16, 0.44, 0.16);
    const legL = new THREE.Mesh(legGeo, pantMat);
    legL.position.set(-0.11, 0.22, 0);
    g.add(legL);
    const legR = new THREE.Mesh(legGeo, pantMat);
    legR.position.set(0.11, 0.22, 0);
    g.add(legR);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.26), shirtMat);
    torso.position.y = 0.68;
    torso.castShadow = true;
    g.add(torso);

    // Head + Hair
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), skinMat);
    head.position.y = 1.12;
    head.castShadow = true;
    g.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
    hair.position.y = 1.15;
    g.add(hair);

    // Optional small travel suitcase / backpack
    if (Math.random() < 0.55) {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.34, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 })
      );
      bag.position.set(0.28, 0.32, 0);
      g.add(bag);
    }

    g.userData = { legL, legR };
    return g;
  }

  function init3D(scene) {
    rootGroup = new THREE.Group();
    scene.add(rootGroup);
  }

  function spawnAt(x, y) {
    if (people.length > 48 || !rootGroup) return;
    const shirt = SHIRTS[Math.floor(Math.random() * SHIRTS.length)];
    const mesh = createPassengerMesh(shirt);
    rootGroup.add(mesh);

    people.push({
      x, y, mesh,
      state: "toEntrance",
      tx: 815 + (Math.random() * 40 - 20),
      ty: 575,
      speed: 62 + Math.random() * 22,
      walkPhase: Math.random() * 6,
      workTimer: 0,
      workMax: 1.5,
      hasReview: false,
      reviewAge: 0,
      waitTimer: 0
    });
  }

  function pickNextActivity(p, state) {
    const options = [];
    if (state.rooms.waiting.unlocked) options.push("waiting");
    if (state.rooms.supermarket.unlocked) options.push("supermarket");
    if (state.rooms.dining.unlocked) options.push("dining");
    if (state.rooms.cafe.unlocked) options.push("cafe");
    if (state.rooms.restroom.unlocked) options.push("restroom");
    if (state.rooms.lounge.unlocked) options.push("lounge");

    if (options.length === 0) { p.state = "waiting"; p.waitTimer = 6; return; }
    const choice = options[Math.floor(Math.random() * options.length)];
    const rect = window.RailTycoon.Sites.getRect(choice);
    p.targetRoom = choice;
    p.tx = rect.x + 28 + Math.random() * (rect.w - 56);
    p.ty = rect.y + 48 + Math.random() * (rect.h - 68);
    p.state = "toActivity";
  }

  function clickReviewScreen(sx, sy, projectFn) {
    const state = window.RailTycoon.State;
    const S = window.RailTycoon.Sites;
    for (const p of people) {
      if (!p.hasReview) continue;
      const w3 = S.to3D(p.x, p.y, 1.9);
      const pt = projectFn(w3.x, w3.y, w3.z);
      if (!pt) continue;
      if (Math.hypot(sx - pt.x, sy - pt.y) < 26) {
        p.hasReview = false;
        state.reviewsCollected++;
        state.rating += 1;
        const tip = 45 + state.rating * 4;
        window.RailTycoon.Main.addMoney(tip, p.x, p.y - 16, false);
        window.RailTycoon.Audio.play("gift");
        window.RailTycoon.Notice.toast(`⭐ Passenger Review Collected! +1 Rating & +₹${tip}`, "cash");
        window.RailTycoon.Storage.save(state);
        return true;
      }
    }
    return false;
  }

  function update(dt, state) {
    const S = window.RailTycoon.Sites;
    const boardingTrain = window.RailTycoon.Trains.getBoardingTrain();

    for (let i = people.length - 1; i >= 0; i--) {
      const p = people[i];
      let walking = false;

      if (p.hasReview) {
        p.reviewAge += dt;
        if (p.reviewAge > 18) p.hasReview = false;
      }

      if (p.state === "waiting" && boardingTrain && Math.random() < dt * 0.9) {
        const plat = window.RailTycoon.Platforms.PLATFORMS[boardingTrain.platformIndex];
        p.state = "toTrain";
        p.targetTrain = boardingTrain;
        const tWorld = S.from3D(boardingTrain.x3D - 10 + (Math.random() * 14 - 7), 0);
        p.tx = Math.max(150, Math.min(1250, tWorld.x));
        p.ty = plat.deckY + 18;
      }

      if (p.state === "usingTicket" || p.state === "usingSecurity" || p.state === "usingActivity") {
        p.workTimer -= dt;
        if (p.workTimer <= 0) {
          if (p.state === "usingTicket") {
            const fee = 25 + state.rooms.ticketing.level * 18;
            window.RailTycoon.Main.addMoney(fee, p.x, p.y - 12, true);
            window.RailTycoon.Audio.play("beep");
            if (state.rooms.security.unlocked) {
              const sec = S.getRect("security");
              const slotIdx = Math.floor(Math.random() * Math.min(5, Math.max(1, state.rooms.security.slots)));
              p.tx = sec.x + 46 + slotIdx * 58;
              p.ty = sec.y + 72;
              p.state = "toSecurity";
            } else {
              p.state = "waiting";
              p.waitTimer = 6;
            }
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
            if (Math.random() < 0.25) {
              p.hasReview = true;
              p.reviewAge = 0;
            }
            p.state = "waiting";
            p.waitTimer = 14 + Math.random() * 14;
          }
        }
      } else if (p.state === "waiting") {
        p.waitTimer -= dt;
        if (p.waitTimer <= 0) {
          p.state = "leaving";
          p.tx = 815;
          p.ty = 770;
        }
      } else {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          walking = true;
          p.x += (dx / dist) * p.speed * dt;
          p.y += (dy / dist) * p.speed * dt;
          p.mesh.rotation.y = Math.atan2(dx, dy);
        } else {
          if (p.state === "toEntrance") {
            const tick = S.getRect("ticketing");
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
              rootGroup.remove(p.mesh);
              people.splice(i, 1);
              continue;
            } else {
              p.state = "waiting";
              p.waitTimer = 8;
            }
          } else if (p.state === "leaving") {
            rootGroup.remove(p.mesh);
            people.splice(i, 1);
            continue;
          }
        }
      }

      // Sync 3D position (elevated slightly when standing on railway platform decks!)
      const onPlatform = p.y < 155;
      const baseH = onPlatform ? 0.72 : 0.24;
      const pos = S.to3D(p.x, p.y, baseH);
      p.mesh.position.set(pos.x, pos.y, pos.z);

      // Walk leg swing animation
      if (walking) {
        p.walkPhase += dt * 11;
        const sw = Math.sin(p.walkPhase) * 0.5;
        p.mesh.userData.legL.rotation.x = sw;
        p.mesh.userData.legR.rotation.x = -sw;
        p.mesh.position.y += Math.abs(Math.sin(p.walkPhase)) * 0.08;
      } else {
        p.mesh.userData.legL.rotation.x = 0;
        p.mesh.userData.legR.rotation.x = 0;
      }
    }
  }

  function drawOverlay(ctx, projectFn, timeSec) {
    const S = window.RailTycoon.Sites;
    people.forEach(p => {
      if (p.state === "usingTicket" || p.state === "usingSecurity" || p.state === "usingActivity") {
        const w3 = S.to3D(p.x, p.y, 1.85);
        const pt = projectFn(w3.x, w3.y, w3.z);
        if (!pt) return;
        const frac = 1 - Math.max(0, p.workTimer / p.workMax);
        ctx.fillStyle = "#0f172a";
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.arc(pt.x, pt.y, 7.2, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.closePath();
        ctx.fill();
      }
      if (p.hasReview) {
        const bob = Math.sin(timeSec * 6) * 0.16;
        const w3 = S.to3D(p.x, p.y, 2.0 + bob);
        const pt = projectFn(w3.x, w3.y, w3.z);
        if (!pt) return;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.fillStyle = "#facc15";
        ctx.font = "bold 15px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("★", pt.x, pt.y + 5);
        ctx.textAlign = "left";
      }
    });
  }

  return { people, init3D, spawnAt, clickReviewScreen, update, drawOverlay };
})();
