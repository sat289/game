window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Cars = (function() {
  const vehicles = [];
  let rootGroup = null;
  let spawnTimer = 0;

  const CAR_TYPES = [
    { kind: "auto",  color: 0xfacc15, roof: 0x111827, len: 1.9, wid: 1.15, ht: 1.25 }, // Indian Auto-Rickshaw!
    { kind: "taxi",  color: 0xf8fafc, roof: 0xf59e0b, len: 2.5, wid: 1.32, ht: 1.15 },
    { kind: "suv",   color: 0xef4444, roof: 0x991b1b, len: 2.7, wid: 1.42, ht: 1.35 },
    { kind: "hatch", color: 0x38bdf8, roof: 0x0284c7, len: 2.35, wid: 1.28, ht: 1.10 }
  ];

  function createCarMesh(spec) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.35, metalness: 0.2 });
    const roofMat = new THREE.MeshStandardMaterial({ color: spec.roof, roughness: 0.5 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.5 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });

    // Lower body
    const base = new THREE.Mesh(new THREE.BoxGeometry(spec.len, spec.ht * 0.52, spec.wid), bodyMat);
    base.position.y = 0.24 + spec.ht * 0.26;
    base.castShadow = true;
    g.add(base);

    // Upper cabin
    const cabLen = spec.kind === "auto" ? spec.len * 0.72 : spec.len * 0.56;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(cabLen, spec.ht * 0.48, spec.wid * 0.88), roofMat);
    cab.position.set(spec.kind === "auto" ? -0.15 : -0.1, 0.24 + spec.ht * 0.72, 0);
    cab.castShadow = true;
    g.add(cab);

    // Windshield
    const ws = new THREE.Mesh(new THREE.BoxGeometry(cabLen + 0.06, spec.ht * 0.32, spec.wid * 0.82), glassMat);
    ws.position.set(cab.position.x, cab.position.y - 0.02, 0);
    g.add(ws);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10);
    wheelGeo.rotateX(Math.PI / 2);
    const wheelPositions = spec.kind === "auto"
      ? [[spec.len * 0.36, 0], [-spec.len * 0.32, -spec.wid * 0.48], [-spec.len * 0.32, spec.wid * 0.48]]
      : [[spec.len * 0.32, -spec.wid * 0.48], [spec.len * 0.32, spec.wid * 0.48], [-spec.len * 0.32, -spec.wid * 0.48], [-spec.len * 0.32, spec.wid * 0.48]];
    wheelPositions.forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.24, wz);
      g.add(w);
    });

    // Twin Headlights + Night Light Cones
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
    const coneGeo = new THREE.ConeGeometry(0.95, 3.6, 12, 1, true);
    coneGeo.rotateZ(Math.PI / 2);
    const beam = new THREE.Mesh(coneGeo, coneMat);
    beam.position.set(spec.len / 2 + 1.75, 0.45, 0);
    g.add(beam);

    [-spec.wid * 0.3, spec.wid * 0.3].forEach(hz => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.22), hlMat);
      hl.position.set(spec.len / 2 + 0.02, 0.48, hz);
      g.add(hl);
    });

    g.userData.coneMat = coneMat;
    return g;
  }

  function init3D(scene) {
    rootGroup = new THREE.Group();
    scene.add(rootGroup);
  }

  function update(dt, state, nightAlpha) {
    if (!rootGroup) return;
    const S = window.RailTycoon.Sites;
    spawnTimer -= dt;
    const bays = state.rooms.parking.unlocked ? window.RailTycoon.Parking.getParkingBays(state.rooms.parking.slots) : [];

    if (spawnTimer <= 0 && vehicles.length < 5 + (state.rooms.parking.unlocked ? state.rooms.parking.slots : 0)) {
      spawnTimer = Math.max(1.4, 3.6 - state.rooms.parking.level * 0.22);
      const spec = CAR_TYPES[Math.floor(Math.random() * CAR_TYPES.length)];
      const freeBay = bays.find(b => !vehicles.some(v => v.bayIndex === b.index));
      const goingRight = Math.random() > 0.35;
      const mesh = createCarMesh(spec);
      rootGroup.add(mesh);

      if (freeBay && Math.random() < 0.62) {
        vehicles.push({
          ...spec, mesh,
          x: -90,
          y: window.RailTycoon.Parking.ROAD_Y + 26,
          dir: 1, rotY: 0,
          speed: 135 + Math.random() * 35,
          mode: "toBay",
          bayIndex: freeBay.index,
          bayX: freeBay.x + freeBay.w / 2,
          bayY: freeBay.y + freeBay.h / 2,
          parkTimer: 6 + Math.random() * 6,
          dropped: false
        });
      } else {
        vehicles.push({
          ...spec, mesh,
          x: goingRight ? -100 : 1650,
          y: window.RailTycoon.Parking.ROAD_Y + (goingRight ? 28 : 96),
          dir: goingRight ? 1 : -1,
          rotY: goingRight ? 0 : Math.PI,
          speed: 155 + Math.random() * 55,
          mode: "pass",
          bayIndex: -1
        });
      }
    }

    for (let i = vehicles.length - 1; i >= 0; i--) {
      const v = vehicles[i];
      if (v.mode === "pass") {
        v.x += v.dir * v.speed * dt;
        v.rotY = v.dir > 0 ? 0 : Math.PI;
        if (v.x < -180 || v.x > 1760) {
          rootGroup.remove(v.mesh);
          vehicles.splice(i, 1);
          continue;
        }
      } else if (v.mode === "toBay") {
        if (v.x < v.bayX) {
          v.x += v.speed * dt;
          v.rotY = 0;
        } else {
          v.x = v.bayX;
          v.y -= 95 * dt;
          v.rotY = Math.PI / 2;
          if (v.y <= v.bayY) {
            v.y = v.bayY;
            v.mode = "parked";
            if (!v.dropped && window.RailTycoon.Peoples) {
              v.dropped = true;
              const count = v.kind === "auto" ? 2 : 1 + Math.floor(Math.random() * 2);
              for (let p = 0; p < count; p++) {
                window.RailTycoon.Peoples.spawnAt(v.x + 10, v.y + 34);
              }
              const fee = 15 + state.rooms.parking.level * 12;
              window.RailTycoon.Main.addMoney(fee, v.x, v.y - 10, true);
            }
          }
        }
      } else if (v.mode === "parked") {
        v.parkTimer -= dt;
        v.rotY = Math.PI / 2;
        if (v.parkTimer <= 0) v.mode = "leaveBay";
      } else if (v.mode === "leaveBay") {
        v.y += 85 * dt;
        v.rotY = -Math.PI / 2;
        if (v.y >= window.RailTycoon.Parking.ROAD_Y + 26) {
          v.y = window.RailTycoon.Parking.ROAD_Y + 26;
          v.mode = "pass";
          v.dir = 1;
          v.bayIndex = -1;
        }
      }

      const p = S.to3D(v.x, v.y, 0.08);
      v.mesh.position.set(p.x, p.y, p.z);
      v.mesh.rotation.y = v.rotY;
      if (v.mesh.userData.coneMat) {
        v.mesh.userData.coneMat.opacity = v.mode === "parked" ? 0 : nightAlpha * 0.32;
      }
    }
  }

  return { init3D, update };
})();
