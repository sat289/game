const THEMES = {
  lobby: {
    name: 'GALAXY LOBBY',
    bgTop: '#060516', bgMid: '#120b2e', bgBot: '#07061a',
    c1: 'rgba(99, 68, 195, 0.28)', c2: 'rgba(38, 92, 185, 0.22)', c3: 'rgba(130, 56, 165, 0.16)',
    planet: 'planet_earth'
  },
  earth_orbit: {
    name: 'EARTH ORBIT',
    bgTop: '#050618', bgMid: '#110f36', bgBot: '#070a24',
    c1: 'rgba(79, 70, 229, 0.26)', c2: 'rgba(37, 99, 235, 0.20)', c3: 'rgba(124, 58, 237, 0.18)',
    planet: 'planet_earth'
  },
  earth_aurora: {
    name: 'STRATOSPHERE AURORA',
    bgTop: '#030a1a', bgMid: '#071d3a', bgBot: '#041024',
    c1: 'rgba(14, 165, 233, 0.22)', c2: 'rgba(20, 184, 166, 0.18)', c3: 'rgba(59, 130, 246, 0.18)',
    aurora: true
  },
  mars_canyon: {
    name: 'MARS DUST ORBIT',
    bgTop: '#130508', bgMid: '#2a0b12', bgBot: '#100409',
    c1: 'rgba(185, 28, 28, 0.24)', c2: 'rgba(194, 65, 12, 0.20)', c3: 'rgba(127, 29, 29, 0.20)',
    planet: 'planet_mars'
  },
  asteroid_belt: {
    name: 'CRIMSON ASTEROID BELT',
    bgTop: '#160608', bgMid: '#300f0b', bgBot: '#100508',
    c1: 'rgba(217, 70, 38, 0.24)', c2: 'rgba(153, 27, 27, 0.22)', c3: 'rgba(180, 83, 9, 0.16)'
  },
  mercury_solar: {
    name: 'SOLAR CORONA',
    bgTop: '#1c0903', bgMid: '#361405', bgBot: '#120704',
    c1: 'rgba(217, 119, 6, 0.24)', c2: 'rgba(194, 65, 12, 0.22)', c3: 'rgba(146, 64, 14, 0.18)',
    sunFlare: true
  },
  venus_hive: {
    name: 'TOXIC BIO-HIVE',
    bgTop: '#04120c', bgMid: '#0b241a', bgBot: '#100822',
    c1: 'rgba(22, 163, 74, 0.22)', c2: 'rgba(126, 34, 206, 0.20)', c3: 'rgba(16, 185, 129, 0.14)'
  },
  void_storm: {
    name: 'VOID SINGULARITY',
    bgTop: '#060212', bgMid: '#180732', bgBot: '#05020c',
    c1: 'rgba(147, 51, 234, 0.26)', c2: 'rgba(190, 24, 93, 0.18)', c3: 'rgba(79, 70, 229, 0.20)',
    vortex: true
  }
};

const ThemeRenderer = {
  nebulaTile: null,
  currentId: null,
  W: 0, H: 0,
  scrollY: 0,
  microStars: [],

  prepare(themeId, W, H) {
    this.currentId = themeId;
    this.W = W; this.H = H;
    this.scrollY = 0;
    const th = THEMES[themeId] || THEMES.earth_orbit;

    // Build a seamless vertically-tiling deep-space nebula canvas (drawn twice for infinite calm scrolling!)
    const tile = document.createElement('canvas');
    tile.width = W; tile.height = H;
    const c = tile.getContext('2d');

    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.5, th.bgMid);
    bg.addColorStop(1, th.bgTop); // Matches top seamlessly!
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Paint soft overlapping nebula wisps that wrap cleanly top-to-bottom
    const blobs = [
      { x: W * 0.22, y: H * 0.18, r: W * 0.62, col: th.c1 },
      { x: W * 0.78, y: H * 0.48, r: W * 0.68, col: th.c2 },
      { x: W * 0.35, y: H * 0.78, r: W * 0.64, col: th.c3 },
      { x: W * 0.65, y: H * 0.05, r: W * 0.52, col: th.c1 }
    ];
    blobs.forEach(b => {
      // Draw wrapped copies at y-H, y, y+H so seam is 100% invisible
      [-H, 0, H].forEach(oy => {
        const g = c.createRadialGradient(b.x, b.y + oy, 8, b.x, b.y + oy, b.r);
        g.addColorStop(0, b.col);
        g.addColorStop(0.55, b.col.replace(/[\d.]+\)$/, '0.07)'));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
      });
    });

    // Subtle distant micro-dust pinpoints baked into nebula (never mistaken for projectiles!)
    for (let i = 0; i < 65; i++) {
      const sx = (Math.sin(i * 127.1 + 1.3) * 0.5 + 0.5) * W;
      const sy = (Math.cos(i * 73.7 + 2.1) * 0.5 + 0.5) * H;
      const sz = (i % 4 === 0) ? 1.4 : 0.9;
      c.fillStyle = `rgba(215, 228, 255, ${0.12 + (i % 4) * 0.06})`;
      c.fillRect(sx, sy, sz, sz);
    }

    this.nebulaTile = tile;

    // Gentle parallax distant stars (very soft, tiny, dim — zero confusion with enemy shots!)
    this.microStars = [];
    for (let i = 0; i < 42; i++) {
      const slow = i % 2 === 0;
      this.microStars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        s: slow ? 1.0 : 1.35,
        v: slow ? 22 : 44,
        a: slow ? 0.22 : 0.36,
        tw: Math.random() * 6.28
      });
    }
  },

  draw(ctx, W, H, t, dt) {
    if (!this.nebulaTile || this.W !== W || this.H !== H) this.prepare(this.currentId || 'earth_orbit', W, H);
    const th = THEMES[this.currentId] || THEMES.earth_orbit;

    // 1. Calm infinite scrolling nebula backdrop (just like Space Shooter: Galaxy Attack!)
    this.scrollY = (this.scrollY + 34 * dt) % H;
    const sy = Math.floor(this.scrollY);
    ctx.drawImage(this.nebulaTile, 0, sy - H);
    ctx.drawImage(this.nebulaTile, 0, sy);

    // 2. Subtle far-horizon planet glow (very dim so gameplay stays ultra-clear)
    if (th.planet && ASSETS[th.planet] && ASSETS[th.planet].complete) {
      ctx.save();
      ctx.globalAlpha = 0.20;
      const ps = W * 0.84;
      ctx.drawImage(ASSETS[th.planet], W * 0.5 - ps * 0.5, H * 0.70 + Math.sin(t * 0.0002) * 14 - ps * 0.35, ps, ps);
      ctx.restore();
    }

    // 3. Soft ambient Aurora / Solar Corona / Void Spiral (strictly subtle background lighting)
    if (th.aurora) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.11;
      const yb = H * 0.28 + Math.sin(t * 0.001) * 22;
      const ag = ctx.createLinearGradient(0, yb - 55, W, yb + 75);
      ag.addColorStop(0, '#06b6d4'); ag.addColorStop(0.5, '#34d399'); ag.addColorStop(1, '#3b82f6');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(0, yb);
      ctx.bezierCurveTo(W * 0.33, yb - 45, W * 0.66, yb + 45, W, yb - 8);
      ctx.lineTo(W, yb + 82);
      ctx.bezierCurveTo(W * 0.66, yb + 115, W * 0.33, yb + 20, 0, yb + 72);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (th.sunFlare) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      const sg = ctx.createRadialGradient(W * 0.5, -H * 0.1, 10, W * 0.5, -H * 0.1, W * 0.85);
      sg.addColorStop(0, 'rgba(255, 235, 165, 0.8)');
      sg.addColorStop(0.4, 'rgba(249, 115, 22, 0.35)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, W, H * 0.65);
      ctx.restore();
    }

    if (th.vortex) {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.34);
      ctx.rotate(t * 0.00045);
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.16)';
      ctx.lineWidth = 2;
      for (let r = 36; r <= 144; r += 36) {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 1.35); ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Soft distant twinkling micro-stars (strictly low-contrast so enemy missiles pop!)
    ctx.fillStyle = '#dbeafe';
    for (let i = 0; i < this.microStars.length; i++) {
      const s = this.microStars[i];
      s.y += s.v * dt;
      if (s.y > H) { s.y = -3; s.x = Math.random() * W; }
      ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(t * 0.003 + s.tw));
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }
};
