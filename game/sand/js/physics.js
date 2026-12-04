// High-Precision 2D Sand-Carving & Real Truck-Bed Physics Engine (v2)
window.SandPhysics = class SandPhysics {
  constructor(levelData, vehicle) {
    this.W = 360;
    this.wallW = 24;
    this.sandTop = 148;
    this.sandH = levelData.height;
    this.sandBottom = this.sandTop + this.sandH;
    this.roadY = this.sandBottom + 178;
    this.worldH = this.roadY + 130;

    this.vehicle = vehicle || window.VEHICLES[0];
    this.gridScale = 2;
    this.gridW = Math.ceil(this.W / this.gridScale);
    this.gridH = Math.ceil(this.sandH / this.gridScale);
    this.sandGrid = new Uint8Array(this.gridW * this.gridH);
    this.sandGrid.fill(1);

    // Offscreen sand visual canvas
    this.sandCanvas = document.createElement('canvas');
    this.sandCanvas.width = this.W;
    this.sandCanvas.height = this.sandH;
    this.sandCtx = this.sandCanvas.getContext('2d');

    // Offscreen 3D bevel edge shadow canvas
    this.bevelCanvas = document.createElement('canvas');
    this.bevelCanvas.width = this.W;
    this.bevelCanvas.height = this.sandH;
    this.bevelCtx = this.bevelCanvas.getContext('2d');

    this._initSandTextures();

    this.palette = ['#ff55a3', '#29d3ff', '#ffe033', '#7be838', '#a864ff', '#ff8c2e'];
    this.balls = [];
    this.ramps = (levelData.ramps || []).map(r => ({ ...r, alive: true }));
    this.bombs = (levelData.bombs || []).map(b => ({ ...b, state: 'idle', timer: 0 }));
    this.pegs = (levelData.pegs || []).map(p => ({ ...p, hitTimer: 0 }));
    this.turbines = (levelData.turbines || []).map(t => ({ ...t, angle: 0 }));
    this.keys = (levelData.keys || []).map(k => ({ ...k, collected: false }));
    this.spikes = (levelData.spikes || []).map(s => ({ ...s }));
    this.movers = (levelData.movers || []).map(m => ({ ...m, x: m.cx, prevX: m.cx }));
    this.gates = (levelData.gates || []).map(g => ({ ...g, triggered: false, flash: 0 }));
    this.bumpers = (levelData.bumpers || []).map(b => ({ ...b, hitTimer: 0 }));
    this.switches = (levelData.switches || []).map(sw => ({ ...sw, open: false }));

    this.particles = [];
    this.shockwaves = [];
    this.floatTexts = [];

    this.target = levelData.target;
    this.collectedCount = 0;
    this.missedCount = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.shakeTimer = 0;
    this.elapsed = 0;

    // Truck real physical coordinates
    this.truckX = this.W / 2;
    this._setupLevelGeometry(levelData);
  }

  _initSandTextures() {
    const ctx = this.sandCtx;
    const grad = ctx.createLinearGradient(0, 0, 0, this.sandH);
    grad.addColorStop(0, '#ffe169');
    grad.addColorStop(0.5, '#f9d04e');
    grad.addColorStop(1, '#f1bf37');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.W, this.sandH);

    // Subtle sand strata
    for (let y = 0; y < this.sandH; y += 14) {
      ctx.fillStyle = (y % 28 === 0) ? 'rgba(255, 255, 255, 0.14)' : 'rgba(196, 138, 22, 0.08)';
      ctx.fillRect(0, y, this.W, 6);
    }
    // IMPORTANT: Reset fillStyle back to solid opaque black!
    ctx.fillStyle = '#000000';

    this.bevelCtx.fillStyle = '#b9831d';
    this.bevelCtx.fillRect(0, 0, this.W, this.sandH);
    this.bevelCtx.fillStyle = '#000000';
  }

  _setupLevelGeometry(levelData) {
    // 1. Carve top starting bowl cleanly to plain open space
    this.carveCircle(this.W / 2, this.sandTop + 18, 66, true);

    // 2. Carve bottom center exit chute
    this.carveCircle(this.W / 2, this.sandBottom - 2, 28, true);

    // 3. Pre-carved chambers (Plinko rooms, bomb cavities, mover tracks)
    for (const c of (levelData.preCarved || [])) {
      if (c.type === 'circle') {
        this.carveCircle(c.x, this.sandTop + c.y, c.r, true);
      } else if (c.type === 'rect') {
        this.carveRect(c.x, this.sandTop + c.y, c.w, c.h);
      }
    }

    // 4. Spawn starting colored balls
    const n = levelData.startBalls || 20;
    for (let i = 0; i < n; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const bx = this.W / 2 - 42 + col * 16.5 + (row % 2) * 5;
      const by = this.sandTop - 6 + row * 15;
      this.balls.push(this._makeBall(bx, by, false, i));
    }

    // 5. Carve completely clean plain-space pockets for white balls!
    for (const p of (levelData.pockets || [])) {
      const wy = this.sandTop + p.y;
      this.carveCircle(p.x, wy, p.r + 4, true);
      for (let i = 0; i < p.count; i++) {
        const ang = (i / p.count) * Math.PI * 2 + (i * 0.5);
        const rad = Math.sqrt((i + 0.5) / p.count) * (p.r - 11);
        const bx = p.x + Math.cos(ang) * rad;
        const by = wy + Math.sin(ang) * rad;
        this.balls.push(this._makeBall(bx, by, true, i));
      }
    }

    // 6. Carve clean pockets around keys, spikes, and bumpers
    for (const k of this.keys) {
      k.wy = this.sandTop + k.y;
      this.carveCircle(k.x, k.wy, 28, true);
    }
    for (const sp of this.spikes) {
      sp.y += this.sandTop;
      this.carveRect(sp.x - sp.w / 2 - 6, sp.y - 20, sp.w + 12, 40);
    }
    for (const bp of this.bumpers) {
      bp.y += this.sandTop;
      this.carveCircle(bp.x, bp.y, bp.r + 16, true);
    }

    // 7. Offset all other obstacles by sandTop
    this.ramps.forEach(r => { r.y1 += this.sandTop; r.y2 += this.sandTop; });
    this.bombs.forEach(b => { b.y += this.sandTop; });
    this.pegs.forEach(p => { p.y += this.sandTop; });
    this.turbines.forEach(t => { t.y += this.sandTop; });
    this.movers.forEach(m => { m.y += this.sandTop; });
    this.gates.forEach(g => { g.y += this.sandTop; });
    this.switches.forEach(sw => {
      sw.by += this.sandTop;
      sw.gy1 += this.sandTop;
      sw.gy2 += this.sandTop;
    });
  }

  _makeBall(x, y, isWhite, idx) {
    return {
      x, y,
      vx: (Math.random() - 0.5) * 10,
      vy: 0,
      r: 8.2,
      isWhite,
      color: isWhite ? '#f8fafc' : this.palette[idx % this.palette.length],
      inTruck: false,
      missed: false,
      dead: false,
      bedRelX: 0,
      bedRelY: 0,
      popScale: 1
    };
  }

  carveRect(x, worldY, w, h) {
    const sy = worldY - this.sandTop;
    const x0 = Math.max(this.wallW, x);
    const x1 = Math.min(this.W - this.wallW, x + w);
    const y0 = Math.max(0, sy);
    const y1 = Math.min(this.sandH, sy + h);

    for (const ctx of [this.sandCtx, this.bevelCtx]) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000000'; // 100% opaque erase!
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 18);
      else ctx.rect(x0, y0, x1 - x0, y1 - y0);
      ctx.fill();
      ctx.restore();
    }

    const gx0 = Math.floor(x0 / this.gridScale);
    const gx1 = Math.ceil(x1 / this.gridScale);
    const gy0 = Math.floor(y0 / this.gridScale);
    const gy1 = Math.ceil(y1 / this.gridScale);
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
      const py = gy * this.gridScale + 1;
      const dy = py - sy;
      for (let gx = gx0; gx <= gx1; gx++) {
        const px = gx * this.gridScale + 1;
        const dx = px - cx;
        if (dx * dx + dy * dy <= r2) {
          const idx = gy * this.gridW + gx;
          if (this.sandGrid[idx] === 1) {
            this.sandGrid[idx] = 0;
            carvedAny = true;
          }
        }
      }
    }

    if (carvedAny || silent) {
      for (const ctx of [this.sandCtx, this.bevelCtx]) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = '#000000'; // 100% opaque erase — sand vanishes COMPLETELY on touch!
        ctx.beginPath();
        ctx.arc(cx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (carvedAny && !silent) {
        window.SFX.playDig();
        for (let i = 0; i < 3; i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * radius,
            y: wy + (Math.random() - 0.5) * radius,
            vx: (Math.random() - 0.5) * 75,
            vy: -25 - Math.random() * 45,
            r: 2 + Math.random() * 2.5,
            color: '#f5c742',
            life: 0.34,
            maxLife: 0.34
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
    const gx = Math.floor(wx / this.gridScale);
    const gy = Math.floor(sy / this.gridScale);
    if (gx < 0 || gx >= this.gridW || gy < 0 || gy >= this.gridH) return false;
    return this.sandGrid[gy * this.gridW + gx] === 1;
  }

  getTruckBedBounds() {
    // Cargo bed sits on the back/left half of the truck sprite (centered at truckX)
    const bedW = this.vehicle.bedW || 74;
    const bedLeft = this.truckX - 66;
    const bedRight = bedLeft + bedW;
    const bedTop = this.roadY - 58;
    const bedFloor = this.roadY - 24;
    const cabRight = this.truckX + 68;
    return { bedLeft, bedRight, bedTop, bedFloor, cabRight };
  }

  step(dt, callbacks = {}) {
    this.elapsed += dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    // Update turbines, pegs, bumpers, gates, movers
    for (const t of this.turbines) t.angle += t.speed * dt;
    for (const p of this.pegs) if (p.hitTimer > 0) p.hitTimer = Math.max(0, p.hitTimer - dt);
    for (const bp of this.bumpers) if (bp.hitTimer > 0) bp.hitTimer = Math.max(0, bp.hitTimer - dt);
    for (const g of this.gates) if (g.flash > 0) g.flash = Math.max(0, g.flash - dt);
    for (const m of this.movers) {
      m.prevX = m.x;
      m.x = m.cx + Math.sin(this.elapsed * m.speed + m.phase) * m.range;
    }
    for (const b of this.bombs) {
      if (b.state === 'fusing') {
        b.timer -= dt;
        if (b.timer <= 0) this._explodeBomb(b);
      }
    }

    const bed = this.getTruckBedBounds();
    const substeps = 4;
    const sdt = dt / substeps;
    const gravity = 580;

    for (let s = 0; s < substeps; s++) {
      for (let bi = 0; bi < this.balls.length; bi++) {
        const ball = this.balls[bi];
        if (ball.dead) continue;
        if (ball.popScale > 1) ball.popScale = Math.max(1, ball.popScale - sdt * 4);

        // If truck is already driving away, keep collected balls riding inside bed
        if (callbacks.truckMoving && ball.inTruck) {
          ball.x = this.truckX + ball.bedRelX;
          ball.y = this.roadY + ball.bedRelY;
          continue;
        }

        ball.vy += gravity * sdt;
        const speed = Math.hypot(ball.vx, ball.vy);
        if (speed > 460) {
          ball.vx = (ball.vx / speed) * 460;
          ball.vy = (ball.vy / speed) * 460;
        }
        ball.x += ball.vx * sdt;
        ball.y += ball.vy * sdt;

        // Side walls (only above sandBottom so balls can roll off the road if they miss!)
        if (ball.y < this.sandBottom + 24) {
          if (ball.x - ball.r < this.wallW) {
            ball.x = this.wallW + ball.r;
            ball.vx = Math.abs(ball.vx) * 0.35;
          } else if (ball.x + ball.r > this.W - this.wallW) {
            ball.x = this.W - this.wallW - ball.r;
            ball.vx = -Math.abs(ball.vx) * 0.35;
          }
        }

        // Shorter bottom funnel flaps — leaves space on far left/right so bad aim spills!
        if (ball.y > this.sandBottom - 16 && ball.y < this.sandBottom + 36) {
          this._collideSegment(ball, this.wallW, this.sandBottom - 4, 88, this.sandBottom + 18, 9, 0.2);
          this._collideSegment(ball, this.W - this.wallW, this.sandBottom - 4, this.W - 88, this.sandBottom + 18, 9, 0.2);
        }

        // Sand collision
        if (ball.y + ball.r > this.sandTop && ball.y - ball.r < this.sandBottom) {
          this._collideSand(ball);
        }

        // Static ramps
        for (const r of this.ramps) {
          if (!r.alive) continue;
          this._collideSegment(ball, r.x1, r.y1, r.x2, r.y2, r.t * 0.5, 0.22);
        }

        // Moving platforms
        for (const m of this.movers) {
          if (this._collideSegment(ball, m.x - m.w / 2, m.y, m.x + m.w / 2, m.y, m.h * 0.5, 0.25)) {
            ball.x += (m.x - m.prevX) * 0.25;
          }
        }

        // Locked Switch Gates & Switch Buttons
        for (const sw of this.switches) {
          if (!sw.open) {
            // Closed gate acts as solid barrier
            this._collideSegment(ball, sw.gx1, sw.gy1, sw.gx2, sw.gy2, 8, 0.2);
            // Check button trigger
            if (!ball.isWhite) {
              const d = Math.hypot(ball.x - sw.bx, ball.y - sw.by);
              if (d < ball.r + sw.br) {
                sw.open = true;
                window.SFX.playSwitch();
                this._spawnBurst(sw.bx, sw.by, '#ffd83d', 14);
                this._spawnBurst((sw.gx1 + sw.gx2) / 2, sw.gy1, '#38bdf8', 14);
                this.floatTexts.push({ x: sw.bx, y: sw.by - 12, text: 'GATE OPEN!', color: '#4ade80', life: 1.0 });
              }
            }
          }
        }

        // Plinko pegs
        for (const p of this.pegs) {
          const dx = ball.x - p.x, dy = ball.y - p.y;
          const minD = ball.r + p.r;
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            ball.x = p.x + nx * minD; ball.y = p.y + ny * minD;
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) {
              ball.vx -= 1.55 * vn * nx; ball.vy -= 1.55 * vn * ny;
              p.hitTimer = 0.16;
              window.SFX.playPeg();
            }
          }
        }

        // Bouncy Purple Bumpers!
        for (const bp of this.bumpers) {
          const dx = ball.x - bp.x, dy = ball.y - bp.y;
          const minD = ball.r + bp.r;
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            ball.x = bp.x + nx * minD; ball.y = bp.y + ny * minD;
            ball.vx = nx * 260;
            ball.vy = ny * 260 - 70;
            bp.hitTimer = 0.2;
            window.SFX.playBumper();
            this._spawnBurst(bp.x + nx * bp.r, bp.y + ny * bp.r, '#e879f9', 6);
          }
        }

        // Rotating turbines
        for (const t of this.turbines) {
          for (let k = 0; k < 2; k++) {
            const ang = t.angle + k * Math.PI * 0.5;
            const c = Math.cos(ang) * t.r, sn = Math.sin(ang) * t.r;
            if (this._collideSegment(ball, t.x - c, t.y - sn, t.x + c, t.y + sn, 7, 0.35)) {
              ball.vx += -(ball.y - t.y) * t.speed * 0.45;
              ball.vy += (ball.x - t.x) * t.speed * 0.45;
            }
          }
        }

        // Red Danger Spikes (Destroy balls on touch!)
        if (!ball.isWhite && !ball.inTruck) {
          for (const sp of this.spikes) {
            if (Math.abs(ball.x - sp.x) < sp.w / 2 + ball.r * 0.6 && Math.abs(ball.y - sp.y) < sp.h / 2 + ball.r * 0.6) {
              ball.dead = true;
              window.SFX.playSpike();
              this._spawnBurst(ball.x, ball.y, '#ef4444', 10);
              this.floatTexts.push({ x: ball.x, y: ball.y - 8, text: 'POP!', color: '#f87171', life: 0.7 });
              break;
            }
          }
          if (ball.dead) continue;
        }

        // Multiplier Bonus Gates (+N balls)
        if (!ball.isWhite) {
          for (const g of this.gates) {
            if (g.triggered) continue;
            if (Math.abs(ball.x - g.x) < g.w / 2 && Math.abs(ball.y - g.y) < 16) {
              g.triggered = true;
              g.flash = 0.5;
              window.SFX.playGate();
              this._spawnBurst(g.x, g.y, '#38bdf8', 16);
              this.floatTexts.push({ x: g.x, y: g.y - 12, text: `+${g.bonus} BALLS!`, color: '#38bdf8', life: 1.1 });
              for (let nb = 0; nb < g.bonus; nb++) {
                this.balls.push(this._makeBall(g.x + (Math.random() - 0.5) * 44, g.y + 12 + Math.random() * 14, false, nb));
              }
            }
          }
        }

        // Bombs
        for (const b of this.bombs) {
          if (b.state !== 'idle' || ball.isWhite) continue;
          const dx = ball.x - b.x, dy = ball.y - b.y;
          if (dx * dx + dy * dy <= (ball.r + b.r) * (ball.r + b.r)) {
            b.state = 'fusing';
            b.timer = 0.22;
            window.SFX.playBombFuse();
          }
        }

        // Golden Keys
        for (const k of this.keys) {
          if (k.collected || ball.isWhite) continue;
          const dx = ball.x - k.x, dy = ball.y - k.wy;
          if (dx * dx + dy * dy < (ball.r + 22) * (ball.r + 22)) {
            k.collected = true;
            window.SFX.playKey();
            this._spawnBurst(k.x, k.wy, '#ffd83d', 14);
            if (callbacks.onKeyCollected) callbacks.onKeyCollected();
          }
        }

        // ================= REAL PHYSICAL TRUCK BED COLLISION =================
        if (ball.y > this.roadY - 95) {
          // 1. Truck Cab Roof & Windshield (Sloped — balls hitting the front cab bounce OFF to the right!)
          this._collideSegment(ball, bed.bedRight + 2, this.roadY - 62, bed.bedRight + 26, this.roadY - 62, 5, 0.35);
          this._collideSegment(ball, bed.bedRight + 26, this.roadY - 62, bed.cabRight, this.roadY - 32, 5, 0.45);

          // 2. Cargo Bed Walls (Left Tailgate, Floor, Right Cab Divider)
          this._collideSegment(ball, bed.bedLeft, bed.bedTop, bed.bedLeft, bed.bedFloor, 4, 0.15);
          this._collideSegment(ball, bed.bedRight, bed.bedTop, bed.bedRight, bed.bedFloor, 4, 0.15);
          if (this._collideSegment(ball, bed.bedLeft, bed.bedFloor, bed.bedRight, bed.bedFloor, 5, 0.12)) {
            ball.vx *= this.vehicle.grip || 0.88;
          }

          // 3. Check if ball is safely INSIDE the truck's cargo bed!
          const insideX = ball.x > bed.bedLeft + 2 && ball.x < bed.bedRight - 2;
          const insideY = ball.y > bed.bedTop - 6 && ball.y < bed.bedFloor + 4;

          if (!ball.isWhite && insideX && insideY) {
            if (!ball.inTruck) {
              ball.inTruck = true;
              this.collectedCount++;
              window.SFX.playBallInTruck(this.collectedCount);
              this._spawnBurst(ball.x, ball.y, ball.color, 4);
              if (callbacks.onBallCollected) callbacks.onBallCollected(this.collectedCount);
            }
            // Gently dampen velocity inside bed so balls settle nicely inside the car
            ball.vx *= 0.94;
            ball.bedRelX = ball.x - this.truckX;
            ball.bedRelY = ball.y - this.roadY;
          }

          // 4. Road surface outside the truck (balls that miss the bed hit the road & spill out!)
          if (!ball.inTruck && ball.y + ball.r >= this.roadY) {
            ball.y = this.roadY - ball.r;
            ball.vy = -Math.abs(ball.vy) * 0.35;
            // Roll away from truck center
            if (ball.x < bed.bedLeft) ball.vx -= 60 * sdt;
            else if (ball.x > bed.bedRight) ball.vx += 60 * sdt;

            if (!ball.missed && !ball.isWhite) {
              ball.missed = true;
              this.missedCount++;
              window.SFX.playMiss();
              this.floatTexts.push({ x: Math.max(36, Math.min(this.W - 36, ball.x)), y: this.roadY - 22, text: 'MISSED!', color: '#f87171', life: 0.9 });
              if (callbacks.onBallMissed) callbacks.onBallMissed(this.missedCount);
            }
          }

          // Clean up balls that rolled off-screen
          if (ball.x < -30 || ball.x > this.W + 30) {
            ball.dead = true;
          }
        }
      }

      // Ball-to-Ball Collisions & White Ball Conversion
      this._collideBalls();
    }

    // Update particles, shockwaves, floating texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
      else { p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt; sw.r += sw.speed * dt;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.life -= dt; ft.y -= 32 * dt;
      if (ft.life <= 0) this.floatTexts.splice(i, 1);
    }
  }

  _collideSand(ball) {
    let nx = 0, ny = 0, hits = 0;
    const samples = 12;
    for (let i = 0; i < samples; i++) {
      const ang = (i / samples) * Math.PI * 2;
      const sx = ball.x + Math.cos(ang) * ball.r;
      const sy = ball.y + Math.sin(ang) * ball.r;
      if (this.isSandAt(sx, sy)) {
        nx -= Math.cos(ang);
        ny -= Math.sin(ang);
        hits++;
      }
    }
    if (hits > 0) {
      const len = Math.hypot(nx, ny);
      if (len > 0.001) {
        nx /= len; ny /= len;
        const push = Math.min(ball.r * 0.55, (hits / samples) * ball.r * 1.35);
        ball.x += nx * push; ball.y += ny * push;
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn < 0) {
          ball.vx -= 1.08 * vn * nx; ball.vy -= 1.08 * vn * ny;
          ball.vx *= 0.985; ball.vy *= 0.985;
        }
      }
    }
  }

  _collideSegment(ball, x1, y1, x2, y2, halfT, bounce) {
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((ball.x - x1) * dx + (ball.y - y1) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx, cy = y1 + t * dy;
    const ox = ball.x - cx, oy = ball.y - cy;
    const minD = ball.r + halfT;
    const d2 = ox * ox + oy * oy;
    if (d2 < minD * minD && d2 > 0.0001) {
      const d = Math.sqrt(d2), nx = ox / d, ny = oy / d;
      ball.x = cx + nx * minD; ball.y = cy + ny * minD;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= (1 + bounce) * vn * nx;
        ball.vy -= (1 + bounce) * vn * ny;
      }
      return true;
    }
    return false;
  }

  _collideBalls() {
    const cellSize = 19;
    const grid = new Map();
    const n = this.balls.length;
    for (let i = 0; i < n; i++) {
      const b = this.balls[i];
      if (b.dead) continue;
      const cx = Math.floor(b.x / cellSize), cy = Math.floor(b.y / cellSize);
      const key = (cx << 16) ^ cy;
      let list = grid.get(key);
      if (!list) { list = []; grid.set(key, list); }
      list.push(i);
    }

    for (let i = 0; i < n; i++) {
      const a = this.balls[i];
      if (a.dead) continue;
      const cx = Math.floor(a.x / cellSize), cy = Math.floor(a.y / cellSize);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const list = grid.get(((cx + ox) << 16) ^ (cy + oy));
          if (!list) continue;
          for (let m = 0; m < list.length; m++) {
            const j = list[m];
            if (j <= i) continue;
            const b = this.balls[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            const minD = a.r + b.r;
            const d2 = dx * dx + dy * dy;

            if ((a.isWhite !== b.isWhite) && d2 < (minD * 1.18) * (minD * 1.18)) {
              const target = a.isWhite ? a : b;
              target.isWhite = false;
              target.color = this.palette[Math.floor(Math.random() * this.palette.length)];
              target.popScale = 1.42;
              this.comboCount++;
              this.comboTimer = 0.6;
              window.SFX.playPop(this.comboCount);
              this._spawnBurst(target.x, target.y, target.color, 5);
            }

            if (d2 < minD * minD && d2 > 0.0001) {
              const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
              const overlap = (minD - d) * 0.5;
              a.x -= nx * overlap; a.y -= ny * overlap;
              b.x += nx * overlap; b.y += ny * overlap;
              const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
              const vn = rvx * nx + rvy * ny;
              if (vn < 0) {
                const imp = -0.52 * vn;
                a.vx -= imp * nx; a.vy -= imp * ny;
                b.vx += imp * nx; b.vy += imp * ny;
              }
            }
          }
        }
      }
    }
  }

  _explodeBomb(bomb) {
    bomb.state = 'exploded';
    this.shakeTimer = 0.35;
    window.SFX.playBombExplosion();
    this.carveCircle(bomb.x, bomb.y, bomb.blastR, true);

    for (const r of this.ramps) {
      if (!r.destructible || !r.alive) continue;
      const mx = (r.x1 + r.x2) * 0.5, my = (r.y1 + r.y2) * 0.5;
      if (Math.hypot(mx - bomb.x, my - bomb.y) < bomb.blastR + 55) {
        r.alive = false;
        this._spawnBurst(mx, my, '#2d8a68', 14);
      }
    }

    for (const ball of this.balls) {
      if (ball.dead || ball.inTruck) continue;
      const dx = ball.x - bomb.x, dy = ball.y - bomb.y;
      const d = Math.hypot(dx, dy);
      if (d < bomb.blastR + 40 && d > 1) {
        const force = (1 - d / (bomb.blastR + 40)) * 280;
        ball.vx += (dx / d) * force;
        ball.vy += (dy / d) * force - 60;
      }
    }

    this.shockwaves.push({ x: bomb.x, y: bomb.y, r: 12, speed: 340, life: 0.32, maxLife: 0.32 });
    this._spawnBurst(bomb.x, bomb.y, '#ff9f1c', 22);
    this._spawnBurst(bomb.x, bomb.y, '#38bdf8', 16);
  }

  _spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      this.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 40,
        r: 2.5 + Math.random() * 3.5, color, life: 0.45 + Math.random() * 0.25, maxLife: 0.7
      });
    }
  }

  getLeadBallY() {
    let maxY = this.sandTop, sumY = 0, count = 0;
    for (const b of this.balls) {
      if (!b.dead && !b.isWhite && !b.inTruck && !b.missed) {
        if (b.y > maxY) maxY = b.y;
        sumY += b.y;
        count++;
      }
    }
    if (count === 0) return this.sandBottom;
    return (sumY / count) * 0.45 + maxY * 0.55;
  }

  getActiveColoredBalls() {
    let c = 0;
    for (const b of this.balls) {
      if (!b.dead && !b.isWhite && !b.inTruck && !b.missed) c++;
    }
    return c;
  }
};
