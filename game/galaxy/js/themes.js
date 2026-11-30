const THEMES = {
  lobby: {
    name: 'GALAXY LOBBY',
    bgTop: '#07041a', bgMid: '#160b3d', bgBot: '#050819',
    nebula1: 'rgba(139, 92, 246, 0.30)', nebula2: 'rgba(56, 189, 248, 0.22)',
    weather: 'embers', shootStars: true, streaks: true
  },
  earth_orbit: {
    name: 'EARTH ORBIT',
    bgTop: '#04081c', bgMid: '#121242', bgBot: '#081b44',
    nebula1: 'rgba(99, 102, 241, 0.30)', nebula2: 'rgba(56, 189, 248, 0.24)',
    planet: 'planet_earth', weather: 'none', shootStars: true, streaks: true
  },
  earth_aurora: {
    name: 'STRATOSPHERE AURORA',
    bgTop: '#020b1c', bgMid: '#072a47', bgBot: '#041429',
    nebula1: 'rgba(34, 211, 238, 0.28)', nebula2: 'rgba(52, 211, 153, 0.22)',
    aurora: true, weather: 'snow', shootStars: true, streaks: true
  },
  mars_canyon: {
    name: 'MARS DUST ORBIT',
    bgTop: '#190609', bgMid: '#3c1112', bgBot: '#140609',
    nebula1: 'rgba(239, 68, 68, 0.30)', nebula2: 'rgba(249, 115, 22, 0.24)',
    planet: 'planet_mars', weather: 'embers', shootStars: false, streaks: true
  },
  asteroid_belt: {
    name: 'CRIMSON ASTEROID BELT',
    bgTop: '#1c0606', bgMid: '#431407', bgBot: '#120508',
    nebula1: 'rgba(251, 146, 60, 0.32)', nebula2: 'rgba(220, 38, 38, 0.26)',
    weather: 'embers', shootStars: false, streaks: true
  },
  mercury_solar: {
    name: 'SOLAR CORONA',
    bgTop: '#260c02', bgMid: '#4c1d05', bgBot: '#140804',
    nebula1: 'rgba(251, 146, 60, 0.36)', nebula2: 'rgba(250, 204, 21, 0.24)',
    sunFlare: true, weather: 'embers', shootStars: false, streaks: true
  },
  venus_hive: {
    name: 'TOXIC BIO-HIVE',
    bgTop: '#04140d', bgMid: '#0f3021', bgBot: '#14082a',
    nebula1: 'rgba(34, 197, 94, 0.28)', nebula2: 'rgba(168, 85, 247, 0.24)',
    weather: 'spores', shootStars: false, streaks: true
  },
  void_storm: {
    name: 'VOID SINGULARITY',
    bgTop: '#070214', bgMid: '#210942', bgBot: '#05020d',
    nebula1: 'rgba(192, 132, 252, 0.32)', nebula2: 'rgba(236, 72, 153, 0.22)',
    vortex: true, weather: 'spores', lightning: true, shootStars: true, streaks: true
  }
};

const ThemeRenderer = {
  cache: null,
  currentId: null,
  W: 0, H: 0,
  stars: [],
  streaks: [],
  weather: [],
  meteors: [],
  lightningAlpha: 0,

  prepare(themeId, W, H) {
    this.currentId = themeId;
    this.W = W; this.H = H;
    const th = THEMES[themeId] || THEMES.earth_orbit;

    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const c = off.getContext('2d');

    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.55, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Rich deep-space violet/cyan/crimson nebula clouds (like video_1.mp4!)
    const clouds = [
      { x: W * 0.22, y: H * 0.25, r: W * 0.78, col: th.nebula1 },
      { x: W * 0.78, y: H * 0.62, r: W * 0.72, col: th.nebula2 },
      { x: W * 0.48, y: H * 0.45, r: W * 0.55, col: th.nebula1 }
    ];
    clouds.forEach(cl => {
      const g = c.createRadialGradient(cl.x, cl.y, 10, cl.x, cl.y, cl.r);
      g.addColorStop(0, cl.col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    });

    if (th.sunFlare) {
      const sg = c.createRadialGradient(W * 0.5, -H * 0.08, 12, W * 0.5, -H * 0.08, W * 0.9);
      sg.addColorStop(0, 'rgba(255, 250, 210, 0.85)');
      sg.addColorStop(0.35, 'rgba(251, 146, 60, 0.44)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = sg;
      c.fillRect(0, 0, W, H);
    }

    this.cache = off;

    // 3-layer parallax stars
    this.stars = [];
    for (let i = 0; i < 85; i++) {
      const l = i % 3;
      this.stars.push({
        x: Math.random() * W, y: Math.random() * H,
        s: l === 2 ? 2.2 : l === 1 ? 1.4 : 0.9,
        v: l === 2 ? 150 : l === 1 ? 72 : 26,
        a: l === 2 ? 0.92 : l === 1 ? 0.58 : 0.34,
        tw: Math.random() * 6.28
      });
    }

    // Hyper-speed vertical starlight streaks (exact motion feel of video_1.mp4!)
    this.streaks = [];
    for (let i = 0; i < 18; i++) {
      this.streaks.push({
        x: Math.random() * W,
        y: Math.random() * H,
        len: 16 + Math.random() * 26,
        v: 440 + Math.random() * 280,
        a: 0.14 + Math.random() * 0.22
      });
    }

    this.weather = [];
    if (th.weather && th.weather !== 'none') {
      for (let i = 0; i < 30; i++) {
        this.weather.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 32,
          vy: 48 + Math.random() * 64,
          r: 1.5 + Math.random() * 2.5,
          ph: Math.random() * 6.28
        });
      }
    }
    this.meteors = [];
  },

  draw(ctx, W, H, t, dt) {
    if (!this.cache || this.W !== W || this.H !== H) this.prepare(this.currentId || 'earth_orbit', W, H);
    const th = THEMES[this.currentId] || THEMES.earth_orbit;

    ctx.drawImage(this.cache, 0, 0);

    // Distant scrolling 3D planet backdrop
    if (th.planet && ASSETS[th.planet] && ASSETS[th.planet].complete) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      const py = H * 0.72 + Math.sin(t * 0.0002) * 18;
      const ps = W * 0.85;
      ctx.drawImage(ASSETS[th.planet], W * 0.5 - ps * 0.5, py - ps * 0.35, ps, ps);
      ctx.restore();
    }

    if (th.aurora) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.17;
      const yBase = H * 0.28 + Math.sin(t * 0.0012) * 28;
      const ag = ctx.createLinearGradient(0, yBase - 60, W, yBase + 80);
      ag.addColorStop(0, '#06b6d4'); ag.addColorStop(0.5, '#34d399'); ag.addColorStop(1, '#3b82f6');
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
      ctx.rotate(t * 0.0006);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.25)';
      ctx.lineWidth = 2;
      for (let r = 30; r <= 150; r += 30) {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 1.4); ctx.stroke();
      }
      ctx.restore();
    }

    // Parallax stars
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      s.y += s.v * dt;
      if (s.y > H) { s.y = -4; s.x = Math.random() * W; }
      ctx.globalAlpha = s.a * (0.72 + 0.28 * Math.sin(t * 0.004 + s.tw));
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }

    // High-speed vertical star streaks
    if (th.streaks) {
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < this.streaks.length; i++) {
        const st = this.streaks[i];
        st.y += st.v * dt;
        if (st.y > H + st.len) { st.y = -st.len; st.x = Math.random() * W; }
        ctx.globalAlpha = st.a;
        ctx.beginPath(); ctx.moveTo(st.x, st.y); ctx.lineTo(st.x, st.y - st.len); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Diagonal shooting stars
    if (th.shootStars) {
      if (Math.random() < dt * 0.7 && this.meteors.length < 3) {
        this.meteors.push({
          x: W * (0.25 + Math.random() * 0.85), y: Math.random() * H * 0.35,
          vx: -(240 + Math.random() * 140), vy: 230 + Math.random() * 140, life: 1
        });
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const m = this.meteors[i];
        m.x += m.vx * dt; m.y += m.vy * dt; m.life -= dt * 1.15;
        if (m.life <= 0) { this.meteors.splice(i, 1); continue; }
        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 0.18, m.y - m.vy * 0.18);
        grad.addColorStop(0, `rgba(255,255,255,${m.life})`);
        grad.addColorStop(0.4, `rgba(125,211,252,${m.life * 0.7})`);
        grad.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.strokeStyle = grad; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 0.18, m.y - m.vy * 0.18); ctx.stroke();
      }
      ctx.restore();
    }

    // Weather particles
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
        ctx.fillStyle = th.weather === 'embers'
          ? (i % 2 === 0 ? 'rgba(251, 146, 60, 0.75)' : 'rgba(250, 204, 21, 0.65)')
          : th.weather === 'snow' ? 'rgba(186, 230, 253, 0.78)'
          : (i % 2 === 0 ? 'rgba(74, 222, 128, 0.65)' : 'rgba(192, 132, 252, 0.60)');
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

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
