// buildings/cyber_apartments.js
// REAL-WORLD MODERN URBAN APARTMENTS (Beige/Charcoal Concrete, Glass Balconies, Rooftop Garden + Real Safe House Save & Rest Logic!)
window.ApexBuildings = window.ApexBuildings || {};
window.ApexBuildings.cyber_apartments = function createModernApartmentsBuilding() {
  const U = window.ApexBuildingUtils;
  const root = new THREE.Group();
  root.name = 'Building_ModernApartments_RealWorld';

  const W = 24, D = 16.5, roomH = 4.6, floorY = 0.22;

  const beigeMat    = U.getCachedMat('apt_beige', () => new THREE.MeshLambertMaterial({ color: 0xe6dfd3 }));
  const charcoalMat = U.getCachedMat('apt_charc', () => new THREE.MeshLambertMaterial({ color: 0x2d333b }));
  const woodMat     = U.getCachedMat('apt_wood',  () => new THREE.MeshLambertMaterial({ color: 0x8d5b32 }));
  const intWall     = U.getCachedMat('apt_inw',   () => new THREE.MeshLambertMaterial({ color: 0xf4f0e8 }));
  const floorMat    = U.getCachedMat('apt_floor', () => new THREE.MeshStandardMaterial({
    map: U.makeGlossyTileFloorTexture('#ebe3d5', '#dfd5c3', 'rgba(120,113,108,0.16)', 8, true),
    roughness: 0.28, metalness: 0.04
  }));

  const lot = new THREE.Mesh(new THREE.BoxGeometry(W + 4.8, 0.22, D + 6.4), U.getCachedMat('dmart_conc', () => new THREE.MeshLambertMaterial({ map: U.makeAsphaltTexture() })));
  lot.position.set(0, 0.11, 1.5);
  root.add(lot);
  [[-W / 2 - 1.2, D / 2 + 1.8], [W / 2 + 1.2, D / 2 + 1.8]].forEach(([tx, tz]) => {
    const tr = U.createTree(0.95); tr.position.set(tx, 0.22, tz); root.add(tr);
  });

  const shellData = U.buildWalkInShell({
    width: W, depth: D, roomH, wallT: 0.62, doorGapHalf: 2.8,
    extMat: charcoalMat, intWallMat: intWall, floorMat,
    ceilColor: 0xfaf8f5, ledColor: 0xfff7ed, frameColor: 0x2d333b, glassColor: 0xbae6fd,
    floorY, addCCTV: true
  });
  root.add(shellData.exteriorGroup, shellData.interiorGroup);

  const ext = shellData.exteriorGroup;
  const upY = floorY + roomH + 0.24;

  // Contemporary Real-World High-Rise Wings with Concrete Slab Balconies & Tinted Glass Railings
  const aptWinMat = U.getCachedMat('apt_win', () => new THREE.MeshLambertMaterial({
    map: U.makeRealFacadeTexture('#e6dfd3', '#cfc5b4', '#1e293b', '#93c5fd', 5, 6, true)
  }));
  const glassRail = U.getCachedMat('apt_rail', () => new THREE.MeshStandardMaterial({
    color: 0x7dd3fc, metalness: 0.6, roughness: 0.14, transparent: true, opacity: 0.55
  }));
  const turfMat = U.getCachedMat('apt_turf', () => new THREE.MeshLambertMaterial({ color: 0x2e7d32 }));

  [{ x: -6.8, h: 15.0 }, { x: 6.8, h: 12.2 }].forEach((wg) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(8.6, wg.h, 13.4), [aptWinMat, aptWinMat, charcoalMat, charcoalMat, aptWinMat, aptWinMat]);
    tower.position.set(wg.x, upY + wg.h / 2, -0.6);
    ext.add(tower);
    // Real-World Concrete Balconies (3 clean tiers, low mesh count!)
    for (let fl = 0; fl < 3; fl++) {
      const fy = upY + 1.4 + fl * 3.4;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.22, 1.4), beigeMat);
      slab.position.set(wg.x, fy, 6.6);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.92, 0.10), glassRail);
      rail.position.set(wg.x, fy + 0.55, 7.22);
      ext.add(slab, rail);
    }
    // Rooftop Sky-Garden Turf
    const garden = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.2, 11.8), turfMat);
    garden.position.set(wg.x, upY + wg.h + 0.12, -0.6);
    ext.add(garden);
  });

  // Entrance Name Plaque
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 1.15, 0.28),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('SKYLINE RESIDENCY', '#2d333b', '#f8fafc', '#d97706', 512, 110, 44, 'SAFE HOUSE APARTMENTS') })
  );
  sign.position.set(0, floorY + roomH + 0.55, D / 2 + 0.25);
  ext.add(sign);

  // REAL-WORLD WALKABLE INTERIOR (Concierge Lobby + Furnished Safe House Suite with Bed, Sofa & TV!)
  const intr = shellData.interiorGroup;

  // Lobby Concierge Desk + Elevators (Left Side)
  const desk = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.02, 1.05), woodMat);
  desk.position.set(-6.2, floorY + 0.51, 1.5);
  const guard = U.createMiniNPC(0x334155, 0x0f172a);
  guard.position.set(-6.2, floorY, 0.5);
  const elev = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.0, 0.14), U.getCachedMat('elev_steel', () => new THREE.MeshLambertMaterial({ color: 0x94a3b8 })));
  elev.position.set(-6.4, floorY + 1.5, -D / 2 + 0.78);
  intr.add(desk, guard, elev);

  // Furnished Living Room & Cozy Safe House Bedroom (Right Side)
  const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.72, 1.15), U.getCachedMat('apt_sofa', () => new THREE.MeshLambertMaterial({ color: 0x475569 })));
  sofa.position.set(3.8, floorY + 0.36, 1.8);
  const tv = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.35, 0.1),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('SMART TV', '#0f172a', '#e2e8f0', '#38bdf8', 256, 144, 34, 'ST GAMES') })
  );
  tv.position.set(3.8, floorY + 1.55, -1.6);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 2.7), beigeMat);
  bed.position.set(W / 2 - 2.7, floorY + 0.28, -3.2);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.16, 1.9), U.getCachedMat('apt_blk', () => new THREE.MeshLambertMaterial({ color: 0x0f766e })));
  blanket.position.set(W / 2 - 2.7, floorY + 0.58, -2.8);
  intr.add(sofa, tv, bed, blanket);

  // REAL LOGIC: Rest & Save Progress + Skip Time (Day/Sunset/Night) at Safe House Bed!
  const saveRing = U.createTriggerRing(0x0ea5e9, 1.4);
  saveRing.position.set(W / 2 - 5.2, floorY, -3.2);
  intr.add(saveRing);

  const triggers = [
    {
      id: 'apartment_safehouse_rest',
      action: 'safehouse_rest',
      x: W / 2 - 5.2, z: -3.2, radius: 2.5,
      label: '🛏️ SAFE HOUSE REST — SAVE GAME, 100% HP & CHANGE TIME',
      ring: saveRing
    }
  ];

  function setInteriorVisible(v) { intr.visible = Boolean(v); }
  function update(dt, now) {
    if (!intr.visible) return;
    const s = 1 + Math.sin(now * 0.005) * 0.08;
    saveRing.scale.set(s, 1, s);
  }

  return {
    id: 'cyber_apartments',
    title: 'SKYLINE APARTMENTS',
    mapTag: 'A',
    mapColor: '#0284c7',
    width: W, depth: D,
    group: root,
    exteriorGroup: ext,
    interiorGroup: intr,
    doorL: shellData.doorL,
    doorR: shellData.doorR,
    doorZ: shellData.doorZ,
    doorGapHalf: shellData.doorGapHalf,
    colliders: shellData.colliders,
    triggers,
    setInteriorVisible,
    interiorSpawn: { x: 0, y: floorY + 1.65, z: D / 2 - 1.8, lookAt: [3.2, floorY + 1.4, -1.8] },
    update
  };
};
