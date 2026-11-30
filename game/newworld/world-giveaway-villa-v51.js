import * as THREE from "three";

/**
 * 🏰🎉 SHERU BHAI CITY — v51 GRAND GIVEAWAY VILLA (16-PLOT ULTRA-LUXURY LANDMARK)
 * Matches the 360° Grand Giveaway Villa design:
 *  - Front: 4 Tall White-Gold Columns, Glass Atrium, Dual Fountains, Circular Driveway & Supercars
 *  - Rear: 3-Tier Infinity Pool, Wooden Yacht Dock + Luxury White Yacht, RGB Party Stage, Glass Elevator
 *  - Left Side: Cascading Balcony Waterfall + Full Outdoor Basketball Court
 *  - Right Side: Glass Supercar Showcase Garage + Outdoor Wooden Cabanas
 *  - Roof: Helipad + Animated Spinning Helicopter!
 */
export const v51GiveawayVillaMethods = {
  _buildSixteenPlotGiveawayVilla(plotId, ownerName) {
    const grp = new THREE.Group();
    const W = this.SIXTEEN_PLOT_WIDTH || 39.8;
    const D = this.SIXTEEN_PLOT_WIDTH || 39.8;

    // 1. ESTATE GROUND, LUSH LAWN & PERIMETER WALL
    const lawn = new THREE.Mesh(this._boxGeo(W, 0.34, D), this.mat.turf);
    lawn.position.y = 0.17;
    grp.add(lawn);

    // Front Circular Driveway + Stone Entry
    const driveRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 7.6, 28, 1, 0, Math.PI),
      this.mat.tarmacGrey
    );
    driveRing.rotation.x = -Math.PI / 2;
    driveRing.position.set(0, 0.37, 11.2);
    const frontApron = new THREE.Mesh(this._boxGeo(18.0, 0.08, 5.4), this.mat.mansionCreamMarble);
    frontApron.position.set(0, 0.37, 8.8);
    grp.add(driveRing, frontApron);

    // 2. MAIN 3-STORY BLACK & WHITE MARBLE MANSION + GOLD TRIM
    const mainCore = new THREE.Mesh(this._boxGeo(18.4, 9.6, 12.2), this.mat.mansionCreamMarble);
    mainCore.position.set(0, 5.1, -0.8);
    const blackMarbleCenter = new THREE.Mesh(this._boxGeo(7.6, 10.6, 12.8), this.mat.mansionBlackMarble);
    blackMarbleCenter.position.set(0, 5.6, -0.6);
    const goldRoofCrown = new THREE.Mesh(this._boxGeo(19.0, 0.42, 12.8), this.mat.mansionGoldTrim);
    goldRoofCrown.position.set(0, 10.1, -0.8);
    const lobbyGlass = new THREE.Mesh(this._boxGeo(6.4, 9.2, 13.0), this.mat.mansionWarmGlow);
    lobbyGlass.position.set(0, 5.0, -0.5);
    grp.add(mainCore, blackMarbleCenter, goldRoofCrown, lobbyGlass);

    // 4 Grand Front Fluted White & Gold Columns
    [-3.1, -1.6, 1.6, 3.1].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 9.4, 12), this.mat.wallWhite);
      col.position.set(cx, 5.0, 6.0);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.42, 12), this.mat.mansionGoldTrim);
      cap.position.set(cx, 9.7, 6.0);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.42, 12), this.mat.mansionGoldTrim);
      base.position.set(cx, 0.55, 6.0);
      grp.add(col, cap, base);
    });

    // Left & Right Cantilevered Balconies with Warm Interior Glow
    [-6.6, 6.6].forEach((bx) => {
      for (let fl = 0; fl < 2; fl++) {
        const y = 3.4 + fl * 3.4;
        const slab = new THREE.Mesh(this._boxGeo(5.8, 0.34, 13.2), this.mat.wallWhite);
        slab.position.set(bx, y, -0.6);
        const glowWin = new THREE.Mesh(this._boxGeo(5.0, 2.4, 12.6), this.mat.mansionWarmGlow);
        glowWin.position.set(bx, y + 1.35, -0.6);
        grp.add(slab, glowWin);
      }
    });

    // 3. FRONT DUAL ANIMATED FOUNTAINS + LUXURY SUPERCARS ON DRIVEWAY
    const frontJets = [];
    [-5.6, 5.6].forEach((fx) => {
      const basin = new THREE.Mesh(this._boxGeo(3.6, 0.5, 2.0), this.mat.mansionBlackMarble);
      basin.position.set(fx, 0.6, 7.6);
      const water = new THREE.Mesh(this._boxGeo(3.2, 0.16, 1.6), this.mat.cinemaNeonCyan);
      water.position.set(fx, 0.86, 7.6);
      grp.add(basin, water);
      [-0.8, 0, 0.8].forEach((jx) => {
        const jet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.14, 1.8, 8),
          new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.9 })
        );
        jet.position.set(fx + jx, 1.7, 7.6);
        grp.add(jet);
        frontJets.push(jet);
      });
    });

    // 3 Luxury Supercars parked on circular driveway
    const superCarSpots = [
      { x: -7.4, z: 13.4, rot: 0.4, mat: this.mat.audiWhite },
      { x: 6.8, z: 12.6, rot: -0.5, mat: this.mat.mansionBlackMarble },
      { x: 1.8, z: 16.2, rot: Math.PI / 2, mat: this.mat.audiRed }
    ];
    superCarSpots.forEach((sc) => {
      const c = new THREE.Group();
      const b = new THREE.Mesh(this._boxGeo(1.7, 0.56, 3.5), sc.mat);
      b.position.y = 0.45;
      const cab = new THREE.Mesh(this._boxGeo(1.4, 0.46, 1.65), this.mat.glass);
      cab.position.set(0, 0.88, -0.1);
      c.add(b, cab);
      c.position.set(sc.x, 0.36, sc.z);
      c.rotation.y = sc.rot;
      grp.add(c);
    });

    // 4. REAR VIEW: 3-TIER INFINITY POOL + YACHT DOCK & LUXURY YACHT + RGB PARTY STAGE + GLASS ELEVATOR
    const poolTier1 = new THREE.Mesh(this._boxGeo(11.6, 1.4, 5.2), this.mat.cinemaNeonCyan);
    poolTier1.position.set(-2.2, 1.0, -10.0);
    const poolTier2 = new THREE.Mesh(this._boxGeo(11.6, 0.9, 2.2), this.mat.cinemaNeonCyan);
    poolTier2.position.set(-2.2, 0.72, -13.4);
    const yachtWater = new THREE.Mesh(this._boxGeo(18.0, 0.14, 5.2), this.mat.water);
    yachtWater.position.set(-2.2, 0.36, -16.8);
    const dock = new THREE.Mesh(this._boxGeo(11.0, 0.28, 1.8), this.mat.wood);
    dock.position.set(-2.2, 0.48, -14.8);
    grp.add(poolTier1, poolTier2, yachtWater, dock);

    // Luxury White Yacht moored at Rear Dock
    const yacht = new THREE.Group();
    const hull = new THREE.Mesh(this._boxGeo(2.6, 0.9, 6.8), this.mat.wallWhite);
    hull.position.y = 0.65;
    const deck = new THREE.Mesh(this._boxGeo(2.0, 0.85, 3.6), this.mat.glass);
    deck.position.set(0, 1.4, -0.4);
    const flybridge = new THREE.Mesh(this._boxGeo(1.6, 0.45, 2.0), this.mat.mansionGoldTrim);
    flybridge.position.set(0, 1.95, -0.6);
    yacht.add(hull, deck, flybridge);
    yacht.position.set(-5.2, 0.3, -16.8);
    yacht.rotation.y = Math.PI / 2;
    grp.add(yacht);

    // Colorful RGB Circular Party / DJ Stage on Rear Deck
    const stageBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.35, 20), this.mat.wood);
    stageBase.position.set(7.2, 0.55, -11.4);
    const stageRgb = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 0.12, 20),
      new THREE.MeshBasicMaterial({ color: 0xec4899 })
    );
    stageRgb.position.set(7.2, 0.75, -11.4);
    grp.add(stageBase, stageRgb);

    // 5. LEFT SIDE VIEW: CASCADING BALCONY WATERFALL + FULL OUTDOOR BASKETBALL COURT
    const wfFall = new THREE.Mesh(
      this._boxGeo(0.28, 3.6, 3.4),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 })
    );
    wfFall.position.set(-9.5, 2.2, -0.6);
    const wfPool = new THREE.Mesh(this._boxGeo(3.2, 0.32, 4.4), this.mat.cinemaNeonCyan);
    wfPool.position.set(-10.8, 0.44, -0.6);
    grp.add(wfFall, wfPool);

    // Basketball Court (Left-Front)
    const court = new THREE.Mesh(this._boxGeo(6.4, 0.12, 10.6), this.mat.turf);
    court.position.set(-15.0, 0.4, 8.6);
    const courtWood = new THREE.Mesh(this._boxGeo(5.6, 0.14, 9.6), this.mat.wood);
    courtWood.position.set(-15.0, 0.42, 8.6);
    [-4.2, 4.2].forEach((hz) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 8), this.mat.wallWhite);
      pole.position.set(-15.0, 1.8, 8.6 + hz);
      const board = new THREE.Mesh(this._boxGeo(1.4, 0.9, 0.1), this.mat.wallWhite);
      board.position.set(-15.0, 3.0, 8.6 + hz);
      grp.add(pole, board);
    });
    grp.add(court, courtWood);

    // 6. RIGHT SIDE VIEW: GLASS SUPERCAR SHOWCASE GARAGE + OUTDOOR CABANAS
    const garageRoof = new THREE.Mesh(this._boxGeo(6.8, 0.32, 9.2), this.mat.mansionBlackMarble);
    garageRoof.position.set(13.8, 3.5, 2.6);
    const garageGlass = new THREE.Mesh(this._boxGeo(6.5, 3.1, 8.8), this.mat.glass);
    garageGlass.position.set(13.8, 1.9, 2.6);
    const showCar1 = new THREE.Mesh(this._boxGeo(1.7, 0.62, 3.4), this.mat.audiRed);
    showCar1.position.set(12.6, 0.72, 2.6);
    const showCar2 = new THREE.Mesh(this._boxGeo(1.7, 0.62, 3.4), this.mat.mansionGoldTrim);
    showCar2.position.set(15.0, 0.72, 2.6);
    grp.add(garageRoof, garageGlass, showCar1, showCar2);

    // Outdoor Wooden Pergola Cabana (Right-Rear)
    const cabanaRoof = new THREE.Mesh(this._boxGeo(4.6, 0.24, 5.2), this.mat.wood);
    cabanaRoof.position.set(14.4, 2.8, -8.8);
    [-2.0, 2.0].forEach((px) => {
      [-2.2, 2.2].forEach((pz) => {
        const post = new THREE.Mesh(this._boxGeo(0.22, 2.6, 0.22), this.mat.wood);
        post.position.set(14.4 + px, 1.5, -8.8 + pz);
        grp.add(post);
      });
    });
    grp.add(cabanaRoof);

    // 7. ROOFTOP HELIPAD + BLACK HELICOPTER WITH ANIMATED SPINNING ROTOR!
    const heliPad = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.0, 0.24, 20), this.mat.tarmacGrey);
    heliPad.position.set(-5.8, 10.4, -0.8);
    const heliRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.55, 20), this.mat.mansionGoldTrim);
    heliRing.rotation.x = -Math.PI / 2;
    heliRing.position.set(-5.8, 10.55, -0.8);
    grp.add(heliPad, heliRing);

    const heli = new THREE.Group();
    const hBody = new THREE.Mesh(this._boxGeo(1.5, 1.1, 3.2), this.mat.mansionBlackMarble);
    hBody.position.y = 0.85;
    const hTail = new THREE.Mesh(this._boxGeo(0.32, 0.36, 2.6), this.mat.mansionBlackMarble);
    hTail.position.set(0, 0.95, -2.5);
    const hRotor = new THREE.Mesh(this._boxGeo(4.6, 0.08, 0.22), this.mat.mansionGoldTrim);
    hRotor.position.set(0, 1.55, 0);
    heli.add(hBody, hTail, hRotor);
    heli.position.set(-5.8, 10.55, -0.8);
    grp.add(heli);

    // Register Animations (Spinning Helicopter Rotor + Fountain Jets + RGB Party Stage!)
    this.landmarkActors.push({
      plotId,
      update: (dt, elapsed) => {
        hRotor.rotation.y += dt * 11.0;
        for (let i = 0; i < frontJets.length; i++) {
          const s = 0.72 + Math.sin(elapsed * 5.6 + i * 0.8) * 0.35;
          frontJets[i].scale.y = s;
          frontJets[i].position.y = 0.95 + s * 0.85;
        }
        const hue = (elapsed * 0.28) % 1;
        stageRgb.material.color.setHSL(hue, 0.95, 0.55);
      }
    });

    return grp;
  },

  /**
   * 🎊🎉 MULTI-WINNER PERMANENT GIVEAWAY VILLAS:
   * Renders EVERY winner's 16-Plot Grand Giveaway Villa simultaneously without EVER replacing earlier winners!
   */
  syncGiveawayWinnerVillas(villasList = []) {
    if (!this.winnerVillaGroups) this.winnerVillaGroups = new Map();
    const validIds = new Set();

    (villasList || []).forEach((item, idx) => {
      if (!item || item.x === undefined || item.z === undefined) return;
      const vid = item.id || `wv_${idx}`;
      validIds.add(vid);
      if (this.winnerVillaGroups.has(vid)) return;

      const villa = this._buildSixteenPlotGiveawayVilla(`WINNER_VILLA_${vid}`, item.winnerName || "WINNER");
      const sign = this._createNameSign(
        `🏆 ${item.winnerName || "GIVEAWAY WINNER"}`,
        "🏰 GRAND GIVEAWAY VILLA • WINNER!",
        true
      );
      sign.position.set(0, 15.2, 0);
      villa.add(sign);
      villa.position.set(Number(item.x), 0.08, Number(item.z));
      this.scene.add(villa);
      this.winnerVillaGroups.set(vid, villa);
    });

    // Clean up only if admin explicitly deleted a winner villa
    for (const [vid, grp] of this.winnerVillaGroups.entries()) {
      if (!validIds.has(vid)) {
        this.scene.remove(grp);
        this.winnerVillaGroups.delete(vid);
      }
    }
  },

  spawnGiveawayWinnerVilla(winnerName, worldX, worldZ, celebrate = false, villaId = null) {
    if (!this.winnerVillaGroups) this.winnerVillaGroups = new Map();
    const vid = villaId || `wv_${Date.now().toString(36)}`;
    if (this.winnerVillaGroups.has(vid)) {
      this.scene.remove(this.winnerVillaGroups.get(vid));
      this.winnerVillaGroups.delete(vid);
    }

    const villa = this._buildSixteenPlotGiveawayVilla(`WINNER_VILLA_${vid}`, winnerName || "WINNER");
    const sign = this._createNameSign(
      `🏆 ${winnerName || "GIVEAWAY WINNER"}`,
      "🏰 GRAND GIVEAWAY VILLA • WINNER!",
      true
    );
    sign.position.set(0, 15.2, 0);
    villa.add(sign);
    villa.position.set(worldX, 0.08, worldZ);
    this.scene.add(villa);
    this.winnerVillaGroups.set(vid, villa);

    if (celebrate) {
      villa.scale.set(0.05, 0.05, 0.05);
      let growT = 0;
      const growAnim = () => {
        growT = Math.min(1, growT + 0.032);
        const ease = 1 - Math.pow(1 - growT, 3);
        villa.scale.set(ease, ease, ease);
        if (growT < 1) requestAnimationFrame(growAnim);
      };
      requestAnimationFrame(growAnim);

      this.cameraGoal = {
        target: new THREE.Vector3(worldX, 5.5, worldZ),
        camPos: new THREE.Vector3(worldX + 34, 28, worldZ + 38),
        speed: 0.065
      };

      if (typeof this.setFireworksEnabled === "function") {
        this.setFireworksEnabled(true);
      }
    }
  }
};
