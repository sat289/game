// buildings/hospital.js
// REAL-WORLD MULTI-SPECIALTY CITY HOSPITAL (Off-White Concrete, Clinical Teal Glass, Red Cross + Real 100% HP Heal Logic!)
window.ApexBuildings = window.ApexBuildings || {};
window.ApexBuildings.hospital = function createHospitalBuilding() {
  const U = window.ApexBuildingUtils;
  const root = new THREE.Group();
  root.name = 'Building_Hospital_RealWorld';

  const W = 24, D = 16.5, roomH = 4.6, floorY = 0.22;

  const wallMat     = U.getCachedMat('hosp_white', () => new THREE.MeshLambertMaterial({ color: 0xf0f4f8 }));
  const tealTrimMat = U.getCachedMat('hosp_teal',  () => new THREE.MeshLambertMaterial({ color: 0x0f766e }));
  const redAccMat   = U.getCachedMat('hosp_red',   () => new THREE.MeshLambertMaterial({ color: 0xdc2626 }));
  const intWallMat  = U.getCachedMat('hosp_inw',   () => new THREE.MeshLambertMaterial({ color: 0xedf7f6 }));
  const concreteMat = U.getCachedMat('dmart_conc', () => new THREE.MeshLambertMaterial({ map: U.makeAsphaltTexture() }));
  const floorMat    = U.getCachedMat('hosp_floor', () => new THREE.MeshStandardMaterial({
    map: U.makeGlossyTileFloorTexture('#f5f9fa', '#e5f0f2', 'rgba(15,118,110,0.14)', 10, true),
    roughness: 0.24, metalness: 0.06
  }));

  const lot = new THREE.Mesh(new THREE.BoxGeometry(W + 5.0, 0.22, D + 6.8), concreteMat);
  lot.position.set(0, 0.11, 1.5);
  lot.receiveShadow = true;
  root.add(lot);

  const shellData = U.buildWalkInShell({
    width: W, depth: D, roomH, wallT: 0.62, doorGapHalf: 2.85,
    extMat: wallMat, intWallMat, floorMat,
    ceilColor: 0xf8fafc, ledColor: 0xf0fdfa, frameColor: 0x0f766e, glassColor: 0x99f6e4,
    floorY, addSprinklerPipes: false, addCCTV: true
  });
  root.add(shellData.exteriorGroup, shellData.interiorGroup);

  const ext = shellData.exteriorGroup;
  const upY = floorY + roomH + 0.24;

  // Clinical Teal & Red Architectural Band + Emergency Ambulance Portico
  const band = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.55, D + 0.3), tealTrimMat);
  band.position.set(0, upY + 0.25, 0);
  const portico = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.42, 3.2), wallMat);
  portico.position.set(0, floorY + roomH + 0.08, D / 2 + 1.5);
  const redStrip = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.16, 3.3), redAccMat);
  redStrip.position.set(0, floorY + roomH + 0.28, D / 2 + 1.5);
  ext.add(band, portico, redStrip);
  [-3.7, 3.7].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, roomH, 8), tealTrimMat);
    col.position.set(px, floorY + roomH / 2, D / 2 + 2.8);
    ext.add(col);
  });

  // Real-World Multi-Wing Hospital Facade (Baked clinical glass windows, low draw calls!)
  const hospWinMat = U.getCachedMat('hosp_win', () => new THREE.MeshLambertMaterial({
    map: U.makeRealFacadeTexture('#eef2f6', '#dce5ee', '#0f3d4c', '#7dd3fc', 6, 4, true)
  }));
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(8.5, 9.2, 13.5), [hospWinMat, hospWinMat, wallMat, wallMat, hospWinMat, hospWinMat]);
  leftWing.position.set(-7.6, upY + 4.85, -1.0);
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(8.5, 9.2, 13.5), [hospWinMat, hospWinMat, wallMat, wallMat, hospWinMat, hospWinMat]);
  rightWing.position.set(7.6, upY + 4.85, -1.0);
  const centerTower = new THREE.Mesh(new THREE.BoxGeometry(7.6, 12.8, 14.2), [hospWinMat, hospWinMat, wallMat, wallMat, hospWinMat, hospWinMat]);
  centerTower.position.set(0, upY + 6.65, -1.0);
  ext.add(leftWing, rightWing, centerTower);

  // Rooftop Helipad on Right Wing
  const heliTex = U.getCachedTex('hosp_heli', () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#374151'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#eab308'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(128, 128, 92, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 128px Inter, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('H', 128, 134);
    return new THREE.CanvasTexture(c);
  });
  const helipad = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 6.6), new THREE.MeshLambertMaterial({ map: heliTex }));
  helipad.position.set(7.6, upY + 9.52, -0.8);
  ext.add(helipad);

  // Iconic Medical Red Cross & "CITY HOSPITAL" Signage
  const crossSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 3.2, 0.5),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('+', '#dc2626', '#ffffff', '#ffffff', 256, 256, 200) })
  );
  crossSign.position.set(0, upY + 11.2, 6.2);
  const mainBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 1.4),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('CITY HOSPITAL', '#0f766e', '#ffffff', '#dc2626', 512, 110, 52, '24×7 EMERGENCY • TRAUMA • PHARMACY') })
  );
  mainBanner.position.set(0, floorY + roomH + 1.05, D / 2 + 0.18);
  ext.add(crossSign, mainBanner);

  // 2 Compact Low-Poly Emergency Ambulances outside (with flashing beacons)
  const beacons = [];
  [-7.5, 7.5].forEach((ax) => {
    const ag = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.32, 3.5), wallMat); b.position.y = 0.88;
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.22, 3.52), redAccMat); s.position.y = 0.78;
    const bR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.22), new THREE.MeshBasicMaterial({ color: 0xef4444 })); bR.position.set(-0.3, 1.62, 0.8);
    const bB = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.22), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); bB.position.set(0.3, 1.62, 0.8);
    beacons.push({ bR, bB });
    ag.add(b, s, bR, bB);
    ag.position.set(ax, 0.22, D / 2 + 2.4);
    ext.add(ag);
  });

  // REAL-WORLD HOSPITAL INTERIOR (Reception, Pharmacy Window, 2 ER Beds, ECG Monitor + Heal Trigger!)
  const intr = shellData.interiorGroup;

  // Reception Desk + Nurse NPC + "EMERGENCY & OPD RECEPTION" Sign
  const desk = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.06, 1.3), wallMat);
  desk.position.set(0, floorY + 0.53, -D / 2 + 3.0);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.10, 1.45), tealTrimMat);
  deskTop.position.set(0, floorY + 1.10, -D / 2 + 3.0);
  const nurse = U.createMiniNPC(0x0d9488, 0xf8fafc);
  nurse.position.set(0, floorY, -D / 2 + 1.9);
  const recSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.05),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('+ OPD & EMERGENCY DESK', '#ffffff', '#0f766e', '#dc2626', 512, 110, 36) })
  );
  recSign.position.set(0, floorY + 3.1, -D / 2 + 0.74);
  intr.add(desk, deskTop, nurse, recSign);

  // Left Wing: 2 Realistic Hospital ER Beds + ECG Heart-Rate Monitor + Privacy Curtain
  const bedMat = U.getCachedMat('hosp_bed', () => new THREE.MeshLambertMaterial({ color: 0xe0f2fe }));
  const frameM = U.getCachedMat('hosp_metal', () => new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
  const ecgMat = U.getCachedMat('hosp_ecg', () => new THREE.MeshBasicMaterial({
    map: U.makeSignTexture('76 BPM ♥', '#020617', '#22c55e', '#16a34a', 256, 128, 42, 'SPO2 99%')
  }));
  [-2.5, 2.2].forEach((bz) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 1.2), bedMat);
    bed.position.set(-W / 2 + 2.8, floorY + 0.65, bz);
    const ecg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.14), ecgMat);
    ecg.position.set(-W / 2 + 1.7, floorY + 1.45, bz - 0.85);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), frameM);
    stand.position.set(-W / 2 + 1.7, floorY + 0.95, bz + 0.75);
    intr.add(bed, ecg, stand);
  });

  // Right Wing: Steel Waiting Bench Row + In-House Pharmacy Counter
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 5.2), tealTrimMat);
  bench.position.set(W / 2 - 2.3, floorY + 0.26, -1.2);
  const pharmSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.85),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('24H PHARMACY', '#146c43', '#ffffff', '#facc15', 320, 80, 34) })
  );
  pharmSign.position.set(W / 2 - 0.72, floorY + 3.0, 2.8);
  pharmSign.rotation.y = -Math.PI / 2;
  intr.add(bench, pharmSign);

  // REAL LOGIC: Walk onto the glowing medical ring at Reception to Heal to 100% HP!
  const healRing = U.createTriggerRing(0xef4444, 1.45);
  healRing.position.set(0, floorY, -D / 2 + 4.8);
  intr.add(healRing);

  const triggers = [
    {
      id: 'hospital_heal',
      action: 'hospital_heal',
      x: 0, z: -D / 2 + 4.8, radius: 2.5,
      label: '🏥 EMERGENCY TREATMENT — HEAL 100% HP (200 C)',
      ring: healRing
    }
  ];

  function setInteriorVisible(v) { intr.visible = Boolean(v); }
  function update(dt, now) {
    const on = Math.floor(now / 190) % 2 === 0;
    beacons.forEach((b, i) => {
      const f = i % 2 === 0 ? on : !on;
      b.bR.material.color.setHex(f ? 0xff1e1e : 0x3b0a0a);
      b.bB.material.color.setHex(!f ? 0x38bdf8 : 0x0c2440);
    });
    if (intr.visible) {
      const s = 1 + Math.sin(now * 0.005) * 0.08;
      healRing.scale.set(s, 1, s);
    }
  }

  return {
    id: 'hospital',
    title: 'CITY HOSPITAL',
    mapTag: 'H',
    mapColor: '#dc2626',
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
    interiorSpawn: { x: 0, y: floorY + 1.65, z: D / 2 - 2.0, lookAt: [0, floorY + 1.5, -4] },
    update
  };
};
