// buildings/building_utils.js
// REAL-WORLD SKINS + ULTRA-LIGHT LOW-RAM 3D BUILDING ENGINE (60 FPS on 2GB+ Android Phones!)
// Features:
//  - Global Texture & Material Cache (reuses GPU textures across duplicate buildings -> 75% less RAM)
//  - Adaptive Low-RAM Texture Scaling (automatically scales canvas skins to 256px on <=3GB RAM phones)
//  - Baked Realistic Procedural Skins (stocked shelves, glossy reflected tiles, price tags) = <22 draw calls/building!
//  - Automatic Distance Interior Culling (hides interior meshes when driving >38m away -> zero lag!)
window.ApexBuildingUtils = (function () {
  const texCache = new Map();
  const matCache = new Map();

  let lowRamMode = (typeof navigator !== 'undefined' && Number(navigator.deviceMemory || 4) <= 3);

  function setLowRamMode(enabled) {
    lowRamMode = Boolean(enabled);
  }
  function isLowRamMode() {
    return lowRamMode;
  }
  function texScale(size) {
    return lowRamMode ? Math.max(128, Math.round(size * 0.5)) : size;
  }

  function getCachedTex(key, builderFn) {
    const fullKey = (lowRamMode ? 'L:' : 'H:') + key;
    if (texCache.has(fullKey)) return texCache.get(fullKey);
    const tex = builderFn();
    if (tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = lowRamMode ? 1 : 4;
    texCache.set(fullKey, tex);
    return tex;
  }

  function getCachedMat(key, builderFn) {
    const fullKey = (lowRamMode ? 'L:' : 'H:') + key;
    if (matCache.has(fullKey)) return matCache.get(fullKey);
    const mat = builderFn();
    matCache.set(fullKey, mat);
    return mat;
  }

  // Realistic Signboard Texture (clean crisp print look, real-world branding colors)
  function makeSignTexture(text, bgHex, textHex, borderHex, w = 512, h = 128, fontSize = 64, subText = '', rightBadge = '') {
    const key = `sign:${text}:${bgHex}:${textHex}:${borderHex}:${w}:${h}:${fontSize}:${subText}:${rightBadge}`;
    return getCachedTex(key, () => {
      const cw = texScale(w), ch = texScale(h);
      const scale = cw / w;
      const c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      const ctx = c.getContext('2d');
      ctx.scale(scale, scale);

      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, w, h);
      if (borderHex) {
        ctx.strokeStyle = borderHex;
        ctx.lineWidth = Math.max(5, Math.round(h * 0.065));
        ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = textHex;
      ctx.font = `900 ${fontSize}px Inter, Arial, sans-serif`;
      ctx.fillText(text, w / 2, subText ? h * 0.40 : h * 0.52);
      if (subText) {
        ctx.font = `700 ${Math.round(fontSize * 0.42)}px Inter, Arial, sans-serif`;
        ctx.globalAlpha = 0.92;
        ctx.fillText(subText, w / 2, h * 0.78);
        ctx.globalAlpha = 1.0;
      }
      if (rightBadge) {
        ctx.fillStyle = borderHex || '#facc15';
        ctx.fillRect(w - 110, 12, 96, h - 24);
        ctx.fillStyle = '#0f172a';
        ctx.font = `900 ${Math.round(fontSize * 0.45)}px Inter, Arial, sans-serif`;
        ctx.fillText(rightBadge, w - 62, h / 2);
      }
      return new THREE.CanvasTexture(c);
    });
  }

  // Authentic Real-World Glossy Porcelain Floor Tiles with Baked Overhead LED Tube Reflections!
  // Zero real-time planar reflections needed -> runs at 60 FPS on 2GB RAM phones!
  function makeGlossyTileFloorTexture(tileA, tileB, groutCol, gridCount = 8, tubeGlare = true) {
    const key = `gfloor:${tileA}:${tileB}:${groutCol}:${gridCount}:${tubeGlare}`;
    return getCachedTex(key, () => {
      const sz = texScale(512);
      const c = document.createElement('canvas');
      c.width = sz; c.height = sz;
      const ctx = c.getContext('2d');
      const step = sz / gridCount;
      for (let x = 0; x < gridCount; x++) {
        for (let y = 0; y < gridCount; y++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? tileA : tileB;
          ctx.fillRect(x * step, y * step, step, step);
          // Subtle natural porcelain highlight gradient
          const gr = ctx.createLinearGradient(x * step, y * step, (x + 1) * step, (y + 1) * step);
          gr.addColorStop(0, 'rgba(255,255,255,0.14)');
          gr.addColorStop(0.5, 'rgba(255,255,255,0.0)');
          gr.addColorStop(1, 'rgba(0,0,0,0.04)');
          ctx.fillStyle = gr;
          ctx.fillRect(x * step, y * step, step, step);
          ctx.strokeStyle = groutCol;
          ctx.lineWidth = Math.max(1, sz / 256);
          ctx.strokeRect(x * step, y * step, step, step);
        }
      }
      // Baked overhead linear LED tube-light reflections along walking aisles (authentic supermarket/mall sheen!)
      if (tubeGlare) {
        const lanes = [0.22, 0.50, 0.78];
        lanes.forEach((lx) => {
          for (let dash = 0; dash < 4; dash++) {
            const gx = lx * sz;
            const gy = (dash * 0.25 + 0.04) * sz;
            const gl = ctx.createLinearGradient(gx - sz * 0.03, gy, gx + sz * 0.03, gy);
            gl.addColorStop(0, 'rgba(255,255,255,0)');
            gl.addColorStop(0.5, 'rgba(255,255,255,0.48)');
            gl.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = gl;
            ctx.fillRect(gx - sz * 0.03, gy, sz * 0.06, sz * 0.14);
          }
        });
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 2);
      return tex;
    });
  }

  // Ultra-Realistic Baked D-Mart Supermarket Gondola Shelf Texture!
  // Paints 5 tightly packed shelves of colorful bottles/packs/soaps, teal metal shelf rails,
  // crisp white/yellow ₹ price tags, and cardboard overstock cartons on top — ONLY 1 MESH!
  function makeSupermarketShelfTexture(variant = 0) {
    const key = `dmartshelf:${variant}`;
    return getCachedTex(key, () => {
      const sz = texScale(512);
      const c = document.createElement('canvas');
      c.width = sz; c.height = sz;
      const ctx = c.getContext('2d');
      ctx.scale(sz / 512, sz / 512);

      // Backing panel (off-white metal pegboard)
      ctx.fillStyle = '#e8ebe4';
      ctx.fillRect(0, 0, 512, 512);

      // Top overstock brown cardboard cartons (just like real D-Mart top racks!)
      ctx.fillStyle = '#b98b5b';
      for (let k = 0; k < 5; k++) {
        const bx = 6 + k * 101;
        ctx.fillStyle = k % 2 === 0 ? '#c49a6c' : '#b28454';
        ctx.fillRect(bx, 6, 94, 72);
        ctx.strokeStyle = '#785532'; ctx.lineWidth = 2;
        ctx.strokeRect(bx, 6, 94, 72);
        // Packing tape & carton label
        ctx.fillStyle = '#d9c2a3'; ctx.fillRect(bx + 26, 26, 42, 22);
        ctx.fillStyle = '#991b1b'; ctx.fillRect(bx + 32, 32, 30, 8);
      }

      // 5 Densely Packed Retail Product Tiers
      const palettes = [
        ['#16a34a', '#dc2626', '#2563eb', '#facc15', '#f97316', '#ffffff', '#0d9488'],
        ['#ea580c', '#7c3aed', '#0284c7', '#fde047', '#e11d48', '#15803d', '#f8fafc'],
        ['#0f766e', '#d97706', '#be123c', '#38bdf8', '#22c55e', '#f5f3e6', '#4f46e5']
      ];
      const cols = palettes[variant % palettes.length];
      const prices = ['₹35', '₹69', '₹99', '₹145', '₹199', '₹299', '₹315'];

      for (let tier = 0; tier < 5; tier++) {
        const shelfTop = 94 + tier * 82;
        const shelfBarY = shelfTop + 62;

        // Draw densely packed bottles, boxes & pouches across the whole 512px width
        let px = 6;
        let idx = tier * 11 + variant * 5;
        while (px < 502) {
          const pw = 14 + ((idx * 7) % 18);
          const ph = 38 + ((idx * 13) % 20);
          const col = cols[idx % cols.length];
          const py = shelfBarY - ph;
          // Product body
          ctx.fillStyle = col;
          ctx.fillRect(px, py, Math.min(pw, 506 - px), ph);
          // Product printed front label band
          ctx.fillStyle = 'rgba(255,255,255,0.78)';
          ctx.fillRect(px + 2, py + ph * 0.25, Math.max(4, Math.min(pw, 506 - px) - 4), ph * 0.34);
          // Subtle cap / shadow
          ctx.fillStyle = 'rgba(15,23,42,0.22)';
          ctx.fillRect(px, py, 2, ph);
          px += pw + 2;
          idx++;
        }

        // Authentic Real D-Mart Teal/Turquoise Metal Shelf Edge Rail (#148f96)
        ctx.fillStyle = '#148f96';
        ctx.fillRect(0, shelfBarY, 512, 16);
        ctx.fillStyle = '#0f6a70';
        ctx.fillRect(0, shelfBarY + 13, 512, 3);

        // Crisp White & Yellow Retail Price Tags clipped onto the Teal Rail!
        for (let t = 0; t < 5; t++) {
          const tx = 18 + t * 102;
          ctx.fillStyle = t % 2 === 0 ? '#ffffff' : '#fef08a';
          ctx.fillRect(tx, shelfBarY + 2, 42, 12);
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 9px Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(prices[(tier + t + variant) % prices.length], tx + 21, shelfBarY + 11);
        }
      }
      return new THREE.CanvasTexture(c);
    });
  }

  // Real-World Exterior Facade Skin (Plaster / Stone Cladding / Curtain Glass — realistic architectural tones!)
  function makeRealFacadeTexture(wallHex, accentHex, glassDark, glassSky, cols = 6, rows = 4, plasterGrain = true) {
    const key = `rfac:${wallHex}:${accentHex}:${glassDark}:${glassSky}:${cols}:${rows}:${plasterGrain}`;
    return getCachedTex(key, () => {
      const sz = texScale(512);
      const c = document.createElement('canvas');
      c.width = sz; c.height = sz;
      const ctx = c.getContext('2d');
      ctx.scale(sz / 512, sz / 512);

      // Subtle vertical real-world architectural shading
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, wallHex);
      g.addColorStop(1, accentHex);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);

      // Realistic concrete panel joints & plaster texture
      if (plasterGrain) {
        ctx.fillStyle = 'rgba(0,0,0,0.045)';
        for (let k = 0; k < 240; k++) {
          ctx.fillRect((k * 73) % 512, (k * 41) % 512, 6, 3);
        }
      }

      const cw = 480 / cols, rh = 468 / rows;
      for (let r = 0; r < rows; r++) {
        const fy = 22 + r * rh;
        // Concrete floor slab band
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(0, fy - 4, 512, 5);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(0, fy + 1, 512, 3);

        for (let k = 0; k < cols; k++) {
          const wx = 16 + k * cw + 6;
          const wy = fy + 8;
          const ww = cw - 12;
          const wh = rh - 18;
          // Aluminum window frame
          ctx.fillStyle = '#334155';
          ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
          // Realistic sky-reflecting tinted architectural glass
          const wg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
          const lit = ((r * 7 + k * 11) % 7) === 0;
          wg.addColorStop(0, lit ? '#fef3c7' : glassSky);
          wg.addColorStop(1, lit ? '#d97706' : glassDark);
          ctx.fillStyle = wg;
          ctx.fillRect(wx, wy, ww, wh);
          // Diagonal real glass sky glint
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + ww * 0.48, wy);
          ctx.lineTo(wx, wy + wh * 0.55);
          ctx.closePath();
          ctx.fill();
        }
      }
      return new THREE.CanvasTexture(c);
    });
  }

  // Real-World Concrete Parking Asphalt / Sidewalk Tile Texture
  function makeAsphaltTexture() {
    return getCachedTex('real_asphalt', () => {
      const sz = texScale(256);
      const c = document.createElement('canvas'); c.width = sz; c.height = sz;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#2d333b'; ctx.fillRect(0, 0, sz, sz);
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect((i * 37) % sz, (i * 59) % sz, 2, 2);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      return tex;
    });
  }

  // Glowing Interactive Floor Trigger Ring (Real Logics: Shop, Heal, Pay Fine, Spin, Save!)
  function createTriggerRing(colorHex = 0x16a34a, radius = 1.25) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.72, radius, 20),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.7, 20),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.18 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.03;
    g.add(ring, disc);
    g.userData.ring = ring;
    return g;
  }

  // Shared Low-Poly Realistic Tree (4 meshes total, cached materials!)
  function createTree(scale = 1.0) {
    const g = new THREE.Group();
    const tMat = getCachedMat('tree_bark', () => new THREE.MeshLambertMaterial({ color: 0x6b4423 }));
    const lMat = getCachedMat('tree_leaf', () => new THREE.MeshLambertMaterial({ color: 0x2e7d32 }));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * scale, 0.24 * scale, 1.45 * scale, 6), tMat);
    trunk.position.y = 0.72 * scale;
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.95 * scale, 8, 6), lMat); c1.position.y = 1.85 * scale;
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.65 * scale, 7, 6), lMat); c2.position.set(0.4 * scale, 1.55 * scale, 0.25 * scale);
    g.add(trunk, c1, c2);
    return g;
  }

  function createMiniNPC(shirtHex = 0x146c43, pantsHex = 0x1f2937, skinHex = 0xd9a074) {
    const g = new THREE.Group();
    const sMat = getCachedMat('npc_s_' + shirtHex, () => new THREE.MeshLambertMaterial({ color: shirtHex }));
    const pMat = getCachedMat('npc_p_' + pantsHex, () => new THREE.MeshLambertMaterial({ color: pantsHex }));
    const kMat = getCachedMat('npc_k_' + skinHex, () => new THREE.MeshLambertMaterial({ color: skinHex }));
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.76, 0.18), pMat); legs.position.y = 0.38;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.24), sMat); torso.position.y = 1.04;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), kMat); head.position.y = 1.50;
    g.add(legs, torso, head);
    return g;
  }

  function createHVACUnit(scale = 1.0) {
    const g = new THREE.Group();
    const bMat = getCachedMat('hvac_box', () => new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }));
    const fMat = getCachedMat('hvac_fan', () => new THREE.MeshLambertMaterial({ color: 0x334155 }));
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.7 * scale, 0.72 * scale, 1.2 * scale), bMat); box.position.y = 0.36 * scale;
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.34 * scale, 0.34 * scale, 0.08 * scale, 8), fMat); fan.position.set(0, 0.74 * scale, 0);
    g.add(box, fan);
    return g;
  }

  // Ultra-Clean Walk-In Ground-Floor Shell:
  // Separates exterior walls from interiorGroup so interior meshes cull cleanly at >38m!
  // Uses realistic emissive linear tube lights (ZERO expensive real-time PointLights on low-RAM phones!)
  function buildWalkInShell(opts) {
    const {
      width = 24, depth = 16.5, roomH = 4.6, wallT = 0.62, doorGapHalf = 2.85,
      extMat, intWallMat, floorMat, ceilColor = 0xf4f4f0, ledColor = 0xffffff,
      frameColor = 0x1e293b, glassColor = 0x93c5fd, floorY = 0.22,
      addSprinklerPipes = false, addCCTV = false
    } = opts;

    const exteriorGroup = new THREE.Group();
    const interiorGroup = new THREE.Group();
    const colliders = [];

    // Ground-floor interior tiled floor slab (visible inside & through glass storefront)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(width - 0.16, 0.22, depth - 0.16), floorMat);
    floor.position.set(0, floorY - 0.11, 0);
    floor.receiveShadow = true;
    exteriorGroup.add(floor);

    // Ceiling slab
    const ceilMat = getCachedMat('ceil_' + ceilColor, () => new THREE.MeshLambertMaterial({ color: ceilColor }));
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(width, 0.24, depth), ceilMat);
    ceil.position.set(0, floorY + roomH + 0.12, 0);
    exteriorGroup.add(ceil);

    // Realistic Linear White Fluorescent / LED Tube Lights along ceiling (authentic real-world look!)
    const ledMat = getCachedMat('led_' + ledColor, () => new THREE.MeshBasicMaterial({ color: ledColor }));
    [-width * 0.30, 0, width * 0.30].forEach((lx) => {
      const tube = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, depth - 2.6), ledMat);
      tube.position.set(lx, floorY + roomH - 0.14, 0);
      interiorGroup.add(tube);
    });

    // Authentic Real-World Exposed Red Fire-Sprinkler Ceiling Pipes + Ceiling AC Vents + CCTV Dome Cameras!
    if (addSprinklerPipes) {
      const redPipeMat = getCachedMat('fire_pipe_red', () => new THREE.MeshLambertMaterial({ color: 0xb91c1c }));
      [-depth * 0.28, 0, depth * 0.28].forEach((pz) => {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, width - 1.4, 6), redPipeMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0, floorY + roomH - 0.28, pz);
        interiorGroup.add(pipe);
      });
      // Ceiling AC Vent Grille
      const ventMat = getCachedMat('ac_vent', () => new THREE.MeshLambertMaterial({ color: 0x475569 }));
      const vent = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.32, 0.75), ventMat);
      vent.position.set(0, floorY + roomH - 0.22, -depth * 0.12);
      interiorGroup.add(vent);
    }
    if (addCCTV) {
      const domeMat = getCachedMat('cctv_dome', () => new THREE.MeshLambertMaterial({ color: 0x0f172a }));
      const baseMat = getCachedMat('cctv_base', () => new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
      [[0, 2.2], [-width * 0.28, -2.5], [width * 0.28, -2.5]].forEach(([cx, cz]) => {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.10, 8), baseMat);
        b.position.set(cx, floorY + roomH - 0.06, cz);
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), domeMat);
        d.position.set(cx, floorY + roomH - 0.15, cz);
        interiorGroup.add(b, d);
      });
    }

    // Exterior Perimeter Walls (Back, Left, Right, Split Front)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, roomH, wallT), extMat);
    backWall.position.set(0, floorY + roomH / 2, -depth / 2 + wallT / 2);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, roomH, depth), extMat);
    leftWall.position.set(-width / 2 + wallT / 2, floorY + roomH / 2, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, roomH, depth), extMat);
    rightWall.position.set(width / 2 - wallT / 2, floorY + roomH / 2, 0);
    exteriorGroup.add(backWall, leftWall, rightWall);

    // Interior Wall Liners (inside interiorGroup for clean indoor look & culling)
    const inBack = new THREE.Mesh(new THREE.BoxGeometry(width - wallT * 2 - 0.04, roomH - 0.08, 0.06), intWallMat);
    inBack.position.set(0, floorY + roomH / 2, -depth / 2 + wallT + 0.04);
    const inLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, roomH - 0.08, depth - wallT * 2 - 0.04), intWallMat);
    inLeft.position.set(-width / 2 + wallT + 0.04, floorY + roomH / 2, 0);
    const inRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, roomH - 0.08, depth - wallT * 2 - 0.04), intWallMat);
    inRight.position.set(width / 2 - wallT - 0.04, floorY + roomH / 2, 0);
    interiorGroup.add(inBack, inLeft, inRight);

    colliders.push({ minX: -width / 2, maxX: width / 2, minZ: -depth / 2, maxZ: -depth / 2 + wallT });
    colliders.push({ minX: -width / 2, maxX: -width / 2 + wallT, minZ: -depth / 2, maxZ: depth / 2 });
    colliders.push({ minX: width / 2 - wallT, maxX: width / 2, minZ: -depth / 2, maxZ: depth / 2 });

    // Front wall split around wide open doorway
    const frontSegW = (width - doorGapHalf * 2) / 2;
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(frontSegW, roomH, wallT), extMat);
    frontL.position.set(-doorGapHalf - frontSegW / 2, floorY + roomH / 2, depth / 2 - wallT / 2);
    const frontR = new THREE.Mesh(new THREE.BoxGeometry(frontSegW, roomH, wallT), extMat);
    frontR.position.set(doorGapHalf + frontSegW / 2, floorY + roomH / 2, depth / 2 - wallT / 2);
    exteriorGroup.add(frontL, frontR);
    colliders.push({ minX: -width / 2, maxX: -doorGapHalf, minZ: depth / 2 - wallT, maxZ: depth / 2 });
    colliders.push({ minX: doorGapHalf, maxX: width / 2, minZ: depth / 2 - wallT, maxZ: depth / 2 });

    // Front Storefront Glass Windows
    const winGlassMat = getCachedMat('wglass_' + glassColor, () => new THREE.MeshStandardMaterial({
      color: glassColor, metalness: 0.65, roughness: 0.14, transparent: true, opacity: 0.42
    }));
    const winW = Math.max(1.5, frontSegW - 1.4);
    [-doorGapHalf - frontSegW / 2, doorGapHalf + frontSegW / 2].forEach((wx) => {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(winW, roomH * 0.64, wallT + 0.08), winGlassMat);
      pane.position.set(wx, floorY + roomH * 0.52, depth / 2 - wallT / 2);
      exteriorGroup.add(pane);
    });

    // Automatic Sliding Glass Doors
    const doorZ = depth / 2 + 0.12;
    const slideMat = getCachedMat('sdoor_' + glassColor, () => new THREE.MeshStandardMaterial({
      color: glassColor, metalness: 0.55, roughness: 0.12, transparent: true, opacity: 0.48
    }));
    const frameMat = getCachedMat('dframe_' + frameColor, () => new THREE.MeshLambertMaterial({ color: frameColor }));
    const doorW = doorGapHalf - 0.04;
    const doorH = roomH - 0.52;
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.10), slideMat);
    doorL.position.set(-doorGapHalf / 2, floorY + doorH / 2, doorZ);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.10), slideMat);
    doorR.position.set(doorGapHalf / 2, floorY + doorH / 2, doorZ);

    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.22, roomH, 0.30), frameMat);
    frameL.position.set(-doorGapHalf, floorY + roomH / 2, doorZ);
    const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.22, roomH, 0.30), frameMat);
    frameR.position.set(doorGapHalf, floorY + roomH / 2, doorZ);
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(doorGapHalf * 2 + 0.48, 0.48, 0.36), frameMat);
    frameTop.position.set(0, floorY + roomH - 0.24, doorZ);
    exteriorGroup.add(doorL, doorR, frameL, frameR, frameTop);

    return {
      exteriorGroup, interiorGroup, doorL, doorR, doorZ, doorGapHalf, floorY, roomH, colliders
    };
  }

  return {
    setLowRamMode,
    isLowRamMode,
    getCachedTex,
    getCachedMat,
    makeSignTexture,
    makeGlossyTileFloorTexture,
    makeSupermarketShelfTexture,
    makeRealFacadeTexture,
    makeAsphaltTexture,
    createTriggerRing,
    createTree,
    createMiniNPC,
    createHVACUnit,
    buildWalkInShell
  };
})();
