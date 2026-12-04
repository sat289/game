// Smart Carrom Bot AI (Easy / Medium / Pro)
// Uses ghost-ball geometry, baseline search, obstacle raycasting, and bank shots on Pro!

import {
  POCKETS, BASELINE_X_MIN, BASELINE_X_MAX, BASELINE_Y_P2,
  COIN_RADIUS, STRIKER_RADIUS, MAX_SHOT_SPEED, PLAY_MIN, PLAY_MAX,
  isStrikerPositionValid
} from "./physics.js";

function segmentClear(x1, y1, x2, y2, clearanceR, pieces, ignoreIds = []) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1) return true;

  for (const p of pieces) {
    if (p.pocketed || ignoreIds.includes(p.id)) continue;
    const t = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / lenSq));
    const px = x1 + t * dx;
    const py = y1 + t * dy;
    const dist = Math.hypot(p.x - px, p.y - py);
    if (dist < clearanceR + p.r - 3) return false;
  }
  return true;
}

export function computeBotShot(pieces, state, difficulty = "medium") {
  const botY = BASELINE_Y_P2;
  const candidates = [];

  // Select target coins based on rule mode and Queen status
  const targets = pieces.filter(p => {
    if (p.pocketed) return false;
    if (state.queenPending === 2) {
      return state.ruleMode === "classic" ? p.type === "black" : (p.type === "white" || p.type === "black");
    }
    if (state.ruleMode === "classic") {
      return p.type === "black" || p.type === "queen";
    }
    return true; // freestyle: any coin (prioritize queen & white)
  });

  // Candidate baseline X positions
  const xSteps = difficulty === "hard" ? 24 : difficulty === "medium" ? 16 : 10;
  const baselineXs = [];
  for (let i = 0; i <= xSteps; i++) {
    const bx = BASELINE_X_MIN + (BASELINE_X_MAX - BASELINE_X_MIN) * (i / xSteps);
    if (isStrikerPositionValid(bx, botY, pieces)) baselineXs.push(bx);
  }
  if (!baselineXs.length) baselineXs.push(512);

  // 1. Evaluate direct ghost-ball shots
  for (const coin of targets) {
    for (const pk of POCKETS) {
      const toPkX = pk.x - coin.x;
      const toPkY = pk.y - coin.y;
      const distToPk = Math.hypot(toPkX, toPkY);
      if (distToPk < 10) continue;
      const ux = toPkX / distToPk;
      const uy = toPkY / distToPk;

      // Ghost ball impact point
      const gx = coin.x - ux * (COIN_RADIUS + STRIKER_RADIUS - 1);
      const gy = coin.y - uy * (COIN_RADIUS + STRIKER_RADIUS - 1);
      if (gx < PLAY_MIN + STRIKER_RADIUS || gx > PLAY_MAX - STRIKER_RADIUS ||
          gy < PLAY_MIN + STRIKER_RADIUS || gy > PLAY_MAX - STRIKER_RADIUS) continue;

      const coinPathClear = segmentClear(coin.x, coin.y, pk.x, pk.y, COIN_RADIUS * 0.92, pieces, [coin.id]);

      for (const bx of baselineXs) {
        const sdx = gx - bx;
        const sdy = gy - botY;
        const distStriker = Math.hypot(sdx, sdy);
        if (distStriker < 25) continue;
        const sux = sdx / distStriker;
        const suy = sdy / distStriker;

        // Cut angle dot product (1 = straight shot, 0 = 90 deg impossible cut)
        const cutDot = sux * ux + suy * uy;
        if (cutDot < 0.34) continue;

        const strikerPathClear = segmentClear(bx, botY, gx, gy, STRIKER_RADIUS * 0.9, pieces, [coin.id]);

        // Value weighting
        let priority = 1.0;
        if (coin.type === "queen") priority = 1.45;
        else if (state.ruleMode === "freestyle" && coin.type === "white") priority = 1.25;

        let score = cutDot * 110 * priority - distToPk * 0.065 - distStriker * 0.045;
        if (coinPathClear) score += 70;
        if (strikerPathClear) score += 85;
        // Favor downward/side shots slightly over tight backward cuts
        if (sdy > 30) score += 20;

        // Estimate required power
        const basePower = 540 + (distStriker * 0.65 + distToPk * 0.85) / Math.max(0.45, cutDot);
        const speed = Math.max(460, Math.min(MAX_SHOT_SPEED * 0.92, basePower));

        candidates.push({
          strikerX: bx,
          angle: Math.atan2(suy, sux),
          speed,
          score,
          coinId: coin.id
        });
      }
    }
  }

  // 2. On Pro (hard) difficulty, also evaluate simple bottom-wall rebound shots for top coins!
  if (difficulty === "hard" && candidates.length < 4) {
    const mirrorY = PLAY_MAX - STRIKER_RADIUS;
    for (const coin of targets) {
      if (coin.y > 320) continue; // Coins tucked near bot's own baseline
      for (const pk of POCKETS.slice(0, 2)) { // Top pockets
        const toPkX = pk.x - coin.x;
        const toPkY = pk.y - coin.y;
        const dPk = Math.hypot(toPkX, toPkY) || 1;
        const gx = coin.x - (toPkX / dPk) * (COIN_RADIUS + STRIKER_RADIUS);
        const gy = coin.y - (toPkY / dPk) * (COIN_RADIUS + STRIKER_RADIUS);
        // Reflect ghost point across bottom rail
        const refY = mirrorY + (mirrorY - gy);
        const bx = baselineXs[Math.floor(baselineXs.length / 2)];
        const ang = Math.atan2(refY - botY, gx - bx);
        candidates.push({
          strikerX: bx,
          angle: ang,
          speed: MAX_SHOT_SPEED * 0.88,
          score: 42,
          coinId: coin.id
        });
      }
    }
  }

  // Sort best shots first
  candidates.sort((a, b) => b.score - a.score);

  let chosen;
  if (candidates.length > 0) {
    // Easy picks from top 6 randomly; Medium top 2; Hard picks #1
    const poolSize = difficulty === "easy" ? Math.min(6, candidates.length)
                   : difficulty === "medium" ? Math.min(2, candidates.length) : 1;
    chosen = candidates[Math.floor(Math.random() * poolSize)];
  } else {
    // Fallback break / cluster scatter shot toward center or nearest target
    const target = targets[0] || { x: 512, y: 512 };
    const bx = baselineXs[Math.floor(baselineXs.length / 2)];
    chosen = {
      strikerX: bx,
      angle: Math.atan2(target.y - botY, target.x - bx),
      speed: MAX_SHOT_SPEED * 0.78
    };
  }

  // Add realistic human-like error scaled by difficulty
  const angleSpreadDeg = difficulty === "easy" ? 6.8 : difficulty === "medium" ? 2.5 : 0.65;
  const powerSpread = difficulty === "easy" ? 0.18 : difficulty === "medium" ? 0.08 : 0.025;

  const angleErr = ((Math.random() * 2 - 1) * angleSpreadDeg * Math.PI) / 180;
  const finalAngle = chosen.angle + angleErr;
  const finalSpeed = Math.max(420, Math.min(MAX_SHOT_SPEED, chosen.speed * (1 + (Math.random() * 2 - 1) * powerSpread)));

  return {
    strikerX: chosen.strikerX,
    vx: Math.cos(finalAngle) * finalSpeed,
    vy: Math.sin(finalAngle) * finalSpeed
  };
}

