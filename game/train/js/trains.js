window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Trains = (function() {
  // Real Telugu States Railway Routes
  const ROUTES = [
    { id: "vijayawada",   name: "Vijayawada (BZA)",    code: "BZA", ticketPrice: 80,  unlockCost: 0,      ratingReq: 0,   color: "#facc15" },
    { id: "secunderabad", name: "Secunderabad (SC)",   code: "SC",  ticketPrice: 125, unlockCost: 2200,   ratingReq: 20,  color: "#38bdf8" },
    { id: "vizag",        name: "Visakhapatnam (VSKP)",code: "VSKP",ticketPrice: 185, unlockCost: 12000,  ratingReq: 45,  color: "#4ade80" },
    { id: "tirupati",     name: "Tirupati (TPTY)",     code: "TPTY",ticketPrice: 250, unlockCost: 35000,  ratingReq: 75,  color: "#fb923c" },
    { id: "kakinada",     name: "Kakinada Town (CCT)", code: "CCT", ticketPrice: 330, unlockCost: 85000,  ratingReq: 110, color: "#f472b6" },
    { id: "warangal",     name: "Warangal (WL)",       code: "WL",  ticketPrice: 430, unlockCost: 165000, ratingReq: 150, color: "#c084fc" }
  ];

  // Authentic Real Indian Railways Train Models (Detailed 3D Loco + LHB/ICF/Train-18 Coaches!)
  const MODELS = {
    vande_bharat: {
      id: "vande_bharat", name: "Vande Bharat Express", trainNo: "20833",
      locoName: "Train-18 Aero EMU", locoType: "aero", bonusPct: 145, capacity: 24, cost: 5500,
      locoColor: "#f8fafc", coachColor: "#f8fafc", stripeColor: "#f97316", accentColor: "#1d4ed8", roofColor: "#e2e8f0",
      hasACPods: true, aero: true
    },
    rajdhani_lhb: {
      id: "rajdhani_lhb", name: "Secunderabad Rajdhani", trainNo: "12437",
      locoName: "WAP-7 White King", locoType: "wap7", bonusPct: 170, capacity: 28, cost: 14000,
      locoColor: "#f1f5f9", coachColor: "#dc2626", stripeColor: "#e2e8f0", accentColor: "#b91c1c", roofColor: "#cbd5e1",
      hasACPods: true, aero: false
    },
    godavari_icf: {
      id: "godavari_icf", name: "Godavari Express (ICF)", trainNo: "12727",
      locoName: "WAP-4 Electric", locoType: "wap4", bonusPct: 105, capacity: 18, cost: 1800,
      locoColor: "#991b1b", coachColor: "#1d4ed8", stripeColor: "#fde047", accentColor: "#93c5fd", roofColor: "#64748b",
      hasACPods: false, aero: false
    },
    shatabdi_lhb: {
      id: "shatabdi_lhb", name: "Jan Shatabdi Express", trainNo: "12077",
      locoName: "WAP-5 Speedster", locoType: "wap5", bonusPct: 135, capacity: 22, cost: 8500,
      locoColor: "#f1f5f9", coachColor: "#0284c7", stripeColor: "#e2e8f0", accentColor: "#0369a1", roofColor: "#cbd5e1",
      hasACPods: true, aero: false
    },
    tejas_lhb: {
      id: "tejas_lhb", name: "Tejas Superfast", trainNo: "22119",
      locoName: "WAP-7 Tejas Edition", locoType: "wap7", bonusPct: 190, capacity: 32, cost: 28000,
      locoColor: "#f59e0b", coachColor: "#fbbf24", stripeColor: "#ea580c", accentColor: "#b45309", roofColor: "#f59e0b",
      hasACPods: true, aero: false
    },
    garib_rath: {
      id: "garib_rath", name: "Visakha Garib Rath", trainNo: "12739",
      locoName: "WAP-7 SCR", locoType: "wap7", bonusPct: 155, capacity: 30, cost: 19500,
      locoColor: "#f8fafc", coachColor: "#15803d", stripeColor: "#facc15", accentColor: "#166534", roofColor: "#cbd5e1",
      hasACPods: true, aero: false
    },
    mmts_local: {
      id: "mmts_local", name: "MMTS / MEMU Local", trainNo: "47152",
      locoName: "MEMU Suburban Cab", locoType: "memu", bonusPct: 100, capacity: 26, cost: 3200,
      locoColor: "#d1d5db", coachColor: "#e5e7eb", stripeColor: "#991b1b", accentColor: "#facc15", roofColor: "#9ca3af",
      hasACPods: false, aero: false
    }
  };

  const activeTrains = [];
  let rootGroup = null;

  // Live 3D Modal Showcase Viewer state
  let previewRenderer = null;
  let previewRaf = 0;
  let selectedPreviewModelId = "vande_bharat";

  function getRoute(id) { return ROUTES.find(r => r.id === id) || ROUTES[0]; }
  function getModel(id) { return MODELS[id] || MODELS.vande_bharat; }

  function getActiveDisplayCode(state) {
    if (activeTrains.length > 0) return getModel(activeTrains[0].modelId).trainNo;
    const first = state.ownedTrains[0];
    return first ? getModel(first.modelId).trainNo : "20833";
  }

  // ===== SHARED 3D PART BUILDERS FOR REALISTIC INDIAN RAILWAYS MODELS =====
  function buildBogie3D(length, width, wheelsArr) {
    const bogie = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.65, roughness: 0.45 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.8, roughness: 0.35 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.85, roughness: 0.25 });

    // Side beams
    [-width * 0.46, width * 0.46].forEach(z => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(length, 0.24, 0.14), frameMat);
      beam.position.set(0, 0.36, z);
      bogie.add(beam);
    });

    // Wheelsets (2 axles for coach, 3 axles for Co-Co WAP-7/WAP-4!)
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 14);
    wheelGeo.rotateX(Math.PI / 2);
    const axleGeo = new THREE.CylinderGeometry(0.08, 0.08, width * 0.88, 8);
    axleGeo.rotateX(Math.PI / 2);
    const axles = length > 2.0 ? [-0.72, 0, 0.72] : [-0.55, 0.55];

    axles.forEach(ax => {
      const wheelPair = new THREE.Group();
      wheelPair.position.set(ax, 0.32, 0);
      wheelPair.add(new THREE.Mesh(axleGeo, frameMat));
      [-width * 0.4, width * 0.4].forEach(wz => {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.z = wz;
        wheelPair.add(w);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 8).rotateX(Math.PI / 2), rimMat);
        hub.position.z = wz;
        wheelPair.add(hub);
      });
      bogie.add(wheelPair);
      if (wheelsArr) wheelsArr.push(wheelPair);
    });
    return bogie;
  }

  function buildPantograph3D(raised = true) {
    const p = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 });
    const insMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 });
    // Ceramic roof insulators
    [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].forEach(([ix, iz]) => {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 6), insMat);
      ins.position.set(ix, 0.08, iz);
      p.add(ins);
    });
    const h = raised ? 1.15 : 0.32;
    // Lower arm + Upper arm diamond
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, h * 0.72, 0.07), steel);
    arm1.position.set(-0.22, 0.16 + h * 0.28, 0);
    arm1.rotation.z = -0.52;
    p.add(arm1);

    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, h * 0.72, 0.07), steel);
    arm2.position.set(-0.22, 0.16 + h * 0.72, 0);
    arm2.rotation.z = 0.52;
    p.add(arm2);

    // Carbon collector pan touching the 25kV OHE wire
    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 1.35), steel);
    pan.position.set(0.05, 0.16 + h, 0);
    p.add(pan);
    return p;
  }

  function makeTrainNumberTex(model) {
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 64;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = model.locoColor;
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = model.stripeColor;
    ctx.fillRect(0, 44, 256, 16);
    ctx.fillStyle = (model.locoType === "wap4") ? "#fef08a" : "#0f172a";
    ctx.font = "900 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${model.trainNo} • ${model.locoName.split(" ")[0]}`, 128, 32);
    return new THREE.CanvasTexture(cv);
  }

  // ===== BUILD DETAILED 3D INDIAN LOCOMOTIVE =====
  function buildLocomotive3D(model, refs) {
    const loco = new THREE.Group();
    const L = 7.4, W = 2.25, H = 2.48;

    const bodyMat = new THREE.MeshStandardMaterial({ color: model.locoColor, roughness: 0.3, metalness: 0.22 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: model.stripeColor, roughness: 0.35, metalness: 0.15 });
    const accentMat = new THREE.MeshStandardMaterial({ color: model.accentColor, roughness: 0.35 });
    const roofMat = new THREE.MeshStandardMaterial({ color: model.roofColor, roughness: 0.42, metalness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.75 });
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

    // Underframe Steel Chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(L + 0.2, 0.34, W - 0.14), darkMat);
    chassis.position.set(0, 0.68, 0);
    chassis.castShadow = true;
    loco.add(chassis);

    // Co-Co Twin 3-Axle Bogies (or Bo-Bo for Aero/MEMU)
    const bLen = (model.locoType === "wap7" || model.locoType === "wap4") ? 2.2 : 1.75;
    const bFront = buildBogie3D(bLen, W, refs.wheels);
    bFront.position.set(2.05, 0, 0);
    loco.add(bFront);
    const bRear = buildBogie3D(bLen, W, refs.wheels);
    bRear.position.set(-2.05, 0, 0);
    loco.add(bRear);

    // Underframe battery & traction transformer box between bogies
    const underBox = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, W - 0.4), darkMat);
    underBox.position.set(0, 0.45, 0);
    loco.add(underBox);

    if (model.aero) {
      // === VANDE BHARAT EXPRESS (TRAIN-18) AERODYNAMIC BULLET NOSE ===
      // Rear cabin body
      const mainBody = new THREE.Mesh(new THREE.BoxGeometry(L * 0.62, H, W), bodyMat);
      mainBody.position.set(-L * 0.19, 0.85 + H / 2, 0);
      mainBody.castShadow = true;
      mainBody.receiveShadow = true;
      loco.add(mainBody);

      // Sculpted Aerodynamic Extruded Nose Profile (tapers sleekly forward!)
      const noseShape = new THREE.Shape();
      noseShape.moveTo(0, 0);
      noseShape.lineTo(3.25, 0);
      noseShape.quadraticCurveTo(3.45, 0.55, 2.75, 1.15);
      noseShape.quadraticCurveTo(1.75, 2.15, 0, H);
      noseShape.lineTo(0, 0);
      const noseGeo = new THREE.ExtrudeGeometry(noseShape, { depth: W - 0.08, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3 });
      noseGeo.translate(0, 0, -(W - 0.08) / 2);
      const noseMesh = new THREE.Mesh(noseGeo, bodyMat);
      noseMesh.position.set(L * 0.11, 0.85, 0);
      noseMesh.castShadow = true;
      loco.add(noseMesh);

      // Sleek Dark Panoramic Wrap-Around Cockpit Windshield
      const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, W - 0.16), glassMat);
      cabGlass.position.set(L * 0.11 + 1.15, 2.38, 0);
      cabGlass.rotation.z = -0.58;
      loco.add(cabGlass);

      // Iconic Vande Bharat Saffron-Orange & Blue Side Stripes!
      const orangeStripe = new THREE.Mesh(new THREE.BoxGeometry(L * 0.84, 0.34, W + 0.05), stripeMat);
      orangeStripe.position.set(-0.2, 1.38, 0);
      loco.add(orangeStripe);
      const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(L * 0.62, 0.16, W + 0.05), accentMat);
      blueStripe.position.set(-L * 0.19, 1.12, 0);
      loco.add(blueStripe);

      // Continuous Tinted Passenger Window Band on Driver Coach
      const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xfef08a, emissiveIntensity: 0.12, roughness: 0.15 });
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(L * 0.56, 0.72, W + 0.04), winMat);
      winBand.position.set(-L * 0.19, 2.22, 0);
      loco.add(winBand);
      refs.winMats.push(winMat);

      // Black Aerodynamic Lower Skirt + Twin Sleek LED Headlights
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.38, W - 0.1), darkMat);
      skirt.position.set(L * 0.11 + 2.65, 0.72, 0);
      loco.add(skirt);

      [-0.68, 0.68].forEach(hz => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.36), hlMat);
        hl.position.set(L * 0.11 + 2.85, 1.38, hz);
        loco.add(hl);
      });

      // Streamlined Roof Fairing + Raised Pantograph
      const roofPod = new THREE.Mesh(new THREE.BoxGeometry(L * 0.52, 0.25, W - 0.35), roofMat);
      roofPod.position.set(-L * 0.2, 0.85 + H + 0.12, 0);
      loco.add(roofPod);
      const panto = buildPantograph3D(true);
      panto.position.set(-1.7, 0.85 + H + 0.22, 0);
      loco.add(panto);

    } else {
      // === INDIAN RAILWAYS ELECTRIC LOCOMOTIVES (WAP-7 / WAP-4 / WAP-5 / MEMU) ===
      const body = new THREE.Mesh(new THREE.BoxGeometry(L - 0.5, H, W), bodyMat);
      body.position.set(-0.15, 0.85 + H / 2, 0);
      body.castShadow = true;
      body.receiveShadow = true;
      loco.add(body);

      // Chamfered / Sloped Front Nose Cab
      const cabNose = new THREE.Mesh(new THREE.BoxGeometry(0.75, H * 0.86, W - 0.08), bodyMat);
      cabNose.position.set(L / 2 - 0.22, 0.85 + H * 0.43, 0);
      cabNose.castShadow = true;
      loco.add(cabNose);

      // Rounded Roof Clerestory
      const roof = new THREE.Mesh(new THREE.BoxGeometry(L - 0.2, 0.24, W - 0.22), roofMat);
      roof.position.set(-0.05, 0.85 + H + 0.1, 0);
      roof.castShadow = true;
      loco.add(roof);

      // Iconic Waist Stripe (Red for WAP-7, Yellow for WAP-4, Orange for Tejas, Maroon for MEMU)
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(L + 0.12, 0.36, W + 0.04), stripeMat);
      stripe.position.set(0.0, 1.78, 0);
      loco.add(stripe);

      // Side Number Plate Decal
      const numTex = makeTrainNumberTex(model);
      [-W / 2 - 0.03, W / 2 + 0.03].forEach(sz => {
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.72), new THREE.MeshBasicMaterial({ map: numTex }));
        plate.position.set(-0.3, 2.25, sz);
        if (sz < 0) plate.rotation.y = Math.PI;
        loco.add(plate);
      });

      // Side Cooling Louver Grilles (Authentic WAP-7/WAP-4 detail)
      for (let gx = -2.1; gx <= 1.2; gx += 1.1) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, W + 0.04), darkMat);
        louver.position.set(gx, 2.75, 0);
        loco.add(louver);
      }

      // Twin Front Cab Windshields + Side Driver Windows
      [-0.52, 0.52].forEach(wz => {
        const ws = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.78), glassMat);
        ws.position.set(L / 2 + 0.14, 2.52, wz);
        loco.add(ws);
      });
      const sideCabWin = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, W + 0.05), glassMat);
      sideCabWin.position.set(L / 2 - 0.85, 2.52, 0);
      loco.add(sideCabWin);

      // Indian Railways Red/Yellow Buffer Beam + Twin Circular Steel Buffers + Angled Cattle Guard!
      const bufBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, W + 0.06), accentMat);
      bufBeam.position.set(L / 2 + 0.12, 0.86, 0);
      loco.add(bufBeam);
      [-0.78, 0.78].forEach(bz => {
        const buf = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10).rotateZ(Math.PI / 2), darkMat);
        buf.position.set(L / 2 + 0.34, 0.86, bz);
        loco.add(buf);
      });
      const guard = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.65, 4), darkMat);
      guard.rotation.z = -Math.PI / 2;
      guard.rotation.x = Math.PI / 4;
      guard.position.set(L / 2 + 0.16, 0.48, 0);
      loco.add(guard);

      // Twin Lower LED Headlights + Upper Center Headlight + Amber Roof Flasher!
      const mainHl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.52), hlMat);
      mainHl.position.set(L / 2 + 0.15, 1.5, 0);
      loco.add(mainHl);
      [-0.65, 0.65].forEach(hz => {
        const mh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), hlMat);
        mh.position.set(L / 2 + 0.16, 1.24, hz);
        loco.add(mh);
      });
      const flasher = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.22, 8), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      flasher.position.set(L / 2 - 0.35, 0.85 + H + 0.28, 0);
      loco.add(flasher);

      // Dual 3D Roof Diamond Pantographs (Rear Raised to OHE Wire, Front Folded — Authentic Indian Rail Operation!)
      const pRear = buildPantograph3D(true);
      pRear.position.set(-2.0, 0.85 + H + 0.2, 0);
      loco.add(pRear);
      const pFront = buildPantograph3D(false);
      pFront.position.set(1.65, 0.85 + H + 0.2, 0);
      loco.add(pFront);
    }

    // Real 3D Volumetric Headlight Beam Cone extending down the track!
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3, transparent: true, opacity: 0.22,
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    const beamGeo = new THREE.ConeGeometry(2.4, 11.5, 16, 1, true);
    beamGeo.rotateZ(Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(L / 2 + 6.0, 1.4, 0);
    loco.add(beam);
    refs.beamMat = beamMat;

    return loco;
  }

  // ===== BUILD DETAILED 3D INDIAN RAILWAYS LHB / ICF COACH =====
  function buildCoach3D(model, refs) {
    const coach = new THREE.Group();
    const L = 7.4, W = 2.22, H = 2.42;

    const bodyMat = new THREE.MeshStandardMaterial({ color: model.coachColor, roughness: 0.32, metalness: 0.22 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: model.stripeColor, roughness: 0.35 });
    const roofMat = new THREE.MeshStandardMaterial({ color: model.roofColor, roughness: 0.45, metalness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 });
    const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xfde047, emissiveIntensity: 0.12, roughness: 0.14, metalness: 0.5 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x475569, emissive: 0x22c55e, emissiveIntensity: 0.0, roughness: 0.4 });

    refs.winMats.push(winMat);
    refs.doorMats.push(doorMat);

    // Underframe & FIAT/ICF Bogies
    const frame = new THREE.Mesh(new THREE.BoxGeometry(L, 0.3, W - 0.14), darkMat);
    frame.position.y = 0.66;
    coach.add(frame);

    const b1 = buildBogie3D(1.75, W, refs.wheels);
    b1.position.set(2.35, 0, 0);
    coach.add(b1);
    const b2 = buildBogie3D(1.75, W, refs.wheels);
    b2.position.set(-2.35, 0, 0);
    coach.add(b2);

    // Underframe battery & water tank boxes
    const eqBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.4, W - 0.45), darkMat);
    eqBox.position.set(0, 0.44, 0);
    coach.add(eqBox);

    // Main Coach Shell
    const body = new THREE.Mesh(new THREE.BoxGeometry(L, H, W), bodyMat);
    body.position.y = 0.82 + H / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    coach.add(body);

    // Curved / Extruded Metallic Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(L + 0.04, 0.24, W - 0.16), roofMat);
    roof.position.y = 0.82 + H + 0.1;
    roof.castShadow = true;
    coach.add(roof);

    // Twin 3D Roof AC HVAC Pods (LHB / Vande Bharat / Tejas) or Classic ICF Roof Vents
    if (model.hasACPods) {
      [-2.1, 2.1].forEach(ax => {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 1.35), roofMat);
        ac.position.set(ax, 0.82 + H + 0.3, 0);
        ac.castShadow = true;
        coach.add(ac);
      });
    } else {
      for (let vx = -2.6; vx <= 2.6; vx += 1.3) {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.18, 8), roofMat);
        vent.position.set(vx, 0.82 + H + 0.26, 0);
        coach.add(vent);
      }
    }

    // Iconic Livery Stripes (Upper & Lower)
    const lowerStripe = new THREE.Mesh(new THREE.BoxGeometry(L + 0.04, 0.26, W + 0.04), stripeMat);
    lowerStripe.position.y = 1.28;
    coach.add(lowerStripe);
    const upperStripe = new THREE.Mesh(new THREE.BoxGeometry(L + 0.04, 0.16, W + 0.04), stripeMat);
    upperStripe.position.y = 2.86;
    coach.add(upperStripe);

    // 7 Realistic Side Passenger Windows (both sides — glow warm yellow at night!)
    for (let wi = -2.5; wi <= 2.5; wi += 0.83) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, W + 0.05), winMat);
      win.position.set(wi, 2.15, 0);
      coach.add(win);
    }

    // Sliding Boarding Doors at Both Ends (glow emerald green when boarding!)
    [-L / 2 + 0.45, L / 2 - 0.45].forEach(dx => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.72, W + 0.06), doorMat);
      door.position.set(dx, 1.82, 0);
      coach.add(door);
    });

    // Inter-Coach Flexible Black Vestibule Bellows Connector
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.05, 1.45), darkMat);
    vest.position.set(L / 2 + 0.18, 1.92, 0);
    coach.add(vest);

    return coach;
  }

  // Assemble a Full 3D Indian Train Consist (Locomotive + N Coaches)
  function buildFullTrain3D(model, numCoaches = 4) {
    const consist = new THREE.Group();
    const refs = { wheels: [], winMats: [], doorMats: [], beamMat: null };
    const spacing = 7.72;

    const loco = buildLocomotive3D(model, refs);
    loco.position.x = 0;
    consist.add(loco);

    for (let c = 1; c <= numCoaches; c++) {
      const coach = buildCoach3D(model, refs);
      coach.position.x = -c * spacing;
      consist.add(coach);
    }

    consist.userData.refs = refs;
    return consist;
  }

  function init3D(scene) {
    rootGroup = new THREE.Group();
    scene.add(rootGroup);
  }

  function dispatchTrain(trainObj, platformIndex) {
    if (activeTrains.some(t => t.platformIndex === platformIndex)) return false;
    const plat = window.RailTycoon.Platforms.PLATFORMS[platformIndex];
    if (!plat) return false;
    const model = getModel(trainObj.modelId);
    const route = getRoute(trainObj.routeId);

    const mesh = buildFullTrain3D(model, 4);
    const S = window.RailTycoon.Sites;
    const tz = S.to3D(0, plat.trackY, 0).z;
    mesh.position.set(-72, 0.36, tz);
    if (rootGroup) rootGroup.add(mesh);

    activeTrains.push({
      uid: trainObj.uid,
      modelId: trainObj.modelId,
      routeId: trainObj.routeId,
      level: trainObj.level || 1,
      platformIndex,
      mesh,
      trackY: plat.trackY,
      x3D: -72,       // Locomotive X in 3D space
      stopX3D: 12.5,  // Stops right along the main platform!
      phase: "arriving",
      boardTimer: 9.5,
      boardedCount: 0,
      maxCap: model.capacity + (trainObj.level - 1) * 4,
      speed3D: 19
    });

    window.RailTycoon.Audio.play("arrive");
    window.RailTycoon.Notice.setLiveAnnouncement(
      `🔔 Yatrikulaku Mukhya Gamanika: Train No. ${model.trainNo} ${model.name} (${route.name}) Platform ${platformIndex + 1} pai vastondi!`,
      true
    );
    return true;
  }

  function getBoardingTrain() {
    return activeTrains.find(t => t.phase === "boarding" && t.boardedCount < t.maxCap) || null;
  }

  function boardPassenger(train) {
    if (train) train.boardedCount++;
  }

  function update(dt, state, nightAlpha) {
    const S = window.RailTycoon.Sites;
    for (let i = activeTrains.length - 1; i >= 0; i--) {
      const t = activeTrains[i];
      const refs = t.mesh.userData.refs;
      let moveSpeed = 0;

      if (t.phase === "arriving") {
        // Smooth realistic deceleration into the station platform!
        const dist = t.stopX3D - t.x3D;
        moveSpeed = Math.max(2.2, Math.min(20, dist * 1.15));
        t.x3D += moveSpeed * dt;
        if (t.x3D >= t.stopX3D) {
          t.x3D = t.stopX3D;
          t.phase = "boarding";
          window.RailTycoon.Audio.play("beep");
        }
      } else if (t.phase === "boarding") {
        t.boardTimer -= dt;
        if (t.boardTimer <= 0) {
          t.phase = "departing";
          t.speed3D = 2.0;
          window.RailTycoon.Audio.play("horn");

          const model = getModel(t.modelId);
          const route = getRoute(t.routeId);
          const pax = Math.max(4, t.boardedCount + Math.floor(state.rating * 0.14));
          const mult = (model.bonusPct / 100) * (1 + (t.level - 1) * 0.2);
          const fareRev = Math.round(pax * route.ticketPrice * mult);
          const subsidy = Math.round(
            Object.values(state.rooms).reduce((s, r) => s + window.RailTycoon.Rooms.getRoomSubsidy(r), 0) * 0.45
          );

          const pop = S.from3D(t.x3D - 8, S.to3D(0, t.trackY, 0).z);
          window.RailTycoon.Main.addMoney(fareRev, pop.x, pop.y, false);
          window.RailTycoon.Main.addMoney(subsidy, pop.x - 70, pop.y + 18, true);
          state.trainsDispatched++;
          state.totalPassengersServed += pax;
          state.rating += 1;

          window.RailTycoon.Notice.toast(`🚆 +₹${fareRev.toLocaleString("en-IN")} | ${pax} Pax • ${model.name} Departed!`, "train");
          if (subsidy > 0) {
            window.RailTycoon.Notice.toast(`🏛️ +₹${subsidy.toLocaleString("en-IN")} SCR Station Subsidy`, "cash");
          }
          window.RailTycoon.Storage.save(state);
        }
      } else if (t.phase === "departing") {
        // Smooth acceleration out of the station!
        t.speed3D = Math.min(24, t.speed3D + 9.5 * dt);
        moveSpeed = t.speed3D;
        t.x3D += moveSpeed * dt;
        if (t.x3D > 95) {
          if (rootGroup) rootGroup.remove(t.mesh);
          activeTrains.splice(i, 1);
          continue;
        }
      }

      t.mesh.position.x = t.x3D;

      // Spin all 3D locomotive & coach bogie wheels!
      if (moveSpeed > 0 && refs && refs.wheels) {
        const dRot = -(moveSpeed * dt) / 0.32;
        refs.wheels.forEach(w => { w.rotation.z += dRot; });
      }

      // Dynamic Night Window Glow, Boarding Green Doors & Headlight Beams!
      if (refs) {
        const winGlow = 0.1 + nightAlpha * 0.95;
        refs.winMats.forEach(m => { m.emissiveIntensity = winGlow; });
        const doorGlow = t.phase === "boarding" ? 0.95 : 0.0;
        refs.doorMats.forEach(m => { m.emissiveIntensity = doorGlow; });
        if (refs.beamMat) {
          refs.beamMat.opacity = t.phase === "boarding" ? nightAlpha * 0.25 : Math.max(0.18, nightAlpha * 0.62);
        }
      }
    }
  }

  function drawOverlay(ctx, projectFn) {
    const S = window.RailTycoon.Sites;
    activeTrains.forEach(t => {
      if (t.phase !== "boarding") return;
      const m = getModel(t.modelId);
      const tz = S.to3D(0, t.trackY, 0).z;
      const pt = projectFn(t.x3D - 10, 4.3, tz);
      if (!pt) return;
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.beginPath(); ctx.roundRect(pt.x - 102, pt.y - 13, 204, 24, 8); ctx.fill();
      ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`🚆 ${m.name.split(" ")[0]} ${m.trainNo} • ${t.boardedCount}/${t.maxCap} (${Math.ceil(t.boardTimer)}s)`, pt.x, pt.y + 3);
      ctx.textAlign = "left";
    });
  }

  // ===== LIVE ROTATING 3D TRAIN SHOWCASE VIEWER INSIDE MODAL (Matches Video 13460!) =====
  function stopModalPreview3D() {
    if (previewRaf) { cancelAnimationFrame(previewRaf); previewRaf = 0; }
    if (previewRenderer) {
      try { previewRenderer.dispose(); } catch (e) {}
      previewRenderer = null;
    }
  }

  function mountModalPreview3D(modelId) {
    stopModalPreview3D();
    selectedPreviewModelId = modelId;
    const canvas = document.getElementById("train3dPreviewCanvas");
    const badge = document.getElementById("train3dPreviewBadge");
    if (!canvas || typeof THREE === "undefined") return;
    const model = getModel(modelId);
    if (badge) badge.textContent = `3D MODEL: ${model.trainNo} ${model.name} (${model.locoName})`;

    const w = canvas.clientWidth || 440;
    const h = canvas.clientHeight || 175;
    previewRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    previewRenderer.setSize(w, h, false);

    const pScene = new THREE.Scene();
    const pCam = new THREE.PerspectiveCamera(34, w / h, 0.1, 120);
    pCam.position.set(11.5, 6.2, 13.5);
    pCam.lookAt(-2.5, 1.5, 0);

    pScene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.95));
    const dir = new THREE.DirectionalLight(0xfffbeb, 1.35);
    dir.position.set(10, 18, 12);
    pScene.add(dir);

    // Mini 3D track pedestal
    const stage = new THREE.Group();
    const trackBed = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.35, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
    );
    trackBed.position.set(-4, -0.1, 0);
    stage.add(trackBed);
    [-0.78, 0.78].forEach(rz => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(24, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 }));
      r.position.set(-4, 0.14, rz);
      stage.add(r);
    });

    const miniTrain = buildFullTrain3D(model, 2);
    miniTrain.position.set(3.2, 0.18, 0);
    stage.add(miniTrain);
    pScene.add(stage);

    function anim() {
      if (!document.getElementById("train3dPreviewCanvas")) {
        stopModalPreview3D();
        return;
      }
      stage.rotation.y += 0.009;
      if (miniTrain.userData.refs) {
        miniTrain.userData.refs.wheels.forEach(wh => { wh.rotation.z -= 0.06; });
      }
      previewRenderer.render(pScene, pCam);
      previewRaf = requestAnimationFrame(anim);
    }
    anim();
  }

  function previewModel(modelId) {
    window.RailTycoon.Audio.play("beep");
    mountModalPreview3D(modelId);
  }

  
  // ===== SHOP / INDIAN TRAIN CHESTS MODAL (Exact match to Video 13457 01:15 - 01:23!) =====
  function openShopChestModal() {
    const state = window.RailTycoon.State;
    const hasFree = state.freeChestsLeft > 0;
    const dailyTrains = ["godavari_icf", "vande_bharat", "rajdhani_lhb"].map(id => {
      const m = getModel(id);
      return `
        <div class="chest-card" onclick="RailTycoon.Trains.buyTrain('${m.id}')" style="cursor:pointer;">
          <div style="width:70px;height:10px;border-radius:4px;background:${m.coachColor};border-bottom:3px solid ${m.stripeColor};"></div>
          <div class="chest-name">${m.name.split(" ")[0]}</div>
          <div class="chest-sub">${m.trainNo} • ${m.bonusPct}%</div>
          <button class="btn-green" style="padding:5px 8px;font-size:10px;">₹${m.cost.toLocaleString("en-IN")}</button>
        </div>
      `;
    }).join("");

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">🛒 Indian Train Chest &amp; Depot Shop</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div style="font-size:12px;font-weight:900;color:#facc15;">TRAIN CHESTS (UNLOCK REAL 3D INDIAN TRAINS)</div>
        <div class="chest-grid">
          <div class="chest-card ${hasFree ? "free-ready" : ""}">
            <div class="chest-emoji">🧰</div>
            <div class="chest-name">Starter Chest</div>
            <div class="chest-sub">Godavari / MMTS</div>
            <button class="btn-green" style="padding:6px 10px;font-size:10.5px;" onclick="RailTycoon.Trains.openChest('basic')">
              ${hasFree ? "FREE OPEN!" : "₹1,600"}
            </button>
          </div>
          <div class="chest-card">
            <div class="chest-emoji">💼</div>
            <div class="chest-name">Express Chest</div>
            <div class="chest-sub">Vande Bharat / Shatabdi</div>
            <button class="btn-gem" style="padding:6px 10px;font-size:10.5px;" onclick="RailTycoon.Trains.openChest('premium')">💎 20</button>
          </div>
          <div class="chest-card">
            <div class="chest-emoji">👑</div>
            <div class="chest-name">Royal Chest</div>
            <div class="chest-sub">Rajdhani / Tejas</div>
            <button class="btn-gold" style="padding:6px 10px;font-size:10.5px;" onclick="RailTycoon.Trains.openChest('royal')">💎 45</button>
          </div>
        </div>

        <div style="font-size:12px;font-weight:900;color:#38bdf8;margin-top:6px;">DAILY DIRECT INDIAN TRAINS</div>
        <div class="chest-grid">${dailyTrains}</div>

        <button class="btn-blue" onclick="RailTycoon.Trains.openTrainsModal()">👁️ VIEW ALL 7 MODELS IN 3D SHOWCASE</button>
      </div>
    `);
  }

  function openChest(tier) {
    const state = window.RailTycoon.State;
    let pool = ["godavari_icf", "mmts_local"];
    if (tier === "basic") {
      if (state.freeChestsLeft > 0) {
        state.freeChestsLeft--;
        pool = ["godavari_icf"]; // Guaranteed iconic Godavari Express as first starter train!
      } else {
        if (state.money < 1600) {
          window.RailTycoon.Notice.toast("Need ₹1,600 for Starter Chest!", "warn");
          return;
        }
        state.money -= 1600;
      }
    } else if (tier === "premium") {
      if (state.gems < 20) {
        window.RailTycoon.Notice.toast("Need 💎20 Diamonds!", "warn");
        return;
      }
      state.gems -= 20;
      pool = ["vande_bharat", "shatabdi_lhb", "garib_rath"];
    } else {
      if (state.gems < 45) {
        window.RailTycoon.Notice.toast("Need 💎45 Diamonds!", "warn");
        return;
      }
      state.gems -= 45;
      pool = ["rajdhani_lhb", "tejas_lhb", "vande_bharat"];
    }

    const chosenId = pool[Math.floor(Math.random() * pool.length)];
    const m = getModel(chosenId);
    const uid = "t" + (Date.now() % 100000);
    state.ownedTrains.push({
      uid, modelId: chosenId,
      routeId: state.routesUnlocked[state.routesUnlocked.length - 1] || "vijayawada",
      level: 1
    });
    state.rating += 10;
    selectedPreviewModelId = chosenId;
    window.RailTycoon.Audio.play("horn");
    window.RailTycoon.Missions.burstConfetti();
    window.RailTycoon.Notice.showTaskComplete(`Unlocked 3D ${m.name}!`);
    window.RailTycoon.Storage.save(state);
    if (window.RailTycoon.Missions) window.RailTycoon.Missions.checkStoryProgress(state);

    // Show celebratory 3D Reveal Modal!
    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">🎉 NEW 3D INDIAN TRAIN UNLOCKED!</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="train-3d-stage">
          <canvas id="train3dPreviewCanvas"></canvas>
          <div id="train3dPreviewBadge" class="train-3d-badge">${m.trainNo} ${m.name}</div>
          <div class="train-3d-hint">${m.locoName}</div>
        </div>
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>🚆 ${m.trainNo} ${m.name}</h4>
            <p>Loco: ${m.locoName} • Fare Bonus: ${m.bonusPct}% • Capacity: ${m.capacity} Pax. Now assign it in the 24h Train Schedule so it arrives on Platform 1!</p>
          </div>
        </div>
        <button class="btn-primary-xl" onclick="RailTycoon.Schedule.openModal()">🕒 ASSIGN IN TRAIN SCHEDULE NOW</button>
      </div>
    `);
    setTimeout(() => mountModalPreview3D(chosenId), 40);
  }

  // ===== RAILWAY ROUTES MODAL =====
  function openRoutesModal() {
    const state = window.RailTycoon.State;
    const rows = ROUTES.map(r => {
      const unlocked = state.routesUnlocked.includes(r.id);
      const assigned = state.ownedTrains.filter(t => t.routeId === r.id);
      return `
        <div class="route-card ${unlocked ? "unlocked" : ""}">
          <div>
            <span class="route-badge" style="background:${r.color}">${r.code}</span>
            <strong style="margin-left:6px;font-size:14px">${r.name}</strong>
            <div style="font-size:11px;color:#cbd5e1;margin-top:4px;">
              Ticket Fare: ₹${r.ticketPrice} • Trains Assigned: ${assigned.length}
              ${!unlocked ? ` • Req Rating ★${r.ratingReq}` : ""}
            </div>
          </div>
          ${unlocked
            ? `<button class="btn-blue" onclick="RailTycoon.Schedule.openModal()">SCHEDULE</button>`
            : `<button class="btn-green" onclick="RailTycoon.Trains.unlockRoute('${r.id}')">UNLOCK ₹${r.unlockCost.toLocaleString("en-IN")}</button>`
          }
        </div>
      `;
    }).join("");

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">🗺️ Telugu States Railway Lines</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        ${rows}
        <button class="btn-primary-xl" style="margin-top:6px" onclick="RailTycoon.Schedule.openModal()">🚆 OPEN 24H TRAIN SCHEDULE</button>
      </div>
    `);
  }

  function unlockRoute(routeId) {
    const state = window.RailTycoon.State;
    const r = getRoute(routeId);
    if (state.routesUnlocked.includes(routeId)) return;
    if (state.rating < r.ratingReq) {
      window.RailTycoon.Notice.toast(`Need Station Rating ★${r.ratingReq} for ${r.name}!`, "warn");
      return;
    }
    if (state.money < r.unlockCost) {
      window.RailTycoon.Notice.toast(`Need ₹${r.unlockCost.toLocaleString("en-IN")}!`, "warn");
      return;
    }
    state.money -= r.unlockCost;
    state.routesUnlocked.push(routeId);
    state.rating += 12;
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Missions.burstConfetti();
    window.RailTycoon.Notice.toast(`🎉 New Route Unlocked: ${r.name}!`, "train");
    window.RailTycoon.Storage.save(state);
    openRoutesModal();
  }

  // ===== 3D INDIAN TRAINS FLEET & SHOP MODAL =====
  function openTrainsModal() {
    const state = window.RailTycoon.State;
    const ownedHtml = state.ownedTrains.map(t => {
      const m = getModel(t.modelId);
      const upCost = Math.round(m.cost * 0.6 * t.level);
      const routeOpts = state.routesUnlocked.map(rid => {
        const ro = getRoute(rid);
        return `<option value="${rid}" ${rid === t.routeId ? "selected" : ""}>${ro.name} (₹${ro.ticketPrice})</option>`;
      }).join("");
      return `
        <div class="route-card unlocked" style="flex-direction:column;align-items:stretch;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <div onclick="RailTycoon.Trains.previewModel('${m.id}')" style="cursor:pointer;flex:1;">
              <div style="width:90px;height:8px;border-radius:4px;background:${m.coachColor};border-bottom:3px solid ${m.stripeColor};margin-bottom:4px;"></div>
              <strong>${m.trainNo} ${m.name}</strong> <span style="color:#facc15;font-size:11px;">Lv.${t.level}</span>
              <div style="font-size:11px;color:#cbd5e1;">${m.locoName} • Bonus ${m.bonusPct + (t.level-1)*20}% • Cap ${m.capacity + (t.level-1)*4}</div>
            </div>
            <button class="btn-green" onclick="RailTycoon.Trains.upgradeTrain('${t.uid}')">UP ₹${upCost.toLocaleString("en-IN")}</button>
          </div>
          <div style="display:flex;align-items:center;gap:6px;margin-top:6px;">
            <span style="font-size:11px;color:#93c5fd;">Route:</span>
            <select onchange="RailTycoon.Trains.setTrainRoute('${t.uid}', this.value)" style="flex:1;background:#0f172a;color:#fff;padding:5px;border-radius:7px;border:1px solid #38bdf8;">
              ${routeOpts}
            </select>
            <button class="btn-blue" onclick="RailTycoon.Trains.dispatchNow('${t.uid}')">▶ SEND 3D</button>
          </div>
        </div>
      `;
    }).join("");

    const shopHtml = Object.values(MODELS).map(m => `
      <div class="route-card">
        <div onclick="RailTycoon.Trains.previewModel('${m.id}')" style="cursor:pointer;flex:1;">
          <div style="width:76px;height:8px;border-radius:4px;background:${m.coachColor};border-bottom:3px solid ${m.stripeColor};margin-bottom:4px;"></div>
          <strong>${m.trainNo} ${m.name}</strong>
          <div style="font-size:11px;color:#cbd5e1;">${m.locoName} • Bonus ${m.bonusPct}% • Cap ${m.capacity}</div>
        </div>
        <button class="btn-blue" style="padding:7px 9px;font-size:11px;" onclick="RailTycoon.Trains.previewModel('${m.id}')">👁️ 3D</button>
        <button class="btn-green" onclick="RailTycoon.Trains.buyTrain('${m.id}')">BUY ₹${m.cost.toLocaleString("en-IN")}</button>
      </div>
    `).join("");

    window.RailTycoon.Main.openModal(`
      <div class="modal-header">
        <div class="modal-title">🚆 3D Indian Railways Fleet (${state.ownedTrains.length})</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="train-3d-stage">
          <canvas id="train3dPreviewCanvas"></canvas>
          <div id="train3dPreviewBadge" class="train-3d-badge">3D MODEL VIEWER</div>
          <div class="train-3d-hint">Tap any train below to inspect in 3D</div>
        </div>
        <div style="font-size:12px;font-weight:800;color:#facc15;">YOUR 3D TRAINS IN SERVICE</div>
        ${ownedHtml || '<div class="upgrade-box"><div class="upgrade-info"><h4>🚧 No Trains Owned Yet!</h4><p>Open your FREE Starter Train Chest in the Shop or buy a real 3D Indian Train below!</p></div><button class="btn-gold" onclick="RailTycoon.Trains.openShopChestModal()">🛒 OPEN FREE CHEST</button></div>'}
        <div style="font-size:12px;font-weight:800;color:#38bdf8;margin-top:8px;">BUY NEW 3D INDIAN TRAINS</div>
        ${shopHtml}
      </div>
    `);

    setTimeout(() => mountModalPreview3D(selectedPreviewModelId), 40);
  }

  function buyTrain(modelId) {
    const state = window.RailTycoon.State;
    const m = getModel(modelId);
    if (state.money < m.cost) {
      window.RailTycoon.Notice.toast(`Need ₹${m.cost.toLocaleString("en-IN")} to buy ${m.name}!`, "warn");
      return;
    }
    state.money -= m.cost;
    const uid = "t" + (Date.now() % 100000);
    state.ownedTrains.push({
      uid, modelId,
      routeId: state.routesUnlocked[state.routesUnlocked.length - 1] || "vijayawada",
      level: 1
    });
    state.rating += 10;
    selectedPreviewModelId = modelId;
    window.RailTycoon.Audio.play("horn");
    window.RailTycoon.Missions.burstConfetti();
    window.RailTycoon.Notice.toast(`🚆 Purchased 3D ${m.name}! Assign it in Schedule!`, "train");
    window.RailTycoon.Storage.save(state);
    if (window.RailTycoon.Missions) window.RailTycoon.Missions.checkStoryProgress(state);
    openTrainsModal();
  }

  function upgradeTrain(uid) {
    const state = window.RailTycoon.State;
    const t = state.ownedTrains.find(x => x.uid === uid);
    if (!t) return;
    const m = getModel(t.modelId);
    const upCost = Math.round(m.cost * 0.6 * t.level);
    if (state.money < upCost) {
      window.RailTycoon.Notice.toast("Not enough cash!", "warn");
      return;
    }
    state.money -= upCost;
    t.level++;
    state.rating += 4;
    window.RailTycoon.Audio.play("upgrade");
    window.RailTycoon.Storage.save(state);
    if (window.RailTycoon.Missions) window.RailTycoon.Missions.checkStoryProgress(state);
    openTrainsModal();
  }

  function setTrainRoute(uid, routeId) {
    const state = window.RailTycoon.State;
    const t = state.ownedTrains.find(x => x.uid === uid);
    if (t) {
      t.routeId = routeId;
      window.RailTycoon.Storage.save(state);
      window.RailTycoon.Audio.play("beep");
    }
  }

  function dispatchNow(uid) {
    const state = window.RailTycoon.State;
    const t = state.ownedTrains.find(x => x.uid === uid);
    if (!t) return;
    for (let p = 0; p < state.platformsUnlocked; p++) {
      if (dispatchTrain(t, p)) {
        window.RailTycoon.Main.closeModal();
        window.RailTycoon.Main.jumpCamera("platforms");
        return;
      }
    }
    window.RailTycoon.Notice.toast("All unlocked platforms are busy right now!", "warn");
  }

  return {
    ROUTES, MODELS, activeTrains, getRoute, getModel, getActiveDisplayCode,
    init3D, dispatchTrain, getBoardingTrain, boardPassenger, update, drawOverlay,
    stopModalPreview3D, previewModel, openShopChestModal, openChest, openRoutesModal, unlockRoute, openTrainsModal, buyTrain, upgradeTrain, setTrainRoute, dispatchNow
  };
})();
