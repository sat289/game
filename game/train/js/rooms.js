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
    return 40 + p.level * 14 + p.slots * 6;
  }

  function getRoomSubsidy(room) {
    if (!room.unlocked) return 0;
    return Math.round(35 + room.level * 28 + room.slots * 15);
  }

  function getUpgradeCost(room) {
    return Math.round(room.baseCost * Math.pow(1.48, Math.max(0, room.level)));
  }

  function getSlotCost(room) {
    return Math.round(room.baseCost * 0.65 * Math.pow(1.38, room.slots));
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

    // Subtle colored room carpet/tile inset
    const floorColors = {
      dining: 0xfef3c7, supermarket: 0xd1fae5, cafe: 0xffedd5,
      lounge: 0xede9fe, power: 0xfef9c3, restroom: 0xccfbf1,
      ticketing: 0xe0f2fe, security: 0xe0e7ff, waiting: 0xf1f5f9, entrance: 0xf8fafc
    };
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(sz.w - 0.35, 0.05, sz.d - 0.35),
      new THREE.MeshStandardMaterial({ color: floorColors[id] || 0xf1f5f9, roughness: 0.78 })
    );
    rug.position.set(c.x, 0.22, c.z);
    rug.receiveShadow = true;
    g.add(rug);

    // Low room divider curb
    const divMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
    const divN = new THREE.Mesh(new THREE.BoxGeometry(sz.w - 0.25, 0.45, 0.14), divMat);
    divN.position.set(c.x, 0.42, c.z - sz.d / 2 + 0.12);
    g.add(divN);

    if (id === "ticketing") {
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 });
      const scrMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.5 });
      const postMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 });
      for (let i = 0; i < Math.min(6, room.slots); i++) {
        const p = S.to3D(rect.x + 38 + i * 48, rect.y + 52, 0.24);
        const kiosk = new THREE.Group();
        kiosk.position.set(p.x, p.y, p.z);
        const kBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.85, 0.9), bodyMat);
        kBody.position.y = 0.92;
        kBody.castShadow = true;
        kiosk.add(kBody);
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.6, 0.08), scrMat);
        scr.position.set(0, 1.25, 0.46);
        kiosk.add(scr);
        // Queue barrier rail
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 2.2), postMat);
        bar.position.set(-0.72, 0.32, 1.45);
        kiosk.add(bar);
        g.add(kiosk);
      }
    } else if (id === "security") {
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.4 });
      const tunnelMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.35 });
      const ledMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
      for (let i = 0; i < Math.min(5, room.slots); i++) {
        const p = S.to3D(rect.x + 44 + i * 58, rect.y + 68, 0.24);
        const scan = new THREE.Group();
        scan.position.set(p.x, p.y, p.z);
        // X-Ray Conveyor Belt
        const belt = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 2.7), metalMat);
        belt.position.set(-0.55, 0.32, 0);
        belt.castShadow = true;
        scan.add(belt);
        const tunnel = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.15, 1.15), tunnelMat);
        tunnel.position.set(-0.55, 0.9, 0);
        tunnel.castShadow = true;
        scan.add(tunnel);
        // Walk-through Metal Detector Archway
        [-0.3, 0.3].forEach(dx => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 0.55), metalMat);
          post.position.set(0.65 + dx, 1.05, 0);
          post.castShadow = true;
          scan.add(post);
        });
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.58), tunnelMat);
        topBar.position.set(0.65, 2.15, 0);
        scan.add(topBar);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), ledMat);
        led.position.set(0.65, 2.32, 0.25);
        scan.add(led);
        g.add(scan);
      }
    } else if (id === "waiting") {
      g.add(window.RailTycoon.Sofas.buildWaitingSeating3D(rect, room));
    } else if (id === "dining") {
      const dg = window.RailTycoon.Sofas.buildDiningArea3D(rect, room);
      diningPlates = dg.userData.plates || [];
      g.add(dg);
    } else if (id === "lounge") {
      g.add(window.RailTycoon.Sofas.buildVipSofas3D(rect, room));
    } else if (id === "supermarket") {
      const counterMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.45 });
      const shelfMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
      const itemColors = [0xfef08a, 0xf87171, 0x60a5fa, 0x4ade80];
      const cp = S.to3D(rect.x + 65, rect.y + 48, 0.24);
      const cnt = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.95, 1.2), counterMat);
      cnt.position.set(cp.x, 0.72, cp.z);
      cnt.castShadow = true;
      g.add(cnt);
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
      const sig = `${mode}_${room.level}_${room.slots}`;
      if (roomSignatures[id] === sig) return;
      roomSignatures[id] = sig;

      if (roomMeshes[id]) {
        rootGroup.remove(roomMeshes[id]);
        delete roomMeshes[id];
      }

      let grp;
      if (mode === "building") grp = S.buildConstructingSite3D(rect);
      else if (mode === "locked") grp = S.buildLockedSite3D(rect);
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
        if (r.slots === 0) r.slots = 2;
        state.rating += 8;
        changed = true;
        window.RailTycoon.Audio.play("upgrade");
        window.RailTycoon.Notice.toast(`🎉 ${r.name} Construction Complete! (+8 Rating)`, "cash");
        window.RailTycoon.Missions.burstConfetti();
      }
    });
    if (changed) window.RailTycoon.Storage.save(state);

    rebuildChangedRooms(state);

    // Animate Power Substation pulsing cores
    const glow = 0.55 + 0.45 * Math.sin(timeSec * 6);
    powerCores.forEach(m => { m.emissiveIntensity = glow * 1.4; });

    // Animate 3D Dining Conveyor Food Plates!
    diningPlates.forEach(pg => {
      const d = pg.userData;
      const frac = ((timeSec * 0.22 + d.idx / 6) % 1);
      pg.position.x = d.minX + frac * d.span;
    });
  }

  // Draw crisp 2D projected badges (Room Level, Locked "+", Building Timer) on overlayCanvas
  function drawOverlay(ctx, state, projectFn, timeSec) {
    const now = Date.now();
    const S = window.RailTycoon.Sites;

    Object.keys(state.rooms).forEach(id => {
      const room = state.rooms[id];
      const rect = S.SITE_RECTS[id];
      if (!rect) return;
      const c3 = S.to3D(rect.x + rect.w / 2, rect.y + rect.h / 2, 2.3);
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
        const pulse = 1 + Math.sin(timeSec * 4) * 0.08;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 20px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("+", 0, 7);
        ctx.restore();

        ctx.fillStyle = "rgba(15,23,42,0.85)";
        ctx.beginPath(); ctx.roundRect(pt.x - 54, pt.y + 22, 108, 18, 5); ctx.fill();
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${room.icon} ${room.name.split(" ")[0]}`, pt.x, pt.y + 34);
      } else {
        // Subtle compact level badge above unlocked room
        const label = `${room.icon} Lv.${room.level}`;
        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.beginPath(); ctx.roundRect(pt.x - 32, pt.y - 10, 64, 19, 6); ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, pt.x, pt.y + 3);
      }
      ctx.textAlign = "left";
    });
  }

  return { getPowerUsed, getPowerMax, getRoomSubsidy, getUpgradeCost, getSlotCost, init3D, update, drawOverlay };
})();
