/**
 * Dedicated Real-Time Visual Effects & Dynamic Lighting Engine
 * Handles Muzzle Flashes, Bullet PNGs + Tracer Streaks, Impact Explosions,
 * Claw Slashes, Ghostly Footsteps, Floating Coin/Power Icons & Additive Room Glows!
 */
window.HDEffects = (function () {
  const bullets = [];
  const particles = [];
  const floats = [];
  const flashes = [];

  function clear() {
    bullets.length = 0;
    particles.length = 0;
    floats.length = 0;
    flashes.length = 0;
  }

  function spawnShot(x, y, tx, ty, cfg, ownerId, hasAtm) {
    const ang = Math.atan2(ty - y, tx - x);
    // Muzzle tip offset
    const mx = x + Math.cos(ang) * 26;
    const my = y + Math.sin(ang) * 26;
    flashes.push({ x: mx, y: my, ang, size: 36 + cfg.lv * 3, life: 0.09, maxLife: 0.09 });
    bullets.push({
      x: mx, y: my, prevX: mx, prevY: my,
      vx: Math.cos(ang) * 640, vy: Math.sin(ang) * 640,
      dmg: cfg.dmg, imgKey: cfg.bullet, tracer: cfg.tracer,
      ownerId, hasAtm, turretLv: cfg.lv, life: 1.35
    });
  }

  function spawnParticle(x, y, kind, opts = {}) {
    if (particles.length > 180) particles.shift();
    particles.push({
      x, y,
      vx: opts.vx || 0, vy: opts.vy || 0,
      kind, // "slash" | "impact" | "mist" | "spark"
      color: opts.color || "#fff",
      size: opts.size || 28,
      rot: opts.rot || 0,
      life: opts.life || 0.42,
      maxLife: opts.life || 0.42
    });
  }

  function spawnImpactBurst(x, y, color) {
    spawnParticle(x, y, "impact", { size: 46, life: 0.22 });
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 120;
      spawnParticle(x, y, "spark", {
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        color, size: 6, life: 0.28
      });
    }
  }

  function spawnFloat(x, y, text, color = "#ffca3a", iconKey = null) {
    if (floats.length > 56) floats.shift();
    floats.push({ x, y, text, color, iconKey, life: 1.05, maxLife: 1.05 });
  }

  function update(dt, game, onHunterHit) {
    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].life -= dt;
      if (flashes[i].life <= 0) flashes.splice(i, 1);
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (game.hunter.spawned && Math.hypot(b.x - game.hunter.x, b.y - game.hunter.y) < 30) {
        onHunterHit(b);
        spawnImpactBurst(b.x, b.y, b.tracer);
        bullets.splice(i, 1);
      } else if (b.life <= 0) {
        bullets.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.y -= 30 * dt;
      f.life -= dt;
      if (f.life <= 0) floats.splice(i, 1);
    }
  }

  function render(ctx, game) {
    const T = HDConfig.TILE_SIZE;

    // 1. Additive Room Interior Glow & Muzzle Flash Lighting
    const glowImg = HDAssets.get("glow_light");
    if (glowImg) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.24;
      game.rooms.forEach((rm) => {
        if (rm.ownerId !== null) {
          const cx = (rm.x + rm.w * 0.5) * T;
          const cy = (rm.y + rm.h * 0.5) * T;
          const r = Math.max(rm.w, rm.h) * T * 0.62;
          ctx.drawImage(glowImg, cx - r, cy - r, r * 2, r * 2);
        }
      });
      ctx.globalAlpha = 0.55;
      flashes.forEach((fl) => {
        ctx.drawImage(glowImg, fl.x - 42, fl.y - 42, 84, 84);
      });
      ctx.restore();
    }

    // 2. Muzzle Flash PNG Bursts
    const mfImg = HDAssets.get("muzzle_flash");
    if (mfImg) {
      flashes.forEach((fl) => {
        ctx.save();
        ctx.globalAlpha = fl.life / fl.maxLife;
        ctx.translate(fl.x, fl.y);
        ctx.rotate(fl.ang + Math.PI / 2);
        ctx.drawImage(mfImg, -fl.size / 2, -fl.size / 2, fl.size, fl.size);
        ctx.restore();
      });
    }

    // 3. Tracer Streaks + Bullet PNGs
    bullets.forEach((b) => {
      ctx.save();
      ctx.strokeStyle = b.tracer;
      ctx.lineWidth = 3.5;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(b.prevX, b.prevY);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();

      const bImg = HDAssets.get(b.imgKey);
      if (bImg) ctx.drawImage(bImg, b.x - 12, b.y - 12, 24, 24);
    });

    // 4. Particles (Slash, Impact, Mist, Sparks)
    const slashImg = HDAssets.get("slash_fx");
    const impactImg = HDAssets.get("impact_fx");
    const mistImg = HDAssets.get("mist_fx");
    particles.forEach((pt) => {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (pt.kind === "slash" && slashImg) {
        const sc = 1 + (1 - a) * 0.25;
        const sz = pt.size * sc;
        ctx.drawImage(slashImg, pt.x - sz / 2, pt.y - sz / 2, sz, sz);
      } else if (pt.kind === "impact" && impactImg) {
        const sz = pt.size * (1.25 - a * 0.35);
        ctx.drawImage(impactImg, pt.x - sz / 2, pt.y - sz / 2, sz, sz);
      } else if (pt.kind === "mist" && mistImg) {
        const sz = pt.size * (1.4 - a * 0.4);
        ctx.drawImage(mistImg, pt.x - sz / 2, pt.y - sz / 2, sz, sz);
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // 5. Floating Text + Real Coin/Power PNG Icons
    ctx.font = "900 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    floats.forEach((fl) => {
      const a = Math.max(0, fl.life / fl.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (fl.iconKey) {
        const ic = HDAssets.get(fl.iconKey);
        if (ic) ctx.drawImage(ic, fl.x - 28, fl.y - 14, 18, 18);
      }
      ctx.fillStyle = "#000";
      ctx.fillText(fl.text, fl.x + (fl.iconKey ? 6 : 0) + 1.5, fl.y + 1.5);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x + (fl.iconKey ? 6 : 0), fl.y);
      ctx.restore();
    });
  }

  return { clear, spawnShot, spawnParticle, spawnImpactBurst, spawnFloat, update, render };
})();
