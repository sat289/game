window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Parking = (function() {
  const ROAD_Y = 790;
  const PARKING_ZONE = { x: 110, y: 615, w: 390, h: 140 };
  const BUS_STOP = { x: 560, y: 748, w: 190, h: 38 };

  let rootGroup = null;
  let baysGroup = null;
  let busShelterGroup = null;
  let lastEntranceBuilt = false;
  let lampGlows = [];
  let lastSlotsBuilt = -1;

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

  function init3D(scene, state) {
    const S = window.RailTycoon.Sites;
    rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Wide lush grass ground plane
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 180),
      new THREE.MeshStandardMaterial({ color: 0x6bbf59, roughness: 0.95 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -0.05, 8);
    grass.receiveShadow = true;
    rootGroup.add(grass);

    // 4-Lane Asphalt Highway
    const roadC = S.to3D(700, ROAD_Y + 64, 0.02);
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(165, 0.1, 7.2),
      new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.88 })
    );
    road.position.set(roadC.x, 0.02, roadC.z);
    road.receiveShadow = true;
    rootGroup.add(road);

    // Road curb sidewalks
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.85 });
    const curbN = new THREE.Mesh(new THREE.BoxGeometry(165, 0.24, 0.55), curbMat);
    curbN.position.set(roadC.x, 0.12, roadC.z - 3.85);
    curbN.receiveShadow = true;
    rootGroup.add(curbN);
    const curbS = new THREE.Mesh(new THREE.BoxGeometry(165, 0.24, 0.55), curbMat);
    curbS.position.set(roadC.x, 0.12, roadC.z + 3.85);
    curbS.receiveShadow = true;
    rootGroup.add(curbS);

    // Yellow median double line
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const med = new THREE.Mesh(new THREE.BoxGeometry(165, 0.03, 0.22), yellowMat);
    med.position.set(roadC.x, 0.08, roadC.z);
    rootGroup.add(med);

    // White dashed lane dividers
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
    for (let lx = -76; lx <= 76; lx += 4.2) {
      const d1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.03, 0.12), whiteMat);
      d1.position.set(lx, 0.08, roadC.z - 1.8);
      rootGroup.add(d1);
      const d2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.03, 0.12), whiteMat);
      d2.position.set(lx, 0.08, roadC.z + 1.8);
      rootGroup.add(d2);
    }

    // Pedestrian Zebra Crosswalk near Entrance (x=815)
    const crossC = S.to3D(815, ROAD_Y + 64, 0.09);
    for (let i = -2; i <= 2; i++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.03, 0.65), whiteMat);
      stripe.position.set(crossC.x, 0.09, crossC.z + i * 1.25);
      rootGroup.add(stripe);
    }

    // Concrete Parking Lot Pad
    const pSize = S.size3D(PARKING_ZONE.w, PARKING_ZONE.h);
    const pC = S.to3D(PARKING_ZONE.x + PARKING_ZONE.w / 2, PARKING_ZONE.y + PARKING_ZONE.h / 2, 0.05);
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(pSize.w, 0.14, pSize.d),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.9 })
    );
    pad.position.set(pC.x, 0.05, pC.z);
    pad.receiveShadow = true;
    rootGroup.add(pad);

    // 3D Blue "P" Parking Sign Post
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.4 });
    const pSignPos = S.to3D(PARKING_ZONE.x + 18, PARKING_ZONE.y + 16, 0);
    const pPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 8), poleMat);
    pPole.position.set(pSignPos.x, 1.4, pSignPos.z);
    pPole.castShadow = true;
    rootGroup.add(pPole);

    const pTex = S.makeSignTexture("#1d4ed8", "#ffffff", "#ffffff", "P", "PARKING", 192, 192);
    const pBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.1, 0.12),
      new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.4 })
    );
    pBoard.position.set(pSignPos.x, 2.8, pSignPos.z);
    pBoard.castShadow = true;
    rootGroup.add(pBoard);

    // 3D APSRTC / TSRTC Bus Stop Shelter (Matches Video 13457 wooden/glass canopy!)
    const busPos = S.to3D(BUS_STOP.x + BUS_STOP.w / 2, BUS_STOP.y - 10, 0);
    const busPad = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.22, 3.0),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 })
    );
    busPad.position.set(busPos.x, 0.11, busPos.z);
    busPad.receiveShadow = true;
    rootGroup.add(busPad);

    busShelterGroup = new THREE.Group();
    rootGroup.add(busShelterGroup);
    // Two Bus Canopy Shelters (Warm timber roof like Video 13457!)
    [-2.8, 2.8].forEach(ox => {
      const sh = new THREE.Group();
      sh.position.set(busPos.x + ox, 0.22, busPos.z - 0.35);
      // Support posts
      [-1.7, 1.7].forEach(px => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), poleMat);
        post.position.set(px, 1.1, -0.6);
        post.castShadow = true;
        sh.add(post);
      });
      // Back glass panel
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 1.7, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.45, roughness: 0.15 })
      );
      glass.position.set(0, 1.0, -0.6);
      sh.add(glass);
      // Warm slanted wood roof
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(4.0, 0.18, 2.0),
        new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.65 })
      );
      roof.position.set(0, 2.25, 0.05);
      roof.rotation.x = 0.15;
      roof.castShadow = true;
      sh.add(roof);
      // Waiting bench under shelter
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.38, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.5 })
      );
      bench.position.set(0, 0.35, -0.1);
      bench.castShadow = true;
      sh.add(bench);
      busShelterGroup.add(sh);
    });

    // 3D Street Lamps along the Highway (glow at night!)
    lampGlows = [];
    const lampXs = [150, 380, 540, 770, 960, 1180];
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
    lampXs.forEach(lx => {
      const lp = S.to3D(lx, ROAD_Y - 12, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 4.0, 8), lampMat);
      pole.position.set(lp.x, 2.0, lp.z);
      pole.castShadow = true;
      rootGroup.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.1), lampMat);
      arm.position.set(lp.x, 3.95, lp.z + 0.5);
      rootGroup.add(arm);

      const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 0.2 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bulbMat);
      bulb.position.set(lp.x, 3.85, lp.z + 1.0);
      rootGroup.add(bulb);

      const poolMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0, depthWrite: false });
      const pool = new THREE.Mesh(new THREE.CircleGeometry(3.1, 18), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(lp.x, 0.14, lp.z + 1.4);
      rootGroup.add(pool);
      lampGlows.push({ bulbMat, poolMat });
    });

    baysGroup = new THREE.Group();
    rootGroup.add(baysGroup);
    rebuildBays(state);
  }

  function rebuildBays(state) {
    if (!baysGroup) return;
    const slots = state.rooms.parking.unlocked ? state.rooms.parking.slots : 0;
    if (busShelterGroup) busShelterGroup.visible = state.rooms.entrance.unlocked;
    if (slots === lastSlotsBuilt && state.rooms.entrance.unlocked === lastEntranceBuilt) return;
    lastSlotsBuilt = slots;
    lastEntranceBuilt = state.rooms.entrance.unlocked;
    while (baysGroup.children.length) baysGroup.remove(baysGroup.children[0]);

    const S = window.RailTycoon.Sites;
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    if (slots <= 0) return;
    const bays = getParkingBays(slots);
    bays.forEach(b => {
      const c = S.to3D(b.x + b.w / 2, b.y + b.h / 2, 0.14);
      const sz = S.size3D(b.w, b.h);
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, sz.d), lineMat);
      left.position.set(c.x - sz.w / 2, 0.14, c.z);
      baysGroup.add(left);
      const right = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, sz.d), lineMat);
      right.position.set(c.x + sz.w / 2, 0.14, c.z);
      baysGroup.add(right);
      const back = new THREE.Mesh(new THREE.BoxGeometry(sz.w, 0.02, 0.1), lineMat);
      back.position.set(c.x, 0.14, c.z - sz.d / 2);
      baysGroup.add(back);
    });
  }

  function update3D(state, nightAlpha) {
    rebuildBays(state);
    lampGlows.forEach(l => {
      l.bulbMat.emissiveIntensity = 0.2 + nightAlpha * 2.2;
      l.poolMat.opacity = nightAlpha * 0.28;
    });
  }

  return { ROAD_Y, PARKING_ZONE, BUS_STOP, getParkingBays, init3D, update3D };
})();
