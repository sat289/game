window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Buses = (function() {
  const buses = [];
  let rootGroup = null;
  let timer = 1.2;

  const LIVERIES = [
    { name: "APSRTC", body: 0x1d4ed8, stripe: 0xf8fafc, roof: 0x60a5fa },
    { name: "TSRTC",  body: 0xdc2626, stripe: 0xfef08a, roof: 0xf87171 },
    { name: "GARUDA", body: 0x0f766e, stripe: 0xfacc15, roof: 0x2dd4bf }
  ];

  function createBusMesh(liv) {
    const g = new THREE.Group();
    const len = 6.2, wid = 1.95, ht = 2.05;

    // Main Bus Body
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(len, ht, wid),
      new THREE.MeshStandardMaterial({ color: liv.body, roughness: 0.38, metalness: 0.15 })
    );
    body.position.y = 0.35 + ht / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Stripe
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(len + 0.04, 0.25, wid + 0.04),
      new THREE.MeshStandardMaterial({ color: liv.stripe, roughness: 0.3 })
    );
    stripe.position.y = 1.0;
    g.add(stripe);

    // Side & Front Windows (lit warm at night!)
    const winMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xfde047, emissiveIntensity: 0.1, roughness: 0.15 });
    const sideWins = new THREE.Mesh(new THREE.BoxGeometry(len - 0.5, 0.72, wid + 0.05), winMat);
    sideWins.position.set(0.05, 1.68, 0);
    g.add(sideWins);
    const frontWin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, wid - 0.25), winMat);
    frontWin.position.set(len / 2 + 0.02, 1.6, 0);
    g.add(frontWin);

    // Roof AC Pods
    const acMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
    [-1.2, 1.2].forEach(ax => {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 1.2), acMat);
      ac.position.set(ax, 0.35 + ht + 0.14, 0);
      ac.castShadow = true;
      g.add(ac);
    });

    // 4 Bus Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.22, 12);
    wheelGeo.rotateX(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    [[-1.9, -wid/2], [-1.9, wid/2], [1.9, -wid/2], [1.9, wid/2]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.36, wz);
      g.add(w);
    });

    // Twin Headlight Cones (Night!)
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
    const coneGeo = new THREE.ConeGeometry(1.5, 5.5, 14, 1, true);
    coneGeo.rotateZ(Math.PI / 2);
    const beam = new THREE.Mesh(coneGeo, coneMat);
    beam.position.set(len / 2 + 2.7, 0.75, 0);
    g.add(beam);

    g.userData.coneMat = coneMat;
    g.userData.winMat = winMat;
    return g;
  }

  function init3D(scene) {
    rootGroup = new THREE.Group();
    scene.add(rootGroup);
  }

  function update(dt, state, nightAlpha) {
    if (!rootGroup) return;
    const S = window.RailTycoon.Sites;
    timer -= dt;
    if (!state.rooms.entrance.unlocked) return;
    if (timer <= 0 && buses.length < 2) {
      timer = Math.max(5.5, 11.0 - state.rooms.entrance.level * 0.55);
      const liv = LIVERIES[Math.floor(Math.random() * LIVERIES.length)];
      const mesh = createBusMesh(liv);
      rootGroup.add(mesh);
      buses.push({
        ...liv, mesh,
        x: -170,
        y: window.RailTycoon.Parking.ROAD_Y + 20,
        speed: 118,
        state: "approach",
        stopTimer: 3.4,
        stopX: window.RailTycoon.Parking.BUS_STOP.x + 80
      });
    }

    for (let i = buses.length - 1; i >= 0; i--) {
      const b = buses[i];
      if (b.state === "approach") {
        b.x += b.speed * dt;
        if (b.x >= b.stopX) {
          b.x = b.stopX;
          b.state = "unload";
          if (Math.random() < 0.35 && window.RailTycoon.Audio) window.RailTycoon.Audio.play("bus");
          const batch = 2 + Math.min(4, Math.floor(state.rooms.entrance.level / 2) + 1);
          if (window.RailTycoon.Peoples) {
            for (let k = 0; k < batch; k++) {
              window.RailTycoon.Peoples.spawnAt(b.x + 25 + k * 10, b.y - 26);
            }
          }
        }
      } else if (b.state === "unload") {
        b.stopTimer -= dt;
        if (b.stopTimer <= 0) b.state = "depart";
      } else {
        b.x += (b.speed * 1.2) * dt;
        if (b.x > 1760) {
          rootGroup.remove(b.mesh);
          buses.splice(i, 1);
          continue;
        }
      }

      const p = S.to3D(b.x, b.y, 0.08);
      b.mesh.position.set(p.x, p.y, p.z);
      if (b.mesh.userData.coneMat) b.mesh.userData.coneMat.opacity = nightAlpha * 0.42;
      if (b.mesh.userData.winMat) b.mesh.userData.winMat.emissiveIntensity = 0.08 + nightAlpha * 0.85;
    }
  }

  return { init3D, update };
})();
