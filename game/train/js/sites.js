window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Sites = (function() {
  // Shared 2D->3D Coordinate Converter (18px = 1 Three.js unit, centered at x=700, y=310)
  const SCALE = 18;
  const CX = 700;
  const CY = 310;

  function to3D(x, y, h = 0) {
    return { x: (x - CX) / SCALE, y: h, z: (y - CY) / SCALE };
  }
  function size3D(w, h) {
    return { w: w / SCALE, d: h / SCALE };
  }
  function from3D(wx, wz) {
    return { x: wx * SCALE + CX, y: wz * SCALE + CY };
  }

  // Interactive Room Site Bounds (in logical world units matching all modules)
  const SITE_RECTS = {
    parking:     { x: 110,  y: 615, w: 390, h: 140, color: 0x64748b },
    entrance:    { x: 700,  y: 530, w: 240, h: 85,  color: 0x0ea5e9 },
    ticketing:   { x: 640,  y: 385, w: 320, h: 135, color: 0x3b82f6 },
    security:    { x: 640,  y: 235, w: 320, h: 135, color: 0x6366f1 },
    waiting:     { x: 350,  y: 215, w: 275, h: 170, color: 0x0284c7 },
    supermarket: { x: 980,  y: 385, w: 320, h: 195, color: 0x10b981 },
    dining:      { x: 115,  y: 400, w: 275, h: 185, color: 0xf59e0b },
    restroom:    { x: 115,  y: 215, w: 220, h: 170, color: 0x14b8a6 },
    cafe:        { x: 980,  y: 215, w: 210, h: 155, color: 0xd97706 },
    lounge:      { x: 1200, y: 215, w: 110, h: 155, color: 0x8b5cf6 },
    power:       { x: 405,  y: 415, w: 215, h: 165, color: 0xeab308 }
  };

  function getRect(roomId) { return SITE_RECTS[roomId]; }

  function hitTest(wx, wy) {
    for (const id of Object.keys(SITE_RECTS)) {
      const r = SITE_RECTS[id];
      if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
        return id;
      }
    }
    return null;
  }

  // Build 3D Locked Construction Site (wooden crates + hazard tape border)
  function buildLockedSite3D(rect) {
    const g = new THREE.Group();
    const s = size3D(rect.w, rect.h);
    const c = to3D(rect.x + rect.w / 2, rect.y + rect.h / 2, 0.08);
    g.position.set(c.x, 0, c.z);

    // Concrete sub-floor pad
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(s.w - 0.15, 0.12, s.d - 0.15),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 })
    );
    pad.position.y = 0.08;
    pad.receiveShadow = true;
    g.add(pad);

    // Wooden construction crates
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
    const crateMat2 = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
    [[-s.w * 0.28, 0.55, -s.d * 0.2, 1.1], [-s.w * 0.16, 0.45, -s.d * 0.12, 0.85], [s.w * 0.25, 0.45, s.d * 0.18, 0.95]].forEach(([cx, cy, cz, sz], i) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(sz, sz * 0.85, sz), i % 2 === 0 ? crateMat : crateMat2);
      box.position.set(cx, cy, cz);
      box.castShadow = true;
      box.receiveShadow = true;
      g.add(box);
    });

    // Yellow/Black construction bollards at corners
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dz]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 8), coneMat);
      cone.position.set(dx * (s.w * 0.43), 0.45, dz * (s.d * 0.43));
      cone.castShadow = true;
      g.add(cone);
    });

    return g;
  }

  // Build 3D Purple Translucent Blueprint Building Site (Matches Video 5!)
  function buildConstructingSite3D(rect) {
    const g = new THREE.Group();
    const s = size3D(rect.w, rect.h);
    const c = to3D(rect.x + rect.w / 2, rect.y + rect.h / 2, 0);
    g.position.set(c.x, 0, c.z);

    const holo = new THREE.Mesh(
      new THREE.BoxGeometry(s.w - 0.2, 2.2, s.d - 0.2),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x6b21a8,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.42,
        roughness: 0.3
      })
    );
    holo.position.y = 1.15;
    g.add(holo);

    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(s.w - 0.15, 2.25, s.d - 0.15)),
      new THREE.LineBasicMaterial({ color: 0xe9d5ff })
    );
    wire.position.y = 1.15;
    g.add(wire);

    return g;
  }

  // Create a crisp CanvasTexture for 3D signs/boards
  function makeSignTexture(bgColor, borderColor, textColor, line1, line2 = "", w = 512, h = 128) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    if (line2) {
      ctx.font = "900 42px sans-serif";
      ctx.fillText(line1, w / 2, h * 0.46);
      ctx.font = "700 26px sans-serif";
      ctx.fillText(line2, w / 2, h * 0.80);
    } else {
      ctx.font = "900 46px sans-serif";
      ctx.fillText(line1, w / 2, h * 0.64);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  return { SCALE, CX, CY, to3D, size3D, from3D, SITE_RECTS, getRect, hitTest, buildLockedSite3D, buildConstructingSite3D, makeSignTexture };
})();
