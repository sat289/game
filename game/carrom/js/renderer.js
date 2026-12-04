// High-DPI HTML5 Canvas Renderer with PNG Sprites, Dynamic Shadows,
// Pro Aim Trajectory Guide, Power Ring, and 180° Perspective Flip for Player 2

import { BOARD_SIZE, MAX_SHOT_SPEED, predictTrajectory } from "./physics.js";

const IMAGE_PATHS = {
  board_classic: "assets/board_classic.png",
  board_royal: "assets/board_royal.png",
  board_neon: "assets/board_neon.png",
  white: "assets/coin_white.png",
  black: "assets/coin_black.png",
  queen: "assets/coin_queen.png",
  striker_classic: "assets/striker_classic.png",
  striker_dragon: "assets/striker_dragon.png",
  striker_cyber: "assets/striker_cyber.png",
  pocket_glow: "assets/pocket_glow.png"
};

export class BoardRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.images = {};
    this.boardTheme = "classic";
    this.strikerSkin = "classic";
    this.flipped = false;
    this._loadImages();
    this.resize();
  }

  _loadImages() {
    for (const [key, src] of Object.entries(IMAGE_PATHS)) {
      const img = new Image();
      img.src = src;
      this.images[key] = img;
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.max(260, Math.round(rect.width));
    this.canvas.width = Math.round(size * dpr);
    this.canvas.height = Math.round(size * dpr);
    this.scale = (size * dpr) / BOARD_SIZE;
  }

  screenToBoard(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    let x = ((clientX - rect.left) / rect.width) * BOARD_SIZE;
    let y = ((clientY - rect.top) / rect.height) * BOARD_SIZE;
    if (this.flipped) {
      x = BOARD_SIZE - x;
      y = BOARD_SIZE - y;
    }
    return { x, y };
  }

  render(state) {
    const { pieces, striker, aiming, strikerValid, vfx, time } = state;
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.scale, this.scale);
    ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    // Apply micro screen-shake on heavy impacts
    if (vfx && vfx.shake > 0.2) {
      ctx.translate(
        (Math.random() - 0.5) * vfx.shake,
        (Math.random() - 0.5) * vfx.shake
      );
    }

    // 180° flip for Player 2 online perspective so both players shoot from bottom!
    if (this.flipped) {
      ctx.translate(BOARD_SIZE, BOARD_SIZE);
      ctx.rotate(Math.PI);
    }

    // 1. Draw Carrom Board PNG
    const boardImg = this.images[`board_${this.boardTheme}`] || this.images.board_classic;
    if (boardImg && boardImg.complete && boardImg.naturalWidth > 0) {
      ctx.drawImage(boardImg, 0, 0, BOARD_SIZE, BOARD_SIZE);
    } else {
      ctx.fillStyle = "#e8cfa0";
      ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    }

    // 2. Draw Coins with realistic drop shadows + Queen aura
    for (const p of pieces) {
      if (p.pocketed) continue;
      this._drawDisc(ctx, p, this.images[p.type], time);
    }

    // 3. Draw Aiming Trajectory Guide & Power Ring
    if (striker && !striker.pocketed && aiming && aiming.active) {
      this._drawAimGuide(ctx, striker, aiming, pieces, strikerValid);
    }

    // 4. Draw Striker + Placement Status Ring
    if (striker && !striker.pocketed) {
      // Highlight ring when ready to shoot
      if (state.canShootNow) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 6);
        ctx.save();
        ctx.strokeStyle = strikerValid
          ? `rgba(0, 240, 255, ${0.4 + pulse * 0.45})`
          : `rgba(255, 52, 72, ${0.65 + pulse * 0.35})`;
        ctx.lineWidth = strikerValid ? 4 : 6;
        ctx.beginPath();
        ctx.arc(striker.x, striker.y, striker.r + 7 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const strikerImg = this.images[`striker_${this.strikerSkin}`] || this.images.striker_classic;
      this._drawDisc(ctx, striker, strikerImg, time, !strikerValid && state.canShootNow);
    }

    // 5. Render VFX Layer (Sparks, Pocket Drops, Popups, Confetti)
    if (vfx) {
      vfx.render(ctx, { ...this.images, striker: this.images[`striker_${this.strikerSkin}`] }, this.flipped);
    }

    ctx.restore();
  }

  _drawDisc(ctx, p, img, time, warnInvalid = false) {
    // Soft ground shadow
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
    ctx.beginPath();
    ctx.arc(p.x + 4, p.y + 6, p.r * 0.98, 0, Math.PI * 2);
    ctx.fill();

    // Queen pulsing golden aura
    if (p.type === "queen") {
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
      ctx.strokeStyle = `rgba(255, 212, 64, ${0.35 + pulse * 0.45})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 5 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    } else {
      ctx.fillStyle = p.type === "white" ? "#f5ebd0" : p.type === "black" ? "#262830" : p.type === "queen" ? "#d91f48" : "#f4c95d";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (warnInvalid) {
      ctx.fillStyle = "rgba(255, 36, 62, 0.45)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawAimGuide(ctx, striker, aiming, pieces, strikerValid) {
    const vx = aiming.vx;
    const vy = aiming.vy;
    const spd = Math.hypot(vx, vy);
    if (spd < 45) return;

    const powerRatio = Math.min(1, spd / MAX_SHOT_SPEED);
    // Color transitions Green -> Yellow -> Red
    const r = Math.round(powerRatio < 0.5 ? powerRatio * 2 * 255 : 255);
    const g = Math.round(powerRatio < 0.5 ? 240 : (1 - (powerRatio - 0.5) * 2) * 240);
    const powerColor = strikerValid ? `rgb(${r}, ${g}, 70)` : "rgb(255, 50, 70)";

    ctx.save();

    // Expanding translucent power circle around striker
    const haloR = striker.r + 18 + powerRatio * 88;
    const grad = ctx.createRadialGradient(striker.x, striker.y, striker.r, striker.x, striker.y, haloR);
    grad.addColorStop(0, "rgba(255,255,255,0.02)");
    grad.addColorStop(0.75, strikerValid ? `rgba(${r},${g},70,0.16)` : "rgba(255,50,70,0.22)");
    grad.addColorStop(1, strikerValid ? `rgba(${r},${g},70,0.52)` : "rgba(255,50,70,0.55)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = powerColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, haloR, 0, Math.PI * 2);
    ctx.stroke();

    // Pull-back tension line behind striker
    const pullDist = 28 + powerRatio * 108;
    const ux = vx / spd;
    const uy = vy / spd;
    ctx.strokeStyle = powerColor;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(striker.x - ux * (striker.r + 4), striker.y - uy * (striker.r + 4));
    ctx.lineTo(striker.x - ux * pullDist, striker.y - uy * pullDist);
    ctx.stroke();

    // Pull handle dot
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(striker.x - ux * pullDist, striker.y - uy * pullDist, 8, 0, Math.PI * 2);
    ctx.fill();

    // Forward trajectory raycast & ghost ball
    if (strikerValid) {
      const traj = predictTrajectory(striker, ux, uy, pieces);
      if (traj) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
        ctx.lineWidth = 3.5;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(striker.x + ux * striker.r, striker.y + uy * striker.r);
        ctx.lineTo(traj.endX, traj.endY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Ghost striker circle at impact
        ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(traj.endX, traj.endY, striker.r, 0, Math.PI * 2);
        ctx.stroke();

        // Target coin predicted deflection arrow!
        if (traj.targetVec) {
          const tv = traj.targetVec;
          const guideLen = 105 + powerRatio * 95;
          ctx.strokeStyle = "#ffd85e";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(tv.x, tv.y);
          ctx.lineTo(tv.x + tv.dx * guideLen, tv.y + tv.dy * guideLen);
          ctx.stroke();

          ctx.fillStyle = "#ffd85e";
          ctx.beginPath();
          ctx.arc(tv.x + tv.dx * guideLen, tv.y + tv.dy * guideLen, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }
}
