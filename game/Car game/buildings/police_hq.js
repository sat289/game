// buildings/police_hq.js
// REAL-WORLD CITY POLICE HQ (Warm Cream Concrete, Navy Blue & Red Police Bands, Security Barrier + Real Bail/Wanted Clear Logic!)
window.ApexBuildings = window.ApexBuildings || {};
window.ApexBuildings.police_hq = function createPoliceHQBuilding() {
  const U = window.ApexBuildingUtils;
  const root = new THREE.Group();
  root.name = 'Building_PoliceHQ_RealWorld';

  const W = 24, D = 16.5, roomH = 4.6, floorY = 0.22;

  const creamConc = U.getCachedMat('pol_cream', () => new THREE.MeshLambertMaterial({ color: 0xe8e4d8 }));
  const navyMat   = U.getCachedMat('pol_navy',  () => new THREE.MeshLambertMaterial({ color: 0x1e3a8a }));
  const redBand   = U.getCachedMat('pol_red',   () => new THREE.MeshLambertMaterial({ color: 0xb91c1c }));
  const darkSlate = U.getCachedMat('pol_slate', () => new THREE.MeshLambertMaterial({ color: 0x334155 }));
  const intWall   = U.getCachedMat('pol_inw',   () => new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
  const floorMat  = U.getCachedMat('pol_floor', () => new THREE.MeshStandardMaterial({
    map: U.makeGlossyTileFloorTexture('#e5e7eb', '#d1d5db', 'rgba(30,58,138,0.16)', 10, true),
    roughness: 0.3, metalness: 0.05
  }));

  const yard = new THREE.Mesh(new THREE.BoxGeometry(W + 5.5, 0.22, D + 8.5), U.getCachedMat('dmart_conc', () => new THREE.MeshLambertMaterial({ map: U.makeAsphaltTexture() })));
  yard.position.set(0, 0.11, 2.0);
  yard.receiveShadow = true;
  root.add(yard);

  const shellData = U.buildWalkInShell({
    width: W, depth: D, roomH, wallT: 0.65, doorGapHalf: 2.8,
    extMat: creamConc, intWallMat: intWall, floorMat,
    ceilColor: 0xe2e8f0, ledColor: 0xf0f9ff, frameColor: 0x1e3a8a, glassColor: 0x93c5fd,
    floorY, addCCTV: true
  });
  root.add(shellData.exteriorGroup, shellData.interiorGroup);

  const ext = shellData.exteriorGroup;
  const upY = floorY + roomH + 0.24;

  // Authentic Navy & Red Police Trim Bands + 2nd-Story HQ Block
  const polWinMat = U.getCachedMat('pol_win', () => new THREE.MeshLambertMaterial({
    map: U.makeRealFacadeTexture('#e8e4d8', '#d6d0c0', '#1e3a5f', '#93c5fd', 6, 2, true)
  }));
  const hq2nd = new THREE.Mesh(new THREE.BoxGeometry(15.2, 4.4, 14.2), [polWinMat, polWinMat, darkSlate, darkSlate, polWinMat, polWinMat]);
  hq2nd.position.set(-4.2, upY + 2.2, -0.8);
  const navyStr = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.65, 14.5), navyMat);
  navyStr.position.set(-4.2, upY + 4.1, -0.8);
  const redStr = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.22, 14.5), redBand);
  redStr.position.set(-4.2, upY + 3.65, -0.8);
  ext.add(hq2nd, navyStr, redStr);

  // Police Station Signboards
  const polSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 1.55, 0.32),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('CITY POLICE HQ', '#1e3a8a', '#ffffff', '#dc2626', 512, 128, 60, 'DIAL 100 • 24×7 CONTROL ROOM') })
  );
  polSign.position.set(-4.2, upY + 5.15, 6.3);
  ext.add(polSign);

  // Perimeter Compound Wall with Open Entry Gate & Corner Flashing Strobe Posts
  const frontZ = D / 2 + 5.0;
  [[-W / 2 - 2.0, 0.5, D + 5.6], [W / 2 + 2.0, 0.5, D + 5.6]].forEach(([wx, ww, wd]) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(ww, 2.3, wd), creamConc);
    sw.position.set(wx, floorY + 1.15, 1.9);
    ext.add(sw);
  });
  [[-8.8, 9.6], [8.8, 9.6]].forEach(([fx, fw]) => {
    const fwM = new THREE.Mesh(new THREE.BoxGeometry(fw, 2.3, 0.5), creamConc);
    fwM.position.set(fx, floorY + 1.15, frontZ);
    ext.add(fwM);
  });

  const strobes = [];
  [[-W / 2 - 2.0, frontZ], [W / 2 + 2.0, frontZ]].forEach(([tx, tz], idx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.1, 1.5), darkSlate);
    post.position.set(tx, floorY + 1.55, tz);
    const stMat = new THREE.MeshBasicMaterial({ color: idx === 0 ? 0xef4444 : 0x38bdf8 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), stMat);
    bulb.position.set(tx, floorY + 3.3, tz);
    strobes.push({ mat: stMat, idx });
    ext.add(post, bulb);
  });

  // REAL-WORLD POLICE PRECINCT INTERIOR (Duty Desk, CCTV Wall, Lockup Cells + Bail Logic!)
  const intr = shellData.interiorGroup;

  const desk = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.08, 1.25), navyMat);
  desk.position.set(0, floorY + 0.54, 2.2);
  const officer = U.createMiniNPC(0xb49664, 0x8b6f47); // Authentic Khaki Police Uniform!
  officer.position.set(0, floorY, 1.2);
  const cctv = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 2.2),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('CITY CCTV CONTROL', '#0f172a', '#38bdf8', '#1d4ed8', 512, 200, 44, 'CAM 1: D-MART • CAM 2: MALL • CAM 3: HIGHWAY') })
  );
  cctv.position.set(0, floorY + 2.6, -D / 2 + 0.78);
  intr.add(desk, officer, cctv);

  // Holding Jail Cells (Right-Back Corner) with Vertical Steel Bars & Bench
  const barMat = U.getCachedMat('jail_bars', () => new THREE.MeshLambertMaterial({ color: 0x64748b }));
  for (let b = 0; b < 12; b++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, roomH - 0.2, 6), barMat);
    bar.position.set(W / 2 - 7.4 + b * 0.55, floorY + roomH / 2, -D / 2 + 5.2);
    intr.add(bar);
  }
  const bunk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 1.0), barMat);
  bunk.position.set(W / 2 - 3.6, floorY + 0.45, -D / 2 + 1.8);
  const lockSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.65),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('LOCKUP CELLS', '#0f172a', '#f87171', '#dc2626', 256, 64, 30) })
  );
  lockSign.position.set(W / 2 - 4.2, floorY + 3.9, -D / 2 + 5.3);
  intr.add(bunk, lockSign);

  // REAL LOGIC: Pay Fine / Clear Wanted Stars at Police Duty Desk!
  const bailRing = U.createTriggerRing(0x2563eb, 1.45);
  bailRing.position.set(0, floorY, 3.8);
  intr.add(bailRing);

  const triggers = [
    {
      id: 'police_clear_wanted',
      action: 'police_bail',
      x: 0, z: 3.8, radius: 2.5,
      label: '🚓 DUTY DESK — PAY FINE & CLEAR WANTED STARS (300 C)',
      ring: bailRing
    }
  ];

  function setInteriorVisible(v) { intr.visible = Boolean(v); }
  function update(dt, now) {
    const f = Math.floor(now / 170) % 2 === 0;
    strobes.forEach((st) => {
      st.mat.color.setHex((st.idx === 0 ? f : !f) ? 0xef4444 : 0x38bdf8);
    });
    if (intr.visible) {
      const s = 1 + Math.sin(now * 0.005) * 0.08;
      bailRing.scale.set(s, 1, s);
    }
  }

  return {
    id: 'police_hq',
    title: 'CITY POLICE HQ',
    mapTag: 'P',
    mapColor: '#1e3a8a',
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
    interiorSpawn: { x: 0, y: floorY + 1.65, z: D / 2 - 1.5, lookAt: [0, floorY + 1.5, -4] },
    update
  };
};
