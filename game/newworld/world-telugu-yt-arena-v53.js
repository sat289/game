import * as THREE from "three";

/**
 * 🎮🔥 SHERU BHAI CITY — v53 TELUGU YOUTUBERS GAMING ARENA (`YT_GAMING_ARENA`)
 * 8 Animated 3D Telugu Gaming YouTubers playing a live 4v4 Free Fire / Esports match together:
 *  Team Alpha (Left):  Dhanu Dino • Munna Bhai • Dhanush FF • Madhu Pennem
 *  Team Omega (Right): DMN Dheeraj • TPG Sidhu • Telugu Gaming Zone • Dragonboy Gaming
 * Features:
 *  - Articulated 3D gamer characters seated in RGB chairs wearing headsets, actively playing & celebrating BOOYAH!
 *  - Live-updating giant curved Esports Jumbotron (4v4 score + kill feed + viewer count)
 *  - Center glowing battle stage with spinning golden BOOYAH! trophy & sweeping RGB spotlights
 *  - Animated cheering crowd bleachers & drive-in neon arch connected to the Outer Ring Road
 */
export const v53TeluguYtArenaMethods = {
  _createYtGamerCharacter({ shirtHex, headsetHex, skinHex = 0xf1c27d }) {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshLambertMaterial({ color: skinHex });
    const shirtMat = new THREE.MeshLambertMaterial({ color: shirtHex });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const hairMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
    const headsetMat = new THREE.MeshBasicMaterial({ color: headsetHex });

    // Seated Legs (thighs forward + shins down)
    [-0.17, 0.17].forEach((lx) => {
      const thigh = new THREE.Mesh(this._boxGeo(0.22, 0.2, 0.62), pantsMat);
      thigh.position.set(lx, 0.66, 0.24);
      const shin = new THREE.Mesh(this._boxGeo(0.2, 0.56, 0.2), pantsMat);
      shin.position.set(lx, 0.34, 0.52);
      g.add(thigh, shin);
    });

    // Upper Body Pivot (leans forward into gameplay!)
    const upper = new THREE.Group();
    upper.position.set(0, 0.78, 0);

    const torso = new THREE.Mesh(this._boxGeo(0.66, 0.82, 0.38), shirtMat);
    torso.position.y = 0.42;
    upper.add(torso);

    // Head + Hair + Glowing Gaming Headset
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 0.98, 0);
    const head = new THREE.Mesh(this._boxGeo(0.46, 0.46, 0.46), skinMat);
    const hair = new THREE.Mesh(this._boxGeo(0.5, 0.18, 0.5), hairMat);
    hair.position.y = 0.22;
    const band = new THREE.Mesh(this._boxGeo(0.58, 0.08, 0.12), headsetMat);
    band.position.y = 0.26;
    const earL = new THREE.Mesh(this._boxGeo(0.12, 0.24, 0.22), headsetMat);
    earL.position.set(-0.28, 0.02, 0);
    const earR = new THREE.Mesh(this._boxGeo(0.12, 0.24, 0.22), headsetMat);
    earR.position.set(0.28, 0.02, 0);
    const mic = new THREE.Mesh(this._boxGeo(0.05, 0.05, 0.26), headsetMat);
    mic.position.set(-0.22, -0.1, 0.22);
    headGrp.add(head, hair, band, earL, earR, mic);
    upper.add(headGrp);

    // Articulated Left & Right Arms (reaching forward to keyboard/mouse or raised for BOOYAH!)
    const armL = new THREE.Group();
    armL.position.set(-0.42, 0.72, 0.05);
    const armLMesh = new THREE.Mesh(this._boxGeo(0.18, 0.58, 0.18), shirtMat);
    armLMesh.position.y = -0.24;
    const handL = new THREE.Mesh(this._boxGeo(0.16, 0.16, 0.16), skinMat);
    handL.position.y = -0.55;
    armL.add(armLMesh, handL);
    armL.rotation.x = -1.18;

    const armR = new THREE.Group();
    armR.position.set(0.42, 0.72, 0.05);
    const armRMesh = new THREE.Mesh(this._boxGeo(0.18, 0.58, 0.18), shirtMat);
    armRMesh.position.y = -0.24;
    const handR = new THREE.Mesh(this._boxGeo(0.16, 0.16, 0.16), skinMat);
    handR.position.y = -0.55;
    armR.add(armRMesh, handR);
    armR.rotation.x = -1.18;

    upper.add(armL, armR);
    g.add(upper);

    return { group: g, upper, headGrp, armL, armR };
  },

  _buildTeluguYtArenaCore(plotId, isOutskirts = true) {
    const arena = new THREE.Group();
    const scale = isOutskirts ? 1.0 : 0.78;
    const content = new THREE.Group();
    content.scale.setScalar(scale);
    arena.add(content);

    // 1. MASSIVE DARK ESPORTS PLATFORM & NEON PERIMETER TRIM
    const baseDeck = new THREE.Mesh(this._boxGeo(48.0, 0.55, 42.0), this.mat.cinemaObsidian);
    baseDeck.position.y = 0.28;
    const neonEdgeL = new THREE.Mesh(
      this._boxGeo(0.55, 0.32, 42.2),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
    );
    neonEdgeL.position.set(-24.0, 0.52, 0);
    const neonEdgeR = new THREE.Mesh(
      this._boxGeo(0.55, 0.32, 42.2),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    neonEdgeR.position.set(24.0, 0.52, 0);
    const neonEdgeF = new THREE.Mesh(
      this._boxGeo(48.4, 0.32, 0.55),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    neonEdgeF.position.set(0, 0.52, 21.0);
    const neonEdgeB = neonEdgeF.clone();
    neonEdgeB.position.z = -21.0;
    content.add(baseDeck, neonEdgeL, neonEdgeR, neonEdgeF, neonEdgeB);

    // 2. ELEVATED 4v4 BATTLE STAGE + CENTER GLOWING RING & SPINNING BOOYAH TROPHY!
    const stage = new THREE.Mesh(this._boxGeo(30.0, 0.9, 24.0), this.mat.mansionBlackMarble);
    stage.position.set(0, 0.95, -1.5);
    const stageRim = new THREE.Mesh(
      this._boxGeo(30.5, 0.16, 24.5),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    stageRim.position.set(0, 1.4, -1.5);
    content.add(stage, stageRim);

    // Center Battle Ring + Golden BOOYAH! Trophy
    const centerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.6, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(0, 1.46, -1.5);
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.45, 1.4, 14),
      this.mat.mansionBlackMarble
    );
    pedestal.position.set(0, 2.1, -1.5);

    const trophy = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.45, 1.45, 12), this.mat.mansionGoldTrim);
    cup.position.y = 1.05;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.6, 0.6, 10), this.mat.mansionGoldTrim);
    stem.position.y = 0.25;
    const starTop = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    starTop.position.y = 2.15;
    trophy.add(cup, stem, starTop);
    trophy.position.set(0, 2.85, -1.5);
    content.add(centerRing, pedestal, trophy);

    // 3. GIANT LIVE-UPDATING ESPORTS JUMBOTRON (4v4 FREE FIRE MATCH SCORE + KILL FEED!)
    const jCanvas = document.createElement("canvas");
    jCanvas.width = 512;
    jCanvas.height = 200;
    const jCtx = jCanvas.getContext("2d");
    const jTex = new THREE.CanvasTexture(jCanvas);
    const jMat = new THREE.MeshBasicMaterial({ map: jTex });

    const drawJumbotron = (alphaPts, omegaPts, headline, subline, isBooyah = false) => {
      const grad = jCtx.createLinearGradient(0, 0, 512, 200);
      grad.addColorStop(0, isBooyah ? "#422006" : "#081226");
      grad.addColorStop(0.5, isBooyah ? "#713f12" : "#111827");
      grad.addColorStop(1, isBooyah ? "#450a0a" : "#1e1b4b");
      jCtx.fillStyle = grad;
      jCtx.fillRect(0, 0, 512, 200);

      jCtx.strokeStyle = isBooyah ? "#facc15" : "#38bdf8";
      jCtx.lineWidth = 6;
      jCtx.strokeRect(5, 5, 502, 190);

      jCtx.fillStyle = "#ef4444";
      jCtx.fillRect(18, 16, 130, 26);
      jCtx.fillStyle = "#ffffff";
      jCtx.font = "bold 15px sans-serif";
      jCtx.textAlign = "center";
      jCtx.fillText("LIVE 4v4 LAN", 83, 34);

      jCtx.fillStyle = "#fde047";
      jCtx.font = "bold 16px sans-serif";
      jCtx.textAlign = "right";
      jCtx.fillText("TELUGU YOUTUBERS ARENA", 492, 34);

      jCtx.textAlign = "center";
      jCtx.fillStyle = "#38bdf8";
      jCtx.font = "bold 20px sans-serif";
      jCtx.fillText("TEAM DHANU", 118, 76);
      jCtx.fillStyle = "#ffffff";
      jCtx.font = "bold 46px sans-serif";
      jCtx.fillText(String(alphaPts), 118, 124);

      jCtx.fillStyle = "#facc15";
      jCtx.font = "bold 26px sans-serif";
      jCtx.fillText("VS", 256, 112);

      jCtx.fillStyle = "#fb7185";
      jCtx.font = "bold 20px sans-serif";
      jCtx.fillText("TEAM MUNNA", 394, 76);
      jCtx.fillStyle = "#ffffff";
      jCtx.font = "bold 46px sans-serif";
      jCtx.fillText(String(omegaPts), 394, 124);

      jCtx.fillStyle = isBooyah ? "#fde047" : "#4ade80";
      jCtx.font = "bold 22px sans-serif";
      jCtx.fillText(headline, 256, 162);

      jCtx.fillStyle = "#cbd5e1";
      jCtx.font = "bold 14px sans-serif";
      jCtx.fillText(subline, 256, 185);
      jTex.needsUpdate = true;
    };
    drawJumbotron(3, 3, "DHANU DINO vs MUNNA BHAI LIVE!", "8 TELUGU YOUTUBERS PLAYING • STGAMES.ONLINE", false);

    // Dual Pillar Support + Jumbotron Screen
    [-10.5, 10.5].forEach((px) => {
      const pillar = new THREE.Mesh(this._boxGeo(1.3, 15.8, 1.3), this.mat.cinemaObsidian);
      pillar.position.set(px, 8.1, -16.2);
      const strip = new THREE.Mesh(this._boxGeo(0.28, 15.2, 1.42), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      strip.position.set(px, 8.1, -16.2);
      content.add(pillar, strip);
    });
    const jFrame = new THREE.Mesh(this._boxGeo(23.2, 9.6, 1.1), this.mat.cinemaObsidian);
    jFrame.position.set(0, 12.2, -16.2);
    const jScreen = new THREE.Mesh(new THREE.PlaneGeometry(22.2, 8.8), jMat);
    jScreen.position.set(0, 12.2, -15.6);
    const jScreenBack = jScreen.clone();
    jScreenBack.rotation.y = Math.PI;
    jScreenBack.position.z = -16.8;
    content.add(jFrame, jScreen, jScreenBack);

    // 4. ALL 8 TELUGU YOUTUBERS — SEATED IN 4v4 RGB GAMING PODS & ACTIVELY PLAYING!
    const creators = [
      // Left Squad (Facing +X toward center stage)
      { name: "🦖 DHANU DINO", sub: "TELUGU GAMING FF", side: -1, row: 0, shirt: 0x06b6d4, accent: 0x38bdf8 },
      { name: "🔥 MUNNA BHAI", sub: "MBG ARMY", side: -1, row: 1, shirt: 0xef4444, accent: 0xfacc15 },
      { name: "⚡ DHANUSH FF", sub: "DHANUSH FF GAMER", side: -1, row: 2, shirt: 0xa855f7, accent: 0x38bdf8 },
      { name: "🎯 MADHU PENNEM", sub: "MADHU GAMING", side: -1, row: 3, shirt: 0x22c55e, accent: 0xfde047 },
      // Right Squad (Facing -X toward center stage)
      { name: "🔥 DMN DHEERAJ", sub: "DMN ARMY", side: 1, row: 0, shirt: 0xf97316, accent: 0x38bdf8 },
      { name: "💎 TPG SIDHU", sub: "TPG GAMING", side: 1, row: 1, shirt: 0x2563eb, accent: 0x67e8f9 },
      { name: "🎮 TELUGU GAMING ZONE", sub: "TGZ ESPORTS", side: 1, row: 2, shirt: 0xeab308, accent: 0xf43f5e },
      { name: "🐉 DRAGONBOY GAMING", sub: "DRAGONBOY FF", side: 1, row: 3, shirt: 0xec4899, accent: 0xfacc15 }
    ];

    const gamerActors = [];
    const rowZs = [-9.0, -4.0, 1.0, 6.0];

    creators.forEach((cr, idx) => {
      const pod = new THREE.Group();
      const px = cr.side * 9.8;
      const pz = rowZs[cr.row];
      pod.position.set(px, 1.4, pz);
      pod.rotation.y = cr.side < 0 ? Math.PI / 2 : -Math.PI / 2;

      const accentMat = new THREE.MeshBasicMaterial({ color: cr.accent });

      // Glowing RGB Pod Base
      const podPad = new THREE.Mesh(this._boxGeo(3.6, 0.16, 4.0), this.mat.mansionBlackMarble);
      podPad.position.y = 0.08;
      const podTrim = new THREE.Mesh(this._boxGeo(3.75, 0.1, 4.15), accentMat);
      podTrim.position.y = 0.05;
      pod.add(podPad, podTrim);

      // RGB Gaming Chair
      const chairSeat = new THREE.Mesh(this._boxGeo(0.95, 0.16, 0.9), this.mat.cinemaObsidian);
      chairSeat.position.set(0, 0.62, -0.58);
      const chairBack = new THREE.Mesh(this._boxGeo(0.92, 1.48, 0.18), this.mat.cinemaObsidian);
      chairBack.position.set(0, 1.36, -1.0);
      const chairStripe = new THREE.Mesh(this._boxGeo(0.24, 1.38, 0.21), accentMat);
      chairStripe.position.set(0, 1.36, -1.0);
      const chairPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.42, 0.56, 8), this.mat.stoneDark);
      chairPost.position.set(0, 0.3, -0.58);
      pod.add(chairSeat, chairBack, chairStripe, chairPost);

      // Gaming Desk + Dual Glowing Monitors + RGB Keyboard & PC Tower
      const deskTop = new THREE.Mesh(this._boxGeo(2.85, 0.14, 1.15), this.mat.cinemaObsidian);
      deskTop.position.set(0, 1.12, 0.85);
      const deskStrip = new THREE.Mesh(this._boxGeo(2.9, 0.08, 1.2), accentMat);
      deskStrip.position.set(0, 1.07, 0.85);
      [-1.25, 1.25].forEach((lx) => {
        const leg = new THREE.Mesh(this._boxGeo(0.14, 1.05, 0.95), this.mat.stoneDark);
        leg.position.set(lx, 0.56, 0.85);
        pod.add(leg);
      });

      const screenMat = new THREE.MeshBasicMaterial({ color: cr.accent });
      const monL = new THREE.Mesh(this._boxGeo(1.05, 0.68, 0.08), this.mat.cinemaObsidian);
      monL.position.set(-0.55, 1.62, 1.12);
      monL.rotation.y = 0.22;
      const scrL = new THREE.Mesh(this._boxGeo(0.95, 0.58, 0.09), screenMat);
      scrL.position.set(-0.55, 1.62, 1.10);
      scrL.rotation.y = 0.22;

      const monR = new THREE.Mesh(this._boxGeo(1.05, 0.68, 0.08), this.mat.cinemaObsidian);
      monR.position.set(0.55, 1.62, 1.12);
      monR.rotation.y = -0.22;
      const scrR = new THREE.Mesh(this._boxGeo(0.95, 0.58, 0.09), screenMat);
      scrR.position.set(0.55, 1.62, 1.10);
      scrR.rotation.y = -0.22;

      const kb = new THREE.Mesh(this._boxGeo(0.75, 0.06, 0.26), accentMat);
      kb.position.set(-0.12, 1.22, 0.62);
      const pcCase = new THREE.Mesh(this._boxGeo(0.42, 0.72, 0.65), this.mat.cinemaObsidian);
      pcCase.position.set(1.16, 1.54, 0.85);
      const pcGlow = new THREE.Mesh(this._boxGeo(0.44, 0.52, 0.16), accentMat);
      pcGlow.position.set(1.16, 1.54, 0.65);

      pod.add(deskTop, deskStrip, monL, scrL, monR, scrR, kb, pcCase, pcGlow);

      // Animated 3D YouTuber Character seated and actively playing!
      const gamer = this._createYtGamerCharacter({ shirtHex: cr.shirt, headsetHex: cr.accent });
      gamer.group.position.set(0, 0.12, -0.54);
      pod.add(gamer.group);

      // Floating Channel Nameplate right above each YouTuber!
      const tag = this._createNameSign(cr.name, cr.sub, false);
      tag.position.set(0, 3.65, -0.25);
      tag.scale.setScalar(0.68);
      pod.add(tag);

      content.add(pod);
      gamerActors.push({
        idx,
        name: cr.name,
        side: cr.side,
        upper: gamer.upper,
        headGrp: gamer.headGrp,
        armL: gamer.armL,
        armR: gamer.armR,
        screenMat,
        baseAccent: cr.accent,
        phase: idx * 0.95
      });
    });

    // 5. ANIMATED CHEERING FAN BLEACHERS (Left & Right Sides!)
    const crowdActors = [];
    [-19.5, 19.5].forEach((bx, sideIdx) => {
      const stand1 = new THREE.Mesh(this._boxGeo(4.2, 1.6, 26.0), this.mat.stoneDark);
      stand1.position.set(bx, 1.1, -1.5);
      const stand2 = new THREE.Mesh(this._boxGeo(2.4, 3.0, 26.0), this.mat.cinemaObsidian);
      stand2.position.set(bx + (sideIdx === 0 ? -1.1 : 1.1), 1.8, -1.5);
      content.add(stand1, stand2);

      const fanShirts = [this.mat.mobileBlue, this.mat.oyoRed, this.mat.wallGold, this.mat.medGreen, this.mat.cinemaNeonCyan];
      for (let f = 0; f < 5; f++) {
        const fan = this._createCharacter({
          shirtMat: fanShirts[(f + sideIdx * 2) % fanShirts.length],
          pantsMat: this.mat.darkPants,
          scale: 0.9
        });
        const fz = -10.5 + f * 4.8;
        const fx = bx + (sideIdx === 0 ? 0.6 : -0.6);
        fan.position.set(fx, 1.95, fz);
        fan.rotation.y = sideIdx === 0 ? Math.PI / 2 : -Math.PI / 2;
        content.add(fan);
        crowdActors.push({ mesh: fan, baseY: 1.95, phase: f * 1.1 + sideIdx * 2.1 });
      }
    });

    // 6. 4 CORNER SWEEPING RGB STAGE SPOTLIGHTS + FRONT NEON ENTRANCE ARCH
    const spotlights = [];
    [[-16, -12, 0x38bdf8], [16, -12, 0xf43f5e], [-16, 10, 0xa855f7], [16, 10, 0xfacc15]].forEach(([sx, sz, col]) => {
      const tower = new THREE.Mesh(this._boxGeo(0.7, 11.5, 0.7), this.mat.stoneDark);
      tower.position.set(sx, 6.0, sz);
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(2.8, 12.0, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.set(sx * 0.65, 6.0, sz * 0.65);
      beam.rotation.z = sx < 0 ? -0.42 : 0.42;
      content.add(tower, beam);
      spotlights.push(beam);
    });

    // Front Neon Entrance Arch
    [-7.2, 7.2].forEach((ax) => {
      const col = new THREE.Mesh(this._boxGeo(1.1, 8.2, 1.1), this.mat.cinemaObsidian);
      col.position.set(ax, 4.4, 19.6);
      const colNeon = new THREE.Mesh(this._boxGeo(0.28, 7.8, 1.22), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      colNeon.position.set(ax, 4.4, 19.6);
      content.add(col, colNeon);
    });
    const archBar = new THREE.Mesh(this._boxGeo(16.0, 1.4, 1.3), this.mat.cinemaObsidian);
    archBar.position.set(0, 8.6, 19.6);
    const archNeon = new THREE.Mesh(this._boxGeo(15.6, 0.28, 1.42), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    archNeon.position.set(0, 9.25, 19.6);
    content.add(archBar, archNeon);

    const simState = {
      trophy,
      gamerActors,
      crowdActors,
      spotlights,
      drawJumbotron,
      alphaPts: 3,
      omegaPts: 3,
      timer: 0,
      celebrateIdx: -1,
      celebrateTimer: 0
    };

    const tickArena = (dt, elapsed) => {
      // Spin center BOOYAH! trophy & hover gently
      simState.trophy.rotation.y += dt * 1.9;
      simState.trophy.position.y = 2.85 + Math.sin(elapsed * 3.0) * 0.22;

      // Sweep RGB stage spotlights
      for (let i = 0; i < simState.spotlights.length; i++) {
        simState.spotlights[i].rotation.x = Math.sin(elapsed * 1.4 + i * 1.6) * 0.28;
      }

      // Cheer crowd bouncing on bleachers
      for (let i = 0; i < simState.crowdActors.length; i++) {
        const c = simState.crowdActors[i];
        c.mesh.position.y = c.baseY + Math.abs(Math.sin(elapsed * 5.2 + c.phase)) * 0.36;
      }

      // Live Esports Jumbotron kill-feed & BOOYAH! cycle
      if (simState.celebrateTimer > 0) {
        simState.celebrateTimer = Math.max(0, simState.celebrateTimer - dt);
        if (simState.celebrateTimer === 0) simState.celebrateIdx = -1;
      }

      simState.timer += dt;
      if (simState.timer >= 4.0) {
        simState.timer = 0;
        const highlights = [
          { idx: 0, side: -1, booyah: false, msg: "DHANU DINO ONE-TAP HEADSHOT!" },
          { idx: 1, side: -1, booyah: false, msg: "MUNNA BHAI TRIPLE KILL!" },
          { idx: 2, side: -1, booyah: true,  msg: "DHANUSH FF CLUTCH BOOYAH!" },
          { idx: 3, side: -1, booyah: false, msg: "MADHU PENNEM SNIPER SHOT!" },
          { idx: 4, side: 1,  booyah: false, msg: "DMN DHEERAJ SQUAD WIPE!" },
          { idx: 5, side: 1,  booyah: false, msg: "TPG SIDHU DRAG HEADSHOT!" },
          { idx: 6, side: 1,  booyah: true,  msg: "TELUGU GAMING ZONE BOOYAH!" },
          { idx: 7, side: 1,  booyah: false, msg: "DRAGONBOY GAMING DOUBLE KILL!" }
        ];
        const ev = highlights[Math.floor(Math.random() * highlights.length)];
        if (ev.side < 0) simState.alphaPts++;
        else simState.omegaPts++;
        if (simState.alphaPts > 12 || simState.omegaPts > 12) {
          simState.alphaPts = 1;
          simState.omegaPts = 1;
        }
        simState.celebrateIdx = ev.idx;
        simState.celebrateTimer = 2.6;
        const viewers = (42 + Math.floor(Math.random() * 19)) + "." + Math.floor(Math.random() * 9) + "K";
        simState.drawJumbotron(
          simState.alphaPts,
          simState.omegaPts,
          ev.msg,
          `WATCHING LIVE: ${viewers} • 4v4 TELUGU CREATORS CLASH`,
          ev.booyah
        );
      }

      // Animate all 8 YouTuber Characters actively playing or celebrating BOOYAH!
      for (let i = 0; i < simState.gamerActors.length; i++) {
        const ga = simState.gamerActors[i];
        const isWinner = simState.celebrateIdx === ga.idx && simState.celebrateTimer > 0;
        if (isWinner) {
          // Throw BOTH arms up in BOOYAH! celebration!
          ga.upper.rotation.x = -0.14;
          ga.armL.rotation.x = -2.95 + Math.sin(elapsed * 14) * 0.25;
          ga.armR.rotation.x = -2.95 + Math.cos(elapsed * 14) * 0.25;
          ga.headGrp.rotation.y = Math.sin(elapsed * 8) * 0.35;
          ga.screenMat.color.setHex(0xfef08a);
        } else {
          // Focused gaming posture: leaning in + rapid tapping/aiming arms + screen scan!
          ga.upper.rotation.x = 0.22 + Math.sin(elapsed * 3.8 + ga.phase) * 0.06;
          ga.armL.rotation.x = -1.16 + Math.sin(elapsed * 11.5 + ga.phase) * 0.16;
          ga.armR.rotation.x = -1.16 + Math.cos(elapsed * 12.8 + ga.phase) * 0.18;
          ga.headGrp.rotation.y = Math.sin(elapsed * 2.4 + ga.phase) * 0.22;
          ga.screenMat.color.setHex(ga.baseAccent);
        }
      }
    };

    return { group: arena, tickArena };
  },

  /**
   * Permanent North-West Outskirts Mega Landmark (`YT_GAMING_ARENA`)
   * Open NW scenic spot — zero overlap with Beach, Airport, Temple, or Araku hills!
   */
  _buildOutskirtsTeluguYtArena(ringRadius) {
    const ax = -(ringRadius + 46);
    const az = -(ringRadius + 56);
    this.ytArenaPos = { x: ax, z: az };

    const { group, tickArena } = this._buildTeluguYtArenaCore("YT_GAMING_ARENA", true);
    group.position.set(ax, 0, az);

    // Wide Paved Esports Access Boulevard connecting South straight to the North Outer Ring Road!
    const roadLen = 40;
    const accessRoad = new THREE.Mesh(this._boxGeo(8.0, 0.12, roadLen), this.mat.road);
    accessRoad.position.set(0, 0.04, 21 + roadLen / 2);
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.28, roadLen - 2), this.mat.stripe);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.12, 21 + roadLen / 2);
    group.add(accessRoad, dash);

    // Towering Floating Arena Sign
    const topSign = this._createNameSign(
      "🎮 TELUGU YOUTUBERS GAMING ARENA",
      "DHANU DINO • MUNNA BHAI • DHANUSH FF & 5 MORE LIVE!",
      true
    );
    topSign.position.set(0, 21.8, -6);
    group.add(topSign);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(50, 22, 44), this.mat.invisibleHitbox);
    hit.position.set(0, 11, 0);
    hit.userData.plotId = "YT_GAMING_ARENA";
    this.plotHitboxes.push(hit);
    group.add(hit);

    this.cityGroup.add(group);
    this.ytArenaSim = { tickArena };
  },

  /**
   * Optional 16-Plot City Grid Landmark (`telugu_yt_arena`) for Admin Builder!
   */
  _buildSixteenPlotTeluguYtArena(plotId, ownerName) {
    const { group, tickArena } = this._buildTeluguYtArenaCore(plotId, false);
    this.landmarkActors.push({
      plotId,
      update: tickArena
    });
    return group;
  }
};
