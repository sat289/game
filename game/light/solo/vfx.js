/* Light Wars AR — Zero-Lag Object-Pooled VFX Engine (vfx.js) */
window.LWAR_VFX = (function () {
  'use strict';

  const MAX_PARTICLES = 140;
  const particles = [];
  const tracers = [];
  const texts = [];
  let shake = 0;

  // Pre-allocate particle pool to avoid GC stutter on mobile
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, size: 3, color: '#fbbf24', life: 0, maxLife: 0.5 });
  }

  function spawnSparks(x, y, color, count) {
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = particles[i];
      if (!p.active) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 260;
        p.active = true;
        p.x = x; p.y = y;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd;
        p.size = 2.5 + Math.random() * 4.5;
        p.color = color;
        p.maxLife = 0.28 + Math.random() * 0.35;
        p.life = p.maxLife;
        spawned++;
      }
    }
  }

  function spawnTracer(x1, y1, x2, y2, color) {
    tracers.push({ x1, y1, x2, y2, color, life: 0.09, maxLife: 0.09 });
  }

  function spawnDamageText(x, y, text, color) {
    texts.push({ x, y, text, color, life: 0.8, maxLife: 0.8 });
  }

  function addShake(amount) {
    shake = Math.min(18, shake + amount);
  }

  function triggerMuzzleFlash() {
    const fl = document.getElementById('fp-muzzle-flash');
    if (!fl) return;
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
    triggerHitmarker._t = setTimeout(() => hm.classList.remove('show'), 95);
  }

  function triggerDamageVignette() {
    const v = document.getElementById('damage-vignette');
    if (!v) return;
    v.style.opacity = '1';
    clearTimeout(triggerDamageVignette._t);
    triggerDamageVignette._t = setTimeout(() => { v.style.opacity = '0'; }, 200);
  }


  function clearAll() {
    for (let i = 0; i < MAX_PARTICLES; i++) particles[i].active = false;
    tracers.length = 0;
    texts.length = 0;
    shake = 0;
  }

  function updateAndDraw(ctx, dt) {
    // Decay shake
    if (shake > 0) shake = Math.max(0, shake - dt * 45);

    // Draw tracers
    for (let i = tracers.length - 1; i >= 0; i--) {
      const tr = tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) { tracers.splice(i, 1); continue; }
      const alpha = tr.life / tr.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.lineTo(tr.x2, tr.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Draw pooled particles
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Draw floating damage numbers
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      t.life -= dt;
      t.y -= 52 * dt;
      if (t.life <= 0) { texts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = '800 15px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  function getShakeOffset() {
    if (shake <= 0.1) return { x: 0, y: 0 };
    return { x: (Math.random() - 0.5) * shake, y: (Math.random() - 0.5) * shake };
  }

  return {
    spawnSparks, spawnTracer, spawnDamageText, addShake,
    triggerMuzzleFlash, triggerHitmarker, triggerDamageVignette,
    clearAll, updateAndDraw, getShakeOffset
  };
})();
