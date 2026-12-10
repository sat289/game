window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Sofas = (function() {
  // Builds 3D Waiting Hall Sofas/Benches, 3D Dining Conveyor + Tables, and 3D VIP Lounge Sofas
  function buildWaitingSeating3D(rect, room) {
    const S = window.RailTycoon.Sites;
    const g = new THREE.Group();
    const count = Math.min(8, Math.max(1, room.slots));
    const isPremium = room.level >= 3;

    const backMat = new THREE.MeshStandardMaterial({ color: isPremium ? 0x7c3aed : 0x0284c7, roughness: 0.45 });
    const seatMat = new THREE.MeshStandardMaterial({ color: isPremium ? 0xa78bfa : 0x38bdf8, roughness: 0.5 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });

    for (let i = 0; i < count; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const pos = S.to3D(rect.x + 42 + col * 62, rect.y + 58 + row * 56, 0.22);

      const bench = new THREE.Group();
      bench.position.set(pos.x, pos.y, pos.z);

      // Metal frame legs
      [-0.9, 0.9].forEach(lx => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.35, 0.7), legMat);
        leg.position.set(lx, 0.17, 0);
        bench.add(leg);
      });
      // Seat cushion
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 0.85), seatMat);
      seat.position.set(0, 0.42, 0.05);
      seat.castShadow = true;
      bench.add(seat);
      // Backrest
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.62, 0.22), backMat);
      back.position.set(0, 0.72, -0.32);
      back.castShadow = true;
      bench.add(back);

      g.add(bench);
    }
    return g;
  }

  function buildDiningArea3D(rect, room) {
    const S = window.RailTycoon.Sites;
    const g = new THREE.Group();
    const plates = [];

    // 3D Food Conveyor Belt (Matches Video 1!)
    const beltC = S.to3D(rect.x + rect.w / 2, rect.y + 44, 0.52);
    const beltW = (rect.w - 32) / S.SCALE;
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(beltW, 0.65, 1.15),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 })
    );
    belt.position.set(beltC.x, 0.52, beltC.z);
    belt.castShadow = true;
    g.add(belt);

    const trackTop = new THREE.Mesh(
      new THREE.BoxGeometry(beltW - 0.3, 0.08, 0.78),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
    );
    trackTop.position.set(beltC.x, 0.88, beltC.z);
    g.add(trackTop);

    // Animated plates of Idli / Dosa / Biryani gliding along the conveyor!
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
    const foodColors = [0xf97316, 0xfacc15, 0xef4444, 0x22c55e];
    for (let p = 0; p < 6; p++) {
      const pg = new THREE.Group();
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.07, 12), plateMat);
      pg.add(dish);
      const food = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 8),
        new THREE.MeshStandardMaterial({ color: foodColors[p % foodColors.length], roughness: 0.6 })
      );
      food.scale.y = 0.6;
      food.position.y = 0.07;
      pg.add(food);
      pg.position.set(beltC.x, 0.96, beltC.z);
      pg.userData = { idx: p, minX: beltC.x - beltW / 2 + 0.6, span: beltW - 1.2 };
      g.add(pg);
      plates.push(pg);
    }

    // 3D Round Dining Tables & Chairs
    const count = Math.min(8, Math.max(2, room.slots));
    const tableMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 });

    for (let i = 0; i < count; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const pos = S.to3D(rect.x + 38 + col * 62, rect.y + 92 + row * 54, 0.2);

      const tg = new THREE.Group();
      tg.position.set(pos.x, pos.y, pos.z);

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.72, 10), legMat);
      ped.position.y = 0.36;
      tg.add(ped);

      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 14), tableMat);
      top.position.y = 0.74;
      top.castShadow = true;
      tg.add(top);

      [-0.95, 0.95].forEach(cx => {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.42), chairMat);
        ch.position.set(cx, 0.24, 0);
        ch.castShadow = true;
        tg.add(ch);
      });

      g.add(tg);
    }

    g.userData.plates = plates;
    return g;
  }

  function buildVipSofas3D(rect, room) {
    const S = window.RailTycoon.Sites;
    const g = new THREE.Group();
    const count = Math.min(6, Math.max(2, room.slots));
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.4 });
    const cushMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });

    for (let i = 0; i < count; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const pos = S.to3D(rect.x + 32 + col * 48, rect.y + 46 + row * 40, 0.22);
      const sg = new THREE.Group();
      sg.position.set(pos.x, pos.y, pos.z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.45, 1.0), sofaMat);
      base.position.y = 0.22;
      base.castShadow = true;
      sg.add(base);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 0.28), cushMat);
      back.position.set(0, 0.65, -0.36);
      sg.add(back);
      g.add(sg);
    }
    return g;
  }

  return { buildWaitingSeating3D, buildDiningArea3D, buildVipSofas3D };
})();
