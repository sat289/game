/* Light Wars AR — High-Quality Tactical Squad AI, Real-World Object Hiding & Crisp AR Rendering (ai_cover.js) */
/* Zero screen blur, fixed realistic flight speeds (no powers/teleporting), coordinated squad rules */
window.LWAR_AI_COVER = (function () {
  'use strict';

  const SCAN_W = 48;
  const SCAN_H = 27;
  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = SCAN_W;
  scanCanvas.height = SCAN_H;
  const scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });

  let prevGray = null;
  let detectedObjects = [];
  let lastScanTime = 0;

  const HOLO_COVERS = [
    { yaw: -1.4, dist: 5.8, w: 2.1, h: 1.4, label: 'WALL' },
    { yaw: -0.45, dist: 5.4, w: 1.7, h: 1.1, label: 'COVER' },
    { yaw: 0.72, dist: 5.6, w: 1.9, h: 1.3, label: 'BARRIER' },
    { yaw: 1.75, dist: 6.0, w: 2.2, h: 1.4, label: 'WALL' },
    { yaw: 2.75, dist: 5.5, w: 1.8, h: 1.15, label: 'COVER' },
    { yaw: -2.45, dist: 5.7, w: 2.0, h: 1.25, label: 'BARRIER' }
  ];

  /* 1. OPTICAL FLOW CAMERA MOTION (Visual Odometry Fallback) */
  function estimateOpticalFlow(gray) {
    if (!prevGray) {
      prevGray = new Uint8Array(gray);
      return { dYaw: 0, dPitch: 0 };
    }
    let bestDx = 0;
    let bestDy = 0;
    let bestSad = Infinity;
    const margin = 4;

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        let sad = 0;
        for (let y = margin; y < SCAN_H - margin; y += 2) {
          const rowA = y * SCAN_W;
          const rowB = (y + dy) * SCAN_W;
          for (let x = margin; x < SCAN_W - margin; x += 2) {
            sad += Math.abs(prevGray[rowA + x] - gray[rowB + x + dx]);
          }
        }
        if (sad < bestSad) {
          bestSad = sad;
          bestDx = dx;
          bestDy = dy;
        }
      }
    }

    prevGray.set(gray);
    if (bestSad / 180 > 40) return { dYaw: 0, dPitch: 0 };

    // Clamp pitch flow tighter so camera drift never pushes drones above the ceiling
    return {
      dYaw: -bestDx * 0.020,
      dPitch: -bestDy * 0.010
    };
  }

  /* 2. REAL-WORLD OBJECT / OBSTACLE DETECTOR (Bikes, Walls, Chairs, Pillars) */
  function scanLiveCamera(videoEl, now) {
    if (!videoEl || videoEl.readyState < 2) return { dYaw: 0, dPitch: 0 };

    scanCtx.drawImage(videoEl, 0, 0, SCAN_W, SCAN_H);
    const data = scanCtx.getImageData(0, 0, SCAN_W, SCAN_H).data;
    const gray = new Uint8Array(SCAN_W * SCAN_H);

    for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
      gray[i] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
    }

    const flow = estimateOpticalFlow(gray);
    if (now - lastScanTime > 160) {
      lastScanTime = now;
      detectWorldObjects(gray);
    }
    return flow;
  }

  function detectWorldObjects(gray) {
    const objs = [];
    const cols = 8;
    const colW = Math.floor(SCAN_W / cols);

    for (let c = 0; c < cols; c++) {
      const x0 = c * colW;
      let topEdgeY = SCAN_H;
      let strongEdges = 0;

      for (let y = 6; y < SCAN_H - 1; y++) {
        let rowEdge = 0;
        for (let x = x0 + 1; x < x0 + colW - 1; x++) {
          const idx = y * SCAN_W + x;
          const gx = Math.abs(gray[idx + 1] - gray[idx - 1]);
          const gy = Math.abs(gray[idx + SCAN_W] - gray[idx - SCAN_W]);
          if (gx + gy > 36) rowEdge++;
        }
        if (rowEdge >= 2) {
          strongEdges += rowEdge;
          if (topEdgeY === SCAN_H) topEdgeY = y;
        }
      }

      if (strongEdges >= 5 && topEdgeY < SCAN_H - 4) {
        const nx = x0 / SCAN_W;
        const nw = colW / SCAN_W;
        const ny = topEdgeY / SCAN_H;
        objs.push({
          x: nx,
          y: ny,
          w: nw,
          h: 1 - ny,
          centerX: nx + nw * 0.5,
          leftEdge: nx,
          rightEdge: nx + nw,
          label: (c === 0 || c === cols - 1) ? 'WALL' : 'OBJECT'
        });
      }
    }
    detectedObjects = objs;
  }

  /* 3. COORDINATED TACTICAL DRONE AI SYSTEM (Fixed Realistic Speed, Zero Powers)
     Rules & States:
     - PATROL: Smooth steady patrol + anti-cluster spacing from squadmates
     - FLANK_RELOAD: When player reloads, close-range Assault/Scout drones steadily press forward
     - AIM_LOCK: Far-away Recon drones hold steady and charge a 1.0s visible red laser telegraph
     - MOVE_TO_COVER: Flies at fixed speed to tuck beside a real-world object (bike/wall/chair)
     - HIDING: Cleanly clipped beside object edge; relocates if player keeps aiming right onto it
     - RELOCATE: Flies smoothly at fixed speed to a new 360° world position & depth
  */
  function stepToward(current, target, maxStep) {
    const diff = target - current;
    if (Math.abs(diff) <= maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  function stepAngleToward(current, target, maxStep) {
    const diff = normalizeAngle(target - current);
    if (Math.abs(diff) <= maxStep) return target;
    return normalizeAngle(current + Math.sign(diff) * maxStep);
  }

  function updateDroneAI(drone, dt, camYaw, camPitch, fovX, isPlayerAimingAt, playerReloading, allDrones, onFire) {
    drone.aiTimer = (drone.aiTimer || 0) - dt;
    drone.aimedAtTime = isPlayerAimingAt
      ? (drone.aimedAtTime || 0) + dt
      : Math.max(0, (drone.aimedAtTime || 0) - dt * 1.4);

    const yawSpeed = drone.speed;
    const pitchSpeed = drone.speed * 0.55;
    const distSpeed = drone.distSpeed || 1.3;

    // Anti-cluster squad spacing: gently nudge away if another drone is right on top of same yaw
    let sepPush = 0;
    for (let i = 0; i < allDrones.length; i++) {
      const other = allDrones[i];
      if (other === drone) continue;
      const dYaw = normalizeAngle(drone.worldYaw - other.worldYaw);
      if (Math.abs(dYaw) < 0.24 && Math.abs(drone.dist - other.dist) < 2.2) {
        sepPush += dYaw >= 0 ? 0.16 : -0.16;
      }
    }

    // Rule A: Flank-on-Reload — if player is reloading, Assault/Scout drones steadily advance closer!
    if (playerReloading && drone.aiState === 'PATROL' && (drone.role === 'assault' || drone.role === 'scout') && drone.dist > 4.2) {
      drone.aiState = 'FLANK_RELOAD';
      drone.aiTimer = 1.6;
      drone.flankTargetDist = Math.max(3.6, drone.dist - 1.8);
    }

    // Rule B: Cover-Seek — when aimed at (>0.65s) or hit, hide beside a real-world object or relocate
    if ((drone.aiState === 'PATROL' || drone.aiState === 'FLANK_RELOAD' || drone.aiState === 'AIM_LOCK') && (drone.justHit || drone.aimedAtTime > 0.68) && !drone.isBoss) {
      drone.justHit = false;
      drone.laserCharge = 0;

      if (detectedObjects.length > 0 && Math.random() < 0.72) {
        const obj = detectedObjects[Math.floor(Math.random() * detectedObjects.length)];
        const hideSide = obj.centerX < 0.5 ? 'left' : 'right';
        const edgeNorm = hideSide === 'left' ? obj.rightEdge : obj.leftEdge;
        const targetRelYaw = (edgeNorm - 0.5) * fovX;

        drone.aiState = 'MOVE_TO_COVER';
        drone.coverTargetYaw = normalizeAngle(camYaw + targetRelYaw);
        drone.coverTargetPitch = Math.max(-0.12, Math.min(0.20, (obj.y + 0.12 - 0.5) * 0.55));
        drone.coverTargetDist = Math.max(4.0, Math.min(13.5, drone.dist + 1.0));
        drone.hideSide = hideSide;
        drone.coverLabel = obj.label;
        drone.aiTimer = 2.6;
      } else {
        startRelocate(drone);
      }
    }

    if (drone.aiState === 'PATROL') {
      drone.laserCharge = 0;
      drone.patrolPhase += dt * yawSpeed * 1.35;
      const desiredYaw = normalizeAngle(drone.anchorYaw + Math.sin(drone.patrolPhase) * drone.patrolSpan + sepPush * dt);
      drone.worldYaw = stepAngleToward(drone.worldYaw, desiredYaw, yawSpeed * dt);
      drone.worldPitch = Math.max(-0.24, Math.min(0.20, drone.worldPitch + Math.cos(drone.patrolPhase * 1.1) * 0.035 * dt));
      drone.coverHideAmount = Math.max(0, (drone.coverHideAmount || 0) - dt * 2.4);

      drone.fireCooldown -= dt;
      if (drone.fireCooldown <= 0) {
        if (drone.role === 'recon') {
          // Far-away Recon drone charges a visible red laser lock before firing!
          drone.aiState = 'AIM_LOCK';
          drone.laserCharge = 0.01;
          drone.aiTimer = 1.05;
        } else {
          drone.fireCooldown = drone.fireInterval + Math.random() * 0.85;
          if (onFire) onFire(drone);
        }
      }
    } else if (drone.aiState === 'FLANK_RELOAD') {
      drone.coverHideAmount = Math.max(0, (drone.coverHideAmount || 0) - dt * 2.4);
      drone.dist = stepToward(drone.dist, drone.flankTargetDist, distSpeed * dt);
      drone.worldYaw = stepAngleToward(drone.worldYaw, camYaw, yawSpeed * 0.65 * dt);
      if (drone.aiTimer <= 0 || Math.abs(drone.dist - drone.flankTargetDist) < 0.2) {
        drone.aiState = 'PATROL';
        drone.anchorYaw = drone.worldYaw;
      }
    } else if (drone.aiState === 'AIM_LOCK') {
      // Recon sniper telegraph: steady aim for 1.0s then fire high-visibility bolt
      drone.coverHideAmount = Math.max(0, (drone.coverHideAmount || 0) - dt * 2.4);
      drone.laserCharge = Math.min(1, (drone.laserCharge || 0) + dt / 1.0);
      if (drone.aiTimer <= 0) {
        drone.laserCharge = 0;
        drone.fireCooldown = drone.fireInterval + 0.9;
        if (onFire) onFire(drone);
        drone.aiState = 'PATROL';
      }
    } else if (drone.aiState === 'MOVE_TO_COVER') {
      drone.worldYaw = stepAngleToward(drone.worldYaw, drone.coverTargetYaw, yawSpeed * dt);
      drone.worldPitch = stepToward(drone.worldPitch, drone.coverTargetPitch, pitchSpeed * dt);
      drone.dist = stepToward(drone.dist, drone.coverTargetDist, distSpeed * dt);

      const yawRem = Math.abs(normalizeAngle(drone.coverTargetYaw - drone.worldYaw));
      if (yawRem < 0.08 || drone.aiTimer <= 0) {
        drone.aiState = 'HIDING';
        drone.aiTimer = 2.4 + Math.random() * 1.2;
        drone.anchorYaw = drone.worldYaw;
        drone.aimedAtTime = 0;
      }
    } else if (drone.aiState === 'HIDING') {
      drone.coverHideAmount = Math.min(0.74, (drone.coverHideAmount || 0) + dt * 2.0);
      if (drone.aimedAtTime > 1.1 || drone.justHit) {
        drone.justHit = false;
        startRelocate(drone);
      } else if (drone.aiTimer <= 0) {
        drone.aiState = 'PEEK';
        drone.aiTimer = 1.7;
      }
    } else if (drone.aiState === 'PEEK') {
      drone.coverHideAmount = Math.max(0, (drone.coverHideAmount || 0) - dt * 2.4);
      drone.fireCooldown -= dt * 1.25;
      if (drone.fireCooldown <= 0) {
        drone.fireCooldown = drone.fireInterval;
        if (onFire) onFire(drone);
      }
      if (drone.aiTimer <= 0 || drone.justHit) {
        drone.justHit = false;
        startRelocate(drone);
      }
    } else if (drone.aiState === 'RELOCATE') {
      drone.coverHideAmount = Math.max(0, (drone.coverHideAmount || 0) - dt * 2.6);
      drone.worldYaw = stepAngleToward(drone.worldYaw, drone.relocateYaw, yawSpeed * dt);
      drone.worldPitch = stepToward(drone.worldPitch, drone.relocatePitch, pitchSpeed * dt);
      drone.dist = stepToward(drone.dist, drone.relocateDist, distSpeed * dt);

      const yawRem = Math.abs(normalizeAngle(drone.relocateYaw - drone.worldYaw));
      if (yawRem < 0.08 || drone.aiTimer <= 0) {
        drone.aiState = 'PATROL';
        drone.anchorYaw = drone.worldYaw;
        drone.patrolPhase = 0;
        drone.aimedAtTime = 0;
      }
    }
  }

  function startRelocate(drone) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    drone.aiState = 'RELOCATE';
    drone.relocateYaw = normalizeAngle(drone.worldYaw + dir * (0.65 + Math.random() * 0.85));
    drone.relocatePitch = (Math.random() - 0.5) * 0.24;
    if (drone.role === 'recon') {
      drone.relocateDist = 11.5 + Math.random() * 3.5;
    } else {
      drone.relocateDist = drone.dist < 7.5 ? (10.5 + Math.random() * 3.5) : (3.8 + Math.random() * 1.6);
    }
    drone.aiTimer = 3.5;
  }

  /* 4. HIGH-CLARITY CRISP DRONE RENDERER + AR TARGET BRACKETS + ZERO BLUR */
  function drawDroneWithCoverClip(ctx, img, d, sx, sy, size, isLocked) {
    const hide = d.coverHideAmount || 0;

    // Subtle crisp glow halo behind drone so dark drones pop cleanly off bright/busy camera backgrounds!
    ctx.save();
    const haloRad = size * 0.52;
    const halo = ctx.createRadialGradient(sx, sy, size * 0.12, sx, sy, haloRad);
    const haloColor = d.isBoss ? 'rgba(244, 63, 94, 0.32)' : (d.role === 'recon' ? 'rgba(168, 85, 247, 0.26)' : 'rgba(56, 189, 248, 0.24)');
    halo.addColorStop(0, haloColor);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, haloRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp side-clipped drone sprite (ZERO full-screen blur!)
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (hide > 0.05) {
      const clipRatio = Math.min(0.70, hide);
      const visibleW = size * (1 - clipRatio);
      const leftX = d.hideSide === 'left'
        ? (sx - size * 0.5) + size * clipRatio
        : (sx - size * 0.5);
      ctx.beginPath();
      ctx.rect(leftX, sy - size * 0.55, visibleW, size * 1.1);
      ctx.clip();
    }

    // Slight contrast/brightness boost so drone silhouettes stay sharp on real outdoor/indoor camera feeds
    ctx.filter = d.hitFlash > 0 ? 'brightness(2.2)' : 'contrast(1.12) brightness(1.08)';
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, sx - size * 0.5, sy - size * 0.5, size, size);
    } else {
      ctx.fillStyle = d.radarColor;
      ctx.beginPath(); ctx.arc(sx, sy, size * 0.35, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Crisp AR Tactical Corner Brackets so drones are unmistakable on live video
    const half = size * 0.44;
    const arm = Math.max(8, size * 0.14);
    const bracketColor = isLocked ? '#ef4444' : (hide > 0.35 ? '#fbbf24' : (d.dist < 6 ? '#38bdf8' : 'rgba(255,255,255,0.78)'));
    ctx.save();
    ctx.strokeStyle = bracketColor;
    ctx.lineWidth = isLocked ? 2.2 : 1.5;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(sx - half, sy - half + arm); ctx.lineTo(sx - half, sy - half); ctx.lineTo(sx - half + arm, sy - half);
    // Top-right
    ctx.moveTo(sx + half - arm, sy - half); ctx.lineTo(sx + half, sy - half); ctx.lineTo(sx + half, sy - half + arm);
    // Bottom-left
    ctx.moveTo(sx - half, sy + half - arm); ctx.lineTo(sx - half, sy + half); ctx.lineTo(sx - half + arm, sy + half);
    // Bottom-right
    ctx.moveTo(sx + half - arm, sy + half); ctx.lineTo(sx + half, sy + half); ctx.lineTo(sx + half, sy + half - arm);
    ctx.stroke();

    // Recon Sniper laser telegraph when charging a shot
    if (d.aiState === 'AIM_LOCK' && (d.laserCharge || 0) > 0) {
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.35 + d.laserCharge * 0.65})`;
      ctx.lineWidth = 1.5 + d.laserCharge * 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ctx.canvas.width * 0.5, ctx.canvas.height * 0.52);
      ctx.stroke();
    }

    // Crisp compact AI status & distance tag (e.g. "NEAR • 4m" or "HIDING • 7m")
    const stateTag = hide > 0.35 ? 'HIDING' : (d.aiState === 'FLANK_RELOAD' ? 'FLANKING' : (d.aiState === 'AIM_LOCK' ? 'LOCKING' : (d.dist < 6 ? 'NEAR' : (d.dist > 10.5 ? 'FAR' : d.role.toUpperCase()))));
    const label = `${stateTag} • ${Math.round(d.dist)}m`;
    ctx.font = '700 10px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillText(label, sx + 1, sy + half + 14);
    ctx.fillStyle = hide > 0.35 ? '#fbbf24' : (d.aiState === 'AIM_LOCK' ? '#f43f5e' : (d.dist < 6 ? '#38bdf8' : '#f8fafc'));
    ctx.fillText(label, sx, sy + half + 13);
    ctx.restore();
  }

  function drawHolodeckCovers(ctx, W, H, camYaw, camPitch, fovX, fovY) {
    for (let i = 0; i < HOLO_COVERS.length; i++) {
      const c = HOLO_COVERS[i];
      const relYaw = normalizeAngle(c.yaw - camYaw);
      if (Math.abs(relYaw) > fovX * 0.72) continue;
      const sx = W * 0.5 + (relYaw / (fovX * 0.5)) * (W * 0.5);
      const sy = H * 0.5 + (0.24 - camPitch) / (fovY * 0.5) * (H * 0.5);
      const cw = (c.w * 72) * (6.2 / c.dist);
      const ch = (c.h * 72) * (6.2 / c.dist);

      ctx.save();
      ctx.fillStyle = 'rgba(15, 29, 58, 0.85)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
      ctx.lineWidth = 2;
      ctx.fillRect(sx - cw * 0.5, sy - ch * 0.5, cw, ch);
      ctx.strokeRect(sx - cw * 0.5, sy - ch * 0.5, cw, ch);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.font = '700 9px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.label, sx, sy - ch * 0.5 + 13);
      ctx.restore();
    }
  }

  function isDroneProtectedByCover(drone) {
    return drone.aiState === 'HIDING' && (drone.coverHideAmount || 0) > 0.58;
  }

  function reset() {
    prevGray = null;
    detectedObjects = [];
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  return {
    scanLiveCamera,
    updateDroneAI,
    drawDroneWithCoverClip,
    drawHolodeckCovers,
    isDroneProtectedByCover,
    reset
  };
})();
