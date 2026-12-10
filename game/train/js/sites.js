window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Sites = (function() {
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

  // Exact match to Video 13461: Raised 3D Plus Pad on empty room floor + wooden crates + steel pipes!
  function buildLockedSite3D(rect, isReadyToBuild) {
    const g = new THREE.Group();
    const s = size3D(rect.w, rect.h);
    const c = to3D(rect.x + rect.w / 2, rect.y + rect.h / 2, 0);
    g.position.set(c.x, 0, c.z);

    // Subtle concrete room floor slab
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(s.w - 0.2, 0.12, s.d - 0.2),
      new THREE.MeshStandardMaterial({ color: 0x9aa3af, roughness: 0.9 })
    );
    pad.position.y = 0.2;
    pad.receiveShadow = true;
    g.add(pad);

    // Iconic 3D Raised "+" Cross Slab in center of empty room (Exact match to Video 13457 00:58 & Video 13461!)
    const plusMat = new THREE.MeshStandardMaterial({
      color: isReadyToBuild ? 0xf8fafc : 0x6b7280,
      emissive: isReadyToBuild ? 0x38bdf8 : 0x000000,
      emissiveIntensity: isReadyToBuild ? 0.35 : 0,
      roughness: 0.35
    });
    const plusBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.85), plusMat);
    plusBase.position.y = 0.4;
    plusBase.castShadow = true;
    g.add(plusBase);
    const plusCross = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.32, 2.6), plusMat);
    plusCross.position.y = 0.4;
    plusCross.castShadow = true;
    g.add(plusCross);

    // Corner Wooden Crates & Steel Pipes
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.55, roughness: 0.4 });
    const cr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.95), crateMat);
    cr.position.set(-s.w * 0.34, 0.65, -s.d * 0.3);
    cr.castShadow = true;
    g.add(cr);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, Math.min(3.2, s.w * 0.42), 8), pipeMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(s.w * 0.18, 0.42, -s.d * 0.32);
    pipe.castShadow = true;
    g.add(pipe);

    return g;
  }

  // Translucent Purple 3D Blueprint Construction Shell (Exact match to Video 13461 00:33!)
  function buildConstructingSite3D(rect) {
    const g = new THREE.Group();
    const s = size3D(rect.w, rect.h);
    const c = to3D(rect.x + rect.w / 2, rect.y + rect.h / 2, 0);
    g.position.set(c.x, 0, c.z);

    const holo = new THREE.Mesh(
      new THREE.BoxGeometry(s.w - 0.25, 2.1, s.d - 0.25),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.45,
        transparent: true, opacity: 0.45, roughness: 0.3
      })
    );
    holo.position.y = 1.25;
    g.add(holo);

    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(s.w - 0.2, 2.15, s.d - 0.2)),
      new THREE.LineBasicMaterial({ color: 0xf3e8ff })
    );
    wire.position.y = 1.25;
    g.add(wire);
    return g;
  }

  // Reusable 3D Uniformed Staff Member (Ticket Taker, RPF Officer, Cashier, Chef, Gate Attendant!)
  function buildStaff3D(shirtColor, hatColor) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.62, 0.3),
      new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.55 })
    );
    body.position.y = 0.66;
    body.castShadow = true;
    g.add(body);

    const legs = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.38, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
    );
    legs.position.y = 0.19;
    g.add(legs);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xe6b88a, roughness: 0.6 })
    );
    head.position.y = 1.16;
    head.castShadow = true;
    g.add(head);

    if (hatColor) {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.23, 0.14, 10),
        new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.45 })
      );
      cap.position.y = 1.32;
      g.add(cap);
    }
    return g;
  }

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

  return {
    SCALE, CX, CY, to3D, size3D, from3D, SITE_RECTS, getRect, hitTest,
    buildLockedSite3D, buildConstructingSite3D, buildStaff3D, makeSignTexture
  };
})();
