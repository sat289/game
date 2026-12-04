// Sand Balls v4 Physics Engine
// - Zero sand tunneling (safeX/safeY rewind + post-ball sand resolution!)
// - Fixed generous Switch Button detection
// - Multi-layer Hard Clay (2 swipes) & Slippery Ice (2x slide speed)
// - Teleport Portals, Wind Fans, Breakable Crates + Heavy Balls, Paint Sprayers + Color Gates
// - Ball-driven Rotating Seesaws (torque only!), Selective End V-Shape Funnel, Instant Car-Touch Collection
window.SandPhysics = class SandPhysics {
  constructor(levelData, biome) {
    this.W = 360;
    this.wallW = 24;
    this.sandTop = 148;
    this.sandH = levelData.height;
    this.sandBottom = this.sandTop + this.sandH;
    this.roadY = this.sandBottom + 166;
    this.worldH = this.roadY + 130;
    this.isBonus = !!levelData.isBonus;
    this.isDaily = !!levelData.isDaily;
    this.isRush = !!levelData.isRush;
    this.hasEndV = !!levelData.hasEndV;
    this.biome = biome;

    this.gridScale = 2;
    this.gridW = Math.ceil(this.W / this.gridScale);
    this.gridH = Math.ceil(this.sandH / this.gridScale);
    // 0 = empty, 1 = normal sand, 2 = hard clay (needs 2 swipes!)
    this.sandGrid = new Uint8Array(this.gridW * this.gridH);
    this.sandGrid.fill(1);
    this.clayStroke = new Uint16Array(this.gridW * this.gridH);

    this.sandCanvas = document.createElement('canvas');
    this.sandCanvas.width = this.W; this.sandCanvas.height = this.sandH;
    this.sandCtx = this.sandCanvas.getContext('2d');

    this.bevelCanvas = document.createElement('canvas');
    this.bevelCanvas.width = this.W; this.bevelCanvas.height = this.sandH;
    this.bevelCtx = this.bevelCanvas.getContext('2d');

    this.palette = ['#ff55a3', '#29d3ff', '#ffe033', '#7be838', '#a864ff', '#ff8c2e'];
    this.balls = [];
    this.ramps = (levelData.ramps || []).map(r => ({ ...r, alive: true }));
    this.seesaws = (levelData.seesaws || []).map(s => ({ ...s, angle: 0, omega: 0, inertia: 18000 }));
    this.cubes = (levelData.cubes || []).map(c => ({ ...c }));
    this.pegs = (levelData.pegs || []).map(p => ({ ...p, hitTimer: 0 }));
    this.bombs = (levelData.bombs || []).map(b => ({ ...b, state: 'idle', timer: 0 }));
    this.keys = (levelData.keys || []).map(k => ({ ...k, collected: false }));
    this.spikes = (levelData.spikes || []).map(s => ({ ...s }));
    this.gates = (levelData.gates || []).map(g => ({ ...g, triggered: false }));
    this.bumpers = (levelData.bumpers || []).map(b => ({ ...b, hitTimer: 0 }));
    this.switches = (levelData.switches || []).map(sw => ({ ...sw, open: false }));

    // NEW v4 OBSTACLES
    this.portals = (levelData.portals || []).map(p => ({ ...p, pulse: 0 }));
    this.fans = (levelData.fans || []).map(f => ({ ...f, anim: 0 }));
    this.crates = (levelData.crates || []).map(c => ({ ...c, maxHp: c.hp || 5, hitFlash: 0 }));
    this.sprayers = (levelData.sprayers || []).map(sp => ({ ...sp }));
    this.colorGates = (levelData.colorGates || []).map(cg => ({ ...cg, open: false }));
    this.clayZones = (levelData.clayZones || []).map(z => ({ ...z }));
    this.iceZones = (levelData.iceZones || []).map(z => ({ ...z }));

    this.particles = [];
    this.shockwaves = [];
    this.floatTexts = [];
    this.windStreaks = [];

    this.target = levelData.target;
    this.collectedCount = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.cascadeBurst = 0;
    this.cascadeWindow = 0;
    this.lastCascadeTier = 0;
    this.shakeTimer = 0;
    this.truckX = this.W / 2;
    this.truckBedBalls = [];

    this._initSandTextures();
    this._setupLevelGeometry(levelData);
  }

  _initSandTextures() {
    const ctx = this.sandCtx;
    const grad = ctx.createLinearGradient(0, 0, 0, this.sandH);
    grad.addColorStop(0, this.biome.sand[0]);
    grad.addColorStop(0.5, this.biome.sand[1]);
    grad.addColorStop(1, this.biome.sand[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.W, this.sandH);

    for (let y = 0; y < this.sandH; y += 14) {
      ctx.fillStyle = (y % 28 === 0) ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, this.W, 6);
    }

    if (this.isBonus) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 60; i++) {
        const sx = 30 + (i * 53) % (this.W - 60);
        const sy = 20 + (i * 97) % (this.sandH - 40);
        ctx.fillRect(sx - 4, sy - 1, 8, 2); ctx.fillRect(sx - 1, sy - 4, 2, 8);
      }
    }

    // Paint Hard Clay Zones (2-swipe multi-layer sand!)
    for (const cz of this.clayZones) {
      const gx0 = Math.max(Math.floor(this.wallW / this.gridScale), Math.floor(cz.x / this.gridScale));
      const gx1 = Math.min(Math.floor((this.W - this.wallW) / this.gridScale), Math.ceil((cz.x + cz.w) / this.gridScale));
      const gy0 = Math.max(0, Math.floor(cz.y / this.gridScale));
      const gy1 = Math.min(this.gridH - 1, Math.ceil((cz.y + cz.h) / this.gridScale));
      for (let gy = gy0; gy <= gy1; gy++) {
        for (let gx = gx0; gx <= gx1; gx++) this.sandGrid[gy * this.gridW + gx] = 2;
      }
      ctx.fillStyle = this.biome.clay || '#9a4a24';
      ctx.fillRect(cz.x, cz.y, cz.w, cz.h);
      // Clay brick/crack lines
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      for (let cy = cz.y + 16; cy < cz.y + cz.h; cy += 22) {
        ctx.beginPath(); ctx.moveTo(cz.x, cy); ctx.lineTo(cz.x + cz.w, cy); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('HARD CLAY (2× SWIPE)', cz.x + cz.w / 2, cz.y + cz.h / 2 + 3);
    }

    ctx.fillStyle = '#000000';
    this.bevelCtx.fillStyle = this.biome.bevel;
    this.bevelCtx.fillRect(0, 0, this.W, this.sandH);
    this.bevelCtx.fillStyle = '#000000';
  }

  _setupLevelGeometry(levelData) {
    // 1. Top starting bowl
    this.carveCircle(this.W / 2, this.sandTop + 18, 66, true, 0);
    // 2. Bottom center exit chute
    this.carveCircle(this.W / 2, this.sandBottom - 2, this.hasEndV ? 26 : 52, true, 0);

    // 3. Pre-carved chambers
    for (const c of (levelData.preCarved || [])) {
      if (c.type === 'circle') this.carveCircle(c.x, this.sandTop + c.y, c.r, true, 0);
      else if (c.type === 'rect') this.carveRect(c.x, this.sandTop + c.y, c.w, c.h);
    }

    // 4. Starting balls
    const n = levelData.startBalls || 20;
    for (let i = 0; i < n; i++) {
      const col = i % 6, row = Math.floor(i / 6);
      const bx = this.W / 2 - 42 + col * 16.5 + (row % 2) * 5;
      const by = this.sandTop - 6 + row * 15;
      this.balls.push(this._makeBall(bx, by, false, i, false));
    }

    // 5. Giant Heavy Steel Balls (for crate smashing!)
    for (const hb of (levelData.heavyBalls || [])) {
      const hy = this.sandTop + hb.y - 100;
      this.carveCircle(hb.x, hy, 22, true, 0);
      this.balls.push(this._makeBall(hb.x, hy, false, 99, true));
    }

    // 6. White ball pockets (completely clean plain space!)
    for (const p of (levelData.pockets || [])) {
      const wy = this.sandTop + p.y;
      this.carveCircle(p.x, wy, p.r + 4, true, 0);
      for (let i = 0; i < p.count; i++) {
        const ang = (i / p.count) * Math.PI * 2 + (i * 0.5);
        const rad = Math.sqrt((i + 0.5) / p.count) * (p.r - 11);
        this.balls.push(this._makeBall(p.x + Math.cos(ang)*rad, wy + Math.sin(ang)*rad, true, i, false));
      }
    }

    // 7. Keys, Spikes, Bumpers clean pockets
    for (const k of this.keys) { k.wy = this.sandTop + k.y; this.carveCircle(k.x, k.wy, 28, true, 0); }
    for (const sp of this.spikes) { sp.y += this.sandTop; this.carveRect(sp.x - sp.w/2 - 6, sp.y - 20, sp.w + 12, 40); }
    for (const bp of this.bumpers) { bp.y += this.sandTop; this.carveCircle(bp.x, bp.y, bp.r + 16, true, 0); }

    // 8. Offset all other obstacles by sandTop
    this.ramps.forEach(r => { r.y1 += this.sandTop; r.y2 += this.sandTop; });
    this.seesaws.forEach(s => { s.y += this.sandTop; });
    this.cubes.forEach(c => { c.y += this.sandTop; });
    this.pegs.forEach(p => { p.y += this.sandTop; });
    this.bombs.forEach(b => { b.y += this.sandTop; });
    this.gates.forEach(g => { g.y += this.sandTop; });
    this.switches.forEach(sw => { sw.by += this.sandTop; sw.gy1 += this.sandTop; sw.gy2 += this.sandTop; });
    this.portals.forEach(p => { p.by += this.sandTop; p.oy += this.sandTop; });
    this.fans.forEach(f => { f.y += this.sandTop; });
    this.crates.forEach(c => { c.y += this.sandTop; });
    this.sprayers.forEach(sp => { sp.y += this.sandTop; });
    this.colorGates.forEach(cg => { cg.gy1 = cg.y1 + this.sandTop; cg.gy2 = cg.y2 + this.sandTop; cg.y1 += this.sandTop; cg.y2 += this.sandTop; });
    this.iceZones.forEach(iz => { iz.y += this.sandTop; });
  }

  _makeBall(x, y, isWhite, idx, isHeavy = false) {
    return {
      x, y, safeX: x, safeY: y,
      vx: (Math.random() - 0.5) * 10, vy: 0,
      r: isHeavy ? 13.5 : 8.2,
      isWhite, isHeavy,
      paintedColor: null,
      portalCD: 0, crateCD: 0,
      color: isHeavy ? '#475569' : (isWhite ? '#f8fafc' : (this.isBonus ? '#ffd533' : this.palette[idx % this.palette.length])),
      skinIdx: idx,
      inTruck: false, dead: false,
      bedOffsetX: 0, bedOffsetY: 0, popScale: 1
    };
  }

  carveRect(x, worldY, w, h) {
    const sy = worldY - this.sandTop;
    const x0 = Math.max(this.wallW, x), x1 = Math.min(this.W - this.wallW, x + w);
    const y0 = Math.max(0, sy), y1 = Math.min(this.sandH, sy + h);
    for (const ctx of [this.sandCtx, this.bevelCtx]) {
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000000';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 18);
      else ctx.rect(x0, y0, x1 - x0, y1 - y0);
      ctx.fill(); ctx.restore();
    }
    const gx0 = Math.floor(x0 / this.gridScale), gx1 = Math.ceil(x1 / this.gridScale);
    const gy0 = Math.floor(y0 / this.gridScale), gy1 = Math.ceil(y1 / this.gridScale);
    for (let gy = gy0; gy < gy1; gy++) {
      if (gy < 0 || gy >= this.gridH) continue;
      for (let gx = gx0; gx < gx1; gx++) {
        if (gx < 0 || gx >= this.gridW) continue;
        this.sandGrid[gy * this.gridW + gx] = 0;
      }
    }
  }

  carveCircle(wx, wy, radius, forceAll = false, strokeId = 1) {
    const sy = wy - this.sandTop;
    if (sy + radius < 0 || sy - radius > this.sandH) return false;
    const cx = Math.max(this.wallW + 4, Math.min(this.W - this.wallW - 4, wx));

    let erasedNormal = false, crackedClay = false;
    const gx0 = Math.max(Math.floor(this.wallW / this.gridScale), Math.floor((cx - radius) / this.gridScale));
    const gx1 = Math.min(Math.floor((this.W - this.wallW) / this.gridScale), Math.ceil((cx + radius) / this.gridScale));
    const gy0 = Math.max(0, Math.floor((sy - radius) / this.gridScale));
    const gy1 = Math.min(this.gridH - 1, Math.ceil((sy + radius) / this.gridScale));
    const r2 = radius * radius;

    for (let gy = gy0; gy <= gy1; gy++) {
      const dy = (gy * this.gridScale + 1) - sy;
      for (let gx = gx0; gx <= gx1; gx++) {
        const dx = (gx * this.gridScale + 1) - cx;
        if (dx * dx + dy * dy <= r2) {
          const idx = gy * this.gridW + gx;
          const v = this.sandGrid[idx];
          if (forceAll) {
            if (v > 0) { this.sandGrid[idx] = 0; erasedNormal = true; }
          } else if (v === 2) {
            // Hard Clay: Swipe #1 cracks it down to normal sand (1), stops here for this strokeId!
            this.sandGrid[idx] = 1;
            this.clayStroke[idx] = strokeId;
            crackedClay = true;
          } else if (v === 1 && this.clayStroke[idx] !== strokeId) {
            // Normal sand OR clay from a PREVIOUS stroke -> vanishes completely!
            this.sandGrid[idx] = 0;
            erasedNormal = true;
          }
        }
      }
    }

    if (crackedClay && !forceAll) {
      // Visually lighten/crack the clay circle on Swipe #1
      this.sandCtx.save();
      this.sandCtx.globalCompositeOperation = 'source-atop';
      this.sandCtx.fillStyle = 'rgba(255, 225, 160, 0.55)';
      this.sandCtx.beginPath(); this.sandCtx.arc(cx, sy, radius, 0, Math.PI * 2); this.sandCtx.fill();
      this.sandCtx.restore();
      window.SFX.playDig(true);
      for (let i = 0; i < 3; i++) {
        this.particles.push({ x: cx + (Math.random()-0.5)*radius, y: wy + (Math.random()-0.5)*radius, vx: (Math.random()-0.5)*85, vy: -30 - Math.random()*45, r: 3, color: '#b45309', life: 0.35, maxLife: 0.35 });
      }
    }

    if (erasedNormal || forceAll) {
      // Only destination-out pixels that are actually 0 in sandGrid!
      if (forceAll || !crackedClay) {
        for (const ctx of [this.sandCtx, this.bevelCtx]) {
          ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000000';
          ctx.beginPath(); ctx.arc(cx, sy, radius, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
      } else {
        // Mixed normal + clay boundary: erase only grid===0 cells cleanly
        for (const ctx of [this.sandCtx, this.bevelCtx]) {
          ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000000';
          for (let gy = gy0; gy <= gy1; gy++) {
            for (let gx = gx0; gx <= gx1; gx++) {
              if (this.sandGrid[gy * this.gridW + gx] === 0) {
                ctx.fillRect(gx * this.gridScale, gy * this.gridScale, this.gridScale, this.gridScale);
              }
            }
          }
          ctx.restore();
        }
      }
      if (erasedNormal && !forceAll) {
        window.SFX.playDig(false);
        for (let i = 0; i < 3; i++) {
          this.particles.push({ x: cx + (Math.random()-0.5)*radius, y: wy + (Math.random()-0.5)*radius, vx: (Math.random()-0.5)*75, vy: -25 - Math.random()*45, r: 2 + Math.random()*2.5, color: this.biome.sand[1], life: 0.34, maxLife: 0.34 });
        }
      }
    }
    return erasedNormal || crackedClay;
  }

  carveSegment(x1, y1, x2, y2, radius, strokeId = 1) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(dist / (radius * 0.32)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.carveCircle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, radius, false, strokeId);
    }
  }

  isSandAt(wx, wy) {
    if (wx < this.wallW || wx > this.W - this.wallW) return true;
    const sy = wy - this.sandTop;
    if (sy < 0 || sy >= this.sandH) return false;
    const gx = Math.floor(wx / this.gridScale), gy = Math.floor(sy / this.gridScale);
    if (gx < 0 || gx >= this.gridW || gy < 0 || gy >= this.gridH) return false;
    return this.sandGrid[gy * this.gridW + gx] > 0;
  }

  isInIce(wx, wy) {
    for (const iz of this.iceZones) {
      if (wx >= iz.x && wx <= iz.x + iz.w && wy >= iz.y && wy <= iz.y + iz.h) return true;
    }
    return false;
  }

  step(dt, callbacks = {}) {
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.comboCount = 0; }
    if (this.cascadeWindow > 0) {
      this.cascadeWindow -= dt;
      if (this.cascadeWindow <= 0) { this.cascadeBurst = 0; this.lastCascadeTier = 0; }
    }
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    for (const p of this.pegs) if (p.hitTimer > 0) p.hitTimer = Math.max(0, p.hitTimer - dt);
    for (const bp of this.bumpers) if (bp.hitTimer > 0) bp.hitTimer = Math.max(0, bp.hitTimer - dt);
    for (const cr of this.crates) if (cr.hitFlash > 0) cr.hitFlash = Math.max(0, cr.hitFlash - dt);
    for (const pt of this.portals) pt.pulse += dt * 4;
    for (const fn of this.fans) {
      fn.anim += dt * 14;
      if (Math.random() < 0.35) {
        this.windStreaks.push({ x: fn.x + fn.dir * 26, y: fn.y + (Math.random()-0.5)*44, vx: fn.dir * (240 + Math.random()*120), life: 0.55, maxLife: 0.55 });
      }
    }
    for (let i = this.windStreaks.length - 1; i >= 0; i--) {
      const ws = this.windStreaks[i]; ws.life -= dt; ws.x += ws.vx * dt;
      if (ws.life <= 0) this.windStreaks.splice(i, 1);
    }

    for (const b of this.bombs) {
      if (b.state === 'fusing') { b.timer -= dt; if (b.timer <= 0) this._explodeBomb(b); }
    }

    // Ball-Driven Rotating Seesaws (NEVER auto-spin!)
    for (const s of this.seesaws) {
      s.angle += s.omega * dt;
      s.omega *= Math.pow(0.28, dt);
      if (Math.abs(s.omega) < 0.005) s.omega = 0;
    }

    const substeps = 4;
    const sdt = dt / substeps;
    const gravity = 580;

    for (let st = 0; st < substeps; st++) {
      for (let bi = 0; bi < this.balls.length; bi++) {
        const ball = this.balls[bi];
        if (ball.dead || ball.inTruck) continue;
        if (ball.popScale > 1) ball.popScale = Math.max(1, ball.popScale - sdt * 4);
        if (ball.portalCD > 0) ball.portalCD = Math.max(0, ball.portalCD - sdt);
        if (ball.crateCD > 0) ball.crateCD = Math.max(0, ball.crateCD - sdt);

        // Save safe position if center is currently in open space
        if (!this.isSandAt(ball.x, ball.y)) { ball.safeX = ball.x; ball.safeY = ball.y; }

        ball.vy += (ball.isHeavy ? gravity * 1.25 : gravity) * sdt;

        // Wind Fans horizontal push!
        for (const fn of this.fans) {
          const dx = (ball.x - fn.x) * fn.dir;
          if (dx > 0 && dx < fn.range && Math.abs(ball.y - fn.y) < 36) {
            const strength = 1 - (dx / fn.range) * 0.45;
            ball.vx += fn.dir * fn.power * strength * sdt * (ball.isHeavy ? 0.35 : 1);
          }
        }

        const inIce = this.isInIce(ball.x, ball.y);
        const maxSpd = inIce ? 620 : 460;
        const speed = Math.hypot(ball.vx, ball.vy);
        if (speed > maxSpd) { ball.vx = (ball.vx / speed) * maxSpd; ball.vy = (ball.vy / speed) * maxSpd; }

        ball.x += ball.vx * sdt;
        ball.y += ball.vy * sdt;

        // Side walls
        if (ball.x - ball.r < this.wallW) { ball.x = this.wallW + ball.r; ball.vx = Math.abs(ball.vx) * 0.35; }
        else if (ball.x + ball.r > this.W - this.wallW) { ball.x = this.W - this.wallW - ball.r; ball.vx = -Math.abs(ball.vx) * 0.35; }

        // Selective End V-Shape Funnel Flaps (ONLY on levels with hasEndV === true!)
        if (this.hasEndV && ball.y > this.sandBottom - 20 && ball.y < this.sandBottom + 44) {
          this._collideSegment(ball, this.wallW, this.sandBottom - 4, this.W / 2 - 34, this.sandBottom + 24, 10, 0.18);
          this._collideSegment(ball, this.W - this.wallW, this.sandBottom - 4, this.W / 2 + 34, this.sandBottom + 24, 10, 0.18);
        }

        // Sand collision (Anti-Tunneling!)
        if (ball.y + ball.r > this.sandTop && ball.y - ball.r < this.sandBottom) {
          this._collideSand(ball, inIce);
        }

        // Static ramps
        for (const r of this.ramps) if (r.alive) this._collideSegment(ball, r.x1, r.y1, r.x2, r.y2, r.t * 0.5, 0.22);

        // 3D Square Cubes
        for (const c of this.cubes) {
          const hs = c.s * 0.5;
          const cx = Math.max(c.x - hs, Math.min(c.x + hs, ball.x));
          const cy = Math.max(c.y - hs, Math.min(c.y + hs, ball.y));
          const dx = ball.x - cx, dy = ball.y - cy, d2 = dx*dx + dy*dy;
          if (d2 < ball.r * ball.r && d2 > 0.0001) {
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            ball.x = cx + nx * ball.r; ball.y = cy + ny * ball.r;
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) { ball.vx -= 1.25 * vn * nx; ball.vy -= 1.25 * vn * ny; }
          }
        }

        // Breakable Wooden Crates!
        for (const cr of this.crates) {
          if (cr.hp <= 0) continue;
          const hs = cr.s * 0.5;
          const cx = Math.max(cr.x - hs, Math.min(cr.x + hs, ball.x));
          const cy = Math.max(cr.y - hs, Math.min(cr.y + hs, ball.y));
          const dx = ball.x - cx, dy = ball.y - cy, d2 = dx*dx + dy*dy;
          if (d2 < ball.r * ball.r && d2 > 0.0001) {
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            ball.x = cx + nx * ball.r; ball.y = cy + ny * ball.r;
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) { ball.vx -= 1.15 * vn * nx; ball.vy -= 1.15 * vn * ny; }
            if (!ball.isWhite && ball.crateCD <= 0) {
              ball.crateCD = 0.28;
              cr.hp -= ball.isHeavy ? 5 : 1;
              cr.hitFlash = 0.14;
              if (cr.hp <= 0) {
                window.SFX.playCrateBreak();
                this.shakeTimer = 0.22;
                this._spawnBurst(cr.x, cr.y, '#d97706', 20);
                this._spawnBurst(cr.x, cr.y, '#fde68a', 10);
                this.floatTexts.push({ x: cr.x, y: cr.y - 12, text: 'SMASH!', color: '#fde047', life: 0.9 });
              } else {
                window.SFX.playCrateHit();
              }
            }
          }
        }

        // Teleport Portals!
        if (!ball.isWhite && ball.portalCD <= 0) {
          for (const pt of this.portals) {
            if (Math.hypot(ball.x - pt.bx, ball.y - pt.by) < ball.r + pt.r) {
              ball.x = pt.ox + (Math.random() - 0.5) * 10;
              ball.y = pt.oy + 12;
              ball.safeX = ball.x; ball.safeY = ball.y;
              ball.vy = Math.max(130, Math.abs(ball.vy));
              ball.portalCD = 0.65;
              window.SFX.playPortal();
              this._spawnBurst(pt.bx, pt.by, '#38bdf8', 7);
              this._spawnBurst(pt.ox, pt.oy, '#fb923c', 7);
              break;
            }
          }
        }

        // Paint Sprayers!
        if (!ball.isWhite && !ball.isHeavy) {
          for (const sp of this.sprayers) {
            if (ball.paintedColor !== sp.color && Math.hypot(ball.x - sp.x, ball.y - sp.y) < sp.radius) {
              ball.paintedColor = sp.color;
              ball.color = sp.color;
              ball.popScale = 1.35;
              window.SFX.playPaint();
              this._spawnBurst(ball.x, ball.y, sp.color, 5);
            }
          }
        }

        // Color-Coded Barriers!
        for (const cg of this.colorGates) {
          if (cg.open) continue;
          const hit = this._collideSegment(ball, cg.x1, cg.y1, cg.x2, cg.y2, 8, 0.2);
          if (hit && ball.paintedColor === cg.color) {
            cg.open = true;
            window.SFX.playSwitch();
            this._spawnBurst((cg.x1 + cg.x2) / 2, cg.y1, cg.color, 20);
            this.floatTexts.push({ x: (cg.x1 + cg.x2) / 2, y: cg.y1 - 14, text: 'COLOR MATCH!', color: cg.color, life: 1.0 });
          }
        }

        // Ball-Driven Rotating Seesaws (Torque from balls!)
        for (const s of this.seesaws) {
          const numBars = s.blades === 4 ? 2 : 1;
          for (let k = 0; k < numBars; k++) {
            const ang = s.angle + k * Math.PI * 0.5;
            const c = Math.cos(ang) * s.r, sn = Math.sin(ang) * s.r;
            if (this._collideSegment(ball, s.x - c, s.y - sn, s.x + c, s.y + sn, 7, 0.25)) {
              const rx = ball.x - s.x, ry = ball.y - s.y;
              const fy = Math.max(120, Math.abs(ball.vy) * 1.4 + 220) * (ball.isHeavy ? 2.5 : 1);
              const torque = rx * fy - ry * (ball.vx * 0.35);
              s.omega = Math.max(-5.5, Math.min(5.5, s.omega + (torque / s.inertia) * sdt * 26));
              ball.vx += -ry * s.omega * 0.14; ball.vy += rx * s.omega * 0.14;
            }
          }
          const dx = ball.x - s.x, dy = ball.y - s.y, minD = ball.r + 18, d2 = dx*dx + dy*dy;
          if (d2 < minD * minD && d2 > 0.001) { const d = Math.sqrt(d2); ball.x = s.x + (dx/d)*minD; ball.y = s.y + (dy/d)*minD; }
        }

        // FIXED Generous Switch Button & Locked Gate!
        for (const sw of this.switches) {
          if (!sw.open) {
            this._collideSegment(ball, sw.gx1, sw.gy1, sw.gx2, sw.gy2, 8, 0.2);
            if (!ball.isWhite && Math.hypot(ball.x - sw.bx, ball.y - sw.by) < ball.r + sw.br + 14) {
              sw.open = true;
              window.SFX.playSwitch();
              this._spawnBurst(sw.bx, sw.by, '#4ade80', 16);
              this._spawnBurst((sw.gx1 + sw.gx2) / 2, sw.gy1, '#ffd83d', 16);
              this.floatTexts.push({ x: sw.bx, y: sw.by - 16, text: 'GATE OPEN!', color: '#4ade80', life: 1.1 });
            }
          }
        }

        // Round Pegs
        for (const p of this.pegs) {
          const dx = ball.x - p.x, dy = ball.y - p.y, minD = ball.r + p.r, d2 = dx*dx + dy*dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            ball.x = p.x + nx * minD; ball.y = p.y + ny * minD;
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) { ball.vx -= 1.55 * vn * nx; ball.vy -= 1.55 * vn * ny; p.hitTimer = 0.16; window.SFX.playPeg(); }
          }
        }

        // Purple Bumpers
        for (const bp of this.bumpers) {
          const dx = ball.x - bp.x, dy = ball.y - bp.y, minD = ball.r + bp.r, d2 = dx*dx + dy*dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            ball.x = bp.x + nx * minD; ball.y = bp.y + ny * minD;
            ball.vx = nx * 260; ball.vy = ny * 260 - 70;
            bp.hitTimer = 0.2; window.SFX.playBumper();
            this._spawnBurst(bp.x + nx * bp.r, bp.y + ny * bp.r, '#e879f9', 6);
          }
        }

        // Red Spikes
        if (!ball.isWhite && !ball.isHeavy) {
          for (const sp of this.spikes) {
            if (Math.abs(ball.x - sp.x) < sp.w / 2 + ball.r * 0.6 && Math.abs(ball.y - sp.y) < sp.h / 2 + ball.r * 0.6) {
              ball.dead = true; window.SFX.playSpike(); this._spawnBurst(ball.x, ball.y, '#ef4444', 10); break;
            }
          }
          if (ball.dead) continue;
        }

        // Bonus Multiplier Gates
        if (!ball.isWhite) {
          for (const g of this.gates) {
            if (!g.triggered && Math.abs(ball.x - g.x) < g.w / 2 && Math.abs(ball.y - g.y) < 16) {
              g.triggered = true; window.SFX.playGate(); this._spawnBurst(g.x, g.y, '#38bdf8', 16);
              this.floatTexts.push({ x: g.x, y: g.y - 12, text: `+${g.bonus}!`, color: '#38bdf8', life: 1.0 });
              for (let nb = 0; nb < g.bonus; nb++) this.balls.push(this._makeBall(g.x + (Math.random()-0.5)*44, g.y + 12 + Math.random()*14, false, nb, false));
            }
          }
        }

        // Bombs
        for (const b of this.bombs) {
          if (b.state !== 'idle' || ball.isWhite) continue;
          const dx = ball.x - b.x, dy = ball.y - b.y;
          if (dx*dx + dy*dy <= (ball.r + b.r)*(ball.r + b.r)) { b.state = 'fusing'; b.timer = 0.22; window.SFX.playBombFuse(); }
        }

        // Keys
        for (const k of this.keys) {
          if (k.collected || ball.isWhite) continue;
          if (Math.hypot(ball.x - k.x, ball.y - k.wy) < ball.r + 22) {
            k.collected = true; window.SFX.playKey(); this._spawnBurst(k.x, k.wy, '#ffd83d', 14);
            if (callbacks.onKeyCollected) callbacks.onKeyCollected();
          }
        }

        // Instant Car-Touch Collection (No Spilled Penalty!)
        const carLeft = this.truckX - 72, carRight = this.truckX + 72;
        const carTop = this.roadY - 78, carBottom = this.roadY + 4;
        if (!ball.isWhite && ball.x >= carLeft && ball.x <= carRight && ball.y >= carTop && ball.y <= carBottom) {
          ball.inTruck = true;
          this.collectedCount += ball.isHeavy ? 3 : 1;
          const slot = this.truckBedBalls.length, cols = 7, col = slot % cols, row = Math.floor(slot / cols);
          ball.bedOffsetX = -56 + col * 11 + (row % 2) * 3.5 + (Math.random() - 0.5) * 2.5;
          ball.bedOffsetY = -28 - Math.min(row, 4) * 7.5 + (Math.random() - 0.5) * 2;
          this.truckBedBalls.push(ball);
          window.SFX.playBallInTruck(this.collectedCount);
          this._spawnBurst(ball.x, ball.y, ball.color, 4);
          if (callbacks.onBallCollected) callbacks.onBallCollected(this.collectedCount);
        } else if (ball.y + ball.r >= this.roadY) {
          ball.y = this.roadY - ball.r; ball.vy = -Math.abs(ball.vy) * 0.25; ball.vx *= 0.92;
        }
      }

      // Ball-to-Ball Collisions + Cascade Combo Detection
      this._collideBalls(callbacks);

      // ANTI-TUNNELING SECOND PASS: Re-enforce sand boundaries after ball-to-ball pushes!
      for (const ball of this.balls) {
        if (ball.dead || ball.inTruck) continue;
        if (ball.y + ball.r > this.sandTop && ball.y - ball.r < this.sandBottom) {
          this._collideSand(ball, false);
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1); else { p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i]; sw.life -= dt; sw.r += sw.speed * dt;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i]; ft.life -= dt; ft.y -= 32 * dt;
      if (ft.life <= 0) this.floatTexts.splice(i, 1);
    }
  }

  _collideSand(ball, inIce = false) {
    // Anti-tunneling check: if center got pushed deep into solid sand, rewind immediately to safeX/safeY!
    if (this.isSandAt(ball.x, ball.y)) {
      ball.x = ball.safeX;
      ball.y = ball.safeY;
      ball.vx *= 0.4;
      ball.vy = Math.min(0, ball.vy);
      return;
    }

    let nx = 0, ny = 0, hits = 0;
    const samples = 12;
    for (let i = 0; i < samples; i++) {
      const ang = (i / samples) * Math.PI * 2;
      if (this.isSandAt(ball.x + Math.cos(ang)*ball.r, ball.y + Math.sin(ang)*ball.r)) {
        nx -= Math.cos(ang); ny -= Math.sin(ang); hits++;
      }
    }
    if (hits >= 10) {
      // Surrounded by sand -> rewind safely
      ball.x = ball.safeX; ball.y = ball.safeY;
      ball.vx *= 0.3; ball.vy = Math.min(0, ball.vy);
      return;
    }
    if (hits > 0) {
      const len = Math.hypot(nx, ny);
      if (len > 0.001) {
        nx /= len; ny /= len;
        const push = Math.min(ball.r * 0.65, (hits / samples) * ball.r * 1.45);
        ball.x += nx * push; ball.y += ny * push;
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn < 0) {
          ball.vx -= 1.08 * vn * nx;
          ball.vy -= 1.08 * vn * ny;
          if (inIce) {
            // Slippery Ice: boost horizontal slide speed!
            ball.vx *= 1.018;
          } else {
            ball.vx *= 0.985; ball.vy *= 0.985;
          }
        }
      }
    }
  }

  _collideSegment(ball, x1, y1, x2, y2, halfT, bounce) {
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((ball.x - x1) * dx + (ball.y - y1) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx, cy = y1 + t * dy;
    const ox = ball.x - cx, oy = ball.y - cy, minD = ball.r + halfT;
    const d2 = ox * ox + oy * oy;
    if (d2 < minD * minD && d2 > 0.0001) {
      const d = Math.sqrt(d2), nx = ox / d, ny = oy / d;
      ball.x = cx + nx * minD; ball.y = cy + ny * minD;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) { ball.vx -= (1 + bounce) * vn * nx; ball.vy -= (1 + bounce) * vn * ny; }
      return true;
    }
    return false;
  }

  _collideBalls(callbacks) {
    const cellSize = 22, grid = new Map(), n = this.balls.length;
    for (let i = 0; i < n; i++) {
      const b = this.balls[i]; if (b.dead || b.inTruck) continue;
      const key = (Math.floor(b.x / cellSize) << 16) ^ Math.floor(b.y / cellSize);
      let list = grid.get(key); if (!list) { list = []; grid.set(key, list); } list.push(i);
    }
    for (let i = 0; i < n; i++) {
      const a = this.balls[i]; if (a.dead || a.inTruck) continue;
      const cx = Math.floor(a.x / cellSize), cy = Math.floor(a.y / cellSize);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const list = grid.get(((cx + ox) << 16) ^ (cy + oy));
          if (!list) continue;
          for (let m = 0; m < list.length; m++) {
            const j = list[m]; if (j <= i) continue;
            const b = this.balls[j], dx = b.x - a.x, dy = b.y - a.y, minD = a.r + b.r, d2 = dx*dx + dy*dy;
            if ((a.isWhite !== b.isWhite) && d2 < (minD * 1.18) * (minD * 1.18)) {
              const target = a.isWhite ? a : b;
              target.isWhite = false;
              target.color = this.isBonus ? '#ffd533' : this.palette[Math.floor(Math.random() * this.palette.length)];
              target.popScale = 1.42;
              this.comboCount++; this.comboTimer = 0.65;
              this.cascadeBurst++; this.cascadeWindow = 0.9;
              window.SFX.playPop(this.comboCount);
              this._spawnBurst(target.x, target.y, target.color, 5);
              if (callbacks.onCascadeCombo) {
                if (this.cascadeBurst >= 20 && this.lastCascadeTier < 3) { this.lastCascadeTier = 3; callbacks.onCascadeCombo('UNSTOPPABLE! 🔥'); }
                else if (this.cascadeBurst >= 12 && this.lastCascadeTier < 2) { this.lastCascadeTier = 2; callbacks.onCascadeCombo('MEGA CHAIN! ⚡'); }
                else if (this.cascadeBurst >= 6 && this.lastCascadeTier < 1) { this.lastCascadeTier = 1; callbacks.onCascadeCombo('NICE! ✨'); }
              }
            }
            if (d2 < minD * minD && d2 > 0.0001) {
              const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = (minD - d) * 0.5;
              const wa = a.isHeavy ? 0.2 : 0.5, wb = b.isHeavy ? 0.2 : 0.5;
              const sumW = wa + wb;
              a.x -= nx * ov * (wa / sumW) * 2; a.y -= ny * ov * (wa / sumW) * 2;
              b.x += nx * ov * (wb / sumW) * 2; b.y += ny * ov * (wb / sumW) * 2;
              const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
              if (vn < 0) { const imp = -0.54 * vn; a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny; }
            }
          }
        }
      }
    }
  }

  _explodeBomb(bomb) {
    bomb.state = 'exploded'; this.shakeTimer = 0.35; window.SFX.playBombExplosion();
    this.carveCircle(bomb.x, bomb.y, bomb.blastR, true, 0);
    for (const r of this.ramps) {
      if (!r.destructible || !r.alive) continue;
      if (Math.hypot((r.x1 + r.x2)*0.5 - bomb.x, (r.y1 + r.y2)*0.5 - bomb.y) < bomb.blastR + 55) r.alive = false;
    }
    for (const cr of this.crates) {
      if (cr.hp > 0 && Math.hypot(cr.x - bomb.x, cr.y - bomb.y) < bomb.blastR + 40) cr.hp = 0;
    }
    for (const ball of this.balls) {
      if (ball.dead || ball.inTruck) continue;
      const dx = ball.x - bomb.x, dy = ball.y - bomb.y, d = Math.hypot(dx, dy);
      if (d < bomb.blastR + 40 && d > 1) { const f = (1 - d / (bomb.blastR + 40)) * 280; ball.vx += (dx/d)*f; ball.vy += (dy/d)*f - 60; }
    }
    this.shockwaves.push({ x: bomb.x, y: bomb.y, r: 12, speed: 340, life: 0.32, maxLife: 0.32 });
    this._spawnBurst(bomb.x, bomb.y, '#ff9f1c', 22); this._spawnBurst(bomb.x, bomb.y, '#38bdf8', 16);
  }

  _spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2, spd = 60 + Math.random() * 190;
      this.particles.push({ x, y, vx: Math.cos(ang)*spd, vy: Math.sin(ang)*spd - 40, r: 2.5 + Math.random()*3.5, color, life: 0.45 + Math.random()*0.25, maxLife: 0.7 });
    }
  }

  getLeadBallY() {
    let maxY = this.sandTop, sumY = 0, count = 0;
    for (const b of this.balls) {
      if (!b.dead && !b.isWhite && !b.inTruck && b.y < this.roadY - 12) {
        if (b.y > maxY) maxY = b.y; sumY += b.y; count++;
      }
    }
    if (count === 0) return this.sandBottom;
    return (sumY / count) * 0.45 + maxY * 0.55;
  }

  getActiveColoredBalls() {
    let c = 0;
    for (const b of this.balls) if (!b.dead && !b.isWhite && !b.inTruck && b.y < this.roadY - 12) c++;
    return c;
  }
};
