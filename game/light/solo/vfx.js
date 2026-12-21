/* Light Wars AR — Upgraded High-Impact Object-Pooled VFX Engine (vfx.js) */
window.LWAR_VFX = (function () {
  'use strict';

  const MAX_PARTICLES = 180;
  const particles = [];
  const tracers = [];
  const texts = [];
  const rings = [];
  const casings = [];
  const arcs = [];
  let shake = 0;

  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, size: 3, color: '#fbbf24', life: 0, maxLife: 0.5 });
  }

  function spawnSparks(x, y, color, count) {
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = particles[i];
      if (!p.active) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 95 + Math.random() * 290;
        p.active = true;
        p.x = x; p.y = y;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd;
        p.size = 2.5 + Math.random() * 4.8;
        p.color = color || '#fbbf24';
        p.maxLife = 0.28 + Math.random() * 0.36;
        p.life = p.maxLife;
        spawned++;
      }
    }
  }

  function spawnShockwave(x, y, color, maxRadius) {
    rings.push({
      x, y,
      color: color || '#38bdf8',
      r: 8,
      maxR: maxRadius || 95,
      life: 0.34,
      maxLife: 0.34
    });
  }

  function spawnShellCasing(x, y, color) {
    casings.push({
      x, y,
      vx: 150 + Math.random() * 140,
      vy: -(160 + Math.random() * 120),
      rot: Math.random() * Math.PI,
      vrot: 10 + Math.random() * 14,
      color: color || '#facc15',
      life: 0.65,
      maxLife: 0.65
    });
  }

  function spawnEmpArc(x1, y1, x2, y2, color) {
    arcs.push({ x1, y1, x2, y2, color: color || '#34d399', life: 0.16, maxLife: 0.16 });
  }

  function spawnTracer(x1, y1, x2, y2, color) {
    tracers.push({ x1, y1, x2, y2, color: color || '#38bdf8', life: 0.1, maxLife: 0.1 });
  }

  function spawnDamageText(x, y, text, color) {
    texts.push({ x, y, text, color: color || '#ffffff', life: 0.85, maxLife: 0.85 });
  }

  function addShake(amount) {
    shake = Math.min(20, shake + amount);
  }

  function triggerMuzzleFlash(color) {
    const fl = document.getElementById('fp-muzzle-flash');
    if (!fl) return;
    if (color) {
      fl.style.background = `radial-gradient(circle, #ffffff 0%, ${color} 38%, rgba(249,115,22,0.55) 68%, transparent 100%)`;
    }
    fl.classList.remove('muzzle-fire');
    void fl.offsetWidth;
    fl.classList.add('muzzle-fire');
  }

  function triggerHitmarker(isCrit) {
    const hm = document.getElementById('hitmarker');
    const p = document.getElementById('hm-path');
    if (!hm || !p) return;
    p.setAttribute('stroke', isCrit ? '#fbbf24' : '#ffffff');
    hm.classList.add('show');
    clearTimeout(triggerHitmarker._t);
    triggerHitmarker._t = setTimeout(() => hm.classList.remove('show'), 100);
  }

  function triggerDamageVignette() {
    const v = document.getElementById('damage-vignette');
    if (!v) return;
    v.style.opacity = '1';
    clearTimeout(triggerDamageVignette._t);
    triggerDamageVignette._t = setTimeout(() => { v.style.opacity = '0'; }, 220);
  }

  function clearAll() {
    for (let i = 0; i < MAX_PARTICLES; i++) particles[i].active = false;
    tracers.length = 0;
    texts.length = 0;
    rings.length = 0;
    casings.length = 0;
    arcs.length = 0;
    shake = 0;
  }

  function updateAndDraw(ctx, dt) {
    if (shake > 0) shake = Math.max(0, shake - dt * 48);

    // Expanding shockwave rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.life -= dt;
      if (rg.life <= 0) { rings.splice(i, 1); continue; }
      const prog = 1 - (rg.life / rg.maxLife);
      const curR = rg.r + (rg.maxR - rg.r) * prog;
      ctx.save();
      ctx.globalAlpha = (1 - prog) * 0.85;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1.5, 6 * (1 - prog));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Tracers with neon outer glow
    for (let i = tracers.length - 1; i >= 0; i--) {
      const tr = tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) { tracers.splice(i, 1); continue; }
      const alpha = tr.life / tr.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.lineTo(tr.x2, tr.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // Jagged EMP lightning arcs
    for (let i = arcs.length - 1; i >= 0; i--) {
      const a = arcs[i];
      a.life -= dt;
      if (a.life <= 0) { arcs.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = a.life / a.maxLife;
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      const segs = 6;
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const jx = a.x1 + (a.x2 - a.x1) * t + (Math.random() - 0.5) * 26;
        const jy = a.y1 + (a.y2 - a.y1) * t + (Math.random() - 0.5) * 26;
        ctx.lineTo(jx, jy);
      }
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Ejected spinning shell casings
    for (let i = casings.length - 1; i >= 0; i--) {
      const c = casings[i];
      c.life -= dt;
      if (c.life <= 0) { casings.splice(i, 1); continue; }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 680 * dt;
      c.rot += c.vrot * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life / 0.25);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-5, -2, 10, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -1, 4, 1.5);
      ctx.restore();
    }

    // Pooled sparks
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      ctx.restore();
    }

    // Floating damage & combo texts
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      t.life -= dt;
      if (t.life <= 0) { texts.splice(i, 1); continue; }
      t.y -= 48 * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.font = '900 17px Orbitron, Rajdhani, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  function getShakeOffset() {
    if (shake <= 0.1) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * shake,
      y: (Math.random() - 0.5) * shake
    };
  }

  return {
    spawnSparks, spawnShockwave, spawnShellCasing, spawnEmpArc,
    spawnTracer, spawnDamageText, addShake,
    triggerMuzzleFlash, triggerHitmarker, triggerDamageVignette,
    clearAll, updateAndDraw, getShakeOffset
  };
})();
