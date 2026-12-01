/*!
 * ST GAMES — Adaptive High-Quality Background FX Engine
 * Renders crisp floating bokeh, arcade diamond glints & soft rings
 * ONLY in Quality tier. Uses standard alpha-transparent 2D canvas
 * (never desynchronized:true, which renders opaque black on Android GPUs).
 * Automatically frees canvas & stops RAF in Performance tier or hidden tabs.
 */
(function (global) {
  'use strict';

  let canvas = null;
  let ctx = null;
  let rafId = 0;
  let running = false;
  let particles = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastDraw = 0;
  let scrollPauseUntil = 0;
  let resizeTimer = 0;
  let boundListeners = false;

  const FRAME_INTERVAL = 33; // ~30 FPS for crisp, low-battery ambient FX

  function isQualityTier() {
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    const tier = global.document.documentElement.getAttribute('data-perf-tier');
    return tier === 'quality';
  }

  function isDarkTheme() {
    return Boolean(global.document.body && global.document.body.classList.contains('dark-theme'));
  }

  function ensureCanvas() {
    if (canvas && canvas.isConnected) return canvas;
    canvas = global.document.getElementById('stBgCanvas');
    if (!canvas) {
      canvas = global.document.createElement('canvas');
      canvas.id = 'stBgCanvas';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;display:block;background:transparent !important;';
      global.document.body.insertBefore(canvas, global.document.body.firstChild);
    }
    // IMPORTANT: Do NOT pass { desynchronized: true } — it breaks alpha compositing on Android Chrome!
    ctx = canvas.getContext('2d', { alpha: true });
    return canvas;
  }

  function createParticle(randomY) {
    const mobile = width < 640;
    const kindRoll = Math.random();
    // 0: soft glowing bokeh orb, 1: crisp 4-point arcade sparkle, 2: translucent neon ring
    const kind = kindRoll < 0.56 ? 0 : (kindRoll < 0.86 ? 1 : 2);
    const baseRadius = kind === 0
      ? (mobile ? 10 + Math.random() * 22 : 14 + Math.random() * 34)
      : kind === 1
        ? (3 + Math.random() * 5)
        : (8 + Math.random() * 14);

    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + baseRadius + Math.random() * 40,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -(0.18 + Math.random() * 0.36),
      r: baseRadius,
      kind: kind,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.015 + Math.random() * 0.022,
      alpha: kind === 0 ? (0.12 + Math.random() * 0.16) : (0.24 + Math.random() * 0.34),
      tint: Math.random()
    };
  }

  function resizeCanvas() {
    if (!canvas || !running) return;
    width = global.innerWidth || 360;
    height = global.innerHeight || 640;
    dpr = Math.min(global.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = width < 520 ? 18 : (width < 1024 ? 26 : 36);
    if (particles.length !== targetCount) {
      particles = [];
      for (let i = 0; i < targetCount; i++) {
        particles.push(createParticle(true));
      }
    }
  }

  function renderOnce() {
    if (!ctx || width <= 0 || height <= 0) return;
    ctx.clearRect(0, 0, width, height);

    const dark = isDarkTheme();

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.phase += p.phaseSpeed;
      p.x += p.vx + Math.sin(p.phase) * 0.14;
      p.y += p.vy;

      if (p.y < -p.r - 20) {
        particles[i] = createParticle(false);
        continue;
      }
      if (p.x < -p.r - 20) p.x = width + p.r;
      else if (p.x > width + p.r + 20) p.x = -p.r;

      const pulse = 0.72 + 0.28 * Math.sin(p.phase * 1.4);
      const a = p.alpha * pulse;

      if (p.kind === 0) {
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        if (dark) {
          const rgb = p.tint > 0.45 ? '50, 255, 220' : '56, 189, 248';
          grad.addColorStop(0, 'rgba(' + rgb + ',' + (a * 1.15).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(' + rgb + ',0)');
        } else {
          const rgb = p.tint > 0.35 ? '255, 255, 255' : '185, 255, 248';
          grad.addColorStop(0, 'rgba(' + rgb + ',' + (a * 1.55).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(' + rgb + ',0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 1) {
        const s = p.r * (0.85 + 0.25 * pulse);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = dark
          ? 'rgba(50, 255, 220,' + a.toFixed(3) + ')'
          : 'rgba(255, 255, 255,' + Math.min(0.75, a * 1.35).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(0, 0, s, 0);
        ctx.quadraticCurveTo(0, 0, 0, s);
        ctx.quadraticCurveTo(0, 0, -s, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.strokeStyle = dark
          ? 'rgba(50, 255, 220,' + (a * 0.65).toFixed(3) + ')'
          : 'rgba(255, 255, 255,' + Math.min(0.7, a * 0.9).toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawFrame(now) {
    if (!running) return;
    rafId = global.requestAnimationFrame(drawFrame);
    if (global.document.hidden) return;
    if (now < scrollPauseUntil) return;
    if (now - lastDraw < FRAME_INTERVAL) return;
    lastDraw = now;
    renderOnce();
  }

  function onScroll() {
    scrollPauseUntil = global.performance ? global.performance.now() + 120 : Date.now() + 120;
  }

  function onResize() {
    global.clearTimeout(resizeTimer);
    resizeTimer = global.setTimeout(resizeCanvas, 160);
  }

  function onVisibility() {
    if (!global.document.hidden && running) lastDraw = 0;
  }

  function bindEvents() {
    if (boundListeners) return;
    boundListeners = true;
    global.addEventListener('resize', onResize, { passive: true });
    global.addEventListener('scroll', onScroll, { passive: true });
    global.document.addEventListener('visibilitychange', onVisibility);
  }

  function unbindEvents() {
    if (!boundListeners) return;
    boundListeners = false;
    global.removeEventListener('resize', onResize);
    global.removeEventListener('scroll', onScroll);
    global.document.removeEventListener('visibilitychange', onVisibility);
  }

  function start() {
    if (!isQualityTier()) {
      stop();
      return;
    }
    if (running) return;
    ensureCanvas();
    if (!ctx) return;
    running = true;
    canvas.style.display = 'block';
    resizeCanvas();
    bindEvents();
    lastDraw = 0;
    rafId = global.requestAnimationFrame(drawFrame);
  }

  function stop() {
    running = false;
    if (rafId) {
      global.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    unbindEvents();
    particles = [];
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
      canvas.style.display = 'none';
    }
  }

  function sync() {
    if (isQualityTier()) {
      if (running) { lastDraw = 0; renderOnce(); }
      else start();
    } else {
      stop();
    }
  }

  global.STBgFX = { start: start, stop: stop, sync: sync };

  function init() {
    if (global.STPerf && typeof global.STPerf.onChange === 'function') {
      global.STPerf.onChange(function () { sync(); });
    }
    sync();
  }

  if (global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
