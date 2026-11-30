// buildings/mega_mall.js
// REAL-WORLD MEGA MALL (Warm Travertine Stone, Reflective Sky-Blue Curtain Glass, Glass Dome + Real Food Court & VIP Boost Logic!)
window.ApexBuildings = window.ApexBuildings || {};
window.ApexBuildings.mega_mall = function createMegaMallBuilding() {
  const U = window.ApexBuildingUtils;
  const root = new THREE.Group();
  root.name = 'Building_MegaMall_RealWorld';

  const W = 25, D = 17.5, roomH = 5.2, floorY = 0.22;

  const stoneMat  = U.getCachedMat('mall_stone', () => new THREE.MeshLambertMaterial({ color: 0xe6dcc8 }));
  const steelMat  = U.getCachedMat('mall_steel', () => new THREE.MeshLambertMaterial({ color: 0x334155 }));
  const glassFac  = U.getCachedMat('mall_glass', () => new THREE.MeshLambertMaterial({
    map: U.makeRealFacadeTexture('#d8cfc0', '#b8ab96', '#0c4a6e', '#7dd3fc', 8, 4, false)
  }));
  const intWall   = U.getCachedMat('mall_inw',   () => new THREE.MeshLambertMaterial({ color: 0xf7f3eb }));
  const marbleFlr = U.getCachedMat('mall_floor', () => new THREE.MeshStandardMaterial({
    map: U.makeGlossyTileFloorTexture('#f6f1e6', '#eae2d2', 'rgba(146,64,14,0.14)', 10, true),
    roughness: 0.2, metalness: 0.08
  }));

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(W + 5.0, 0.22, D + 7.0), U.getCachedMat('dmart_conc', () => new THREE.MeshLambertMaterial({ map: U.makeAsphaltTexture() })));
  plaza.position.set(0, 0.11, 1.6);
  plaza.receiveShadow = true;
  root.add(plaza);

  const shellData = U.buildWalkInShell({
    width: W, depth: D, roomH, wallT: 0.62, doorGapHalf: 3.1,
    extMat: glassFac, intWallMat: intWall, floorMat: marbleFlr,
    ceilColor: 0xf8fafc, ledColor: 0xfffbeb, frameColor: 0x1e293b, glassColor: 0x7dd3fc,
    floorY, addCCTV: true
  });
  root.add(shellData.exteriorGroup, shellData.interiorGroup);

  const ext = shellData.exteriorGroup;
  const upY = floorY + roomH + 0.24;

  // Realistic 2nd-Level Atrium Body + Roof Rim + Glass Skylight Dome
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 5.2, D + 0.2), [glassFac, glassFac, stoneMat, stoneMat, glassFac, glassFac]);
  upperBody.position.set(0, upY + 2.6, 0);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.9, 0.55, D + 0.7), steelMat);
  rim.position.set(0, upY + 5.3, 0);
  const domeMat = U.getCachedMat('mall_dome', () => new THREE.MeshStandardMaterial({
    color: 0x7dd3fc, metalness: 0.65, roughness: 0.14, transparent: true, opacity: 0.68
  }));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.set(0, upY + 5.45, -1.0);
  ext.add(upperBody, rim, dome);

  // Realistic Mall Architectural Facade Signboard
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 1.9, 0.35),
    new THREE.MeshBasicMaterial({ map: U.makeSignTexture('MEGA MALL', '#1e293b', '#f8fafc', '#d97706', 512, 128, 70, 'SHOPPING • FOOD COURT • CINEMA') })
  );
  sign.position.set(0, upY + 3.85, D / 2 + 0.28);
  ext.add(sign);

  // Twin Exterior Glass Escalators flanking Plaza Entrance
  [-5.2, 5.2].forEach((ex) => {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.35, 7.2), steelMat);
    ramp.rotation.x = -0.60;
    ramp.position.set(ex, floorY + 2.35, D / 2 + 2.7);
    ext.add(ramp);
  });

  // REAL-WORLD WALKABLE MALL INTERIOR (Marble Fountain, 4 Branded Showrooms, Food Court!)
  const intr = shellData.interiorGroup;

  // Central Polished Stone Water Fountain
  const fRim = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.58, 16), stoneMat);
  fRim.position.set(0, floorY + 0.29, 0.5);
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.18, 0.1, 16), U.getCachedMat('mall_water', () => new THREE.MeshBasicMaterial({ color: 0x38bdf8 })));
  fWater.position.set(0, floorY + 0.54, 0.5);
  const fJet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.45, 1.9, 8), U.getCachedMat('mall_jet', () => new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.75 })));
  fJet.position.set(0, floorY + 1.48, 0.5);
  intr.add(fRim, fWater, fJet);

  // 4 Real-World Branded Retail Storefronts (Baked Front Textures -> ultra-low draw calls!)
  const shops = [
    { x: -W / 2 + 2.5, z: -3.2, rot:  Math.PI / 2, name: 'TRENDS FASHION', sub: 'NEW COLLECTION', bg: '#1e293b', fg: '#f8fafc', brd: '#d97706' },
    { x: -W / 2 + 2.5, z:  3.2, rot:  Math.PI / 2, name: 'SPORTS STUDIO',  sub: 'SHOES & GEAR',   bg: '#0f172a', fg: '#38bdf8', brd: '#38bdf8' },
    { x:  W / 2 - 2.5, z: -3.2, rot: -Math.PI / 2, name: 'DIGITAL TECH',   sub: 'MOBILES & PC',   bg: '#0c4a6e', fg: '#ffffff', brd: '#38bdf8' },
    { x:  W / 2 - 2.5, z:  3.2, rot: -Math.PI / 2, name: 'FOOD COURT',     sub: 'PIZZA • COFFEE', bg: '#7c2d12', fg: '#fef08a', brd: '#f59e0b' }
  ];
  shops.forEach((sh) => {
    const cnt = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.0, 1.1), steelMat);
    cnt.position.set(sh.x, floorY + 0.5, sh.z);
    cnt.rotation.y = sh.rot;
    const sgn = new THREE.Mesh(
      new THREE.PlaneGeometry(5.0, 0.95),
      new THREE.MeshBasicMaterial({ map: U.makeSignTexture(sh.name, sh.bg, sh.fg, sh.brd, 384, 96, 38, sh.sub) })
    );
    sgn.position.set(sh.x + (sh.x < 0 ? -1.1 : 1.1), floorY + 3.45, sh.z);
    sgn.rotation.y = sh.rot;
    intr.add(cnt, sgn);
  });

  // REAL LOGICS: Food Court Meal (+35 HP) & VIP Style/Nitro Lounge (+100% Nitro + 100 XP)!
  const foodRing = U.createTriggerRing(0xf59e0b, 1.35);
  foodRing.position.set(W / 2 - 4.4, floorY, 3.2);
  const vipRing = U.createTriggerRing(0x0284c7, 1.35);
  vipRing.position.set(-W / 2 + 4.4, floorY, -3.2);
  intr.add(foodRing, vipRing);

  const triggers = [
    {
      id: 'mall_food_court',
      action: 'mall_food',
      x: W / 2 - 4.4, z: 3.2, radius: 2.3,
      label: '🍕 FOOD COURT MEAL — +35% HP (120 C)',
      ring: foodRing
    },
    {
      id: 'mall_vip_shop',
      action: 'mall_vip',
      x: -W / 2 + 4.4, z: -3.2, radius: 2.3,
      label: '🛍️ MALL SHOPPING — +100% NITRO & +100 XP (250 C)',
      ring: vipRing
    }
  ];

  function setInteriorVisible(v) { intr.visible = Boolean(v); }
  function update(dt, now) {
    if (!intr.visible) return;
    fJet.scale.y = 0.88 + Math.sin(now * 0.007) * 0.14;
    const s = 1 + Math.sin(now * 0.005) * 0.08;
    foodRing.scale.set(s, 1, s);
    vipRing.scale.set(s, 1, s);
  }

  return {
    id: 'mega_mall',
    title: 'MEGA MALL',
    mapTag: 'M',
    mapColor: '#7c3aed',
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
    interiorSpawn: { x: 0, y: floorY + 1.65, z: D / 2 - 2.0, lookAt: [0, floorY + 1.5, -2] },
    update
  };
};
