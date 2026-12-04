// Authentic Sand Balls Physics Engine (v3)
// - 100% clean sand vanish on touch
// - Ball-driven rotating seesaws/bars (torque from falling balls — NEVER auto-rotates!)
// - End V-Shape Funnel Flaps
// - Ball touches car -> instantly enters car cargo bed (zero spilled penalty!)
window.SandPhysics = class SandPhysics {
  constructor(levelData) {
    this.W = 360;
    this.wallW = 24;
    this.sandTop = 145;
    this.sandH = levelData.height;
    this.sandBottom = this.sandTop + this.sandH;
    this.roadY = this.sandBottom + 168;
    this.worldH = this.roadY + 130;
    this.isBonus = !!levelData.isBonus;

    this.gridScale = 2;
    this.gridW = Math.ceil(this.W / this.gridScale);
    this.gridH = Math.ceil(this.sandH / this.gridScale);
    this.sandGrid = new Uint8Array(this.gridW * this.gridH);
    this.sandGrid.fill(1);

    this.sandCanvas = document.createElement('canvas');
    this.sandCanvas.width = this.W;
    this.sandCanvas.height = this.sandH;
    this.sandCtx = this.sandCanvas.getContext('2d');

    this.bevelCanvas = document.createElement('canvas');
    this.bevelCanvas.width = this.W;
    this.bevelCanvas.height = this.sandH;
    this.bevelCtx = this.bevelCanvas.getContext('2d');

    this._initSandTextures();

    this.palette = ['#ff55a3', '#29d3ff', '#ffe033', '#7be838', '#a864ff', '#ff8c2e'];
    this.balls = [];
    this.ramps = (levelData.ramps || []).map(r => ({ ...r, alive: true }));
    // Ball-driven rotating obstacles: start completely still (omega = 0)!
    this.seesaws = (levelData.seesaws || []).map(s => ({ ...s, angle: 0, omega: 0, inertia: 18000 }));
    this.cubes = (levelData.cubes || []).map(c => ({ ...c }));
    this.pegs = (levelData.pegs || []).map(p => ({ ...p, hitTimer: 0 }));
    this.bombs = (levelData.bombs || []).map(b => ({ ...b, state: 'idle', timer: 0 }));
    this.keys = (levelData.keys || []).map(k => ({ ...k, collected: false }));
    this.spikes = (levelData.spikes || []).map(s => ({ ...s }));
    this.gates = (levelData.gates || []).map(g => ({ ...g, triggered: false }));
    this.bumpers = (levelData.bumpers || []).map(b => ({ ...b, hitTimer: 0 }));
    this.switches = (levelData.switches || []).map(sw => ({ ...sw, open: false }));

    this.particles = [];
    this.shockwaves = [];
    this.floatTexts = [];

    this.target = levelData.target;
    this.collectedCount = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.shakeTimer = 0;
    this.truckX = this.W / 2;
    this.truckBedBalls = [];

    this._setupLevelGeometry(levelData);
  }

  _initSandTextures() {
    const ctx = this.sandCtx;
    const grad = ctx.createLinearGradient(0, 0, 0, this.sandH);
    if (this.isBonus) {
      // Sparkling Pink/Purple Bonus Sand (matches video_2!)
      grad.addColorStop(0, '#e58ef0');
      grad.addColorStop(0.5, '#d77ce4');
      grad.addColorStop(1, '#c96bd8');
    } else {
      grad.addColorStop(0, '#ffe169');
      grad.addColorStop(0.5, '#f9d04e');
      grad.addColorStop(1, '#f1bf37');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.W, this.sandH);

    for (let y = 0; y < this.sandH; y += 14) {
      ctx.fillStyle = (y % 28 === 0) ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.04)';
      ctx.fillRect(0, y, this.W, 6);
    }
    if (this.isBonus) {
      // Cute white sparkles on bonus sand
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 60; i++) {
        const sx = 30 + (i * 53) % (this.W - 60);
        const sy = 20 + (i * 97) % (this.sandH - 40);
        ctx.fillRect(sx - 4, sy - 1, 8, 2);
        ctx.fillRect(sx - 1, sy - 4, 2, 8);
      }
    }
    ctx.fillStyle = '#000000';

    this.bevelCtx.fillStyle = this.isBonus ? '#9e4cb0' : '#b9831d';
    this.bevelCtx.fillRect(0, 0, this.W, this.sandH);
    this.bevelCtx.fillStyle = '#000000';
  }

  _setupLevelGeometry(levelData) {
    // 1. Top starting bowl
    this.carveCircle(this.W / 2, this.sandTop + 18, 66, true);
    // 2. Bottom center exit chute (between V-shape flaps!)
    this.carveCircle(this.W / 2, this.sandBottom - 2, 26, true);

    // 3. Pre-carved rooms (seesaw chambers, Plinko rooms, bomb cavities)
    for (const c of (levelData.preCarved || [])) {
      if (c.type === 'circle') this.carveCircle(c.x, this.sandTop + c.y, c.r, true);
      else if (c.type === 'rect') this.carveRect(c.x, this.sandTop + c.y, c.w, c.h);
    }

    // 4. Starting balls (or golden coins in Bonus Level!)
    const n = levelData.startBalls || 20;
    for (let i = 0; i < n; i++) {
      const col = i % 6, row = Math.floor(i / 6);
      const bx = this.W / 2 - 42 + col * 16.5 + (row % 2) * 5;
      const by = this.sandTop - 6 + row * 15;
      this.balls.push(this._makeBall(bx, by, false, i));
    }

    // 5. White ball pockets in completely plain open space
    for (const p of (levelData.pockets || [])) {
      const wy = this.sandTop + p.y;
      this.carveCircle(p.x, wy, p.r + 4, true);
      for (let i = 0; i < p.count; i++) {
        const ang = (i / p.count) * Math.PI * 2 + (i * 0.5);
        const rad = Math.sqrt((i + 0.5) / p.count) * (p.r - 11);
        this.balls.push(this._makeBall(p.x + Math.cos(ang)*rad, wy + Math.sin(ang)*rad, true, i));
      }
    }

    // 6. Keys, Spikes, Bumpers pockets
    for (const k of this.keys) { k.wy = this.sandTop + k.y; this.carveCircle(k.x, k.wy, 28, true); }
    for (const sp of this.spikes) { sp.y += this.sandTop; this.carveRect(sp.x - sp.w/2 - 6, sp.y - 20, sp.w + 12, 40); }
    for (const bp of this.bumpers) { bp.y += this.sandTop; this.carveCircle(bp.x, bp.y, bp.r + 16, true); }

    // 7. Offset all other obstacles by sandTop
    this.ramps.forEach(r => { r.y1 += this.sandTop; r.y2 += this.sandTop; });
    this.seesaws.forEach(s => { s.y += this.sandTop; });
    this.cubes.forEach(c => { c.y += this.sandTop; });
    this.pegs.forEach(p => { p.y += this.sandTop; });
    this.bombs.forEach(b => { b.y += this.sandTop; });
    this.gates.forEach(g => { g.y += this.sandTop; });
    this.switches.forEach(sw => { sw.by += this.sandTop; sw.gy1 += this.sandTop; sw.gy2 += this.sandTop; });
  }

  _makeBall(x, y, isWhite, idx) {
    return {
      x, y, vx: (Math.random() - 0.5) * 10, vy: 0, r: 8.2,
      isWhite,
      color: isWhite ? '#f8fafc' : (this.isBonus ? '#ffd533' : this.palette[idx % this.palette.length]),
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

  carveCircle(wx, wy, radius, silent = false) {
    const sy = wy - this.sandTop;
    if (sy + radius < 0 || sy - radius > this.sandH) return false;
    const cx = Math.max(this.wallW + 4, Math.min(this.W - this.wallW - 4, wx));
    let carvedAny = false;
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
          if (this.sandGrid[idx] === 1) { this.sandGrid[idx] = 0; carvedAny = true; }
        }
      }
    }
    if (carvedAny || silent) {
      for (const ctx of [this.sandCtx, this.bevelCtx]) {
        ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000000';
        ctx.beginPath(); ctx.arc(cx, sy, radius, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      if (carvedAny && !silent) {
        window.SFX.playDig();
        for (let i = 0; i < 3; i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * radius, y: wy + (Math.random() - 0.5) * radius,
            vx: (Math.random() - 0.5) * 75, vy: -25 - Math.random() * 45,
            r: 2 + Math.random() * 2.5, color: this.isBonus ? '#e879f9' : '#f5c742', life: 0.34, maxLife: 0.34
          });
        }
      }
    }
    return carvedAny;
  }

  carveSegment(x1, y1, x2, y2, radius) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(dist / (radius * 0.32)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.carveCircle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, radius, false);
    }
  }

  isSandAt(wx, wy) {
    if (wx < this.wallW || wx > this.W - this.wallW) return true;
    const sy = wy - this.sandTop;
    if (sy < 0 || sy >= this.sandH) return false;
    const gx = Math.floor(wx / this.gridScale), gy = Math.floor(sy / this.gridScale);
    if (gx < 0 || gx >= this.gridW || gy < 0 || gy >= this.gridH) return false;
    return this.sandGrid[gy * this.gridW + gx] === 1;
  }

  step(dt, callbacks = {}) {
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.comboCount = 0; }
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    for (const p of this.pegs) if (p.hitTimer > 0) p.hitTimer = Math.max(0, p.hitTimer - dt);
    for (const bp of this.bumpers) if (bp.hitTimer > 0) bp.hitTimer = Math.max(0, bp.hitTimer - dt);
    for (const b of this.bombs) {
      if (b.state === 'fusing') { b.timer -= dt; if (b.timer <= 0) this._explodeBomb(b); }
    }

    // Update Ball-Driven Seesaws (ONLY rotate from angular velocity imparted by balls!)
    for (const s of this.seesaws) {
      s.angle += s.omega * dt;
      s.omega *= Math.pow(0.28, dt); // Smooth realistic pivot friction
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

        ball.vy += gravity * sdt;
        const speed = Math.hypot(ball.vx, ball.vy);
        if (speed > 460) { ball.vx = (ball.vx / speed) * 460; ball.vy = (ball.vy / speed) * 460; }
        ball.x += ball.vx * sdt;
        ball.y += ball.vy * sdt;

        // Side walls
        if (ball.x - ball.r < this.wallW) { ball.x = this.wallW + ball.r; ball.vx = Math.abs(ball.vx) * 0.35; }
        else if (ball.x + ball.r > this.W - this.wallW) { ball.x = this.W - this.wallW - ball.r; ball.vx = -Math.abs(ball.vx) * 0.35; }

        // END V-SHAPE FUNNEL OBSTACLES (guides balls straight down to the car!)
        if (ball.y > this.sandBottom - 20 && ball.y < this.sandBottom + 44) {
          this._collideSegment(ball, this.wallW, this.sandBottom - 4, this.W / 2 - 34, this.sandBottom + 24, 10, 0.18);
          this._collideSegment(ball, this.W - this.wallW, this.sandBottom - 4, this.W / 2 + 34, this.sandBottom + 24, 10, 0.18);
        }

        // Sand collision
        if (ball.y + ball.r > this.sandTop && ball.y - ball.r < this.sandBottom) this._collideSand(ball);

        // Static ramps
        for (const r of this.ramps) if (r.alive) this._collideSegment(ball, r.x1, r.y1, r.x2, r.y2, r.t * 0.5, 0.22);

        // 3D Square Cube Blocks
        for (const c of this.cubes) {
          const hs = c.s * 0.5;
          const cx = Math.max(c.x - hs, Math.min(c.x + hs, ball.x));
          const cy = Math.max(c.y - hs, Math.min(c.y + hs, ball.y));
          const dx = ball.x - cx, dy = ball.y - cy;
          const d2 = dx * dx + dy * dy;
          if (d2 < ball.r * ball.r && d2 > 0.0001) {
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            ball.x = cx + nx * ball.r; ball.y = cy + ny * ball.r;
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) { ball.vx -= 1.25 * vn * nx; ball.vy -= 1.25 * vn * ny; }
          }
        }

        // BALL-DRIVEN ROTATING SEESAWS (Torque from balls falling on it!)
        for (const s of this.seesaws) {
          const numBars = s.blades === 4 ? 2 : 1;
          for (let k = 0; k < numBars; k++) {
            const ang = s.angle + k * Math.PI * 0.5;
            const c = Math.cos(ang) * s.r, sn = Math.sin(ang) * s.r;
            const hit = this._collideSegment(ball, s.x - c, s.y - sn, s.x + c, s.y + sn, 7, 0.25);
            if (hit) {
              // Apply torque = r x F from ball's weight & impact velocity!
              const rx = ball.x - s.x;
              const ry = ball.y - s.y;
              const fy = Math.max(120, Math.abs(ball.vy) * 1.4 + 220);
              const fx = ball.vx * 0.35;
              const torque = rx * fy - ry * fx;
              s.omega += (torque / s.inertia) * sdt * 26;
              s.omega = Math.max(-5.5, Math.min(5.5, s.omega));
              // Impart tangential velocity of bar back to ball
              ball.vx += -ry * s.omega * 0.14;
              ball.vy += rx * s.omega * 0.14;
            }
          }
          // Center white hub collision
          const dx = ball.x - s.x, dy = ball.y - s.y, minD = ball.r + 18;
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            ball.x = s.x + nx * minD; ball.y = s.y + ny * minD;
          }
        }

        // Locked Switch Gates
        for (const sw of this.switches) {
          if (!sw.open) {
            this._collideSegment(ball, sw.gx1, sw.gy1, sw.gx2, sw.gy2, 8, 0.2);
            if (!ball.isWhite && Math.hypot(ball.x - sw.bx, ball.y - sw.by) < ball.r + sw.br) {
              sw.open = true;
              window.SFX.playSwitch();
              this._spawnBurst(sw.bx, sw.by, '#ffd83d', 14);
              this.floatTexts.push({ x: sw.bx, y: sw.by - 12, text: 'GATE OPEN!', color: '#4ade80', life: 1.0 });
            }
          }
        }

        // Round Pegs
        for (const p of this.pegs) {
          const dx = ball.x - p.x, dy = ball.y - p.y, minD = ball.r + p.r;
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            ball.x = p.x + nx * minD; ball.y = p.y + ny * minD;
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) { ball.vx -= 1.55 * vn * nx; ball.vy -= 1.55 * vn * ny; p.hitTimer = 0.16; window.SFX.playPeg(); }
          }
        }

        // Purple Bumpers
        for (const bp of this.bumpers) {
          const dx = ball.x - bp.x, dy = ball.y - bp.y, minD = ball.r + bp.r;
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            ball.x = bp.x + nx * minD; ball.y = bp.y + ny * minD;
            ball.vx = nx * 260; ball.vy = ny * 260 - 70;
            bp.hitTimer = 0.2; window.SFX.playBumper();
            this._spawnBurst(bp.x + nx * bp.r, bp.y + ny * bp.r, '#e879f9', 6);
          }
        }

        // Red Spikes
        if (!ball.isWhite) {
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
              for (let nb = 0; nb < g.bonus; nb++) this.balls.push(this._makeBall(g.x + (Math.random() - 0.5) * 44, g.y + 12 + Math.random() * 14, false, nb));
            }
          }
        }

        // Bombs
        for (const b of this.bombs) {
          if (b.state !== 'idle' || ball.isWhite) continue;
          const dx = ball.x - b.x, dy = ball.y - b.y;
          if (dx * dx + dy * dy <= (ball.r + b.r) * (ball.r + b.r)) { b.state = 'fusing'; b.timer = 0.22; window.SFX.playBombFuse(); }
        }

        // Keys
        for (const k of this.keys) {
          if (k.collected || ball.isWhite) continue;
          if (Math.hypot(ball.x - k.x, ball.y - k.wy) < ball.r + 22) {
            k.collected = true; window.SFX.playKey(); this._spawnBurst(k.x, k.wy, '#ffd83d', 14);
            if (callbacks.onKeyCollected) callbacks.onKeyCollected();
          }
        }

        // ================= REAL GAME CAR-TOUCH COLLECTION =================
        // Ball touches car -> instantly goes INSIDE the car's cargo bed! (Zero spilled penalty!)
        const carLeft = this.truckX - 72;
        const carRight = this.truckX + 72;
        const carTop = this.roadY - 78;
        const carBottom = this.roadY + 4;

        if (!ball.isWhite && ball.x >= carLeft && ball.x <= carRight && ball.y >= carTop && ball.y <= carBottom) {
          ball.inTruck = true;
          this.collectedCount++;
          const slot = this.truckBedBalls.length;
          const cols = 7;
          const col = slot % cols;
          const row = Math.floor(slot / cols);
          ball.bedOffsetX = -56 + col * 11 + (row % 2) * 3.5 + (Math.random() - 0.5) * 2.5;
          ball.bedOffsetY = -28 - Math.min(row, 4) * 7.5 + (Math.random() - 0.5) * 2;
          this.truckBedBalls.push(ball);
          window.SFX.playBallInTruck(this.collectedCount);
          this._spawnBurst(ball.x, ball.y, ball.color, 4);
          if (callbacks.onBallCollected) callbacks.onBallCollected(this.collectedCount);
        } else if (ball.y + ball.r >= this.roadY) {
          // Balls that fell far off to the side just rest on the road (like video_2 00:56)
          ball.y = this.roadY - ball.r;
          ball.vy = -Math.abs(ball.vy) * 0.25;
          ball.vx *= 0.92;
        }
      }

      this._collideBalls();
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

  _collideSand(ball) {
    let nx = 0, ny = 0, hits = 0;
    const samples = 12;
    for (let i = 0; i < samples; i++) {
      const ang = (i / samples) * Math.PI * 2;
      if (this.isSandAt(ball.x + Math.cos(ang)*ball.r, ball.y + Math.sin(ang)*ball.r)) {
        nx -= Math.cos(ang); ny -= Math.sin(ang); hits++;
      }
    }
    if (hits > 0) {
      const len = Math.hypot(nx, ny);
      if (len > 0.001) {
        nx /= len; ny /= len;
        const push = Math.min(ball.r * 0.55, (hits / samples) * ball.r * 1.35);
        ball.x += nx * push; ball.y += ny * push;
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn < 0) { ball.vx -= 1.08 * vn * nx; ball.vy -= 1.08 * vn * ny; ball.vx *= 0.985; ball.vy *= 0.985; }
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

  _collideBalls() {
    const cellSize = 19, grid = new Map(), n = this.balls.length;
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
              this.comboCount++; this.comboTimer = 0.6;
              window.SFX.playPop(this.comboCount);
              this._spawnBurst(target.x, target.y, target.color, 5);
            }
            if (d2 < minD * minD && d2 > 0.0001) {
              const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = (minD - d) * 0.5;
              a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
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
    this.carveCircle(bomb.x, bomb.y, bomb.blastR, true);
    for (const r of this.ramps) {
      if (!r.destructible || !r.alive) continue;
      if (Math.hypot((r.x1 + r.x2)*0.5 - bomb.x, (r.y1 + r.y2)*0.5 - bomb.y) < bomb.blastR + 55) r.alive = false;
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
