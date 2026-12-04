// Deterministic 2D Carrom Rigid-Body Physics Engine (1024x1024 coordinate space)
// Matches exact dimensions of assets/board_*.png

export const BOARD_SIZE = 1024;
export const CENTER = 512;
export const PLAY_MIN = 76;
export const PLAY_MAX = 948;

export const COIN_RADIUS = 23;
export const STRIKER_RADIUS = 31;
export const POCKET_RADIUS = 38;
export const POCKET_CAPTURE_R = 35;

export const BASELINE_Y_P1 = 828; // Bottom baseline
export const BASELINE_Y_P2 = 196; // Top baseline
export const BASELINE_X_MIN = 228;
export const BASELINE_X_MAX = 796;

export const POCKETS = [
  { x: 114, y: 114 },
  { x: 910, y: 114 },
  { x: 910, y: 910 },
  { x: 114, y: 910 }
];

export const MAX_SHOT_SPEED = 1720;
const COIN_MASS = 1.0;
const STRIKER_MASS = 2.4;
const RESTITUTION_PIECE = 0.85;
const RESTITUTION_WALL = 0.78;
const FRICTION_EXP = 1.48;   // Smooth carrom-powder exponential drag
const LINEAR_DRAG = 52;      // Gentle constant surface friction for natural stop
const STOP_SPEED = 11;

export function createInitialPieces() {
  const pieces = [];
  let idCounter = 1;

  // Queen at exact center
  pieces.push({
    id: "queen",
    type: "queen",
    x: CENTER,
    y: CENTER,
    vx: 0,
    vy: 0,
    r: COIN_RADIUS,
    mass: COIN_MASS,
    pocketed: false
  });

  // Ring 1: 6 coins alternating White and Black
  const ring1Dist = COIN_RADIUS * 2 + 1.4;
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI / 2 + i * (Math.PI / 3);
    const isWhite = i % 2 === 0;
    pieces.push({
      id: `c${idCounter++}`,
      type: isWhite ? "white" : "black",
      x: CENTER + Math.cos(ang) * ring1Dist,
      y: CENTER + Math.sin(ang) * ring1Dist,
      vx: 0,
      vy: 0,
      r: COIN_RADIUS,
      mass: COIN_MASS,
      pocketed: false
    });
  }

  // Ring 2: 12 coins forming the classic Carrom Y-pattern (6 white, 6 black)
  // 6 vertex coins at 2*ring1Dist (White on Y-axes 0,2,4; Black on 1,3,5)
  // 6 edge-midpoint coins at sqrt(3)*ring1Dist (alternating)
  for (let i = 0; i < 12; i++) {
    const ang = -Math.PI / 2 + i * (Math.PI / 6);
    const isVertex = i % 2 === 0;
    const dist = isVertex ? ring1Dist * 2 : ring1Dist * Math.sqrt(3);
    // Classic layout: vertices at i = 0, 4, 8 are White (forming the Y) + 3 inner whites = 6,
    // plus midpoints at i = 1, 5, 9? Let's ensure exact 9 white + 9 black!
    // Ring 1 has 3 white (i=0,2,4) & 3 black (i=1,3,5).
    // Ring 2 needs 6 white & 6 black -> alternate around ring 2 starting with white at i=0!
    const isWhite = i % 2 === 0;
    pieces.push({
      id: `c${idCounter++}`,
      type: isWhite ? "white" : "black",
      x: CENTER + Math.cos(ang) * dist,
      y: CENTER + Math.sin(ang) * dist,
      vx: 0,
      vy: 0,
      r: COIN_RADIUS,
      mass: COIN_MASS,
      pocketed: false
    });
  }

  return pieces;
}

export function createStriker(player = 1, x = CENTER) {
  return {
    id: "striker",
    type: "striker",
    x: Math.max(BASELINE_X_MIN, Math.min(BASELINE_X_MAX, x)),
    y: player === 1 ? BASELINE_Y_P1 : BASELINE_Y_P2,
    vx: 0,
    vy: 0,
    r: STRIKER_RADIUS,
    mass: STRIKER_MASS,
    pocketed: false
  };
}

export function isStrikerPositionValid(x, y, pieces) {
  for (const p of pieces) {
    if (p.pocketed) continue;
    const dx = x - p.x;
    const dy = y - p.y;
    const minD = STRIKER_RADIUS + p.r + 1.5;
    if (dx * dx + dy * dy < minD * minD) return false;
  }
  return true;
}

export function findValidStrikerX(player, preferredX, pieces) {
  const y = player === 1 ? BASELINE_Y_P1 : BASELINE_Y_P2;
  const clamped = Math.max(BASELINE_X_MIN, Math.min(BASELINE_X_MAX, preferredX));
  if (isStrikerPositionValid(clamped, y, pieces)) return clamped;

  for (let offset = 10; offset <= 320; offset += 10) {
    const right = clamped + offset;
    if (right <= BASELINE_X_MAX && isStrikerPositionValid(right, y, pieces)) return right;
    const left = clamped - offset;
    if (left >= BASELINE_X_MIN && isStrikerPositionValid(left, y, pieces)) return left;
  }
  return clamped;
}

export function findFreeCenterSpot(pieces, radius = COIN_RADIUS) {
  const isFree = (cx, cy) => {
    if (cx - radius < PLAY_MIN + 20 || cx + radius > PLAY_MAX - 20) return false;
    if (cy - radius < PLAY_MIN + 20 || cy + radius > PLAY_MAX - 20) return false;
    for (const p of pieces) {
      if (p.pocketed) continue;
      const dx = cx - p.x;
      const dy = cy - p.y;
      const minD = radius + p.r + 2;
      if (dx * dx + dy * dy < minD * minD) return false;
    }
    return true;
  };

  if (isFree(CENTER, CENTER)) return { x: CENTER, y: CENTER };
  for (let dist = 12; dist <= 260; dist += 12) {
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const cx = CENTER + Math.cos(ang) * dist;
      const cy = CENTER + Math.sin(ang) * dist;
      if (isFree(cx, cy)) return { x: cx, y: cy };
    }
  }
  return { x: CENTER, y: CENTER };
}

export function stepPhysics(pieces, striker, dt, callbacks = {}) {
  const SUBSTEPS = 4;
  const sdt = dt / SUBSTEPS;
  const bodies = [...pieces.filter(p => !p.pocketed)];
  if (striker && !striker.pocketed) bodies.push(striker);

  for (let step = 0; step < SUBSTEPS; step++) {
    // 1. Move & apply friction
    for (const b of bodies) {
      if (b.pocketed) continue;
      b.x += b.vx * sdt;
      b.y += b.vy * sdt;

      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 0) {
        const expFactor = Math.exp(-FRICTION_EXP * sdt);
        let newSpd = spd * expFactor - LINEAR_DRAG * sdt;
        if (newSpd <= STOP_SPEED && spd < 32) {
          b.vx = 0;
          b.vy = 0;
        } else if (newSpd <= 0) {
          b.vx = 0;
          b.vy = 0;
        } else {
          const ratio = newSpd / spd;
          b.vx *= ratio;
          b.vy *= ratio;
        }
      }

      // 2. Pocket capture check (before wall clamp so corner shots drop smoothly!)
      let dropped = false;
      for (const pk of POCKETS) {
        const dx = b.x - pk.x;
        const dy = b.y - pk.y;
        const d = Math.hypot(dx, dy);
        if (d < POCKET_CAPTURE_R) {
          b.pocketed = true;
          b.vx = 0;
          b.vy = 0;
          dropped = true;
          if (callbacks.onPocket) callbacks.onPocket(b, pk);
          break;
        } else if (d < POCKET_CAPTURE_R + 14) {
          // Subtle pocket lip gravity pull
          b.vx -= (dx / d) * 180 * sdt;
          b.vy -= (dy / d) * 180 * sdt;
        }
      }
      if (dropped) continue;

      // 3. Wall collisions
      let wallHitSpeed = 0;
      if (b.x - b.r < PLAY_MIN) {
        b.x = PLAY_MIN + b.r;
        wallHitSpeed = Math.abs(b.vx);
        b.vx = Math.abs(b.vx) * RESTITUTION_WALL;
      } else if (b.x + b.r > PLAY_MAX) {
        b.x = PLAY_MAX - b.r;
        wallHitSpeed = Math.abs(b.vx);
        b.vx = -Math.abs(b.vx) * RESTITUTION_WALL;
      }
      if (b.y - b.r < PLAY_MIN) {
        b.y = PLAY_MIN + b.r;
        wallHitSpeed = Math.max(wallHitSpeed, Math.abs(b.vy));
        b.vy = Math.abs(b.vy) * RESTITUTION_WALL;
      } else if (b.y + b.r > PLAY_MAX) {
        b.y = PLAY_MAX - b.r;
        wallHitSpeed = Math.max(wallHitSpeed, Math.abs(b.vy));
        b.vy = -Math.abs(b.vy) * RESTITUTION_WALL;
      }

      if (wallHitSpeed > 45 && callbacks.onWallHit) {
        callbacks.onWallHit(b, wallHitSpeed);
      }
    }

    // 4. Pairwise circle-circle elastic collisions
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (a.pocketed) continue;
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if (b.pocketed) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        const minDist = a.r + b.r;

        if (distSq < minDist * minDist && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;

          // Positional separation weighted by inverse mass
          const invA = 1 / a.mass;
          const invB = 1 / b.mass;
          const overlap = minDist - dist;
          const sep = overlap / (invA + invB);
          a.x -= nx * sep * invA;
          a.y -= ny * sep * invA;
          b.x += nx * sep * invB;
          b.y += ny * sep * invB;

          // Relative velocity along normal
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            const jImp = -(1 + RESTITUTION_PIECE) * velAlongNormal / (invA + invB);
            a.vx -= jImp * invA * nx;
            a.vy -= jImp * invA * ny;
            b.vx += jImp * invB * nx;
            b.vy += jImp * invB * ny;

            const impactSpeed = Math.abs(velAlongNormal);
            if (impactSpeed > 35 && callbacks.onPieceHit) {
              callbacks.onPieceHit(a, b, impactSpeed, (a.x + b.x) / 2, (a.y + b.y) / 2);
            }
          }
        }
      }
    }
  }

  // Return true if any piece is still moving
  for (const b of bodies) {
    if (!b.pocketed && (Math.abs(b.vx) > 0.5 || Math.abs(b.vy) > 0.5)) {
      return true;
    }
  }
  return false;
}

// Raycast trajectory predictor for pro aiming guide
export function predictTrajectory(striker, dirX, dirY, pieces) {
  const len = Math.hypot(dirX, dirY);
  if (len < 0.001) return null;
  const ux = dirX / len;
  const uy = dirY / len;

  let bestT = 1400;
  let hitPiece = null;
  let hitWall = null;

  // Check walls
  const minBound = PLAY_MIN + striker.r;
  const maxBound = PLAY_MAX - striker.r;
  if (ux < -0.0001) {
    const t = (minBound - striker.x) / ux;
    if (t > 0 && t < bestT) { bestT = t; hitWall = "left"; }
  } else if (ux > 0.0001) {
    const t = (maxBound - striker.x) / ux;
    if (t > 0 && t < bestT) { bestT = t; hitWall = "right"; }
  }
  if (uy < -0.0001) {
    const t = (minBound - striker.y) / uy;
    if (t > 0 && t < bestT) { bestT = t; hitWall = "top"; }
  } else if (uy > 0.0001) {
    const t = (maxBound - striker.y) / uy;
    if (t > 0 && t < bestT) { bestT = t; hitWall = "bottom"; }
  }

  // Check coins
  for (const p of pieces) {
    if (p.pocketed) continue;
    const fx = striker.x - p.x;
    const fy = striker.y - p.y;
    const sumR = striker.r + p.r;
    const b = 2 * (fx * ux + fy * uy);
    const c = fx * fx + fy * fy - sumR * sumR;
    const disc = b * b - 4 * c;
    if (disc >= 0) {
      const t = (-b - Math.sqrt(disc)) / 2;
      if (t > 0 && t < bestT) {
        bestT = t;
        hitPiece = p;
        hitWall = null;
      }
    }
  }

  const endX = striker.x + ux * bestT;
  const endY = striker.y + uy * bestT;
  let targetVec = null;
  if (hitPiece) {
    const tx = hitPiece.x - endX;
    const ty = hitPiece.y - endY;
    const tl = Math.hypot(tx, ty) || 1;
    targetVec = {
      x: hitPiece.x,
      y: hitPiece.y,
      dx: tx / tl,
      dy: ty / tl
    };
  }

  return { endX, endY, hitPiece, hitWall, targetVec };
}
