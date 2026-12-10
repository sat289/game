window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Platforms = (function() {
  const PLATFORMS = [
    { index: 0, name: "Platform 1", trackY: 70,   deckY: 108, unlockCost: 0,     ratingReq: 0  },
    { index: 1, name: "Platform 2", trackY: -45,  deckY: -8,  unlockCost: 6500,  ratingReq: 25 },
    { index: 2, name: "Platform 3", trackY: -160, deckY: -123, unlockCost: 28000, ratingReq: 60 },
    { index: 3, name: "Platform 4", trackY: -275, deckY: -238, unlockCost: 95000, ratingReq: 110 }
  ];

  let rootGroup = null;
  let dynamicGroup = null;
  let lastUnlockedCount = -1;

  function hitTestPlatform(wx, wy) {
    if (wx < 80 || wx > 1360) return null;
    for (const p of PLATFORMS) {
      if (wy >= p.trackY - 24 && wy <= p.deckY + 44) return p;
    }
    return null;
  }

  function unlockPlatform(idx) {
    const state = window.RailTycoon.State;
    const p = PLATFORMS[idx];
    if (!p || idx < state.platformsUnlocked) return;
    if (idx > state.platformsUnlocked) {
      window.RailTycoon.Notice.toast("Unlock previous platform first!", "warn");
      return;
    }
    if (state.rating < p.ratingReq) {
      window.RailTycoon.Notice.toast(`Need Station Rating ★${p.ratingReq} to unlock ${p.name}!`, "warn");
      return;
    }
    if (state.money < p.unlockCost) {
      window.RailTycoon.Notice.toast(`Need ₹${p.unlockCost.toLocaleString("en-IN")} to build ${p.name}!`, "warn");
      return;
    }
    state.money -= p.unlockCost;
    state.platformsUnlocked = idx + 1;
    state.rating += 15;
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Missions.burstConfetti();
    window.RailTycoon.Notice.toast(`🚉 ${p.name} Opened! Schedule more 3D Indian Trains!`, "train");
    window.RailTycoon.Storage.save(state);
    window.RailTycoon.Main.closeModal();
  }

  function openPlatformModal(p) {
    const state = window.RailTycoon.State;
    const unlocked = p.index < state.platformsUnlocked;
    const html = `
      <div class="modal-header">
        <div class="modal-title">🚉 ${p.name} — South Central Railway</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>${unlocked ? "✅ Active Broad-Gauge 25kV Electrified Track" : "🚧 Track Under Development"}</h4>
            <p>${unlocked ? "Ready for 3D Vande Bharat, WAP-7 Rajdhani & Superfast trains. Assign departures in the 24h Schedule!"
                          : `Requires Rating ★${p.ratingReq} and ₹${p.unlockCost.toLocaleString("en-IN")} to open this track column in the Train Schedule.`}</p>
          </div>
          ${unlocked
            ? `<button class="btn-blue" onclick="RailTycoon.Schedule.openModal()">🕒 SCHEDULE</button>`
            : `<button class="btn-green" onclick="RailTycoon.Platforms.unlockPlatform(${p.index})">BUILD ₹${p.unlockCost.toLocaleString("en-IN")}</button>`
          }
        </div>
      </div>
    `;
    window.RailTycoon.Main.openModal(html);
  }

  function buildFootOverbridge3D(sceneParent) {
    const S = window.RailTycoon.Sites;
    const fob = new THREE.Group();
    const xPos = S.to3D(1045, 0, 0).x;
    const zStart = S.to3D(0, 145, 0).z;
    const zEnd = S.to3D(0, -245, 0).z;
    const bridgeLen = Math.abs(zStart - zEnd);
    const zMid = (zStart + zEnd) / 2;

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.45, roughness: 0.45 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.52, roughness: 0.2, metalness: 0.2 });

    // Elevated Walkway Deck (High enough for 3D electric trains + pantographs to glide cleanly underneath!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, bridgeLen), deckMat);
    deck.position.set(xPos, 5.25, zMid);
    deck.castShadow = true;
    deck.receiveShadow = true;
    fob.add(deck);

    // Side Steel Guardrails
    [-1.6, 1.6].forEach(ox => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, bridgeLen), steelMat);
      rail.position.set(xPos + ox, 5.8, zMid);
      fob.add(rail);
    });

    // Translucent Arched Blue Canopy Roof (Matches Video 13463!)
    const roofGeo = new THREE.CylinderGeometry(1.9, 1.9, bridgeLen, 12, 1, true, 0, Math.PI);
    roofGeo.rotateZ(Math.PI / 2);
    roofGeo.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(xPos, 6.2, zMid);
    fob.add(roof);

    // Support Pillars & Diagonal Staircases descending onto every Platform Deck!
    PLATFORMS.forEach(p => {
      const dp = S.to3D(1045, p.deckY + 22, 0);
      // Twin Concrete Pillars on Platform
      [-1.3, 1.3].forEach(ox => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.9, 0.42), steelMat);
        col.position.set(dp.x + ox, 2.75, dp.z);
        col.castShadow = true;
        fob.add(col);
      });
      // Angled Staircase Ramp going west down to platform level
      const stair = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.32, 1.6), deckMat);
      stair.position.set(dp.x - 4.4, 2.9, dp.z);
      stair.rotation.z = 0.68;
      stair.castShadow = true;
      fob.add(stair);
      // Stair roof cover
      const stairRoof = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.16, 1.7), roofMat);
      stairRoof.position.set(dp.x - 4.4, 4.45, dp.z);
      stairRoof.rotation.z = 0.68;
      fob.add(stairRoof);
    });

    sceneParent.add(fob);
  }

  function init3D(scene, state) {
    const S = window.RailTycoon.Sites;
    rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Dark Railway Yard Gravel Ballast Ground
    const yardC = S.to3D(700, -85, -0.02);
    const yard = new THREE.Mesh(
      new THREE.BoxGeometry(170, 0.12, 31),
      new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.96 })
    );
    yard.position.set(yardC.x, -0.01, yardC.z);
    yard.receiveShadow = true;
    rootGroup.add(yard);

    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.92 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });
    const oheMastMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.4 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });

    // Build all 4 Broad-Gauge Tracks (Sleepers + Twin Steel Rails + Indian Railways 25kV OHE Masts & Catenary!)
    PLATFORMS.forEach(p => {
      const tz = S.to3D(0, p.trackY, 0).z;

      // Gravel track bed ridge
      const bed = new THREE.Mesh(
        new THREE.BoxGeometry(170, 0.22, 3.3),
        new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 })
      );
      bed.position.set(0, 0.1, tz);
      bed.receiveShadow = true;
      rootGroup.add(bed);

      // Sleepers (Ties) along the entire track
      const sleeperGeo = new THREE.BoxGeometry(0.32, 0.12, 2.35);
      for (let sx = -78; sx <= 78; sx += 1.35) {
        const sl = new THREE.Mesh(sleeperGeo, sleeperMat);
        sl.position.set(sx, 0.22, tz);
        rootGroup.add(sl);
      }

      // Twin Gleaming Broad-Gauge Steel Rails
      [-0.78, 0.78].forEach(rz => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(170, 0.14, 0.12), railMat);
        rail.position.set(0, 0.32, tz + rz);
        rootGroup.add(rail);
      });

      // Authentic Indian Railways 25kV Overhead Electric (OHE) Catenary Wire & Masts
      const wire = new THREE.Mesh(new THREE.BoxGeometry(168, 0.04, 0.04), wireMat);
      wire.position.set(0, 4.45, tz);
      rootGroup.add(wire);

      [-30, -10, 10, 30].forEach(mx => {
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.0, 0.22), oheMastMat);
        mast.position.set(mx, 2.5, tz - 1.55);
        mast.castShadow = true;
        rootGroup.add(mast);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.85), oheMastMat);
        arm.position.set(mx, 4.55, tz - 0.65);
        rootGroup.add(arm);
      });
    });

    // Build 3D Foot Overbridge spanning across all 4 tracks
    buildFootOverbridge3D(rootGroup);

    dynamicGroup = new THREE.Group();
    rootGroup.add(dynamicGroup);
    rebuildDynamicPlatforms(state);
  }

  function rebuildDynamicPlatforms(state) {
    if (!dynamicGroup) return;
    if (state.platformsUnlocked === lastUnlockedCount) return;
    lastUnlockedCount = state.platformsUnlocked;
    while (dynamicGroup.children.length) dynamicGroup.remove(dynamicGroup.children[0]);

    const S = window.RailTycoon.Sites;
    const unlockedMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
    const lockedMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });

    PLATFORMS.forEach(p => {
      const unlocked = p.index < state.platformsUnlocked;
      const c = S.to3D(710, p.deckY + 22, 0);
      const platW = 1260 / S.SCALE;
      const platD = 44 / S.SCALE;

      // Elevated 3D Concrete Platform Deck
      const deck = new THREE.Mesh(new THREE.BoxGeometry(platW, 0.72, platD), unlocked ? unlockedMat : lockedMat);
      deck.position.set(c.x, 0.36, c.z);
      deck.castShadow = true;
      deck.receiveShadow = true;
      dynamicGroup.add(deck);

      // Iconic Yellow Tactile Safety Line along Track Edge
      const strip = new THREE.Mesh(new THREE.BoxGeometry(platW, 0.05, 0.24), yellowMat);
      strip.position.set(c.x, 0.74, c.z - platD / 2 + 0.24);
      dynamicGroup.add(strip);

      // 3D Indian Railways Yellow Station Name Board ("PF-1 • VIJAYAWADA") on Twin Poles!
      const boardPos = S.to3D(240, p.deckY + 22, 0);
      [-1.8, 1.8].forEach(ox => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), poleMat);
        pole.position.set(boardPos.x + ox, 1.8, boardPos.z);
        dynamicGroup.add(pole);
      });
      const bTex = S.makeSignTexture("#facc15", "#111827", "#111827", `PF-${p.index + 1} VIJAYAWADA`, "విజయవాడ జంక్షన్", 384, 128);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 1.25, 0.16),
        new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.35 })
      );
      board.position.set(boardPos.x, 2.35, boardPos.z);
      board.castShadow = true;
      dynamicGroup.add(board);

      // 3D Railway Signal Post at East End (Glowing Green if Unlocked, Red if Locked)
      const sigP = S.to3D(1305, p.deckY + 14, 0);
      const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), poleMat);
      sPole.position.set(sigP.x, 2.4, sigP.z);
      dynamicGroup.add(sPole);
      const sHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.45), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      sHead.position.set(sigP.x, 4.1, sigP.z);
      dynamicGroup.add(sHead);
      const sigLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 10),
        new THREE.MeshBasicMaterial({ color: unlocked ? 0x22c55e : 0xef4444 })
      );
      sigLight.position.set(sigP.x - 0.25, unlocked ? 4.35 : 3.85, sigP.z);
      dynamicGroup.add(sigLight);

      // Locked Platform 3D Construction Crates & Steel Pipes (Exact match to Video 13463!)
      if (!unlocked) {
        const pipeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.6, roughness: 0.35 });
        const crateMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
        const pPos = S.to3D(580, p.deckY + 22, 0.72);
        for (let k = 0; k < 3; k++) {
          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 5.2, 10), pipeMat);
          pipe.rotation.z = Math.PI / 2;
          pipe.position.set(pPos.x, 0.96 + (k === 2 ? 0.38 : 0), pPos.z + (k === 0 ? -0.28 : (k === 1 ? 0.28 : 0)));
          pipe.castShadow = true;
          dynamicGroup.add(pipe);
        }
        const cPos = S.to3D(690, p.deckY + 22, 0.72);
        const cr = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.3), crateMat);
        cr.position.set(cPos.x, 1.28, cPos.z);
        cr.castShadow = true;
        dynamicGroup.add(cr);
      }
    });
  }

  function update3D(state) {
    rebuildDynamicPlatforms(state);
  }

  function drawOverlay(ctx, state, projectFn) {
    const S = window.RailTycoon.Sites;
    PLATFORMS.forEach(p => {
      if (p.index < state.platformsUnlocked) return;
      const c = S.to3D(780, p.deckY + 22, 2.1);
      const pt = projectFn(c.x, c.y, c.z);
      if (!pt) return;
      ctx.fillStyle = "rgba(30, 58, 138, 0.92)";
      ctx.beginPath(); ctx.roundRect(pt.x - 86, pt.y - 13, 172, 26, 8); ctx.fill();
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`🔒 UNLOCK PF-${p.index + 1} (₹${p.unlockCost.toLocaleString("en-IN")})`, pt.x, pt.y + 4);
      ctx.textAlign = "left";
    });
  }

  return { PLATFORMS, hitTestPlatform, unlockPlatform, openPlatformModal, init3D, update3D, drawOverlay };
})();
