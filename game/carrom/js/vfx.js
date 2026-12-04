// Visual Effects Engine: Collision Sparks, Chalk Dust, Shockwaves, Pocket Spirals,
// Floating Score Popups, Screen Shake, and Victory Confetti

export class VFXManager {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.floatingTexts = [];
    this.pocketDrops = [];
    this.confetti = [];
    this.shake = 0;
  }

  clear() {
    this.particles = [];
    this.rings = [];
    this.floatingTexts = [];
    this.pocketDrops = [];
    this.confetti = [];
    this.shake = 0;
  }

  addShake(amount) {
    this.shake = Math.min(18, this.shake + amount);
  }

  spawnImpact(x, y, intensity = 0.6, color = "#fff4d6") {
    const count = Math.floor(6 + intensity * 14);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (60 + Math.random() * 240) * (0.4 + intensity);
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5 + Math.random() * 4.5,
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5,
        color: i % 3 === 0 ? "#ffd85e" : color
      });
    }
    if (intensity > 0.45) {
      this.rings.push({
        x, y,
        r: 12,
        maxR: 48 + intensity * 55,
        life: 0.28,
        maxLife: 0.28,
        color: intensity > 0.75 ? "#ffd85e" : "#ffffff"
      });
      this.addShake(intensity * 6.5);
    }
  }

  spawnPocketEffect(piece, pocketX, pocketY, label = "", labelColor = "#ffe066") {
    // Spiraling coin drop into pocket
    this.pocketDrops.push({
      x: piece.x,
      y: piece.y,
      px: pocketX,
      py: pocketY,
      type: piece.type,
      r: piece.r,
      t: 0,
      dur: 0.34,
      angle: 0
    });

    // Pocket burst ring & sparkles
    this.rings.push({
      x: pocketX,
      y: pocketY,
      r: 20,
      maxR: 92,
      life: 0.45,
      maxLife: 0.45,
      color: piece.type === "queen" ? "#ff3b6b" : piece.type === "striker" ? "#ff4444" : "#ffd85e",
      glow: true
    });

    const sparkCol = piece.type === "queen" ? "#ff4d7d" : piece.type === "striker" ? "#ff5252" : "#ffd85e";
    for (let i = 0; i < 18; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 220;
      this.particles.push({
        x: pocketX,
        y: pocketY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * 5,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        color: i % 2 === 0 ? sparkCol : "#ffffff"
      });
    }

    if (label) {
      this.spawnFloatingText(pocketX, pocketY, label, labelColor);
    }
  }

  spawnFloatingText(x, y, text, color = "#ffd85e") {
    // Keep text nicely inside board view
    const clampedX = Math.max(170, Math.min(854, x));
    const clampedY = Math.max(160, Math.min(880, y));
    this.floatingTexts.push({
      x: clampedX,
      y: clampedY,
      text,
      color,
      life: 1.15,
      maxLife: 1.15
    });
  }

  spawnConfetti() {
    const colors = ["#ffd85e", "#00f0ff", "#ff3b6b", "#5dff8a", "#b266ff", "#ffffff"];
    for (let i = 0; i < 110; i++) {
      this.confetti.push({
        x: 512 + (Math.random() - 0.5) * 320,
        y: 360 + (Math.random() - 0.5) * 180,
        vx: (Math.random() - 0.5) * 520,
        vy: -220 - Math.random() * 380,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        w: 8 + Math.random() * 10,
        h: 6 + Math.random() * 7,
        color: colors[i % colors.length],
        life: 2.2 + Math.random() * 1.4,
        maxLife: 3.6
      });
    }
  }

  update(dt) {
    if (this.shake > 0.1) this.shake *= Math.pow(0.015, dt);
    else this.shake = 0;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) { this.rings.splice(i, 1); continue; }
      const prog = 1 - r.life / r.maxLife;
      r.currR = r.r + (r.maxR - r.r) * prog;
    }

    for (let i = this.pocketDrops.length - 1; i >= 0; i--) {
      const d = this.pocketDrops[i];
      d.t += dt;
      d.angle += dt * 14;
      if (d.t >= d.dur) this.pocketDrops.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 55 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      if (c.life <= 0) { this.confetti.splice(i, 1); continue; }
      c.vy += 680 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;
    }
  }

  render(ctx, images, flipped) {
    // Pocket drop spiral animations
    for (const d of this.pocketDrops) {
      const p = Math.min(1, d.t / d.dur);
      const ease = 1 - Math.pow(1 - p, 2);
      const x = d.x + (d.px - d.x) * ease;
      const y = d.y + (d.py - d.y) * ease;
      const scale = Math.max(0.1, 1 - p * 0.85);
      const img = images[d.type];
      ctx.save();
      ctx.globalAlpha = 1 - p * 0.9;
      ctx.translate(x, y);
      ctx.rotate(d.angle);
      if (img && img.complete) {
        const rr = d.r * scale;
        ctx.drawImage(img, -rr, -rr, rr * 2, rr * 2);
      }
      ctx.restore();
    }

    // Expanding shockwave / pocket glow rings
    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      if (r.glow && images.pocket_glow && images.pocket_glow.complete) {
        const s = (r.currR || r.r) * 1.45;
        ctx.drawImage(images.pocket_glow, r.x - s, r.y - s, s * 2, s * 2);
      }
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.currR || r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Impact sparks / dust
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score popups (un-flipped so text always reads upright!)
    for (const ft of this.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
      ctx.save();
      ctx.translate(ft.x, ft.y);
      if (flipped) ctx.rotate(Math.PI);
      ctx.globalAlpha = alpha;
      ctx.font = "900 34px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(10,12,24,0.88)";
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }

    // Victory confetti
    for (const c of this.confetti) {
      const alpha = Math.min(1, c.life / 0.8);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
  }
}
