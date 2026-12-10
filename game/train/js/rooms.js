window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Rooms = (function() {
  let rootGroup = null;
  const roomMeshes = {};
  const roomSignatures = {};
  let powerCores = [];
  let diningPlates = [];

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
    return 40 + p.level * 12 + p.slots * 6;
  }

  function getRoomSubsidy(room) {
    if (!room.unlocked) return 0;
    return Math.round(30 + room.level * 24 + room.slots * 14);
  }

  function getUpgradeCost(room) {
    return Math.round(room.baseCost * Math.pow(1.48, Math.max(0, room.level)));
  }

  function getSlotCost(room) {
    return Math.round(room.baseCost * 0.6 * Math.pow(1.38, room.slots));
  }

  function isRoomPrereqMet(state, room) {
    if (!room.reqRoom) return true;
    const req = state.rooms[room.reqRoom];
    return Boolean(req && req.unlocked && req.level >= (room.reqLevel || 1));
  }

  function init3D(scene, state) {
    rootGroup = new THREE.Group();
    scene.add(rootGroup);
    rebuildChangedRooms(state);
  }

  function buildRoomProps3D(id, room, rect) {
    const S = window.RailTycoon.Sites;
    const g = new THREE.Group();
    const sz = S.size3D(rect.w, rect.h);
    const c = S.to3D(rect.x + rect.w / 2, rect.y + rect.h / 2, 0.22);

    // Clean Video-Matched Room Floors (Warm Oak Wood for Waiting/Dining, Clean Pastel Tiles for others!)
    const floorColors = {
      waiting: 0xe6cda5, dining: 0xe8cfa6, supermarket: 0xdcfce7,
      cafe: 0xffedd5, lounge: 0xede9fe, power: 0xfef9c3,
      restroom: 0xccfbf1, ticketing: 0xe2e8f0, security: 0xe0e7ff, entrance: 0xdbeafe
    };
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(sz.w - 0.3, 0.05, sz.d - 0.3),
      new THREE.MeshStandardMaterial({ color: floorColors[id] || 0xf1f5f9, roughness: 0.78 })
    );
    rug.position.set(c.x, 0.22, c.z);
    rug.receiveShadow = true;
    g.add(rug);

    // Low sleek interior partition wall
    const divMat = new THREE.MeshStandardMaterial({ color: 0xe2ddd4, roughness: 0.7 });
    const divTop = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.6 });
    const divN = new THREE.Mesh(new THREE.BoxGeometry(sz.w - 0.2, 0.75, 0.22), divMat);
    divN.position.set(c.x, 0.58, c.z - sz.d / 2 + 0.14);
    divN.castShadow = true;
    g.add(divN);
    const capN = new THREE.Mesh(new THREE.BoxGeometry(sz.w - 0.2, 0.08, 0.25), divTop);
    capN.position.set(c.x, 0.98, c.z - sz.d / 2 + 0.14);
    g.add(capN);

    if (id === "entrance") {
      // Main Gate Welcome Archway + Station Attendant in Yellow Safety Vest (Matches Video 13457 00:26!)
      const att = S.buildStaff3D(0xfacc15, 0x1e3a8a);
      const ap = S.to3D(rect.x + 56, rect.y + 44, 0.24);
      att.position.set(ap.x, ap.y, ap.z);
      g.add(att);

      // Floor directional entry arrows
      const arrowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      [-2.2, 2.2].forEach(ox => {
        const a = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 1.4), arrowMat);
        a.position.set(c.x + ox, 0.26, c.z);
        g.add(a);
      });
    } else if (id === "ticketing") {
      // REAL 3D TICKET COUNTERS + TICKET TAKER STAFF (TTE) + BLUE QUEUE BARRIERS!
      const deskMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55, roughness: 0.15 });
      const scrMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.5 });
      const postMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 });
      const beltMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });

      for (let i = 0; i < Math.min(6, room.slots); i++) {
        const p = S.to3D(rect.x + 38 + i * 48, rect.y + 52, 0.24);
        const booth = new THREE.Group();
        booth.position.set(p.x, p.y, p.z);

        // Counter Desk + Glass Window + Computer Monitor
        const desk = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 0.85), deskMat);
        desk.position.y = 0.52;
        desk.castShadow = true;
        booth.add(desk);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.08), glassMat);
        glass.position.set(0, 1.45, 0.35);
        booth.add(glass);
        const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.12), scrMat);
        monitor.position.set(0.32, 1.25, 0.1);
        booth.add(monitor);

        // Real 3D Ticket Taker (TTE) standing behind the counter!
        const taker = S.buildStaff3D(0x0f172a, 0x1d4ed8);
        taker.position.set(-0.1, 0, -0.55);
        booth.add(taker);

        // Blue & Yellow Queue Stanchion Barriers in front
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.58, 2.2), postMat);
        bar.position.set(-0.82, 0.29, 1.55);
        booth.add(bar);
        const tape = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 2.15), beltMat);
        tape.position.set(-0.82, 0.52, 1.55);
        booth.add(tape);

        g.add(booth);
      }
    } else if (id === "security") {
      // X-Ray Scanners + Metal Detector Gates + 3D RPF Security Officer!
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.4 });
      const tunnelMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.35 });
      const ledMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
      for (let i = 0; i < Math.min(5, room.slots); i++) {
        const p = S.to3D(rect.x + 44 + i * 58, rect.y + 68, 0.24);
        const scan = new THREE.Group();
        scan.position.set(p.x, p.y, p.z);

        const belt = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.65, 2.6), metalMat);
        belt.position.set(-0.55, 0.32, 0);
        belt.castShadow = true;
        scan.add(belt);
        const tunnel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.15, 1.15), tunnelMat);
        tunnel.position.set(-0.55, 0.9, 0);
        tunnel.castShadow = true;
        scan.add(tunnel);

        [-0.3, 0.3].forEach(dx => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 0.52), metalMat);
          post.position.set(0.62 + dx, 1.05, 0);
          post.castShadow = true;
          scan.add(post);
        });
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.28, 0.55), tunnelMat);
        topBar.position.set(0.62, 2.15, 0);
        scan.add(topBar);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), ledMat);
        led.position.set(0.62, 2.32, 0.25);
        scan.add(led);

        // 3D RPF Officer monitoring X-ray belt
        const officer = S.buildStaff3D(0x1e3a8a, 0x1e293b);
        officer.position.set(-1.25, 0, 0.2);
        scan.add(officer);

        g.add(scan);
      }
    } else if (id === "waiting") {
      g.add(window.RailTycoon.Sofas.buildWaitingSeating3D(rect, room));
    } else if (id === "dining") {
      const dg = window.RailTycoon.Sofas.buildDiningArea3D(rect, room);
      diningPlates = dg.userData.plates || [];
      // 3D Andhra Tiffin Chef behind conveyor!
      const chef = S.buildStaff3D(0xffffff, 0xf8fafc);
      const cp = S.to3D(rect.x + rect.w / 2, rect.y + 24, 0.24);
      chef.position.set(cp.x, cp.y, cp.z);
      dg.add(chef);
      g.add(dg);
    } else if (id === "lounge") {
      g.add(window.RailTycoon.Sofas.buildVipSofas3D(rect, room));
    } else if (id === "supermarket") {
      const counterMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.45 });
      const shelfMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
      const itemColors = [0xfef08a, 0xf87171, 0x60a5fa, 0x4ade80];
      const cp = S.to3D(rect.x + 68, rect.y + 48, 0.24);
      const cnt = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.95, 1.2), counterMat);
      cnt.position.set(cp.x, 0.72, cp.z);
      cnt.castShadow = true;
      g.add(cnt);
      // 3D Supermarket Cashier
      const cashier = S.buildStaff3D(0x16a34a, 0x15803d);
      cashier.position.set(cp.x, 0.24, cp.z - 0.9);
      g.add(cashier);

      for (let s = 0; s < Math.min(4, room.slots); s++) {
        const sp = S.to3D(rect.x + 80 + (s % 2) * 140, rect.y + 98 + Math.floor(s / 2) * 52, 0.24);
        const sh = new THREE.Group();
        sh.position.set(sp.x, sp.y, sp.z);
        const rack = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.65, 1.05), shelfMat);
        rack.position.y = 0.82;
        rack.castShadow = true;
        sh.add(rack);
        for (let b = 0; b < 4; b++) {
          const prod = new THREE.Mesh(
            new THREE.BoxGeometry(0.95, 0.5, 1.12),
            new THREE.MeshStandardMaterial({ color: itemColors[(s + b) % 4], roughness: 0.5 })
          );
          prod.position.set(-1.8 + b * 1.2, 1.15, 0);
          sh.add(prod);
        }
        g.add(sh);
      }
    } else if (id === "restroom") {
      const stallMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.45 });
      const sinkMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
      for (let k = 0; k < Math.min(5, room.slots); k++) {
        const p = S.to3D(rect.x + 30 + k * 38, rect.y + 56, 0.24);
        const stall = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.85, 1.85), stallMat);
        stall.position.set(p.x, 1.16, p.z);
        stall.castShadow = true;
        g.add(stall);
      }
      const sp = S.to3D(rect.x + rect.w / 2, rect.y + 132, 0.24);
      const sinkBar = new THREE.Mesh(new THREE.BoxGeometry(sz.w - 2.2, 0.85, 1.0), sinkMat);
      sinkBar.position.set(sp.x, 0.66, sp.z);
      sinkBar.castShadow = true;
      g.add(sinkBar);
    } else if (id === "cafe") {
      const barMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 });
      const stoolMat = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.4 });
      const bp = S.to3D(rect.x + rect.w / 2, rect.y + 54, 0.24);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(sz.w - 2.0, 1.05, 1.35), barMat);
      bar.position.set(bp.x, 0.76, bp.z);
      bar.castShadow = true;
      g.add(bar);
      const barista = S.buildStaff3D(0x9a3412, 0x7c2d12);
      barista.position.set(bp.x, 0.24, bp.z - 0.95);
      g.add(barista);
      for (let k = 0; k < Math.min(4, room.slots); k++) {
        const sp = S.to3D(rect.x + 38 + k * 44, rect.y + 102, 0.24);
        const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.78, 12), stoolMat);
        tbl.position.set(sp.x, 0.63, sp.z);
        tbl.castShadow = true;
        g.add(tbl);
      }
    } else if (id === "power") {
      powerCores = [];
      const genMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.4 });
      for (let gIdx = 0; gIdx < Math.min(4, room.slots); gIdx++) {
        const p = S.to3D(rect.x + 56 + (gIdx % 2) * 95, rect.y + 62 + Math.floor(gIdx / 2) * 58, 0.24);
        const gen = new THREE.Group();
        gen.position.set(p.x, p.y, p.z);
        const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.65, 2.0), genMat);
        body.position.y = 0.82;
        body.castShadow = true;
        gen.add(body);
        const coreMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1.0 });
        const core = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 2.08), coreMat);
        core.position.y = 0.92;
        gen.add(core);
        powerCores.push(coreMat);
        g.add(gen);
      }
    }

    return g;
  }

  function rebuildChangedRooms(state) {
    if (!rootGroup) return;
    const now = Date.now();
    const S = window.RailTycoon.Sites;

    Object.keys(state.rooms).forEach(id => {
      if (id === "parking") return;
      const room = state.rooms[id];
      const rect = S.SITE_RECTS[id];
      if (!rect) return;
      const mode = room.buildingUntil > now ? "building" : (room.unlocked ? "open" : "locked");
      const ready = isRoomPrereqMet(state, room);
      const sig = `${mode}_${room.level}_${room.slots}_${ready}`;
      if (roomSignatures[id] === sig) return;
      roomSignatures[id] = sig;

      if (roomMeshes[id]) {
        rootGroup.remove(roomMeshes[id]);
        delete roomMeshes[id];
      }

      let grp;
      if (mode === "building") grp = S.buildConstructingSite3D(rect);
      else if (mode === "locked") grp = S.buildLockedSite3D(rect, ready);
      else grp = buildRoomProps3D(id, room, rect);

      rootGroup.add(grp);
      roomMeshes[id] = grp;
    });
  }

  function update(dt, state, timeSec) {
    const now = Date.now();
    let changed = false;
    Object.values(state.rooms).forEach(r => {
      if (r.buildingUntil > 0 && now >= r.buildingUntil) {
        r.buildingUntil = 0;
        r.unlocked = true;
        if (r.level === 0) r.level = 1;
        if (r.slots === 0) r.slots = 1;
        state.rating += 5;
        changed = true;
        window.RailTycoon.Audio.play("upgrade");
        window.RailTycoon.Notice.showTaskComplete(`Built ${r.name} (Lv.${r.level})`);
        window.RailTycoon.Missions.burstConfetti();

        // Immediately spawn passengers when Main Gate is completed!
        if (r.id === "entrance" && window.RailTycoon.Peoples) {
          for (let k = 0; k < 4; k++) window.RailTycoon.Peoples.spawnAt(780 + k * 18, 680);
        }
        if (window.RailTycoon.Missions) window.RailTycoon.Missions.checkStoryProgress(state);
      }
    });
    if (changed) window.RailTycoon.Storage.save(state);

    rebuildChangedRooms(state);

    const glow = 0.55 + 0.45 * Math.sin(timeSec * 6);
    powerCores.forEach(m => { m.emissiveIntensity = glow * 1.4; });

    diningPlates.forEach(pg => {
      const d = pg.userData;
      const frac = ((timeSec * 0.22 + d.idx / 6) % 1);
      pg.position.x = d.minX + frac * d.span;
    });
  }

  function drawOverlay(ctx, state, projectFn, timeSec) {
    const now = Date.now();
    const S = window.RailTycoon.Sites;
    const focusTargetRoom = window.RailTycoon.Missions ? window.RailTycoon.Missions.getGuidedRoomId(state) : null;

    Object.keys(state.rooms).forEach(id => {
      const room = state.rooms[id];
      const rect = S.SITE_RECTS[id];
      if (!rect) return;
      const c3 = S.to3D(rect.x + rect.w / 2, rect.y + rect.h / 2, 2.2);
      const pt = projectFn(c3.x, c3.y, c3.z);
      if (!pt) return;

      if (room.buildingUntil > now) {
        const rem = Math.ceil((room.buildingUntil - now) / 1000);
        ctx.fillStyle = "#581c87";
        ctx.beginPath(); ctx.roundRect(pt.x - 42, pt.y - 14, 84, 26, 9); ctx.fill();
        ctx.strokeStyle = "#e9d5ff"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`🔨 ${rem}s`, pt.x, pt.y + 4);
      } else if (!room.unlocked) {
        const ready = isRoomPrereqMet(state, room);
        const isGuided = (id === focusTargetRoom);
        const pulse = 1 + Math.sin(timeSec * 5) * (isGuided ? 0.14 : 0.06);

        // Pulsing blue tutorial ring + bouncing finger pointer (Exact match to Video 13457 00:46!)
        if (isGuided) {
          const rRing = 24 + Math.sin(timeSec * 6) * 6;
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, rRing, 0, Math.PI * 2); ctx.stroke();
        }

        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = ready ? "#15803d" : "rgba(15, 23, 42, 0.85)";
        ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ready ? "#4ade80" : "#64748b";
        ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 19px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ready ? "+" : "🔒", 0, 6);
        ctx.restore();

        // Compact room label below "+"
        ctx.fillStyle = "rgba(15,23,42,0.88)";
        ctx.beginPath(); ctx.roundRect(pt.x - 58, pt.y + 20, 116, 18, 5); ctx.fill();
        ctx.fillStyle = ready ? "#fde047" : "#94a3b8";
        ctx.font = "bold 9.5px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${room.icon} ${room.name.split("&")[0].trim()}`, pt.x, pt.y + 32);

        if (isGuided) {
          const handBob = Math.sin(timeSec * 8) * 6;
          ctx.font = "28px sans-serif";
          ctx.fillText("👆", pt.x + 14, pt.y + 52 + handBob);
        }
      } else {
        const label = `${room.icon} Lv.${room.level}`;
        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.beginPath(); ctx.roundRect(pt.x - 31, pt.y - 10, 62, 18, 6); ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, pt.x, pt.y + 3);
      }
      ctx.textAlign = "left";
    });
  }

  return {
    getPowerUsed, getPowerMax, getRoomSubsidy, getUpgradeCost, getSlotCost, isRoomPrereqMet,
    init3D, update, drawOverlay
  };
})();
