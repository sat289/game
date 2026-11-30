// buildings/casino.js
// REAL-WORLD GRAND CASINO & HOTEL (Dark Granite, Warm Brushed Gold, Burgundy Carpet + Real Spin & Win Coins Logic!)
window.ApexBuildings = window.ApexBuildings || {};
window.ApexBuildings.casino = function createCasinoBuilding() {
  const U = window.ApexBuildingUtils;
  const root = new THREE.Group();
  root.name = 'Building_GrandCasino_RealWorld';

  const W = 24, D = 17, roomH = 4.9, floorY = 0.22;

  const graniteMat  = U.getCachedMat('cas_gran',  () => new THREE.MeshLambertMaterial({ color: 0x26232c }));
  const goldMat     = U.getCachedMat('cas_gold',  () => new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.72, roughness: 0.28 }));
  const burgundyMat = U.getCachedMat('cas_burg',  () => new THREE.MeshLambertMaterial({ color: 0x6b1426 }));
  const carpetMat   = U.getCachedMat('cas_carp',  () => new THREE.MeshLambertMaterial({
    map: U.makeGlossyTileFloorTexture('#741b2c', '#5e1422', 'rgba(212,160,23,0.35)', 8, false)
  }));

  const lot = new THREE.Mesh(new THREE.BoxGeometry(W + 4.8, 0.22, D + 6.5), U.getCachedMat('dmart_conc', () => new THREE.MeshLambertMaterial({ map: U.makeAsphaltTexture() })));
  lot.position.set(0, 0.11, 1.5);
  const redCarpet = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 6.0), burgundyMat);
  redCarpet.position.set(0, floorY + 0.02, D / 2 + 2.3);
  root.add(lot, redCarpet);

  const shellData = U.buildWalkInShell({
    width: W, depth: D, roomH, wallT: 0.62, doorGapHalf: 2.9,
    extMat: graniteMat, intWallMat: burgundyMat, floorMat: carpetMat,
    ceilColor: 0x1c1917, ledColor: 0xfef3c7, frameColor: 0xd4a017, glassColor: 0xfde68a,
    floorY, addCCTV: true
  });
  root.add(shellData.exteriorGroup, shellData.interiorGroup);

  const ext = shellData.exteriorGroup;
  const upY = floorY + roomH + 0.24;

  // Classic Luxury Granite & Warm Gold Tower Facade
  const casWinMat = U.getCachedMat('cas_win', () => new THREE.MeshLambertMaterial({
    map: U.makeRealFacadeTexture('#2b2733', '#1d1a24', '#3b2814', '#fcd34d', 6, 5, false)
  }));
  const centerT = new THREE.Mesh(new THREE.BoxGeometry(8.2, 12.2, 14.0), [casWinMat, casWinMat, graniteMat, graniteMat, casWinMat, casWinMat]);
  centerT.position.set(0, upY + 6.1, -0.8);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.45, 14.4), goldMat);
  crown.position.set(0, upY + 12.25, -0.8);
  ext.add(centerT, crown);

  [-7.6, 7.6].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(7.0, 9.0, 13.4), [casWinMat, casWinMat, graniteMat, graniteMat, casWinMat, casWinMat]);
    wing.position.set(wx, upY + 4.5, -0.8);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.35, 13.7), goldMat);
    trim.position.set(wx, upY + 9.05, -0.8);
    ext.add(wing, trim);
  });

  // Grand Gold Entrance Canopy + Marquee
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.35, 3.0), graniteMat);
  canopy.position.set(0, floorY + roomH + 0.3, D / 2 + 1.4);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 1.2),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('GRAND CASINO', '#1c1917', '#fcd34d', '#d4a017', 512, 128, 54, 'LUXURY HOTEL & VIP LOUNGE') })
  );
  sign.position.set(0, floorY + roomH + 0.3, D / 2 + 2.94);
  ext.add(canopy, sign);

  // REAL-WORLD CASINO INTERIOR (Chandelier, Spinning Roulette Table, Baked Slot Banks, VIP Cashier)
  const intr = shellData.interiorGroup;
  const chand = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.14, 8, 18), goldMat);
  chand.rotation.x = Math.PI / 2;
  chand.position.set(0, floorY + roomH - 0.75, 0);
  intr.add(chand);

  // Center Roulette Table with Live Spinning Wheel
  const woodMat = U.getCachedMat('cas_wood', () => new THREE.MeshLambertMaterial({ color: 0x451a03 }));
  const feltMat = U.getCachedMat('cas_felt', () => new THREE.MeshLambertMaterial({ color: 0x15803d }));
  const tblBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.92, 16), woodMat);
  tblBase.position.set(0, floorY + 0.46, -0.8);
  const felt = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 0.08, 16), feltMat);
  felt.position.set(0, floorY + 0.94, -0.8);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.16, 14), goldMat);
  wheel.position.set(0, floorY + 1.04, -0.8);
  const dealer = U.createMiniNPC(0x111827, 0x090d16);
  dealer.position.set(0, floorY, -3.0);
  intr.add(tblBase, felt, wheel, dealer);

  // Left & Right Baked Slot-Machine Banks (1 mesh per bank = ultra-low draw calls!)
  const slotBankMat = U.getCachedMat('cas_slots', () => new THREE.MeshBasicMaterial({
    map: U.makeSignTexture('777 JACKPOT SLOTS', '#2e1065', '#facc15', '#d4a017', 512, 192, 42, 'BET 250 C • WIN UP TO 2,500 C!')
  }));
  [-W / 2 + 1.6, W / 2 - 1.6].forEach((sx) => {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 8.5), slotBankMat);
    bank.position.set(sx, floorY + 1.0, -0.5);
    intr.add(bank);
  });

  // REAL LOGIC: Interactive Roulette Spin & Win Coins!
  const spinRing = U.createTriggerRing(0xfacc15, 1.5);
  spinRing.position.set(0, floorY, 1.6);
  intr.add(spinRing);

  const triggers = [
    {
      id: 'casino_roulette_spin',
      action: 'casino_spin',
      x: 0, z: 1.6, radius: 2.5,
      label: '🎰 SPIN ROULETTE WHEEL — BET 250 C (WIN UP TO 2,500 C!)',
      ring: spinRing
    }
  ];

  function setInteriorVisible(v) { intr.visible = Boolean(v); }
  function update(dt, now) {
    if (!intr.visible) return;
    wheel.rotation.y += 2.2 * dt;
    const s = 1 + Math.sin(now * 0.005) * 0.08;
    spinRing.scale.set(s, 1, s);
  }

  return {
    id: 'casino',
    title: 'GRAND CASINO HOTEL',
    mapTag: 'C',
    mapColor: '#d97706',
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
    interiorSpawn: { x: 0, y: floorY + 1.65, z: D / 2 - 1.8, lookAt: [0, floorY + 1.4, -2] },
    update
  };
};
