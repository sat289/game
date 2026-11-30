const THEMES = {
  lobby: {
    name: 'GALAXY LOBBY',
    bgTop: '#08051a', bgMid: '#150a38', bgBot: '#050819',
    nebula1: 'rgba(139, 92, 246, 0.28)', nebula2: 'rgba(56, 189, 248, 0.20)',
    cardGrad: 'linear-gradient(135deg, #1e1b4b, #312e81)',
    weather: 'embers',
    shootStars: true
  },
  earth: {
    name: 'EARTH ORBIT',
    bgTop: '#03081a', bgMid: '#0a1f4d', bgBot: '#0e3c78',
    nebula1: 'rgba(56, 189, 248, 0.28)', nebula2: 'rgba(99, 102, 241, 0.20)',
    cardGrad: 'linear-gradient(135deg, #0c4a6e, #1d4ed8)',
    planet: { color1: '#38bdf8', color2: '#1d4ed8', atmo: 'rgba(125,211,252,0.45)', yFrac: 1.08, rFrac: 0.72 },
    weather: 'none',
    shootStars: true
  },
  asteroid: {
    name: 'CRIMSON ASTEROID BELT',
    bgTop: '#160508', bgMid: '#360d12', bgBot: '#120509',
    nebula1: 'rgba(239, 68, 68, 0.28)', nebula2: 'rgba(249, 115, 22, 0.24)',
    cardGrad: 'linear-gradient(135deg, #7f1d1d, #c2410c)',
    weather: 'embers',
    asteroids: true,
    shootStars: false
  },
  cryo: {
    name: 'CRYO NEBULA',
    bgTop: '#020c1c', bgMid: '#072a47', bgBot: '#041429',
    nebula1: 'rgba(34, 211, 238, 0.28)', nebula2: 'rgba(59, 130, 246, 0.24)',
    cardGrad: 'linear-gradient(135deg, #155e75, #1e40af)',
    aurora: true,
    weather: 'snow',
    shootStars: true
  },
  solar: {
    name: 'SOLAR CORONA',
    bgTop: '#240b02', bgMid: '#451a03', bgBot: '#140804',
    nebula1: 'rgba(251, 146, 60, 0.34)', nebula2: 'rgba(250, 204, 21, 0.22)',
    cardGrad: 'linear-gradient(135deg, #9a3412, #ca8a04)',
    sunFlare: true,
    weather: 'embers',
    shootStars: false
  },
  biohive: {
    name: 'TOXIC BIO-HIVE',
    bgTop: '#04140d', bgMid: '#0c2e1f', bgBot: '#120826',
    nebula1: 'rgba(34, 197, 94, 0.28)', nebula2: 'rgba(168, 85, 247, 0.22)',
    cardGrad: 'linear-gradient(135deg, #14532d, #581c87)',
    weather: 'spores',
    shootStars: false
  },
  void: {
    name: 'VOID DREADNOUGHT',
    bgTop: '#070214', bgMid: '#1e083a', bgBot: '#05020d',
    nebula1: 'rgba(192, 132, 252, 0.30)', nebula2: 'rgba(236, 72, 153, 0.20)',
    cardGrad: 'linear-gradient(135deg, #4c1d95, #831843)',
    vortex: true,
    weather: 'spores',
    lightning: true,
    shootStars: true
  }
};

const ThemeRenderer = {
  cache: null,
  currentId: null,
  W: 0,
  H: 0,
  stars: [],
  weather: [],
  meteors: [],
  lightningAlpha: 0,

  prepare(themeId, W, H) {
    this.currentId = themeId;
    this.W = W;
    this.H = H;
    const th = THEMES[themeId] || THEMES.earth;

    // Pre-render rich static background to offscreen canvas for 60fps performance
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const c = off.getContext('2d');

    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.55, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Dual layered nebula clouds
    const n1 = c.createRadialGradient(W * 0.22, H * 0.28, 12, W * 0.22, H * 0.28, W * 0.78);
    n1.addColorStop(0, th.nebula1);
    n1.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = n1;
    c.fillRect(0, 0, W, H);

    const n2 = c.createRadialGradient(W * 0.82, H * 0.68, 12, W * 0.82, H * 0.68, W * 0.72);
    n2.addColorStop(0, th.nebula2);
    n2.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = n2;
    c.fillRect(0, 0, W, H);

    // Optional Earth Horizon
    if (th.planet) {
      const p = th.planet;
      const px = W * 0.5, py = H * p.yFrac, pr = W * p.rFrac;
      const atmo = c.createRadialGradient(px, py, pr * 0.85, px, py, pr * 1.18);
      atmo.addColorStop(0, p.atmo);
      atmo.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = atmo;
      c.beginPath(); c.arc(px, py, pr * 1.18, 0, Math.PI * 2); c.fill();

      const pg = c.createRadialGradient(px - pr * 0.2, py - pr * 0.5, pr * 0.1, px, py, pr);
      pg.addColorStop(0, p.color1);
      pg.addColorStop(0.7, p.color2);
      pg.addColorStop(1, '#020617');
      c.fillStyle = pg;
      c.beginPath(); c.arc(px, py, pr, 0, Math.PI * 2); c.fill();
    }

    // Optional Solar Flare at top
    if (th.sunFlare) {
      const sg = c.createRadialGradient(W * 0.5, -H * 0.08, 10, W * 0.5, -H * 0.08, W * 0.85);
      sg.addColorStop(0, 'rgba(255, 250, 205, 0.85)');
      sg.addColorStop(0.32, 'rgba(251, 146, 60, 0.45)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = sg;
      c.fillRect(0, 0, W, H);
    }

    this.cache = off;

    // 3-layer parallax starfield
    this.stars = [];
    for (let i = 0; i < 85; i++) {
      const layer = i % 3;
      this.stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        s: layer === 2 ? 2.2 : layer === 1 ? 1.4 : 0.9,
        v: layer === 2 ? 135 : layer === 1 ? 65 : 24,
        a: layer === 2 ? 0.92 : layer === 1 ? 0.58 : 0.32,
        tw: Math.random() * 6.28
      });
    }

    // Weather particles (embers / snow / spores)
    this.weather = [];
    if (th.weather && th.weather !== 'none') {
      const count = th.weather === 'snow' ? 36 : 28;
      for (let i = 0; i < count; i++) {
        this.weather.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 32,
          vy: th.weather === 'embers' ? 45 + Math.random() * 55 : 55 + Math.random() * 65,
          r: 1.5 + Math.random() * 2.5,
          ph: Math.random() * 6.28
        });
      }
    }
    this.meteors = [];
  },

  draw(ctx, W, H, t, dt) {
    if (!this.cache || this.W !== W || this.H !== H) {
      this.prepare(this.currentId || 'earth', W, H);
    }
    const th = THEMES[this.currentId] || THEMES.earth;

    // 1. Blit pre-rendered backdrop
    ctx.drawImage(this.cache, 0, 0);

    // 2. Live animated Cryo Aurora or Void Vortex
    if (th.aurora) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.16;
      const yBase = H * 0.28 + Math.sin(t * 0.0012) * 28;
      const ag = ctx.createLinearGradient(0, yBase - 60, W, yBase + 80);
      ag.addColorStop(0, '#06b6d4');
      ag.addColorStop(0.5, '#34d399');
      ag.addColorStop(1, '#3b82f6');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      ctx.bezierCurveTo(W * 0.33, yBase - 55, W * 0.66, yBase + 55, W, yBase - 10);
      ctx.lineTo(W, yBase + 90);
      ctx.bezierCurveTo(W * 0.66, yBase + 130, W * 0.33, yBase + 25, 0, yBase + 80);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (th.vortex) {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.32);
      ctx.rotate(t * 0.0005);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.22)';
      ctx.lineWidth = 2;
      for (let r = 30; r <= 150; r += 30) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 1.4);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Scrolling twinkling stars
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      s.y += s.v * dt;
      if (s.y > H) { s.y = -4; s.x = Math.random() * W; }
      ctx.globalAlpha = s.a * (0.72 + 0.28 * Math.sin(t * 0.004 + s.tw));
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;

    // 4. Diagonal shooting stars (like video_1.mp4 & video_2.mp4!)
    if (th.shootStars) {
      if (Math.random() < dt * 0.75 && this.meteors.length < 3) {
        this.meteors.push({
          x: W * (0.25 + Math.random() * 0.85),
          y: Math.random() * H * 0.35,
          vx: -(240 + Math.random() * 140),
          vy: 230 + Math.random() * 140,
          life: 1
        });
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const m = this.meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life -= dt * 1.15;
        if (m.life <= 0) { this.meteors.splice(i, 1); continue; }
        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 0.18, m.y - m.vy * 0.18);
        grad.addColorStop(0, `rgba(255,255,255,${m.life})`);
        grad.addColorStop(0.4, `rgba(125,211,252,${m.life * 0.7})`);
        grad.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 0.18, m.y - m.vy * 0.18);
        ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${m.life})`;
        ctx.beginPath(); ctx.arc(m.x, m.y, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 5. Atmospheric weather (embers / ice snow / alien spores)
    if (this.weather.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.weather.length; i++) {
        const p = this.weather[i];
        p.x += (p.vx + Math.sin(t * 0.002 + p.ph) * 20) * dt;
        p.y += p.vy * dt;
        if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;

        if (th.weather === 'embers') {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.75)' : 'rgba(250, 204, 21, 0.65)';
        } else if (th.weather === 'snow') {
          ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
        } else {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(74, 222, 128, 0.65)' : 'rgba(192, 132, 252, 0.60)';
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Void lightning pulse
    if (th.lightning) {
      if (Math.random() < dt * 0.25) this.lightningAlpha = 0.22;
      if (this.lightningAlpha > 0) {
        ctx.fillStyle = `rgba(192, 132, 252, ${this.lightningAlpha})`;
        ctx.fillRect(0, 0, W, H);
        this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 0.9);
      }
    }
  }
};
