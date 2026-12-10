window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Buildings = (function() {
  const STATION = { x: 100, y: 175, w: 1220, h: 425 };
  let clockHandMesh = null;
  let indoorLight = null;
  let entranceGateGroup = null;

  function makeTree3D(x, y, scale = 1.0) {
    const S = window.RailTycoon.Sites;
    const p = S.to3D(x, y, 0);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22 * scale, 0.3 * scale, 1.3 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
    );
    trunk.position.y = 0.65 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const foliage1 = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.15 * scale, 1),
      new THREE.MeshStandardMaterial({ color: 0x2e8b44, roughness: 0.78 })
    );
    foliage1.position.y = 1.85 * scale;
    foliage1.castShadow = true;
    g.add(foliage1);

    const foliage2 = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.8 * scale, 1),
      new THREE.MeshStandardMaterial({ color: 0x3ea655, roughness: 0.75 })
    );
    foliage2.position.set(0.35 * scale, 2.35 * scale, 0.25 * scale);
    foliage2.castShadow = true;
    g.add(foliage2);

    return g;
  }

  function makeFloorTileTexture() {
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#e2e7ed"; // Warm polished cream granite like Video 13457 & 13463!
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(180, 165, 145, 0.45)";
    ctx.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 6);
    return tex;
  }

  function init3D(scene) {
    const S = window.RailTycoon.Sites;
    const g = new THREE.Group();
    scene.add(g);

    const sz = S.size3D(STATION.w, STATION.h);
    const c = S.to3D(STATION.x + STATION.w / 2, STATION.y + STATION.h / 2, 0);

    // Outer light grey plaza apron
    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(sz.w + 8, 0.14, sz.d + 7),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.9 })
    );
    plaza.position.set(c.x, 0.05, c.z + 1.4);
    plaza.receiveShadow = true;
    g.add(plaza);

    // Main Station Interior Granite Floor
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(sz.w, 0.18, sz.d),
      new THREE.MeshStandardMaterial({ map: makeFloorTileTexture(), roughness: 0.65 })
    );
    floor.position.set(c.x, 0.12, c.z);
    floor.receiveShadow = true;
    g.add(floor);

    // Thick Extruded Cutaway Exterior Walls (Classic Isometric Tycoon Cutaway!)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1ebe1, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
    const wallH = 2.6;

    // West & East walls
    [-1, 1].forEach(side => {
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.65, wallH, sz.d + 0.6), wallMat);
      wMesh.position.set(c.x + side * (sz.w / 2 + 0.25), wallH / 2 + 0.12, c.z);
      wMesh.castShadow = true;
      wMesh.receiveShadow = true;
      g.add(wMesh);
    });

    // North Wall (Platform side) with 3 Open Gate Passages
    const northZ = c.z - sz.d / 2 - 0.2;
    const northSegs = [
      [-sz.w / 2, -21], [-16, -5], [0, 12], [17, sz.w / 2]
    ];
    northSegs.forEach(([x1, x2]) => {
      const segW = Math.max(0.5, x2 - x1);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(segW, wallH * 0.82, 0.55), wallMat);
      seg.position.set(c.x + (x1 + x2) / 2, (wallH * 0.82) / 2 + 0.12, northZ);
      seg.castShadow = true;
      seg.receiveShadow = true;
      g.add(seg);
    });

    // South Facade (Iconic Orange/Terracotta Station Entrance Roof + Clock from Video 13457!)
    const southZ = c.z + sz.d / 2 + 0.25;
    const entCenter = S.to3D(815, STATION.y + STATION.h, 0);

    // Left & Right front wall flanking the entrance glass doors
    const leftFrontW = (entCenter.x - 3.3) - (c.x - sz.w / 2);
    const leftFront = new THREE.Mesh(new THREE.BoxGeometry(leftFrontW, wallH * 0.75, 0.65), wallMat);
    leftFront.position.set((c.x - sz.w / 2) + leftFrontW / 2, (wallH * 0.75) / 2 + 0.12, southZ);
    leftFront.castShadow = true;
    g.add(leftFront);

    const rightStart = entCenter.x + 3.3;
    const rightFrontW = (c.x + sz.w / 2) - rightStart;
    const rightFront = new THREE.Mesh(new THREE.BoxGeometry(rightFrontW, wallH * 0.75, 0.65), wallMat);
    rightFront.position.set(rightStart + rightFrontW / 2, (wallH * 0.75) / 2 + 0.12, southZ);
    rightFront.castShadow = true;
    g.add(rightFront);

    entranceGateGroup = new THREE.Group();
    g.add(entranceGateGroup);
    // Iconic Terracotta-Orange Sloped Entrance Canopy Awning (Matches Video 13457!)
    const awningMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
    const awningRoof = new THREE.Mesh(new THREE.BoxGeometry(26, 0.65, 4.4), awningMat);
    awningRoof.position.set(entCenter.x, 3.35, southZ + 0.6);
    awningRoof.rotation.x = 0.22;
    awningRoof.castShadow = true;
    entranceGateGroup.add(awningRoof);

    // Navy trim under awning
    const awningBase = new THREE.Mesh(new THREE.BoxGeometry(26.2, 0.4, 3.8), trimMat);
    awningBase.position.set(entCenter.x, 2.75, southZ + 0.4);
    awningBase.castShadow = true;
    entranceGateGroup.add(awningBase);

    // Sliding Glass Entrance Doors
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.15, metalness: 0.3 });
    const door = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.3, 0.18), doorMat);
    door.position.set(entCenter.x, 1.35, southZ);
    entranceGateGroup.add(door);

    // Yellow Indian Railways Station Name Board ("VIJAYAWADA JN • SCR")
    const scrTex = S.makeSignTexture("#facc15", "#111827", "#111827", "VIJAYAWADA JN", "SOUTH CENTRAL RAILWAY", 512, 128);
    const scrBoard = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 1.55, 0.25),
      new THREE.MeshStandardMaterial({ map: scrTex, roughness: 0.35 })
    );
    scrBoard.position.set(entCenter.x, 4.55, southZ + 0.9);
    scrBoard.castShadow = true;
    entranceGateGroup.add(scrBoard);

    // Extruded 3D Analog Station Clock mounted on Entrance Facade!
    const clockRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.3, 20),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    clockRim.rotation.x = Math.PI / 2;
    clockRim.position.set(entCenter.x - 8.2, 3.1, southZ + 2.45);
    entranceGateGroup.add(clockRim);

    const clockFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.78, 0.34, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.copy(clockRim.position);
    entranceGateGroup.add(clockFace);

    clockHandMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.58, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x111827 })
    );
    clockHandMesh.position.set(clockRim.position.x, clockRim.position.y, clockRim.position.z + 0.22);
    entranceGateGroup.add(clockHandMesh);

    // Decorative Hedge Planters outside Entrance
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    [-6.2, 6.2].forEach(hx => {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.8, 0.8), hedgeMat);
      hedge.position.set(entCenter.x + hx, 0.52, southZ + 1.3);
      hedge.castShadow = true;
      g.add(hedge);
    });

    // Stylized 3D Trees around the Station Plaza
    [[45, 520, 1.1], [45, 620, 1.0], [1395, 520, 1.15], [1395, 640, 0.95], [1060, 655, 1.0], [1220, 655, 1.15]].forEach(([tx, ty, sc]) => {
      g.add(makeTree3D(tx, ty, sc));
    });

    // Warm Indoor Point Light (turns up at night!)
    indoorLight = new THREE.PointLight(0xffebb3, 0.0, 58);
    indoorLight.position.set(c.x, 9, c.z);
    scene.add(indoorLight);
  }

  function update3D(state, nightAlpha) {
    if (entranceGateGroup) entranceGateGroup.visible = state.rooms.entrance.unlocked;
    if (clockHandMesh) {
      clockHandMesh.rotation.z = -((state.gameMinutes % 720) / 720) * Math.PI * 2;
    }
    if (indoorLight) {
      indoorLight.intensity = nightAlpha * 1.15;
    }
  }

  return { STATION, init3D, update3D };
})();
