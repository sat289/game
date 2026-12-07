// STGAMES Bank Tycoon 3D v3 - Full Multi-Room AI, Full-Screen Portrait Camera & Deep Bank Logics
(() => {
  const loaderScreen = document.getElementById('loading-screen');
  const loaderStatus = document.getElementById('loader-status');
  const loaderFill = document.getElementById('loader-fill');

  if (typeof THREE === 'undefined') {
    loaderStatus.textContent = 'Three.js failed to load. Please check internet connection and refresh.';
    loaderFill.style.width = '100%';
    loaderFill.style.background = '#ef4444';
    return;
  }

  loaderFill.style.width = '60%';
  loaderStatus.textContent = 'Building 3D Bank, Multi-Room AI & Lighting...';

  const canvas = document.getElementById('gameCanvas');
  const fxCanvas = document.getElementById('fxCanvas');
  const fxCtx = fxCanvas.getContext('2d');

  function fmtMoney(n) {
    n = Math.floor(n);
    if (n >= 1000000) return '$' + (n / 1000000).toFixed(2) + 'M';
    if (n >= 1000) return '$' + (n / 1000).toFixed(1) + 'K';
    return '$' + n;
  }

  const SAVE_KEY = 'stgames_bank_3d_save_v2'; // Preserves existing player progress!
  const DEFAULT_STATE = {
    cash: 200,
    gems: 0,
    level: 1,
    xp: 0,
    xpMax: 25,
    servedTotal: 0,
    vipScooter: false,
    goldSuit: false,
    cashMagnet: false,
    shadowsHigh: true,
    camMode: 0, // 0 = FULL BANK, 1 = SMART FOLLOW, 2 = CLOSE 3D
    zoomFactor: 1.0,
    playerSpeedLv: 1,
    playerCapLv: 1,
    playerProfitLv: 1,
    counterSpeedLv: 1,
    hrSpeedLv: 1,
    hrCapLv: 1,
    hrCount: 0,
    built: {
      desk1: false,
      counter1: false,
      safeDoor: false,
      atm1: false,
      zoneHR: false,
      hrDesk: false,
      upgradeDesk: false,
      cashier1: false,
      securityDesk: false,
      zoneWing2: false,
      desk2: false,
      cashier2: false,
      counter2: false
    },
    paid: {
      desk1: 0, counter1: 0, safeDoor: 0, atm1: 0, zoneHR: 0,
      hrDesk: 0, upgradeDesk: 0, cashier1: 0, securityDesk: 0,
      zoneWing2: 0, desk2: 0, cashier2: 0, counter2: 0
    }
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATE));
      const p = JSON.parse(raw);
      return {
        ...JSON.parse(JSON.stringify(DEFAULT_STATE)),
        ...p,
        built: { ...DEFAULT_STATE.built, ...(p.built || {}) },
        paid: { ...DEFAULT_STATE.paid, ...(p.paid || {}) }
      };
    } catch {
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
  }

  let state = loadState();
  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
  }

  // ==================== THREE.JS SCENE & PORTRAIT-AWARE CAMERA ====================
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = state.shadowsHigh;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x5fa846);
  scene.fog = new THREE.Fog(0x5fa846, 52, 125);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.5, 180);

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Slightly wider vertical FOV in tall portrait mode so entire bank width stays visible
    camera.fov = camera.aspect < 0.75 ? 52 : 45;
    camera.updateProjectionMatrix();
    fxCanvas.width = w;
    fxCanvas.height = h;
  }
  window.addEventListener('resize', resize);
  resize();

  const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x3f6212, 0.74);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.05);
  dirLight.position.set(16, 30, 18);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 85;
  const sd = 26;
  dirLight.shadow.camera.left = -sd;
  dirLight.shadow.camera.right = sd;
  dirLight.shadow.camera.top = sd;
  dirLight.shadow.camera.bottom = -sd;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  const vaultLight = new THREE.PointLight(0x38bdf8, 1.1, 14);
  vaultLight.position.set(8, 3.2, -10);
  scene.add(vaultLight);

  const lobbyLight = new THREE.PointLight(0xfef3c7, 0.65, 24);
  lobbyLight.position.set(2, 4.5, 1);
  scene.add(lobbyLight);

  // ==================== PROCEDURAL PBR CANVAS TEXTURES ====================
  function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    if (repeatX > 1 || repeatY > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    return tex;
  }

  const texMarble = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f8f1dc';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(203, 180, 130, 0.35)';
    g.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(Math.random() * w, 0);
      g.bezierCurveTo(Math.random() * w, h * 0.3, Math.random() * w, h * 0.7, Math.random() * w, h);
      g.stroke();
    }
    g.strokeStyle = '#d4c39a';
    g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, h - 4);
    g.beginPath();
    g.moveTo(w / 2, 0); g.lineTo(w / 2, h);
    g.moveTo(0, h / 2); g.lineTo(w, h / 2);
    g.stroke();
  }, 10, 7);

  const texWood = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c99765';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      g.fillStyle = (y / 32) % 2 === 0 ? '#bd8a58' : '#d2a170';
      g.fillRect(0, y, w, 30);
      g.fillStyle = '#9c6d3f';
      g.fillRect(0, y + 30, w, 2);
    }
  }, 4, 3);

  const texVaultFloor = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#334155';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#475569';
    g.fillRect(0, 0, w / 2, h / 2);
    g.fillRect(w / 2, h / 2, w / 2, h / 2);
    g.strokeStyle = '#1e293b';
    g.lineWidth = 4;
    g.strokeRect(0, 0, w, h);
  }, 4, 4);

  const texCarpet = makeCanvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#eab308';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#b45309';
    g.fillRect(0, 0, w, 12);
    g.fillRect(0, h - 12, w, 12);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.font = '900 34px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('★  STGAMES BANK  ★', w / 2, h / 2);
  });

  const texWall = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f1e7d0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d4af37';
    g.fillRect(0, 14, w, 10);
    g.fillStyle = '#5c4033';
    g.fillRect(0, h - 42, w, 42);
    g.fillStyle = '#3e2723';
    g.fillRect(0, h - 46, w, 6);
  }, 3, 1);

  const texRoad = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#334155';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f8fafc';
    g.fillRect(w / 2 - 6, 16, 12, 92);
    g.fillRect(w / 2 - 6, 144, 12, 92);
  }, 1, 10);

  function makeSignTexture(title, sub, bg = '#0f172a', accent = '#00f0ff') {
    return makeCanvasTex(512, 128, (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = accent;
      g.lineWidth = 10;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#ffffff';
      g.font = '900 50px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(title, w / 2, sub ? 48 : h / 2);
      if (sub) {
        g.fillStyle = '#facc15';
        g.font = '800 22px sans-serif';
        g.fillText(sub, w / 2, 95);
      }
    });
  }

  // ==================== STGAMES UNIFORM TEXTURES PER ROLE ====================
  const uniformTexCache = {};
  function getUniformTexture(role) {
    if (uniformTexCache[role]) return uniformTexCache[role];
    const styles = {
      player:     { bg: '#f8fafc', trim: '#00f0ff', tie: '#0284c7', text: 'STGAMES', sub: 'MANAGER', txtCol: '#0f172a' },
      playerGold: { bg: '#18181b', trim: '#facc15', tie: '#eab308', text: 'STGAMES', sub: 'VIP BOSS', txtCol: '#facc15' },
      cashier:    { bg: '#1d4ed8', trim: '#facc15', tie: '#0f172a', text: 'STGAMES', sub: 'TELLER', txtCol: '#ffffff' },
      worker:     { bg: '#15803d', trim: '#4ade80', tie: '#14532d', text: 'STGAMES', sub: 'STAFF', txtCol: '#ffffff' },
      hr:         { bg: '#881337', trim: '#facc15', tie: '#facc15', text: 'STGAMES', sub: 'HR LEAD', txtCol: '#ffffff' },
      tech:       { bg: '#581c87', trim: '#00f0ff', tie: '#38bdf8', text: 'STGAMES', sub: 'UPGRADE', txtCol: '#ffffff' },
      security:   { bg: '#0f172a', trim: '#facc15', tie: '#1e293b', text: 'STGAMES', sub: 'SECURITY', txtCol: '#facc15' },
      vip:        { bg: '#111827', trim: '#facc15', tie: '#facc15', text: '★ VIP ★', sub: 'GOLD', txtCol: '#facc15' },
      robber:     { bg: '#1f2937', trim: '#ef4444', tie: null, text: '###', sub: '', txtCol: '#9ca3af' },
      cust0:      { bg: '#e11d48', trim: '#fda4af', tie: null, text: '', sub: '', txtCol: '#fff' },
      cust1:      { bg: '#0d9488', trim: '#99f6e4', tie: null, text: '', sub: '', txtCol: '#fff' },
      cust2:      { bg: '#ea580c', trim: '#fed7aa', tie: null, text: '', sub: '', txtCol: '#fff' },
      cust3:      { bg: '#4f46e5', trim: '#c7d2fe', tie: null, text: '', sub: '', txtCol: '#fff' },
      cust4:      { bg: '#65a30d', trim: '#d9f99d', tie: null, text: '', sub: '', txtCol: '#fff' },
      cust5:      { bg: '#db2777', trim: '#fbcfe8', tie: null, text: '', sub: '', txtCol: '#fff' }
    };
    const st = styles[role] || styles.cust0;
    const tex = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = st.bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = st.trim;
      g.fillRect(0, 0, w, 24);
      g.fillRect(0, h - 20, w, 20);
      if (st.tie) {
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.moveTo(w * 0.34, 0); g.lineTo(w * 0.5, 68); g.lineTo(w * 0.66, 0);
        g.closePath();
        g.fill();
        g.fillStyle = st.tie;
        g.beginPath();
        g.moveTo(w * 0.46, 22); g.lineTo(w * 0.54, 22); g.lineTo(w * 0.53, 108); g.lineTo(w * 0.5, 124); g.lineTo(w * 0.47, 108);
        g.closePath();
        g.fill();
      }
      if (role === 'robber') {
        g.fillStyle = '#374151';
        for (let y = 32; y < h; y += 36) g.fillRect(0, y, w, 16);
      }
      if (st.text) {
        g.fillStyle = 'rgba(15, 23, 42, 0.78)';
        g.fillRect(24, 124, w - 48, 86);
        g.strokeStyle = st.trim;
        g.lineWidth = 4;
        g.strokeRect(24, 124, w - 48, 86);
        g.fillStyle = st.txtCol === '#0f172a' ? '#00f0ff' : st.txtCol;
        g.font = '900 34px sans-serif';
        g.textAlign = 'center';
        g.fillText(st.text, w / 2, 164);
        if (st.sub) {
          g.fillStyle = '#facc15';
          g.font = '800 20px sans-serif';
          g.fillText(st.sub, w / 2, 195);
        }
      }
    });
    uniformTexCache[role] = tex;
    return tex;
  }

  // ==================== SHARED BILL & GOLD BAR BUILDER ====================
  const geoBill = new THREE.BoxGeometry(0.42, 0.09, 0.24);
  const geoBand = new THREE.BoxGeometry(0.10, 0.098, 0.25);
  const matBillLoose = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 });
  const matBillPacked = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4 });
  const matGoldBand = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.25 });
  const matGoldBar = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });

  function createBillMesh(packed = false, isGold = false) {
    if (isGold) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.24), matGoldBar);
      m.castShadow = true;
      return m;
    }
    const g = new THREE.Group();
    const b = new THREE.Mesh(geoBill, packed ? matBillPacked : matBillLoose);
    b.castShadow = true;
    g.add(b);
    if (packed) g.add(new THREE.Mesh(geoBand, matGoldBand));
    return g;
  }

  // ==================== ARTICULATED 3D HUMAN AVATAR BUILDER ====================
  const SKIN_TONES = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
  const HAIR_COLORS = [0x1c1917, 0x451a03, 0x78350f, 0x3f3f46, 0xd97706];

  function createHumanAvatar(role, opts = {}) {
    const root = new THREE.Group();
    const skinHex = opts.skin || SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
    const hairHex = opts.hair || HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)];
    const matSkin = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.65 });
    const matHair = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.75 });
    const matPants = new THREE.MeshStandardMaterial({
      color: role === 'playerGold' ? 0x18181b : (role === 'security' ? 0x0f172a : 0x1e293b),
      roughness: 0.8
    });
    const matShoe = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5 });

    const uniformTex = getUniformTexture(role);
    const matShirtSide = new THREE.MeshStandardMaterial({
      color: role === 'player' ? 0xf8fafc :
             role === 'playerGold' ? 0x18181b :
             role === 'cashier' ? 0x1d4ed8 :
             role === 'worker' ? 0x15803d :
             role === 'hr' ? 0x881337 :
             role === 'tech' ? 0x581c87 :
             role === 'security' ? 0x0f172a :
             role === 'vip' ? 0x111827 :
             role === 'robber' ? 0x1f2937 : 0x3b82f6,
      roughness: 0.6
    });
    const matShirtFB = new THREE.MeshStandardMaterial({ map: uniformTex, roughness: 0.55 });
    const torsoMaterials = [matShirtSide, matShirtSide, matShirtSide, matShirtSide, matShirtFB, matShirtFB];

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    function makeLeg(xOff) {
      const pivot = new THREE.Group();
      pivot.position.set(xOff, 0.74, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.66, 10), matPants);
      leg.position.y = -0.33; leg.castShadow = true;
      pivot.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.30), matShoe);
      shoe.position.set(0, -0.68, 0.05); shoe.castShadow = true;
      pivot.add(shoe);
      return pivot;
    }
    const leftLeg = makeLeg(-0.14);
    const rightLeg = makeLeg(0.14);
    bodyGroup.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.32), torsoMaterials);
    torso.position.y = 1.08; torso.castShadow = true;
    bodyGroup.add(torso);

    function makeArm(xOff) {
      const pivot = new THREE.Group();
      pivot.position.set(xOff, 1.36, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.32, 8), matShirtSide);
      upper.position.y = -0.16; upper.castShadow = true;
      pivot.add(upper);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.28, 8), matSkin);
      lower.position.y = -0.42; lower.castShadow = true;
      pivot.add(lower);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), matSkin);
      hand.position.y = -0.56;
      pivot.add(hand);
      return pivot;
    }
    const leftArm = makeArm(-0.36);
    const rightArm = makeArm(0.36);
    bodyGroup.add(leftArm, rightArm);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.12, 8), matSkin);
    neck.position.y = 1.46;
    bodyGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.y = 1.69;
    bodyGroup.add(headGroup);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 14),
      role === 'robber' ? new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }) : matSkin
    );
    head.castShadow = true;
    headGroup.add(head);

    const matEyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const matPupil = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    [-0.085, 0.085].forEach(ex => {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), matEyeWhite);
      ew.position.set(ex, 0.02, 0.205);
      headGroup.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), matPupil);
      ep.position.set(ex, 0.02, 0.235);
      headGroup.add(ep);
    });

    let visorMat = null;
    if (role === 'player' || role === 'playerGold') {
      const capCol = role === 'playerGold' ? 0xfacc15 : 0x00f0ff;
      visorMat = new THREE.MeshStandardMaterial({ color: capCol, metalness: 0.35, roughness: 0.3 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), visorMat);
      dome.position.y = 0.03;
      headGroup.add(dome);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.22), visorMat);
      brim.position.set(0, 0.06, 0.21);
      headGroup.add(brim);
    } else if (role === 'cashier' || role === 'security' || role === 'worker') {
      const capCol = role === 'cashier' ? 0x1d4ed8 : (role === 'security' ? 0x0f172a : 0x15803d);
      const capMat = new THREE.MeshStandardMaterial({ color: capCol, roughness: 0.5 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.252, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
      dome.position.y = 0.03;
      headGroup.add(dome);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.18), capMat);
      brim.position.set(0, 0.06, 0.2);
      headGroup.add(brim);
      if (role === 'security') {
        const badge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), matGoldBand);
        badge.position.set(0, 0.14, 0.24);
        headGroup.add(badge);
      }
    } else if (role === 'vip') {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.16, 6), matGoldBar);
      crown.position.y = 0.28;
      headGroup.add(crown);
    } else if (role === 'robber') {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.04), matSkin);
      slit.position.set(0, 0.02, 0.195);
      headGroup.add(slit);
      const bag = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.9 }));
      bag.scale.set(0.9, 1.15, 0.75);
      bag.position.set(0, 1.05, -0.32);
      bodyGroup.add(bag);
    } else {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.255, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), matHair);
      hair.position.y = 0.025;
      headGroup.add(hair);
    }

    const stackAnchor = new THREE.Group();
    stackAnchor.position.set(0, 0.96, 0.48);
    bodyGroup.add(stackAnchor);
    const stackMeshes = [];
    for (let i = 0; i < 18; i++) {
      const mLoose = createBillMesh(false);
      const mPacked = createBillMesh(true);
      mLoose.position.y = i * 0.095;
      mPacked.position.y = i * 0.095;
      mLoose.visible = false;
      mPacked.visible = false;
      stackAnchor.add(mLoose, mPacked);
      stackMeshes.push({ loose: mLoose, packed: mPacked });
    }

    const scooterGroup = new THREE.Group();
    scooterGroup.visible = false;
    if (opts.withScooter) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 1.15), new THREE.MeshStandardMaterial({ color: 0xe11d48, metalness: 0.4, roughness: 0.3 }));
      deck.position.set(0, 0.18, 0.05); deck.castShadow = true;
      scooterGroup.add(deck);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7 }));
      stem.position.set(0, 0.7, 0.52); stem.rotation.x = -0.15;
      scooterGroup.add(stem);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x0284c7 }));
      bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.2, 0.46);
      scooterGroup.add(bar);
      const wheelGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
      const wF = new THREE.Mesh(wheelGeo, wheelMat); wF.position.set(0, 0.16, 0.56);
      const wB = new THREE.Mesh(wheelGeo, wheelMat); wB.position.set(0, 0.16, -0.46);
      scooterGroup.add(wF, wB);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.35), new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
      glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03;
      scooterGroup.add(glow);
      root.add(scooterGroup);
    }

    return {
      root, bodyGroup, leftLeg, rightLeg, leftArm, rightArm, headGroup,
      torso, stackAnchor, stackMeshes, scooterGroup, visorMat,
      updatePose(walkPhase, isMoving, looseCount, packedCount, swayX = 0, ridingScooter = false) {
        const carrying = (looseCount + packedCount) > 0;
        scooterGroup.visible = ridingScooter;
        bodyGroup.position.y = ridingScooter ? 0.22 : (isMoving ? Math.abs(Math.sin(walkPhase)) * 0.08 : 0);

        if (ridingScooter) {
          leftLeg.rotation.x = 0.15; rightLeg.rotation.x = -0.15;
        } else if (isMoving) {
          leftLeg.rotation.x = Math.sin(walkPhase) * 0.65;
          rightLeg.rotation.x = -Math.sin(walkPhase) * 0.65;
        } else {
          leftLeg.rotation.x *= 0.8; rightLeg.rotation.x *= 0.8;
        }

        if (carrying) {
          leftArm.rotation.x = -1.25; rightArm.rotation.x = -1.25;
        } else if (ridingScooter) {
          leftArm.rotation.x = -0.95; rightArm.rotation.x = -0.95;
        } else if (isMoving) {
          leftArm.rotation.x = -Math.sin(walkPhase) * 0.55;
          rightArm.rotation.x = Math.sin(walkPhase) * 0.55;
        } else {
          leftArm.rotation.x *= 0.8; rightArm.rotation.x *= 0.8;
        }

        stackAnchor.rotation.z = swayX;
        const total = Math.min(18, looseCount + packedCount);
        for (let i = 0; i < 18; i++) {
          stackMeshes[i].loose.visible = i < looseCount;
          stackMeshes[i].packed.visible = i >= looseCount && i < total;
        }
      },
      setGoldSuit(enabled) {
        const newRole = enabled ? 'playerGold' : 'player';
        const tex = getUniformTexture(newRole);
        torso.material[0].color.setHex(enabled ? 0x18181b : 0xf8fafc);
        torso.material[4].map = tex;
        torso.material[4].needsUpdate = true;
        if (visorMat) visorMat.color.setHex(enabled ? 0xfacc15 : 0x00f0ff);
      }
    };
  }

  // ==================== BUILD 3D BANK ARCHITECTURE ====================
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  function addBox(w, h, d, mat, x, y, z, shadow = true, parent = worldGroup) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // Exterior Ground, Road & Sidewalk
  const grassMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 130),
    new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.95 })
  );
  grassMesh.rotation.x = -Math.PI / 2;
  grassMesh.position.y = -0.05;
  grassMesh.receiveShadow = true;
  worldGroup.add(grassMesh);

  const roadMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 95),
    new THREE.MeshStandardMaterial({ map: texRoad, roughness: 0.9 })
  );
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(-15.2, -0.02, 2);
  roadMesh.receiveShadow = true;
  worldGroup.add(roadMesh);

  addBox(3.4, 0.14, 48, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 }), -10.0, 0.02, 4, false);
  addBox(1.4, 0.12, 4.4, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }), -8.6, 0.04, 1.5, false);

  // Exterior 3D Traffic Cars
  const trafficCars = [];
  const carColors = [0xef4444, 0x3b82f6, 0xfacc15];
  for (let i = 0; i < 3; i++) {
    const car = new THREE.Group();
    addBox(1.8, 0.55, 3.6, new THREE.MeshStandardMaterial({ color: carColors[i], metalness: 0.35, roughness: 0.35 }), 0, 0.45, 0, true, car);
    addBox(1.5, 0.48, 1.9, new THREE.MeshStandardMaterial({ color: 0x93c5fd, metalness: 0.6, roughness: 0.2 }), 0, 0.92, -0.15, true, car);
    car.position.set(-16.8, 0, -28 + i * 26);
    worldGroup.add(car);
    trafficCars.push({ mesh: car, dir: -1, speed: 6.5 + i * 1.2 });
  }

  // 3D STGAMES ARMORED BANK TRUCK (Drives in on inner lane x = -13.2!)
  const truckGroup = new THREE.Group();
  const matTruckBody = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.35 });
  const matTruckGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 });
  addBox(2.3, 1.9, 4.8, matTruckBody, 0, 1.35, -0.5, true, truckGroup);
  addBox(2.15, 1.3, 1.7, matTruckBody, 0, 1.05, 2.55, true, truckGroup);
  addBox(1.9, 0.6, 0.15, new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7 }), 0, 1.35, 3.42, false, truckGroup);
  addBox(2.36, 0.22, 4.9, matTruckGold, 0, 1.4, -0.5, false, truckGroup);
  const truckSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.85, 3.2),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('STGAMES', 'ARMORED EXPORT', '#0f172a', '#facc15') })
  );
  truckSign.position.set(1.18, 1.5, -0.5);
  truckGroup.add(truckSign);
  const tWheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12);
  tWheelGeo.rotateZ(Math.PI / 2);
  const tWheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  [[-1.12, -1.8], [1.12, -1.8], [-1.12, 2.2], [1.12, 2.2]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(tWheelGeo, tWheelMat);
    w.position.set(wx, 0.42, wz);
    truckGroup.add(w);
  });
  truckGroup.position.set(-12.6, 0, -34);
  worldGroup.add(truckGroup);

  const exportPadRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.2, 28),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  exportPadRing.rotation.x = -Math.PI / 2;
  exportPadRing.position.set(-6.1, 0.045, 1.5);
  exportPadRing.visible = false;
  worldGroup.add(exportPadRing);

  const armoredTruck = {
    state: 'away', // away, arriving, parked, leaving
    z: -34,
    timer: 32,
    parkTimer: 0
  };

  function addTree(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
    trunk.position.y = 0.9; trunk.castShadow = true; g.add(trunk);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));
    c1.position.y = 2.5; c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 }));
    c2.position.y = 3.6; c2.castShadow = true;
    g.add(c1, c2);
    worldGroup.add(g);
  }
  [[-10.5, -12], [-10.5, -5.5], [-10.5, 7.0], [15.5, -10], [15.5, 2], [15.5, 14]].forEach(([x, z]) => addTree(x, z));

  // ==================== BANK FLOORS ====================
  const mainFloor = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), new THREE.MeshStandardMaterial({ map: texMarble, roughness: 0.35, metalness: 0.08 }));
  mainFloor.rotation.x = -Math.PI / 2; mainFloor.position.set(2, 0.01, 1); mainFloor.receiveShadow = true;
  worldGroup.add(mainFloor);

  const carpetMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.3), new THREE.MeshStandardMaterial({ map: texCarpet, roughness: 0.85 }));
  carpetMesh.rotation.x = -Math.PI / 2; carpetMesh.position.set(-4.5, 0.025, 1.5); carpetMesh.receiveShadow = true;
  worldGroup.add(carpetMesh);

  const vaultFloor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ map: texVaultFloor, roughness: 0.35, metalness: 0.5 }));
  vaultFloor.rotation.x = -Math.PI / 2; vaultFloor.position.set(8, 0.015, -10); vaultFloor.receiveShadow = true;
  worldGroup.add(vaultFloor);

  const hrFloor = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 8), new THREE.MeshStandardMaterial({ map: texWood, roughness: 0.55 }));
  hrFloor.rotation.x = -Math.PI / 2; hrFloor.position.set(-2.25, 0.015, -10); hrFloor.receiveShadow = true;
  worldGroup.add(hrFloor);

  const wing2Group = new THREE.Group();
  worldGroup.add(wing2Group);
  const wing2Floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 9), new THREE.MeshStandardMaterial({ map: texMarble, roughness: 0.35 }));
  wing2Floor.rotation.x = -Math.PI / 2; wing2Floor.position.set(2, 0.01, 12.5); wing2Floor.receiveShadow = true;
  wing2Group.add(wing2Floor);
  const carpet2 = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.1), new THREE.MeshStandardMaterial({ map: texCarpet, roughness: 0.85 }));
  carpet2.rotation.x = -Math.PI / 2; carpet2.position.set(-4.5, 0.025, 12.5);
  wing2Group.add(carpet2);

  // ==================== 3D WALLS, COLUMNS & SIGNAGE ====================
  const matWall = new THREE.MeshStandardMaterial({ map: texWall, roughness: 0.7 });
  const matSteelWall = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.36, metalness: 0.2, roughness: 0.1 });
  const matFrame = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });
  const matPillar = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const WH = 3.5;

  addBox(12.2, WH, 0.45, matWall, -2.1, WH / 2, -14.0);
  addBox(8.4, WH, 0.5, matSteelWall, 8.0, WH / 2, -14.0);
  addBox(0.5, WH, 8.2, matSteelWall, 3.8, WH / 2, -10.0);
  addBox(0.5, WH, 8.2, matSteelWall, 12.0, WH / 2, -10.0);
  addBox(0.45, WH, 14.2, matWall, 12.0, WH / 2, 1.0);
  addBox(0.45, WH, 13.7, matWall, -8.0, WH / 2, -7.15);
  addBox(0.45, WH, 4.7, matWall, -8.0, WH / 2, 5.65);
  addBox(0.65, 1.1, 4.2, matWall, -8.0, 3.15, 1.5);
  addBox(0.75, 3.7, 0.75, matPillar, -8.45, 1.85, -0.5);
  addBox(0.75, 3.7, 0.75, matPillar, -8.45, 1.85, 3.5);

  const roofSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.35, 5.6),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('STGAMES BANK', '3D TYCOON EMPIRE'), emissive: 0x0ea5e9, emissiveIntensity: 0.25 })
  );
  roofSign.position.set(-8.4, 4.35, 1.5); roofSign.castShadow = true;
  worldGroup.add(roofSign);

  const lobbyBanner = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 1.4, 4.4),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('STGAMES', 'OFFICIAL BANKING HQ', '#0f172a', '#facc15') })
  );
  lobbyBanner.position.set(11.72, 2.2, 1.2);
  worldGroup.add(lobbyBanner);

  // HR & Vault Divider Walls
  addBox(4.6, WH, 0.4, matWall, -5.7, WH / 2, -6.0);
  addBox(4.4, WH, 0.4, matWall, 1.6, WH / 2, -6.0);
  addBox(2.8, 0.9, 0.45, matFrame, -2.0, 3.05, -6.0);
  addBox(2.9, WH, 0.5, matSteelWall, 5.25, WH / 2, -6.0);
  addBox(2.7, WH, 0.5, matSteelWall, 10.65, WH / 2, -6.0);
  addBox(2.6, 0.9, 0.55, matSteelWall, 8.0, 3.05, -6.0);
  addBox(1.8, 1.5, 0.14, matGlass, 5.25, 1.8, -6.0, false);

  // Cutaway wall between Main Hall & Wing 2 (z = 8) with Doorway at x = 2.0
  addBox(8.5, 0.95, 0.4, matWall, -3.75, 0.475, 8.0);
  addBox(8.5, 0.95, 0.4, matWall, 7.75, 0.475, 8.0);

  // Wing 2 outer walls + entrance gap at z = 12.5
  addBox(0.45, WH, 9.2, matWall, 12.0, WH / 2, 12.5, true, wing2Group);
  addBox(0.45, WH, 2.9, matWall, -8.0, WH / 2, 9.45, true, wing2Group);
  addBox(0.45, WH, 2.9, matWall, -8.0, WH / 2, 15.55, true, wing2Group);
  addBox(0.6, 1.0, 3.6, matWall, -8.0, 3.1, 12.5, true, wing2Group);
  addBox(20.4, 0.85, 0.4, matWall, 2.0, 0.425, 17.0, true, wing2Group);

  function addPlant(x, z, parent = worldGroup) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.65, 10), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.7 }));
    pot.position.y = 0.325; pot.castShadow = true; g.add(pot);
    const fol = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 1), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 }));
    fol.position.y = 1.02; fol.castShadow = true; g.add(fol);
    parent.add(g);
  }
  addPlant(-6.8, -4.8); addPlant(10.8, 6.8); addPlant(-6.8, 6.8); addPlant(10.8, 15.8, wing2Group);

  // ==================== ANIMATED 3D DOORS ====================
  function makeSlideDoor(x, z, parent = worldGroup) {
    const dL = new THREE.Group();
    addBox(0.14, 2.55, 1.65, matGlass, 0, 1.28, 0, false, dL);
    addBox(0.18, 2.58, 0.12, matFrame, 0, 1.29, 0.8, false, dL);
    addBox(0.18, 2.58, 0.12, matFrame, 0, 1.29, -0.8, false, dL);
    dL.position.set(x, 0, z - 0.85);
    const dR = dL.clone();
    dR.position.set(x, 0, z + 0.85);
    parent.add(dL, dR);
    return { dL, dR, open: 0, baseZ: z };
  }
  const frontDoor = makeSlideDoor(-8.0, 1.5, worldGroup);
  const wing2FrontDoor = makeSlideDoor(-8.0, 12.5, wing2Group);

  function makeSwingDoor(x, z, w, hingeSide) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0, z);
    addBox(w, 2.55, 0.12, matGlass, hingeSide * (w / 2), 1.28, 0, false, pivot);
    addBox(0.1, 2.58, 0.16, matFrame, 0, 1.29, 0, false, pivot);
    addBox(0.1, 2.58, 0.16, matFrame, hingeSide * w, 1.29, 0, false, pivot);
    addBox(0.08, 0.55, 0.22, matGoldBand, hingeSide * (w - 0.18), 1.2, 0, false, pivot);
    worldGroup.add(pivot);
    return pivot;
  }
  const hrDoorL = makeSwingDoor(-3.35, -6.0, 1.32, 1);
  const hrDoorR = makeSwingDoor(-0.65, -6.0, 1.32, -1);
  let hrDoorOpen = 0;

  const w2DoorL = makeSwingDoor(0.6, 8.0, 1.36, 1);
  const w2DoorR = makeSwingDoor(3.4, 8.0, 1.36, -1);
  let w2DoorOpen = 0;

  const hrCrates = new THREE.Group();
  const matCrate = new THREE.MeshStandardMaterial({ color: 0xb47d49, roughness: 0.85 });
  [[-5.5, -10.5], [-4.1, -11.2], [0.2, -10.2], [1.6, -9.4], [-1.8, -11.8]].forEach(([cx, cz]) => {
    addBox(1.1, 1.0, 1.1, matCrate, cx, 0.5, cz, true, hrCrates);
  });
  worldGroup.add(hrCrates);

  // ==================== 3D STATIONS ====================
  const builtMeshes = {};
  const popAnimations = [];
  function triggerPopIn(obj) {
    obj.visible = true;
    obj.scale.set(0.05, 0.05, 0.05);
    popAnimations.push({ obj, t: 0 });
  }

  // Vault Shelves & Gold/Cash Stacks
  const vaultShelfItems = [];
  const matShelf = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 });
  addBox(6.2, 0.14, 1.4, matShelf, 8.0, 0.65, -12.6);
  addBox(6.2, 0.14, 1.4, matShelf, 8.0, 1.65, -12.6);
  addBox(0.16, 2.2, 1.4, matShelf, 5.0, 1.1, -12.6);
  addBox(0.16, 2.2, 1.4, matShelf, 11.0, 1.1, -12.6);
  for (let i = 0; i < 36; i++) {
    const row = Math.floor(i / 12);
    const col = i % 12;
    const item = createBillMesh(true, row === 2);
    item.position.set(5.45 + col * 0.46, row === 0 ? 0.8 : (row === 1 ? 1.8 : 1.98), -12.6 + ((i % 2) * 0.28 - 0.14));
    item.visible = false;
    worldGroup.add(item);
    vaultShelfItems.push(item);
  }

  // Heavy 3D Vault Safe Door
  const safeGroup = new THREE.Group();
  const vaultDoorPivot = new THREE.Group();
  vaultDoorPivot.position.set(6.75, 0, -6.0);
  safeGroup.add(vaultDoorPivot);
  addBox(2.45, 2.55, 0.38, new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.26 }), 1.22, 1.28, 0, true, vaultDoorPivot);
  addBox(2.2, 2.3, 0.44, new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 }), 1.22, 1.28, 0, false, vaultDoorPivot);
  const vaultWheel = new THREE.Group();
  vaultWheel.position.set(1.25, 1.35, 0.28);
  vaultWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 8, 20), matGoldBar));
  for (let s = 0; s < 4; s++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), matGoldBar);
    sp.rotation.z = (s * Math.PI) / 4;
    vaultWheel.add(sp);
  }
  vaultDoorPivot.add(vaultWheel);
  const vaultLedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const vaultLed = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), vaultLedMat);
  vaultLed.position.set(8.0, 2.8, -5.7);
  safeGroup.add(vaultLed);
  const vaultRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.15, 28), new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide }));
  vaultRing.rotation.x = -Math.PI / 2; vaultRing.position.set(8.0, 0.04, -4.4);
  safeGroup.add(vaultRing);
  safeGroup.visible = false;
  worldGroup.add(safeGroup);
  builtMeshes.safeDoor = safeGroup;

  // 3D STGAMES ATM Machine (New Logic!)
  const atmGroup = new THREE.Group();
  atmGroup.position.set(-4.6, 0, 5.7);
  addBox(1.25, 2.25, 0.95, new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.35 }), 0, 1.125, 0, true, atmGroup);
  addBox(0.95, 0.65, 0.08, new THREE.MeshBasicMaterial({ color: 0x00f0ff }), 0, 1.48, -0.49, false, atmGroup);
  const atmSign = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 0.1), new THREE.MeshStandardMaterial({ map: makeSignTexture('ATM', '', '#0284c7', '#facc15') }));
  atmSign.position.set(0, 2.02, -0.48);
  atmGroup.add(atmSign);
  const atmSlots = [];
  for (let i = 0; i < 10; i++) {
    const m = createBillMesh(false);
    m.position.set(0.9, 0.12 + i * 0.095, -0.15);
    m.visible = false;
    atmGroup.add(m);
    atmSlots.push(m);
  }
  const atmRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.92, 24), new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide }));
  atmRing.rotation.x = -Math.PI / 2; atmRing.position.set(0.9, 0.04, -0.8);
  atmGroup.add(atmRing);
  atmGroup.visible = false;
  worldGroup.add(atmGroup);
  builtMeshes.atm1 = atmGroup;

  // Cashier Desks
  function createCashierDesk(x, z, parent = worldGroup) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    addBox(1.5, 1.05, 3.0, new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45 }), 0, 0.525, 0, true, g);
    addBox(1.65, 0.14, 3.15, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 }), 0, 1.1, 0, true, g);
    addBox(0.08, 0.9, 2.6, matGlass, -0.72, 1.6, 0, false, g);
    addBox(0.12, 0.45, 0.65, matFrame, 0.1, 1.48, -0.75, true, g);
    addBox(0.05, 0.38, 0.58, new THREE.MeshBasicMaterial({ color: 0x22c55e }), 0.15, 1.48, -0.75, false, g);
    const cashSlots = [];
    for (let i = 0; i < 18; i++) {
      const m = createBillMesh(false);
      m.position.set(0.25 + (i % 2) * 0.46, 1.21 + Math.floor(i / 2) * 0.095, 0.72);
      m.visible = false; g.add(m); cashSlots.push(m);
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.02, 24), new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(1.55, 0.04, 0);
    g.add(ring);
    g.visible = false;
    parent.add(g);
    return { group: g, cashSlots };
  }
  const desk1Obj = createCashierDesk(-0.2, 1.5);
  builtMeshes.desk1 = desk1Obj.group;
  const desk2Obj = createCashierDesk(-0.2, 12.5, wing2Group);
  builtMeshes.desk2 = desk2Obj.group;

  const cashier1Avatar = createHumanAvatar('cashier');
  cashier1Avatar.root.position.set(1.2, 0, 1.5); cashier1Avatar.root.rotation.y = -Math.PI / 2; cashier1Avatar.root.visible = false;
  worldGroup.add(cashier1Avatar.root); builtMeshes.cashier1 = cashier1Avatar.root;

  const cashier2Avatar = createHumanAvatar('cashier');
  cashier2Avatar.root.position.set(1.2, 0, 12.5); cashier2Avatar.root.rotation.y = -Math.PI / 2; cashier2Avatar.root.visible = false;
  wing2Group.add(cashier2Avatar.root); builtMeshes.cashier2 = cashier2Avatar.root;

  // Banknote Counter Machines
  function createCounterMachine(x, z, parent = worldGroup) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    addBox(1.8, 1.2, 1.5, new THREE.MeshStandardMaterial({ color: 0x0369a1, metalness: 0.4, roughness: 0.35 }), 0, 0.6, 0, true, g);
    addBox(1.5, 0.38, 1.2, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 }), 0, 1.38, 0, true, g);
    const rGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.05, 12); rGeo.rotateX(Math.PI / 2);
    const rMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const roller1 = new THREE.Mesh(rGeo, rMat); roller1.position.set(-0.32, 1.62, 0);
    const roller2 = new THREE.Mesh(rGeo, rMat); roller2.position.set(0.32, 1.62, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 1.08), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    roller1.add(stripe); roller2.add(stripe.clone());
    g.add(roller1, roller2);
    const laser = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.15), new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.85 }));
    laser.position.set(0, 1.72, 0); laser.visible = false; g.add(laser);
    addBox(1.2, 0.78, 1.3, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 }), 1.55, 0.39, 0, true, g);
    const outSlots = [];
    for (let i = 0; i < 18; i++) {
      const m = createBillMesh(true);
      m.position.set(1.32 + (i % 2) * 0.46, 0.85 + Math.floor(i / 2) * 0.095, 0);
      m.visible = false; g.add(m); outSlots.push(m);
    }
    const inRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.02, 24), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
    inRing.rotation.x = -Math.PI / 2; inRing.position.set(-1.65, 0.04, 0);
    const outRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.02, 24), new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide }));
    outRing.rotation.x = -Math.PI / 2; outRing.position.set(2.55, 0.04, 0);
    g.add(inRing, outRing);
    g.visible = false;
    parent.add(g);
    return { group: g, roller1, roller2, laser, outSlots };
  }
  const counter1Obj = createCounterMachine(5.8, -1.2);
  builtMeshes.counter1 = counter1Obj.group;
  const counter2Obj = createCounterMachine(5.8, 12.5, wing2Group);
  builtMeshes.counter2 = counter2Obj.group;

  function createOfficeDesk(x, z, role, colorHex, title) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    addBox(2.6, 0.95, 1.25, new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 }), 0, 0.475, 0, true, g);
    addBox(2.75, 0.12, 1.38, new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }), 0, 1.0, 0, true, g);
    addBox(0.7, 0.44, 0.08, matFrame, 0, 1.32, 0.1, true, g);
    addBox(0.62, 0.36, 0.04, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), 0, 1.32, 0.14, false, g);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.08), new THREE.MeshStandardMaterial({ map: makeSignTexture(title, '', '#0f172a', '#22c55e') }));
    sign.position.set(0, 0.55, 0.65); g.add(sign);
    const npc = createHumanAvatar(role); npc.root.position.set(0, 0, -0.95); g.add(npc.root);
    const padRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.15, 24), new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide }));
    padRing.rotation.x = -Math.PI / 2; padRing.position.set(0, 0.04, 1.55); g.add(padRing);
    g.visible = false; worldGroup.add(g);
    return g;
  }
  builtMeshes.hrDesk = createOfficeDesk(-5.0, -10.8, 'hr', 0x16a34a, 'HR OFFICE');
  builtMeshes.upgradeDesk = createOfficeDesk(0.4, -10.8, 'tech', 0x0284c7, 'UPGRADES');

  const secDeskGroup = new THREE.Group();
  secDeskGroup.position.set(-5.6, 0, -3.8);
  addBox(1.8, 1.0, 1.0, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }), 0, 0.5, 0, true, secDeskGroup);
  addBox(0.65, 0.42, 0.08, new THREE.MeshBasicMaterial({ color: 0xef4444 }), -0.35, 1.28, 0, false, secDeskGroup);
  addBox(0.65, 0.42, 0.08, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), 0.38, 1.28, 0, false, secDeskGroup);
  secDeskGroup.visible = false; worldGroup.add(secDeskGroup);
  builtMeshes.securityDesk = secDeskGroup;

  const securityGuard = { avatar: createHumanAvatar('security'), x: -5.6, z: -2.2, rotY: 0, walkPhase: 0 };
  securityGuard.avatar.root.position.set(-5.6, 0, -2.2);
  securityGuard.avatar.root.visible = false;
  worldGroup.add(securityGuard.avatar.root);

  // ==================== BUILD PADS ====================
  const PADS = [
    { id: 'desk1', x: -0.2, z: 1.5, cost: 150, label: 'CASHIER DESK 1', req: () => true, xp: 8 },
    { id: 'counter1', x: 5.8, z: -1.2, cost: 200, label: 'BANKNOTE COUNTER', req: () => state.built.desk1, xp: 8 },
    { id: 'safeDoor', x: 8.0, z: -4.4, cost: 350, label: '3D VAULT DOOR', req: () => state.built.counter1, xp: 9 },
    { id: 'atm1', x: -4.6, z: 5.7, cost: 450, label: 'STGAMES 3D ATM', req: () => state.built.safeDoor, xp: 6 },
    { id: 'zoneHR', x: -2.0, z: -4.5, cost: 500, label: 'UNLOCK HR WING', req: () => state.level >= 2, xp: 6 },
    { id: 'hrDesk', x: -5.0, z: -9.5, cost: 300, label: 'HR OFFICE', req: () => state.built.zoneHR, xp: 6 },
    { id: 'upgradeDesk', x: 0.4, z: -9.5, cost: 350, label: 'UPGRADE TECH', req: () => state.built.hrDesk, xp: 6 },
    { id: 'cashier1', x: 1.3, z: 1.5, cost: 550, label: 'HIRE TELLER 1', req: () => state.built.upgradeDesk, xp: 7 },
    { id: 'securityDesk', x: -5.6, z: -2.6, cost: 650, label: 'STGAMES SECURITY', req: () => state.built.hrDesk, xp: 7 },
    { id: 'zoneWing2', x: 2.0, z: 6.6, cost: 1400, label: 'SOUTH VIP WING', req: () => state.level >= 3, xp: 10 },
    { id: 'desk2', x: -0.2, z: 12.5, cost: 900, label: 'CASHIER DESK 2', req: () => state.built.zoneWing2, xp: 10 },
    { id: 'cashier2', x: 1.3, z: 12.5, cost: 1100, label: 'HIRE TELLER 2', req: () => state.built.desk2, xp: 10 },
    { id: 'counter2', x: 5.8, z: 12.5, cost: 1300, label: 'COUNTER MK-II', req: () => state.built.desk2, xp: 10 }
  ];

  const padMeshes = {};
  PADS.forEach(pad => {
    const g = new THREE.Group();
    g.position.set(pad.x, 0.04, pad.z);
    const frame = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.22, 4), new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }));
    frame.rotation.x = -Math.PI / 2; frame.rotation.z = Math.PI / 4;
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
    fill.rotation.x = -Math.PI / 2;
    g.add(frame, fill);
    worldGroup.add(g);
    padMeshes[pad.id] = { group: g, frame, fill };
  });

  const beaconMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.65, 6.5, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  worldGroup.add(beaconMesh);

  function applyInitialBuildState() {
    hrCrates.visible = !state.built.zoneHR;
    wing2Group.visible = state.built.zoneWing2;
    Object.keys(builtMeshes).forEach(k => { if (builtMeshes[k]) builtMeshes[k].visible = !!state.built[k]; });
    if (state.built.securityDesk) securityGuard.avatar.root.visible = true;
  }
  applyInitialBuildState();

  // ==================== PLAYER & ENTITIES ====================
  const playerAvatar = createHumanAvatar(state.goldSuit ? 'playerGold' : 'player', { skin: 0xe0ac69, withScooter: true });
  worldGroup.add(playerAvatar.root);

  const arrowGroup = new THREE.Group();
  const arrowCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.65, 4),
    new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x0284c7, emissiveIntensity: 0.6 })
  );
  arrowCone.rotation.x = Math.PI / 2;
  arrowGroup.add(arrowCone);
  worldGroup.add(arrowGroup);

  const player = {
    x: -4.2, z: 3.4, rotY: 0,
    looseCash: 0, packedCash: 0,
    walkPhase: 0, pickupTimer: 0, dropTimer: 0, payBillTimer: 0, sway: 0,
    inHR: false, inUpg: false
  };

  const bank = {
    desk1Loose: 0,
    desk2Loose: 0,
    atmCash: 0,
    atmTimer: 0,
    counter1Queue: 0, counter1Timer: 0, counter1Packed: 0, counter1Count: 0, counter1Jammed: false,
    counter2Queue: 0, counter2Timer: 0, counter2Packed: 0, counter2Count: 0, counter2Jammed: false,
    vaultStacks: Math.min(36, Math.floor(state.cash / 150)),
    vaultOpenAmt: 0, vaultOpenHold: 0
  };

  const customers = [];
  const workers = [];
  const flyingBills = [];
  const particles3D = [];
  const floatingTexts = [];
  let robber = null;
  let robberCooldown = 48;
  let camShake = 0;

  function syncWorkers() {
    while (workers.length < state.hrCount) {
      const idx = workers.length;
      const av = createHumanAvatar('worker');
      const wx = -3.6 + idx * 1.1;
      const wz = -8.2;
      av.root.position.set(wx, 0, wz);
      worldGroup.add(av.root);
      workers.push({
        id: idx,
        avatar: av,
        x: wx, z: wz, rotY: 0,
        looseCash: 0, packedCash: 0,
        walkPhase: 0, actionCd: 0
      });
    }
  }
  syncWorkers();

  // ==================== MULTI-ROOM WAYPOINT PATHFINDING ROUTER ====================
  function getRoom(z) {
    if (z < -6.0) return 'hr';
    if (z > 8.0) return 'wing2';
    return 'lobby';
  }

  // Smoothly navigates any AI character through doorways between HR, Main Lobby & South VIP Wing!
  function routeMoveAI(ent, tx, tz, speed, dt) {
    const curRoom = getRoom(ent.z);
    const dstRoom = getRoom(tz);
    let gx = tx, gz = tz;

    if (curRoom !== dstRoom) {
      if (curRoom === 'hr') {
        // Exit HR via HR Doorway (-2.0, -6.0)
        if (Math.abs(ent.x - (-2.0)) > 0.65 && ent.z < -6.4) { gx = -2.0; gz = -6.9; }
        else { gx = -2.0; gz = -5.1; }
      } else if (curRoom === 'wing2') {
        // Exit South VIP Wing via Wing 2 Glass Doors (2.0, 8.0)
        if (Math.abs(ent.x - 2.0) > 0.65 && ent.z > 8.4) { gx = 2.0; gz = 8.9; }
        else { gx = 2.0; gz = 7.1; }
      } else if (curRoom === 'lobby') {
        if (dstRoom === 'hr') {
          if (Math.abs(ent.x - (-2.0)) > 0.65 && ent.z > -5.5) { gx = -2.0; gz = -5.1; }
          else { gx = -2.0; gz = -6.9; }
        } else if (dstRoom === 'wing2') {
          if (Math.abs(ent.x - 2.0) > 0.65 && ent.z < 7.5) { gx = 2.0; gz = 7.1; }
          else { gx = 2.0; gz = 8.9; }
        }
      }
    }

    const dx = gx - ent.x;
    const dz = gz - ent.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.16) {
      const step = Math.min(dist, speed * dt);
      ent.x += (dx / dist) * step;
      ent.z += (dz / dist) * step;
      ent.rotY = Math.atan2(dx, dz);
      return true;
    }
    return false;
  }

  // ==================== 3D FLYING BILLS & PARTICLES ====================
  function spawnFlyingBill(fromX, fromY, fromZ, toX, toY, toZ, packed = false, onArrive = null, isGold = false) {
    const mesh = createBillMesh(packed, isGold);
    mesh.position.set(fromX, fromY, fromZ);
    worldGroup.add(mesh);
    flyingBills.push({
      mesh, sx: fromX, sy: fromY, sz: fromZ, tx: toX, ty: toY, tz: toZ,
      t: 0, dur: 0.34, arcH: 1.5 + Math.random() * 0.4,
      spinX: (Math.random() - 0.5) * 14, spinY: (Math.random() - 0.5) * 14,
      onArrive
    });
    window.SFX.playBillTick();
  }

  const geoPart = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  function spawnParticles3D(x, y, z, colorHex, count = 10, speed = 4.0) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geoPart, mat);
      m.position.set(x, y, z);
      worldGroup.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      particles3D.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 2.0 + Math.random() * 3.4,
        vz: Math.sin(ang) * spd,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9
      });
    }
  }

  function spawnFloatText(x, y, z, text, color = '#4ade80', size = 16) {
    floatingTexts.push({ x, y, z, text, color, size, life: 1.15, maxLife: 1.15 });
  }

  // ==================== INPUT (JOYSTICK + PINCH ZOOM + WHEEL + WASD) ====================
  const keys = {};
  window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; window.SFX.init(); });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

  const joyBase = document.getElementById('joystick-base');
  const joyKnob = document.getElementById('joystick-knob');
  const joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
  const activePointers = new Map();
  let pinchStartDist = 0;
  let pinchStartZoom = 1.0;

  canvas.addEventListener('pointerdown', e => {
    window.SFX.init();
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
      // Switch to Pinch-to-Zoom!
      joy.active = false; joy.dx = 0; joy.dy = 0;
      joyBase.classList.add('hidden');
      const pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartZoom = state.zoomFactor;
      return;
    }
    if (joy.active) return;
    joy.active = true; joy.id = e.pointerId;
    joy.sx = e.clientX; joy.sy = e.clientY;
    joy.dx = 0; joy.dy = 0;
    joyBase.style.left = joy.sx + 'px';
    joyBase.style.top = joy.sy + 'px';
    joyKnob.style.transform = 'translate(-50%, -50%)';
    joyBase.classList.remove('hidden');
  });

  window.addEventListener('pointermove', e => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activePointers.size === 2 && pinchStartDist > 10) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      state.zoomFactor = Math.max(0.65, Math.min(1.65, pinchStartZoom * (pinchStartDist / dist)));
      return;
    }
    if (!joy.active || e.pointerId !== joy.id) return;
    const dx = e.clientX - joy.sx;
    const dy = e.clientY - joy.sy;
    const maxR = 42;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    joy.dx = dist > 5 ? (Math.cos(ang) * clamped) / maxR : 0;
    joy.dy = dist > 5 ? (Math.sin(ang) * clamped) / maxR : 0;
    joyKnob.style.transform = `translate(calc(-50% + ${Math.cos(ang) * clamped}px), calc(-50% + ${Math.sin(ang) * clamped}px))`;
  });

  function stopPointer(e) {
    activePointers.delete(e.pointerId);
    if (joy.active && e.pointerId === joy.id) {
      joy.active = false; joy.dx = 0; joy.dy = 0;
      joyBase.classList.add('hidden');
    }
  }
  window.addEventListener('pointerup', stopPointer);
  window.addEventListener('pointercancel', stopPointer);

  canvas.addEventListener('wheel', e => {
    state.zoomFactor = Math.max(0.65, Math.min(1.65, state.zoomFactor + (e.deltaY > 0 ? 0.08 : -0.08)));
  }, { passive: true });

  // ==================== WALKABLE COLLISION ====================
  function isWalkable(x, z) {
    if (x >= -7.35 && x <= 11.35 && z >= -5.35 && z <= 7.35) return true;
    if (state.built.zoneHR) {
      if (x >= -3.1 && x <= -0.9 && z >= -6.6 && z <= -5.2) return true;
      if (x >= -7.35 && x <= 3.15 && z >= -13.35 && z <= -6.45) return true;
    }
    if (state.built.zoneWing2) {
      if (x >= 0.8 && x <= 3.2 && z >= 7.2 && z <= 8.8) return true;
      if (x >= -7.35 && x <= 11.35 && z >= 8.55 && z <= 16.35) return true;
    }
    return false;
  }

  function moveEntitySmooth(ent, dx, dz) {
    if (isWalkable(ent.x + dx, ent.z)) ent.x += dx;
    if (isWalkable(ent.x, ent.z + dz)) ent.z += dz;
  }

  // ==================== XP, LEVELS & MISSIONS ====================
  function addXP(amt) {
    state.xp += amt;
    if (state.xp >= state.xpMax) {
      state.xp -= state.xpMax;
      state.level += 1;
      state.xpMax = 25 + (state.level - 1) * 15;
      window.SFX.playLevelUp();
      spawnParticles3D(player.x, 1.5, player.z, 0xfacc15, 26, 6.2);
      showLevelUpModal();
    }
    updateHUD();
    saveState();
  }

  function showLevelUpModal() {
    const reward = 120 + state.level * 60;
    document.getElementById('lu-level').textContent = state.level;
    document.getElementById('lu-reward-amt').textContent = '+' + fmtMoney(reward);
    const unlocks = document.getElementById('lu-unlocks');
    if (state.level === 2) {
      unlocks.innerHTML = `<div class="unlock-item"><span>🚪</span><p>HR WING</p></div><div class="unlock-item"><span>👔</span><p>STAFF</p></div><div class="unlock-item"><span>🛡️</span><p>SECURITY</p></div>`;
    } else if (state.level === 3) {
      unlocks.innerHTML = `<div class="unlock-item"><span>🏛️</span><p>VIP WING 2</p></div><div class="unlock-item"><span>💻</span><p>DESK 2</p></div><div class="unlock-item"><span>⚙️</span><p>COUNTER 2</p></div>`;
    } else {
      unlocks.innerHTML = `<div class="unlock-item"><span>🚚</span><p>EXPORT+</p></div><div class="unlock-item"><span>👑</span><p>VIP TIPS</p></div><div class="unlock-item"><span>💎</span><p>+1 GEM</p></div>`;
    }
    document.getElementById('modal-levelup').classList.remove('hidden');
    document.getElementById('btn-lu-claim').onclick = () => {
      state.cash += reward;
      state.gems += 1;
      window.SFX.playCash();
      document.getElementById('modal-levelup').classList.add('hidden');
      updateHUD(); saveState();
    };
  }

  function getCurrentObjective() {
    if (robber && robber.active) return { text: '⚠️ Catch the Bank Robber!', x: robber.x, z: robber.z };
    if (bank.counter1Jammed) return { text: '🔧 Counter 1 Jammed! Walk near to fix!', x: 5.8, z: -1.2 };
    if (bank.counter2Jammed) return { text: '🔧 Counter 2 Jammed! Walk near to fix!', x: 5.8, z: 12.5 };
    if (armoredTruck.state === 'parked' && bank.vaultStacks >= 4) return { text: '🚚 Armored Truck Ready! Step on Export Pad!', x: -6.1, z: 1.5 };
    if (!state.built.desk1) return { text: 'Build Cashier Desk 1 ($150)', x: -0.2, z: 1.5 };
    if (!state.built.counter1) return { text: 'Build Banknote Counter ($200)', x: 5.8, z: -1.2 };
    if (!state.built.safeDoor) return { text: 'Build 3D Vault Safe Door ($350)', x: 8.0, z: -4.4 };
    if (state.level === 1) {
      if (player.packedCash > 0) return { text: 'Deposit packed cash in the Vault!', x: 8.0, z: -4.4 };
      if (bank.counter1Packed > 0) return { text: 'Collect packed cash from Counter!', x: 8.35, z: -1.2 };
      if (player.looseCash > 0) return { text: 'Feed loose cash into Counter!', x: 4.15, z: -1.2 };
      return { text: 'Serve customers & collect cash!', x: 1.35, z: 1.5 };
    }
    if (!state.built.atm1) return { text: 'Build STGAMES 3D ATM ($450)', x: -4.6, z: 5.7 };
    if (!state.built.zoneHR) return { text: 'Unlock HR & Upgrade Wing ($500)', x: -2.0, z: -4.5 };
    if (!state.built.hrDesk) return { text: 'Build STGAMES HR Office ($300)', x: -5.0, z: -9.5 };
    if (!state.built.upgradeDesk) return { text: 'Build STGAMES Upgrade Tech ($350)', x: 0.4, z: -9.5 };
    if (!state.built.cashier1) return { text: 'Hire STGAMES Teller 1 ($550)', x: 1.3, z: 1.5 };
    if (!state.built.securityDesk) return { text: 'Build STGAMES Security Post ($650)', x: -5.6, z: -2.6 };
    if (state.level >= 3 && !state.built.zoneWing2) return { text: 'Unlock South VIP Wing ($1.4K)', x: 2.0, z: 6.6 };
    if (state.built.zoneWing2 && !state.built.desk2) return { text: 'Build Cashier Desk 2 ($900)', x: -0.2, z: 12.5 };
    if (state.built.desk2 && !state.built.counter2) return { text: 'Build Counter MK-II ($1.3K)', x: 5.8, z: 12.5 };
    return { text: 'Expand & Run STGAMES Bank Empire!', x: 8.0, z: -4.4 };
  }

  // ==================== UPGRADE MODALS ====================
  function renderHRModal() {
    const grid = document.getElementById('hr-grid');
    const items = [
      { title: 'STAFF SPEED', sub: '+22% Speed', icon: '🏃', lv: state.hrSpeedLv, max: 5, cost: [250, 450, 750, 1200][state.hrSpeedLv - 1] || 0, buy: () => { state.hrSpeedLv++; } },
      { title: 'STAFF CARRY', sub: '+2 Bundles', icon: '📦', lv: state.hrCapLv, max: 5, cost: [300, 550, 900, 1400][state.hrCapLv - 1] || 0, buy: () => { state.hrCapLv++; } },
      { title: 'HIRE STAFF', sub: 'Multi-Room', icon: '👔', lv: state.hrCount, max: 4, cost: [350, 650, 1100, 1800][state.hrCount] || 0, buy: () => { state.hrCount++; syncWorkers(); addXP(4); } }
    ];
    grid.innerHTML = '';
    items.forEach(it => {
      const maxed = it.lv >= it.max;
      const can = !maxed && state.cash >= it.cost;
      const dots = Array.from({ length: it.max }, (_, i) => `<span class="upg-dot ${i < it.lv ? 'filled' : ''}"></span>`).join('');
      const el = document.createElement('div');
      el.className = 'upg-card';
      el.innerHTML = `<h4>${it.title}</h4><div class="upg-sub">${it.sub}</div><div class="upg-icon">${it.icon}</div><div class="upg-dots">${dots}</div><button class="upg-btn" ${can ? '' : 'disabled'}>${maxed ? 'MAX' : fmtMoney(it.cost)}</button>`;
      el.querySelector('button').onclick = () => {
        if (!can) return;
        state.cash -= it.cost; it.buy();
        window.SFX.playBuild(); updateHUD(); renderHRModal(); saveState();
      };
      grid.appendChild(el);
    });
  }

  function renderPlayerModal() {
    const grid = document.getElementById('player-grid');
    const items = [
      { title: 'RUN SPEED', sub: 'Move Faster', icon: '⚡', lv: state.playerSpeedLv, max: 5, cost: [250, 450, 800, 1300][state.playerSpeedLv - 1] || 0, buy: () => { state.playerSpeedLv++; } },
      { title: 'CARRY STACK', sub: '+3 Max Bills', icon: '💵', lv: state.playerCapLv, max: 5, cost: [300, 550, 950, 1500][state.playerCapLv - 1] || 0, buy: () => { state.playerCapLv++; addXP(3); } },
      { title: 'BANK PROFIT', sub: '+$25/Bundle', icon: '📈', lv: state.playerProfitLv, max: 5, cost: [400, 750, 1200, 2000][state.playerProfitLv - 1] || 0, buy: () => { state.playerProfitLv++; } },
      { title: 'COUNTER RPM', sub: 'Faster Pack', icon: '⚙️', lv: state.counterSpeedLv, max: 5, cost: [350, 650, 1100, 1700][state.counterSpeedLv - 1] || 0, buy: () => { state.counterSpeedLv++; } }
    ];
    grid.innerHTML = '';
    items.forEach(it => {
      const maxed = it.lv >= it.max;
      const can = !maxed && state.cash >= it.cost;
      const dots = Array.from({ length: it.max }, (_, i) => `<span class="upg-dot ${i < it.lv ? 'filled' : ''}"></span>`).join('');
      const el = document.createElement('div');
      el.className = 'upg-card';
      el.innerHTML = `<h4>${it.title}</h4><div class="upg-sub">${it.sub}</div><div class="upg-icon">${it.icon}</div><div class="upg-dots">${dots}</div><button class="upg-btn" ${can ? '' : 'disabled'}>${maxed ? 'MAX' : fmtMoney(it.cost)}</button>`;
      el.querySelector('button').onclick = () => {
        if (!can) return;
        state.cash -= it.cost; it.buy();
        window.SFX.playBuild(); updateHUD(); renderPlayerModal(); saveState();
      };
      grid.appendChild(el);
    });
  }

  // ==================== UI BUTTON EVENTS ====================
  document.querySelectorAll('.btn-close').forEach(btn => {
    btn.onclick = () => { window.SFX.playClick(); document.getElementById(btn.dataset.close).classList.add('hidden'); };
  });

  function updateShopUI() {
    const b1 = document.getElementById('btn-buy-scooter');
    b1.textContent = state.vipScooter ? 'OWNED' : '💎 5'; b1.disabled = state.vipScooter || state.gems < 5;
    const b2 = document.getElementById('btn-buy-gold');
    b2.textContent = state.goldSuit ? 'OWNED' : '$3.5K'; b2.disabled = state.goldSuit || state.cash < 3500;
    const b3 = document.getElementById('btn-buy-magnet');
    b3.textContent = state.cashMagnet ? 'OWNED' : '💎 4'; b3.disabled = state.cashMagnet || state.gems < 4;
  }

  document.getElementById('btn-shop').onclick = () => {
    window.SFX.playClick(); updateShopUI();
    document.getElementById('modal-shop').classList.remove('hidden');
  };
  document.getElementById('btn-buy-scooter').onclick = () => {
    if (state.vipScooter || state.gems < 5) return;
    state.gems -= 5; state.vipScooter = true;
    window.SFX.playLevelUp(); spawnParticles3D(player.x, 1, player.z, 0x00f0ff, 22, 5);
    updateHUD(); updateShopUI(); saveState();
  };
  document.getElementById('btn-buy-gold').onclick = () => {
    if (state.goldSuit || state.cash < 3500) return;
    state.cash -= 3500; state.goldSuit = true;
    playerAvatar.setGoldSuit(true);
    window.SFX.playLevelUp(); spawnParticles3D(player.x, 1.4, player.z, 0xfacc15, 24, 5.5);
    updateHUD(); updateShopUI(); saveState();
  };
  document.getElementById('btn-buy-magnet').onclick = () => {
    if (state.cashMagnet || state.gems < 4) return;
    state.gems -= 4; state.cashMagnet = true;
    window.SFX.playLevelUp(); updateHUD(); updateShopUI(); saveState();
  };

  const CAM_LABELS = ['FULL', 'AUTO', 'CLOSE'];
  document.getElementById('cam-label').textContent = CAM_LABELS[state.camMode] || 'FULL';
  document.getElementById('btn-cam').onclick = () => {
    window.SFX.playClick();
    state.camMode = (state.camMode + 1) % 3;
    document.getElementById('cam-label').textContent = CAM_LABELS[state.camMode];
    const names = ['FULL BANK VIEW', 'SMART FOLLOW', 'CLOSE 3D VIEW'];
    spawnFloatText(player.x, 2.4, player.z, '🎥 ' + names[state.camMode], '#38bdf8', 15);
    saveState();
  };

  document.getElementById('btn-zoom-in').onclick = () => {
    window.SFX.playClick();
    state.zoomFactor = Math.max(0.65, state.zoomFactor - 0.14);
    saveState();
  };
  document.getElementById('btn-zoom-out').onclick = () => {
    window.SFX.playClick();
    state.zoomFactor = Math.min(1.65, state.zoomFactor + 0.14);
    saveState();
  };

  document.getElementById('btn-compass').onclick = () => {
    window.SFX.playClick();
    const obj = getCurrentObjective();
    spawnFloatText(player.x, 2.5, player.z, '➜ ' + obj.text, '#facc15', 15);
  };

  document.getElementById('btn-settings').onclick = () => {
    window.SFX.playClick();
    document.getElementById('modal-settings').classList.remove('hidden');
  };
  document.getElementById('toggle-sfx').onclick = function () {
    window.SFX.sfxEnabled = !window.SFX.sfxEnabled;
    this.textContent = window.SFX.sfxEnabled ? 'ON' : 'OFF';
    this.className = 'toggle-btn ' + (window.SFX.sfxEnabled ? 'on' : 'off');
  };
  document.getElementById('toggle-bgm').onclick = function () {
    window.SFX.bgmEnabled = !window.SFX.bgmEnabled;
    this.textContent = window.SFX.bgmEnabled ? 'ON' : 'OFF';
    this.className = 'toggle-btn ' + (window.SFX.bgmEnabled ? 'on' : 'off');
  };
  document.getElementById('toggle-shadows').onclick = function () {
    state.shadowsHigh = !state.shadowsHigh;
    renderer.shadowMap.enabled = state.shadowsHigh;
    this.textContent = state.shadowsHigh ? 'HIGH' : 'LOW';
    this.className = 'toggle-btn ' + (state.shadowsHigh ? 'on' : 'off');
    saveState();
  };
  document.getElementById('btn-reset-save').onclick = () => {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  };

  function updateHUD() {
    document.getElementById('hud-cash').textContent = fmtMoney(state.cash);
    document.getElementById('hud-gems').textContent = state.gems;
    document.getElementById('hud-level').textContent = state.level;
    document.getElementById('hud-xp-text').textContent = `${state.xp}/${state.xpMax}`;
    document.getElementById('xp-bar-fill').style.width = `${Math.min(100, (state.xp / state.xpMax) * 100)}%`;
    document.getElementById('mission-text').textContent = getCurrentObjective().text;
    document.getElementById('stat-staff').textContent = state.hrCount + (state.built.cashier1 ? 1 : 0) + (state.built.cashier2 ? 1 : 0) + (state.built.securityDesk ? 1 : 0);
    document.getElementById('stat-vault').textContent = Math.round((bank.vaultStacks / 36) * 100) + '%';
    document.getElementById('stat-served').textContent = state.servedTotal;
  }
  updateHUD();

  // ==================== STATS & BALANCE ====================
  function getPlayerMaxCap() { return 4 + (state.playerCapLv - 1) * 3 + (state.vipScooter ? 4 : 0); }
  function getPlayerSpeed() {
    let sp = (4.8 + (state.playerSpeedLv - 1) * 0.72) * (state.vipScooter ? 1.45 : 1);
    if ((player.looseCash + player.packedCash) >= getPlayerMaxCap()) sp *= 0.88;
    return sp;
  }
  function getBundlePayout() { return Math.round((65 + (state.playerProfitLv - 1) * 25) * (state.goldSuit ? 1.35 : 1)); }
  function getTellerFee(isVip) {
    const base = 25 + (state.playerProfitLv - 1) * 8;
    return Math.round((isVip ? base * 2 : base) * (state.goldSuit ? 1.35 : 1));
  }
  function getCounterDur() { return Math.max(0.38, 1.15 - (state.counterSpeedLv - 1) * 0.18); }

  // ==================== BANK ROBBER CHALLENGE ====================
  function spawnRobber() {
    const av = createHumanAvatar('robber');
    av.root.position.set(-10.5, 0, 1.5);
    worldGroup.add(av.root);
    robber = { avatar: av, x: -10.5, z: 1.5, rotY: Math.PI / 2, phase: 'enter', stolen: 0, walkPhase: 0, active: true };
    const alertEl = document.getElementById('alert-banner');
    alertEl.textContent = '⚠️ ROBBER IN THE BANK! CATCH THEM!';
    alertEl.classList.remove('hidden');
    window.SFX.playAlarm();
    spawnFloatText(-7.5, 2.6, 1.5, '🚨 ROBBER!', '#ef4444', 19);
  }

  function bustRobber() {
    if (!robber || !robber.active) return;
    robber.active = false;
    window.SFX.playBust();
    camShake = 0.28;
    spawnParticles3D(robber.x, 1.3, robber.z, 0x38bdf8, 22, 6);
    spawnParticles3D(robber.x, 1.3, robber.z, 0xfacc15, 16, 5);
    const bounty = 160 + state.level * 40;
    state.cash += bounty;
    state.gems += 1;
    if (robber.stolen > 0) bank.desk1Loose += robber.stolen;
    spawnFloatText(robber.x, 2.4, robber.z, `🚔 BUSTED! +${fmtMoney(bounty)} +1💎`, '#38bdf8', 17);
    worldGroup.remove(robber.avatar.root);
    robber = null;
    robberCooldown = 62;
    document.getElementById('alert-banner').classList.add('hidden');
    updateHUD(); saveState();
  }

  // ==================== UPDATE LOOP ====================
  let lastTime = performance.now();
  let custSpawnCd = 1.2;
  let custCounter = 0;

  function update(dt, nowSec) {
    // 1. Exterior Traffic Cars
    trafficCars.forEach(c => {
      c.mesh.position.z += c.dir * c.speed * dt;
      if (c.mesh.position.z < -38) c.mesh.position.z = 38;
    });

    // 2. Armored Bank Truck Export Logic
    if (state.built.safeDoor) {
      if (armoredTruck.state === 'away') {
        armoredTruck.timer -= dt;
        if (armoredTruck.timer <= 0 && bank.vaultStacks >= 4) {
          armoredTruck.state = 'arriving';
          armoredTruck.z = -34;
        }
      } else if (armoredTruck.state === 'arriving') {
        armoredTruck.z += 11 * dt;
        if (armoredTruck.z >= 1.5) {
          armoredTruck.z = 1.5;
          armoredTruck.state = 'parked';
          armoredTruck.parkTimer = 26;
          exportPadRing.visible = true;
          window.SFX.playTruckHorn();
          spawnFloatText(-8.5, 2.8, 1.5, '🚚 ARMORED TRUCK READY!', '#facc15', 16);
          updateHUD();
        }
      } else if (armoredTruck.state === 'parked') {
        armoredTruck.parkTimer -= dt;
        const pulse = 1 + Math.sin(nowSec * 5) * 0.08;
        exportPadRing.scale.set(pulse, pulse, 1);
        if (Math.hypot(player.x - (-6.1), player.z - 1.5) < 1.65 && bank.vaultStacks >= 4) {
          const shipCount = Math.min(10, bank.vaultStacks);
          bank.vaultStacks -= shipCount;
          const bonus = Math.round(shipCount * getBundlePayout() * 0.35);
          state.cash += bonus;
          window.SFX.playVaultOpen();
          window.SFX.playTruckHorn();
          for (let g = 0; g < Math.min(6, shipCount); g++) {
            setTimeout(() => spawnFlyingBill(8.0, 1.6, -6.5, -12.0, 1.8, 1.5, true, null, true), g * 75);
          }
          spawnFloatText(-6.1, 2.5, 1.5, `🚚 EXPORT BONUS +${fmtMoney(bonus)}!`, '#facc15', 18);
          addXP(5);
          armoredTruck.state = 'leaving';
          exportPadRing.visible = false;
        } else if (armoredTruck.parkTimer <= 0) {
          armoredTruck.state = 'leaving';
          exportPadRing.visible = false;
        }
      } else if (armoredTruck.state === 'leaving') {
        armoredTruck.z += 11 * dt;
        if (armoredTruck.z > 38) {
          armoredTruck.state = 'away';
          armoredTruck.timer = 45;
          updateHUD();
        }
      }
      truckGroup.position.z = armoredTruck.z;
    }

    // 3. Player Movement
    let ix = joy.dx, iz = joy.dy;
    if (keys['w'] || keys['arrowup']) iz -= 1;
    if (keys['s'] || keys['arrowdown']) iz += 1;
    if (keys['a'] || keys['arrowleft']) ix -= 1;
    if (keys['d'] || keys['arrowright']) ix += 1;
    const mag = Math.hypot(ix, iz);
    const isMoving = mag > 0.06;
    if (isMoving) {
      ix /= Math.max(1, mag); iz /= Math.max(1, mag);
      const sp = getPlayerSpeed();
      moveEntitySmooth(player, ix * sp * dt, iz * sp * dt);
      const targetRot = Math.atan2(ix, iz);
      let diff = targetRot - player.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.rotY += diff * Math.min(1, dt * 13);
      player.walkPhase += dt * (state.vipScooter ? 16 : 12);
      player.sway += (Math.sin(player.walkPhase * 0.5) * 0.14 - player.sway) * dt * 8;
      if (Math.random() < 0.18) spawnParticles3D(player.x, 0.12, player.z, 0xe2e8f0, 1, 1.0);
    } else {
      player.sway *= 0.85;
    }
    playerAvatar.root.position.set(player.x, 0, player.z);
    playerAvatar.root.rotation.y = player.rotY;
    playerAvatar.updatePose(player.walkPhase, isMoving, player.looseCash, player.packedCash, player.sway, state.vipScooter);

    // 4. Build Pads
    player.payBillTimer = Math.max(0, player.payBillTimer - dt);
    PADS.forEach(pad => {
      const pm = padMeshes[pad.id];
      const show = !state.built[pad.id] && pad.req();
      pm.group.visible = show;
      if (!show) return;
      const pulse = 1 + Math.sin(nowSec * 4.5) * 0.06;
      pm.frame.scale.set(pulse, pulse, 1);
      const ratio = state.paid[pad.id] / pad.cost;
      pm.fill.scale.set(Math.max(0.05, ratio), Math.max(0.05, ratio), 1);

      if (Math.hypot(player.x - pad.x, player.z - pad.z) < 1.55) {
        const rem = pad.cost - state.paid[pad.id];
        if (rem > 0 && state.cash > 0) {
          const pay = Math.min(rem, state.cash, Math.max(12, pad.cost * dt * 1.15));
          state.cash -= pay;
          state.paid[pad.id] += pay;
          if (player.payBillTimer <= 0) {
            player.payBillTimer = 0.12;
            spawnFlyingBill(player.x, 1.1, player.z, pad.x, 0.25, pad.z, false);
          }
          if (state.paid[pad.id] >= pad.cost - 0.5) {
            state.paid[pad.id] = pad.cost;
            state.built[pad.id] = true;
            window.SFX.playBuild();
            camShake = 0.25;
            spawnParticles3D(pad.x, 1.1, pad.z, 0xfacc15, 22, 5.5);
            spawnParticles3D(pad.x, 1.1, pad.z, 0x00f0ff, 14, 4.5);
            spawnFloatText(pad.x, 2.3, pad.z, '✨ ' + pad.label + ' BUILT!', '#facc15', 16);

            if (pad.id === 'zoneHR') {
              hrCrates.visible = false;
              spawnParticles3D(-2.0, 1.0, -10.0, 0xb47d49, 26, 6.0);
            } else if (pad.id === 'zoneWing2') {
              triggerPopIn(wing2Group);
            } else if (builtMeshes[pad.id]) {
              triggerPopIn(builtMeshes[pad.id]);
            }
            if (pad.id === 'securityDesk') securityGuard.avatar.root.visible = true;
            addXP(pad.xp);
          }
          updateHUD();
        }
      }
    });

    // 5. HR & Upgrade Office Modal Triggers
    if (state.built.hrDesk) {
      const inHR = Math.hypot(player.x - (-5.0), player.z - (-9.25)) < 1.35;
      if (inHR && !player.inHR) { renderHRModal(); document.getElementById('modal-hr').classList.remove('hidden'); }
      player.inHR = inHR;
    }
    if (state.built.upgradeDesk) {
      const inUpg = Math.hypot(player.x - 0.4, player.z - (-9.25)) < 1.35;
      if (inUpg && !player.inUpg) { renderPlayerModal(); document.getElementById('modal-player').classList.remove('hidden'); }
      player.inUpg = inUpg;
    }

    // 6. ATM Passive Income Generation Logic
    if (state.built.atm1 && bank.atmCash < 10) {
      bank.atmTimer += dt;
      if (bank.atmTimer >= 7.5) {
        bank.atmTimer = 0;
        bank.atmCash++;
        spawnParticles3D(-3.7, 1.0, 5.55, 0x00f0ff, 6, 2.2);
      }
    }

    // 7. Customers Spawning, Queueing & Patience
    if (state.built.desk1) {
      custSpawnCd -= dt;
      const maxCust = state.built.desk2 ? 8 : 4;
      if (custSpawnCd <= 0 && customers.length < maxCust) {
        custCounter++;
        const isVip = (custCounter % 5 === 0);
        const role = isVip ? 'vip' : ('cust' + (custCounter % 6));
        const useDesk2 = state.built.desk2 && customers.filter(c => c.desk === 2 && c.state === 'queue').length < 4;
        const av = createHumanAvatar(role);
        const startZ = useDesk2 ? 12.5 : 1.5;
        av.root.position.set(-10.5, 0, startZ);
        worldGroup.add(av.root);
        customers.push({
          avatar: av, x: -10.5, z: startZ, rotY: Math.PI / 2,
          desk: useDesk2 ? 2 : 1, isVip, state: 'queue',
          serviceProg: 0, patience: isVip ? 24 : 32, maxPatience: isVip ? 24 : 32, walkPhase: 0
        });
        custSpawnCd = state.built.desk2 ? 2.1 : 2.9;
      }
    }

    [1, 2].forEach(deskNum => {
      const q = customers.filter(c => c.desk === deskNum && c.state === 'queue');
      const deskX = -0.2;
      const deskZ = deskNum === 1 ? 1.5 : 12.5;
      const playerServing = Math.hypot(player.x - 1.35, player.z - deskZ) < 1.45;
      const hasTeller = (deskNum === 1 && state.built.cashier1) || (deskNum === 2 && state.built.cashier2);

      q.forEach((c, idx) => {
        const tx = deskX - 1.55 - idx * 1.45;
        const tz = deskZ;
        const dx = tx - c.x, dz = tz - c.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.14) {
          c.x += (dx / dist) * 3.1 * dt; c.z += (dz / dist) * 3.1 * dt;
          c.rotY = Math.atan2(dx, dz); c.walkPhase += dt * 10;
          c.avatar.updatePose(c.walkPhase, true, 0, 0);
        } else {
          c.rotY = Math.PI / 2; c.avatar.updatePose(0, false, 0, 0);
          if (idx === 0 && (playerServing || hasTeller)) {
            const rate = (c.isVip ? 0.55 : 0.85) * (playerServing ? 1.25 : 0.82);
            c.serviceProg += dt * rate;
            if (c.serviceProg >= 1) {
              c.state = 'leaving';
              state.servedTotal++;
              const fee = getTellerFee(c.isVip);
              state.cash += fee;
              const drops = c.isVip ? 4 : 2;
              window.SFX.playCash();
              spawnFloatText(c.x, 2.5, c.z, c.isVip ? `👑 +${fmtMoney(fee)}` : `😊 +${fmtMoney(fee)}`, '#4ade80', 16);
              for (let b = 0; b < drops; b++) {
                setTimeout(() => {
                  spawnFlyingBill(c.x, 1.2, c.z, deskX + 0.3, 1.3, deskZ + 0.72, false, () => {
                    if (deskNum === 1) bank.desk1Loose = Math.min(18, bank.desk1Loose + 1);
                    else bank.desk2Loose = Math.min(18, bank.desk2Loose + 1);
                  });
                }, b * 95);
              }
              updateHUD();
            }
          } else {
            c.patience -= dt;
            if (c.patience <= 0) {
              c.state = 'angry';
              window.SFX.playAngry();
              spawnParticles3D(c.x, 1.8, c.z, 0xef4444, 10, 3);
              spawnFloatText(c.x, 2.5, c.z, '😠 TOO SLOW!', '#ef4444', 15);
            }
          }
        }
      });
    });

    for (let i = customers.length - 1; i >= 0; i--) {
      const c = customers[i];
      if (c.state === 'leaving' || c.state === 'angry') {
        c.x -= (c.state === 'angry' ? 4.4 : 3.2) * dt;
        c.rotY = -Math.PI / 2; c.walkPhase += dt * 11;
        c.avatar.updatePose(c.walkPhase, true, 0, 0);
        if (c.x < -11.5) { worldGroup.remove(c.avatar.root); customers.splice(i, 1); }
      }
      c.avatar.root.position.set(c.x, 0, c.z);
      c.avatar.root.rotation.y = c.rotY;
    }

    // 8. Player Cash Pickup / Counter Feed / Jam Repair / Vault Deposit
    const maxCap = getPlayerMaxCap();
    const pickRad = state.cashMagnet ? 2.5 : 1.75;
    const stepDelay = state.cashMagnet ? 0.085 : 0.125;
    player.pickupTimer = Math.max(0, player.pickupTimer - dt);
    player.dropTimer = Math.max(0, player.dropTimer - dt);

    // Fix Jammed Counters on proximity
    if (bank.counter1Jammed && Math.hypot(player.x - 5.8, player.z - (-1.2)) < 2.4) {
      bank.counter1Jammed = false; bank.counter1Count = 0;
      window.SFX.playRepair();
      spawnParticles3D(5.8, 1.6, -1.2, 0x38bdf8, 16, 4.5);
      spawnFloatText(5.8, 2.4, -1.2, '🔧 FIXED! +3 XP', '#38bdf8', 16);
      addXP(3);
    }
    if (bank.counter2Jammed && Math.hypot(player.x - 5.8, player.z - 12.5) < 2.4) {
      bank.counter2Jammed = false; bank.counter2Count = 0;
      window.SFX.playRepair();
      spawnParticles3D(5.8, 1.6, 12.5, 0x38bdf8, 16, 4.5);
      spawnFloatText(5.8, 2.4, 12.5, '🔧 FIXED! +3 XP', '#38bdf8', 16);
      addXP(3);
    }

    // Pickup loose cash from Desk 1, Desk 2, or ATM
    if (player.pickupTimer <= 0 && player.packedCash === 0 && player.looseCash < maxCap) {
      if (state.built.desk1 && bank.desk1Loose > 0 && Math.hypot(player.x - 0.8, player.z - 1.9) < pickRad) {
        bank.desk1Loose--; player.pickupTimer = stepDelay;
        spawnFlyingBill(0.1, 1.3, 2.2, player.x, 1.2, player.z, false, () => {
          player.looseCash = Math.min(maxCap, player.looseCash + 1);
          if (state.level === 1 && state.xp < 19) addXP(1);
        });
      } else if (state.built.desk2 && bank.desk2Loose > 0 && Math.hypot(player.x - 0.8, player.z - 12.9) < pickRad) {
        bank.desk2Loose--; player.pickupTimer = stepDelay;
        spawnFlyingBill(0.1, 1.3, 13.2, player.x, 1.2, player.z, false, () => {
          player.looseCash = Math.min(maxCap, player.looseCash + 1);
        });
      } else if (state.built.atm1 && bank.atmCash > 0 && Math.hypot(player.x - (-3.7), player.z - 4.9) < pickRad) {
        bank.atmCash--; player.pickupTimer = stepDelay;
        spawnFlyingBill(-3.7, 0.6, 5.55, player.x, 1.2, player.z, false, () => {
          player.looseCash = Math.min(maxCap, player.looseCash + 1);
        });
      }
    }

    // Feed Counters
    if (player.dropTimer <= 0 && player.looseCash > 0) {
      if (state.built.counter1 && Math.hypot(player.x - 4.15, player.z - (-1.2)) < pickRad) {
        player.looseCash--; player.dropTimer = stepDelay;
        spawnFlyingBill(player.x, 1.2, player.z, 5.6, 1.65, -1.2, false, () => {
          bank.counter1Queue++;
          if (state.level === 1 && state.xp < 22) addXP(1);
        });
      } else if (state.built.counter2 && Math.hypot(player.x - 4.15, player.z - 12.5) < pickRad) {
        player.looseCash--; player.dropTimer = stepDelay;
        spawnFlyingBill(player.x, 1.2, player.z, 5.6, 1.65, 12.5, false, () => { bank.counter2Queue++; });
      }
    }

    // Process Counters (with Overheat / Jam Logic!)
    const cDur = getCounterDur();
    function tickCounter(built, qKey, tKey, pKey, cntKey, jamKey, obj) {
      if (!built) return;
      if (bank[jamKey]) {
        obj.laser.visible = false;
        if (Math.random() < 0.16) spawnParticles3D(obj.group.position.x, 1.8, obj.group.position.z, 0x64748b, 1, 1.2);
        return;
      }
      const active = bank[qKey] > 0 && bank[pKey] < 18;
      obj.laser.visible = active;
      if (active) {
        obj.roller1.rotation.z -= dt * 16;
        obj.roller2.rotation.z += dt * 16;
        obj.laser.material.opacity = 0.5 + Math.sin(nowSec * 30) * 0.4;
        bank[tKey] += dt;
        if (bank[tKey] >= cDur) {
          bank[tKey] = 0; bank[qKey]--; bank[pKey]++; bank[cntKey]++;
          window.SFX.playCounterTick();
          spawnParticles3D(obj.group.position.x + 1.5, 1.3, obj.group.position.z, 0x4ade80, 5, 2.4);
          if (state.level >= 2 && bank[cntKey] >= 18) {
            bank[jamKey] = true;
            window.SFX.playJam();
            spawnFloatText(obj.group.position.x, 2.4, obj.group.position.z, '🔧 JAMMED!', '#f97316', 16);
            updateHUD();
          }
        }
      }
    }
    tickCounter(state.built.counter1, 'counter1Queue', 'counter1Timer', 'counter1Packed', 'counter1Count', 'counter1Jammed', counter1Obj);
    tickCounter(state.built.counter2, 'counter2Queue', 'counter2Timer', 'counter2Packed', 'counter2Count', 'counter2Jammed', counter2Obj);

    // Pickup Packed Bundles
    if (player.pickupTimer <= 0 && player.looseCash === 0 && player.packedCash < maxCap) {
      if (state.built.counter1 && bank.counter1Packed > 0 && Math.hypot(player.x - 8.35, player.z - (-1.2)) < pickRad) {
        bank.counter1Packed--; player.pickupTimer = stepDelay;
        spawnFlyingBill(7.35, 1.1, -1.2, player.x, 1.2, player.z, true, () => { player.packedCash = Math.min(maxCap, player.packedCash + 1); });
      } else if (state.built.counter2 && bank.counter2Packed > 0 && Math.hypot(player.x - 8.35, player.z - 12.5) < pickRad) {
        bank.counter2Packed--; player.pickupTimer = stepDelay;
        spawnFlyingBill(7.35, 1.1, 12.5, player.x, 1.2, player.z, true, () => { player.packedCash = Math.min(maxCap, player.packedCash + 1); });
      }
    }

    // Deposit Packed Bundles in Main Vault
    if (state.built.safeDoor && player.packedCash > 0 && player.dropTimer <= 0) {
      if (Math.hypot(player.x - 8.0, player.z - (-4.4)) < 1.85) {
        player.packedCash--; player.dropTimer = 0.14;
        if (bank.vaultOpenHold <= 0.1) window.SFX.playVaultOpen();
        bank.vaultOpenHold = 1.8;
        const payout = getBundlePayout();
        spawnFlyingBill(player.x, 1.3, player.z, 8.0, 1.5, -11.5, true, () => {
          state.cash += payout;
          bank.vaultStacks = Math.min(36, bank.vaultStacks + 1);
          spawnParticles3D(8.0, 1.5, -7.2, 0xfacc15, 10, 4.0);
          spawnFloatText(8.0, 2.6, -5.2, '+' + fmtMoney(payout), '#4ade80', 18);
          addXP(2);
        });
      }
    }

    // 9. MULTI-ROOM AI HR STAFF RUNNERS (FULLY SERVICES MAIN LOBBY + SOUTH VIP WING + ATM + VAULT!)
    const wSpd = 3.5 + (state.hrSpeedLv - 1) * 0.72;
    const wCap = 2 + state.hrCapLv;
    workers.forEach((w, idx) => {
      w.actionCd = Math.max(0, w.actionCd - dt);
      let tx = 2.0 + (idx % 2 === 0 ? -1.4 : 1.4);
      let tz = (state.built.zoneWing2 && idx % 2 === 1) ? 10.5 : 3.2;
      let job = 'idle';

      // Priority 1: Carrying packed cash -> Walk through doorways into Main Vault!
      if (w.packedCash > 0 && state.built.safeDoor) {
        tx = 8.0; tz = -4.4; job = 'depositVault';
      }
      // Priority 2: Carrying loose cash -> Feed nearest built Banknote Counter!
      else if (w.looseCash > 0) {
        const useC2 = state.built.counter2 && (getRoom(w.z) === 'wing2' || !state.built.counter1);
        tx = 4.15; tz = useC2 ? 12.5 : -1.2; job = useC2 ? 'feedC2' : 'feedC1';
      }
      // Priority 3: Repair jammed counters!
      else if (bank.counter2Jammed && state.built.zoneWing2 && (idx % 2 === 1 || workers.length === 1)) {
        tx = 5.8; tz = 11.2; job = 'fixC2';
      } else if (bank.counter1Jammed) {
        tx = 5.8; tz = -0.2; job = 'fixC1';
      }
      // Priority 4: Pick up packed cash from Wing 2 Counter 2 OR Lobby Counter 1!
      else {
        const preferWing2 = state.built.zoneWing2 && (idx % 2 === 1);
        const c2HasPacked = state.built.counter2 && bank.counter2Packed > 0 && state.built.safeDoor;
        const c1HasPacked = state.built.counter1 && bank.counter1Packed > 0 && state.built.safeDoor;
        const d2HasLoose = state.built.desk2 && bank.desk2Loose > 0;
        const d1HasLoose = state.built.desk1 && bank.desk1Loose > 0;
        const atmHasLoose = state.built.atm1 && bank.atmCash > 0;

        if (preferWing2 && c2HasPacked) { tx = 8.35; tz = 12.5; job = 'pickC2'; }
        else if (c1HasPacked && (!preferWing2 || !c2HasPacked)) { tx = 8.35; tz = -1.2; job = 'pickC1'; }
        else if (c2HasPacked) { tx = 8.35; tz = 12.5; job = 'pickC2'; }
        else if (preferWing2 && d2HasLoose) { tx = 1.35; tz = 12.9; job = 'pickD2'; }
        else if (d1HasLoose && (!preferWing2 || !d2HasLoose)) { tx = 1.35; tz = 1.9; job = 'pickD1'; }
        else if (d2HasLoose) { tx = 1.35; tz = 12.9; job = 'pickD2'; }
        else if (atmHasLoose) { tx = -3.7; tz = 4.9; job = 'pickATM'; }
      }

      const moving = routeMoveAI(w, tx, tz, wSpd, dt);
      if (moving) w.walkPhase += dt * 11;

      // Execute arrived job
      if (Math.hypot(w.x - tx, w.z - tz) < 1.15 && w.actionCd <= 0) {
        if (job === 'depositVault' && w.packedCash > 0) {
          w.packedCash--; w.actionCd = 0.18;
          bank.vaultOpenHold = 1.5;
          const payout = getBundlePayout();
          spawnFlyingBill(w.x, 1.2, w.z, 8.0, 1.5, -11.5, true, () => {
            state.cash += payout;
            bank.vaultStacks = Math.min(36, bank.vaultStacks + 1);
            spawnFloatText(8.0, 2.5, -5.0, '+' + fmtMoney(payout), '#4ade80', 15);
            updateHUD();
          });
        } else if (job === 'feedC1' && w.looseCash > 0) {
          w.looseCash--; w.actionCd = 0.16;
          spawnFlyingBill(w.x, 1.2, w.z, 5.6, 1.65, -1.2, false, () => { bank.counter1Queue++; });
        } else if (job === 'feedC2' && w.looseCash > 0) {
          w.looseCash--; w.actionCd = 0.16;
          spawnFlyingBill(w.x, 1.2, w.z, 5.6, 1.65, 12.5, false, () => { bank.counter2Queue++; });
        } else if (job === 'pickC1' && bank.counter1Packed > 0 && w.packedCash < wCap) {
          bank.counter1Packed--; w.packedCash++; w.actionCd = 0.16;
        } else if (job === 'pickC2' && bank.counter2Packed > 0 && w.packedCash < wCap) {
          bank.counter2Packed--; w.packedCash++; w.actionCd = 0.16;
        } else if (job === 'pickD1' && bank.desk1Loose > 0 && w.looseCash < wCap) {
          bank.desk1Loose--; w.looseCash++; w.actionCd = 0.16;
        } else if (job === 'pickD2' && bank.desk2Loose > 0 && w.looseCash < wCap) {
          bank.desk2Loose--; w.looseCash++; w.actionCd = 0.16;
        } else if (job === 'pickATM' && bank.atmCash > 0 && w.looseCash < wCap) {
          bank.atmCash--; w.looseCash++; w.actionCd = 0.16;
        } else if (job === 'fixC1' && bank.counter1Jammed) {
          bank.counter1Jammed = false; bank.counter1Count = 0; w.actionCd = 0.5;
          window.SFX.playRepair(); spawnParticles3D(5.8, 1.6, -1.2, 0x38bdf8, 12, 3.5);
        } else if (job === 'fixC2' && bank.counter2Jammed) {
          bank.counter2Jammed = false; bank.counter2Count = 0; w.actionCd = 0.5;
          window.SFX.playRepair(); spawnParticles3D(5.8, 1.6, 12.5, 0x38bdf8, 12, 3.5);
        }
      }

      w.avatar.root.position.set(w.x, 0, w.z);
      w.avatar.root.rotation.y = w.rotY;
      w.avatar.updatePose(w.walkPhase, moving, w.looseCash, w.packedCash);
    });

    // 10. Bank Robber & Cross-Room Security Guard
    if (state.level >= 2 && state.built.safeDoor && !robber) {
      robberCooldown -= dt;
      if (robberCooldown <= 0 && bank.desk1Loose > 0) spawnRobber();
    }
    if (robber && robber.active) {
      const rtx = robber.phase === 'escape' ? -11.5 : 0.8;
      const rtz = robber.phase === 'escape' ? 1.5 : 2.1;
      const dx = rtx - robber.x, dz = rtz - robber.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.35) {
        const sp = robber.phase === 'escape' ? 3.5 : 3.0;
        robber.x += (dx / dist) * sp * dt; robber.z += (dz / dist) * sp * dt;
        robber.rotY = Math.atan2(dx, dz); robber.walkPhase += dt * 13;
      } else if (robber.phase === 'enter') {
        const steal = Math.min(3, bank.desk1Loose);
        bank.desk1Loose -= steal; robber.stolen = steal; robber.phase = 'escape';
        spawnFloatText(robber.x, 2.4, robber.z, steal > 0 ? `💰 STOLE ${steal}!` : '💨 RUNNING!', '#ef4444', 16);
      } else {
        worldGroup.remove(robber.avatar.root); robber = null; robberCooldown = 55;
        document.getElementById('alert-banner').classList.add('hidden');
      }
      if (robber) {
        robber.avatar.root.position.set(robber.x, 0, robber.z);
        robber.avatar.root.rotation.y = robber.rotY;
        robber.avatar.updatePose(robber.walkPhase, true, robber.stolen, 0);
        if (Math.hypot(player.x - robber.x, player.z - robber.z) < 1.55) bustRobber();
      }
    }

    if (state.built.securityDesk) {
      let stx = -5.6 + Math.sin(nowSec * 0.6) * 2.2, stz = -1.8;
      if (robber && robber.active) { stx = robber.x; stz = robber.z; }
      const sp = (robber && robber.active) ? 4.4 : 2.1;
      const moving = routeMoveAI(securityGuard, stx, stz, sp, dt);
      if (moving) securityGuard.walkPhase += dt * 11;
      securityGuard.avatar.root.position.set(securityGuard.x, 0, securityGuard.z);
      securityGuard.avatar.root.rotation.y = securityGuard.rotY;
      securityGuard.avatar.updatePose(securityGuard.walkPhase, moving, 0, 0);
      if (robber && robber.active && Math.hypot(securityGuard.x - robber.x, securityGuard.z - robber.z) < 1.35) bustRobber();
    }

    // 11. Animate ALL 3D Doors (including Wing 2 Glass Doors for AI Workers!)
    function tickSlideDoor(dObj, checkZ) {
      const near = customers.some(c => Math.abs(c.x - (-8.0)) < 2.3 && Math.abs(c.z - checkZ) < 2.2) ||
                   (robber && Math.abs(robber.x - (-8.0)) < 2.3 && Math.abs(robber.z - checkZ) < 2.2) ||
                   Math.hypot(player.x - (-8.0), player.z - checkZ) < 2.3;
      const prev = dObj.open;
      dObj.open += ((near ? 1 : 0) - dObj.open) * Math.min(1, dt * 8);
      if (prev < 0.08 && dObj.open >= 0.08) window.SFX.playDoorSlide();
      dObj.dL.position.z = (dObj.baseZ - 0.85) - dObj.open * 1.35;
      dObj.dR.position.z = (dObj.baseZ + 0.85) + dObj.open * 1.35;
    }
    tickSlideDoor(frontDoor, 1.5);
    if (state.built.zoneWing2) tickSlideDoor(wing2FrontDoor, 12.5);

    const nearHR = state.built.zoneHR && (
      Math.hypot(player.x - (-2.0), player.z - (-6.0)) < 2.6 ||
      workers.some(w => Math.hypot(w.x - (-2.0), w.z - (-6.0)) < 2.5)
    );
    hrDoorOpen += ((nearHR ? 1 : 0) - hrDoorOpen) * Math.min(1, dt * 8);
    hrDoorL.rotation.y = -hrDoorOpen * 1.45; hrDoorR.rotation.y = hrDoorOpen * 1.45;

    const nearW2 = state.built.zoneWing2 && (
      Math.hypot(player.x - 2.0, player.z - 8.0) < 2.7 ||
      workers.some(w => Math.hypot(w.x - 2.0, w.z - 8.0) < 2.7) ||
      (state.built.securityDesk && Math.hypot(securityGuard.x - 2.0, securityGuard.z - 8.0) < 2.7)
    );
    w2DoorOpen += ((nearW2 ? 1 : 0) - w2DoorOpen) * Math.min(1, dt * 8);
    w2DoorL.rotation.y = w2DoorOpen * 1.45; w2DoorR.rotation.y = -w2DoorOpen * 1.45;

    if (bank.vaultOpenHold > 0) bank.vaultOpenHold -= dt;
    bank.vaultOpenAmt += ((bank.vaultOpenHold > 0 ? 1 : 0) - bank.vaultOpenAmt) * Math.min(1, dt * 5.5);
    vaultDoorPivot.rotation.y = -bank.vaultOpenAmt * 1.75;
    vaultWheel.rotation.z = bank.vaultOpenAmt * Math.PI * 3;
    vaultLedMat.color.setHex(bank.vaultOpenAmt > 0.2 ? 0x22c55e : 0xef4444);

    // Sync visible cash piles
    desk1Obj.cashSlots.forEach((m, i) => { m.visible = i < bank.desk1Loose; });
    desk2Obj.cashSlots.forEach((m, i) => { m.visible = i < bank.desk2Loose; });
    atmSlots.forEach((m, i) => { m.visible = i < bank.atmCash; });
    counter1Obj.outSlots.forEach((m, i) => { m.visible = i < bank.counter1Packed; });
    counter2Obj.outSlots.forEach((m, i) => { m.visible = i < bank.counter2Packed; });
    vaultShelfItems.forEach((m, i) => { m.visible = i < bank.vaultStacks; });

    // 12. Pop-in, Flying Bills & Particles
    for (let i = popAnimations.length - 1; i >= 0; i--) {
      const a = popAnimations[i];
      a.t += dt * 3.4;
      const s = a.t >= 1 ? 1 : (1 - Math.pow(1 - a.t, 3)) + Math.sin(a.t * Math.PI) * 0.14;
      a.obj.scale.set(s, s, s);
      if (a.t >= 1) { a.obj.scale.set(1, 1, 1); popAnimations.splice(i, 1); }
    }
    for (let i = flyingBills.length - 1; i >= 0; i--) {
      const fb = flyingBills[i];
      fb.t += dt / fb.dur;
      const p = Math.min(1, fb.t);
      fb.mesh.position.x = fb.sx + (fb.tx - fb.sx) * p;
      fb.mesh.position.z = fb.sz + (fb.tz - fb.sz) * p;
      fb.mesh.position.y = fb.sy + (fb.ty - fb.sy) * p + 4 * fb.arcH * p * (1 - p);
      fb.mesh.rotation.x += fb.spinX * dt; fb.mesh.rotation.y += fb.spinY * dt;
      if (p >= 1) { worldGroup.remove(fb.mesh); if (fb.onArrive) fb.onArrive(); flyingBills.splice(i, 1); }
    }
    for (let i = particles3D.length - 1; i >= 0; i--) {
      const pt = particles3D[i];
      pt.life -= dt; pt.vy -= 11 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y = Math.max(0.08, pt.mesh.position.y + pt.vy * dt);
      pt.mesh.position.z += pt.vz * dt;
      const sc = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.set(sc, sc, sc);
      if (pt.life <= 0) { worldGroup.remove(pt.mesh); particles3D.splice(i, 1); }
    }

    // 13. Objective Arrow & Beacon
    const obj = getCurrentObjective();
    beaconMesh.position.set(obj.x, 3.25, obj.z);
    beaconMesh.material.opacity = 0.16 + Math.sin(nowSec * 5) * 0.08;
    const distObj = Math.hypot(obj.x - player.x, obj.z - player.z);
    arrowGroup.visible = distObj > 2.2;
    if (arrowGroup.visible) {
      const ang = Math.atan2(obj.x - player.x, obj.z - player.z);
      arrowGroup.position.set(player.x + Math.sin(ang) * 1.45, 0.38 + Math.sin(nowSec * 6) * 0.08, player.z + Math.cos(ang) * 1.45);
      arrowGroup.rotation.y = ang;
    }

    // 14. PORTRAIT-AWARE FULL-SCREEN 3D CAMERA
    if (camShake > 0) camShake = Math.max(0, camShake - dt * 1.5);
    const sx = (Math.random() - 0.5) * camShake;
    const sz = (Math.random() - 0.5) * camShake;
    const aspect = camera.aspect;
    // Automatically pull back on narrow portrait screens so left & right walls are NEVER cut off!
    const portraitBoost = aspect < 0.85 ? Math.min(1.85, 0.92 / Math.max(0.42, aspect)) : 1.0;
    const zf = state.zoomFactor;

    let targetFocusX, targetFocusZ, camH, camBackZ;
    if (state.camMode === 0) {
      // FULL BANK VIEW: Centers cleanly on bank width with gentle player bias
      targetFocusX = 1.6 + (player.x - 1.6) * 0.25;
      targetFocusZ = (state.built.zoneWing2 ? 2.5 : -0.5) + (player.z - 1.5) * 0.45;
      camH = 22.5 * portraitBoost * zf;
      camBackZ = 15.5 * portraitBoost * zf;
    } else if (state.camMode === 1) {
      // SMART FOLLOW: Follows player with portrait width compensation
      targetFocusX = player.x;
      targetFocusZ = player.z;
      camH = 16.5 * portraitBoost * zf;
      camBackZ = 13.5 * portraitBoost * zf;
    } else {
      // CLOSE 3D VIEW
      targetFocusX = player.x;
      targetFocusZ = player.z;
      camH = 11.0 * zf;
      camBackZ = 9.5 * zf;
    }

    const desiredX = targetFocusX + sx;
    const desiredY = camH;
    const desiredZ = targetFocusZ + camBackZ + sz;
    camera.position.x += (desiredX - camera.position.x) * Math.min(1, dt * 6);
    camera.position.y += (desiredY - camera.position.y) * Math.min(1, dt * 6);
    camera.position.z += (desiredZ - camera.position.z) * Math.min(1, dt * 6);
    camera.lookAt(camera.position.x, 0.35, camera.position.z - camBackZ * 0.94);
  }

  // ==================== 2D PROJECTED FX OVERLAY ====================
  const projVec = new THREE.Vector3();
  function toScreen(x, y, z) {
    projVec.set(x, y, z).project(camera);
    if (projVec.z > 1) return null;
    return { x: (projVec.x * 0.5 + 0.5) * fxCanvas.width, y: (-projVec.y * 0.5 + 0.5) * fxCanvas.height };
  }

  function renderOverlay(dt) {
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

    // Unbuilt Pad Labels
    PADS.forEach(pad => {
      if (state.built[pad.id] || !pad.req()) return;
      const pt = toScreen(pad.x, 0.85, pad.z);
      if (!pt) return;
      const rem = Math.max(0, Math.ceil(pad.cost - state.paid[pad.id]));
      fxCtx.save();
      fxCtx.font = '900 10px sans-serif';
      const w = Math.max(80, fxCtx.measureText(pad.label).width + 16);
      fxCtx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      fxCtx.strokeStyle = '#facc15';
      fxCtx.lineWidth = 2;
      fxCtx.beginPath();
      fxCtx.roundRect(pt.x - w / 2, pt.y - 20, w, 35, 9);
      fxCtx.fill(); fxCtx.stroke();
      fxCtx.textAlign = 'center';
      fxCtx.fillStyle = '#38bdf8';
      fxCtx.fillText(pad.label, pt.x, pt.y - 6);
      fxCtx.font = '900 13px sans-serif';
      fxCtx.fillStyle = '#4ade80';
      fxCtx.fillText(fmtMoney(rem), pt.x, pt.y + 9);
      fxCtx.restore();
    });

    // Armored Truck Export Badge
    if (armoredTruck.state === 'parked' && bank.vaultStacks >= 4) {
      const pt = toScreen(-6.1, 1.3, 1.5);
      if (pt) {
        fxCtx.save();
        fxCtx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        fxCtx.strokeStyle = '#facc15';
        fxCtx.lineWidth = 2;
        fxCtx.beginPath();
        fxCtx.roundRect(pt.x - 52, pt.y - 16, 104, 30, 8);
        fxCtx.fill(); fxCtx.stroke();
        fxCtx.font = '900 11px sans-serif';
        fxCtx.textAlign = 'center';
        fxCtx.fillStyle = '#facc15';
        fxCtx.fillText('🚚 EXPORT +35%', pt.x, pt.y + 3);
        fxCtx.restore();
      }
    }

    // Jammed Counter Alerts
    if (bank.counter1Jammed) {
      const pt = toScreen(5.8, 2.2, -1.2);
      if (pt) { fxCtx.font = '900 13px sans-serif'; fxCtx.textAlign = 'center'; fxCtx.fillStyle = '#f97316'; fxCtx.fillText('🔧 JAMMED!', pt.x, pt.y); }
    }
    if (bank.counter2Jammed) {
      const pt = toScreen(5.8, 2.2, 12.5);
      if (pt) { fxCtx.font = '900 13px sans-serif'; fxCtx.textAlign = 'center'; fxCtx.fillStyle = '#f97316'; fxCtx.fillText('🔧 JAMMED!', pt.x, pt.y); }
    }

    // Customer Patience & Service Rings
    customers.forEach(c => {
      if (c.state !== 'queue') return;
      const pt = toScreen(c.x, 2.35, c.z);
      if (!pt) return;
      if (c.serviceProg > 0) {
        fxCtx.beginPath();
        fxCtx.arc(pt.x, pt.y, 12, -Math.PI / 2, -Math.PI / 2 + c.serviceProg * Math.PI * 2);
        fxCtx.strokeStyle = '#22c55e'; fxCtx.lineWidth = 4; fxCtx.stroke();
      } else if (c.patience < c.maxPatience * 0.95) {
        const ratio = Math.max(0, c.patience / c.maxPatience);
        fxCtx.fillStyle = 'rgba(15,23,42,0.85)';
        fxCtx.fillRect(pt.x - 16, pt.y - 4, 32, 6);
        fxCtx.fillStyle = ratio > 0.5 ? '#22c55e' : (ratio > 0.25 ? '#facc15' : '#ef4444');
        fxCtx.fillRect(pt.x - 15, pt.y - 3, 30 * ratio, 4);
      }
      if (c.isVip) {
        fxCtx.font = '900 11px sans-serif'; fxCtx.textAlign = 'center'; fxCtx.fillStyle = '#facc15';
        fxCtx.fillText('VIP', pt.x, pt.y - 9);
      }
    });

    // Player MAX Indicator
    if ((player.looseCash + player.packedCash) >= getPlayerMaxCap()) {
      const pt = toScreen(player.x, 2.55, player.z);
      if (pt) {
        fxCtx.font = '900 12px sans-serif'; fxCtx.textAlign = 'center';
        fxCtx.strokeStyle = '#0f172a'; fxCtx.lineWidth = 4; fxCtx.strokeText('MAX', pt.x, pt.y);
        fxCtx.fillStyle = '#ef4444'; fxCtx.fillText('MAX', pt.x, pt.y);
      }
    }

    // Floating Texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt; ft.y += dt * 1.45;
      const pt = toScreen(ft.x, ft.y, ft.z);
      if (pt) {
        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        fxCtx.font = `900 ${ft.size}px sans-serif`; fxCtx.textAlign = 'center';
        fxCtx.strokeStyle = '#0f172a'; fxCtx.lineWidth = 4; fxCtx.strokeText(ft.text, pt.x, pt.y);
        fxCtx.fillStyle = ft.color; fxCtx.fillText(ft.text, pt.x, pt.y);
        fxCtx.restore();
      }
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  loaderFill.style.width = '100%';
  loaderStatus.textContent = 'Ready!';
  setTimeout(() => loaderScreen.classList.add('fade-out'), 300);

  function animate(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt, now * 0.001);
    renderer.render(scene, camera);
    renderOverlay(dt);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();
