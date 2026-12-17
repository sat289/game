// Wood Nuts & Bolts 3D: Pin Puzzle
// Watertight Full-Length 3D Beveled Sticks + Zero-Peek Full-Hole Nuts + Rich Animated Studio Background

(function () {
  const STORAGE_KEY = 'wood_nuts_bolts_3d_v9_save';
  const LOGICAL_CX = 200;
  const LOGICAL_CY = 250;
  const WORLD_SCALE = 0.032;
  const HOLE_RADIUS = 11.5;   // holeR = 0.368 world units (crisp open hole socket!)
  const SCREW_RADIUS = 13.5;  // physical bolt collision clearance
  const PLANK_THICKNESS = 0.28;
  const PLANK_STEP_Z = 0.32;  // 0.04 clean separation between stacked wooden sticks

  const BOARD_SKINS = [
    {
      id: 'emerald_studio',
      name: 'Emerald Studio',
      cost: 0,
      c1: '#10B981',
      c3: '#064E3B',
      outerRgb: [0.05, 0.36, 0.30],
      accentRgb: [0.16, 0.78, 0.60],
      frameRgb: [0.03, 0.20, 0.16],
      trimRgb: [0.92, 0.76, 0.38],
      boardRgb: [0.97, 0.92, 0.82],
      boardHex: '#F7EBD1',
      frameHex: '#073329'
    },
    {
      id: 'sapphire_night',
      name: 'Sapphire Lounge',
      cost: 40,
      c1: '#3B82F6',
      c3: '#1E3A8A',
      outerRgb: [0.09, 0.22, 0.48],
      accentRgb: [0.28, 0.56, 0.96],
      frameRgb: [0.05, 0.13, 0.30],
      trimRgb: [0.80, 0.86, 0.94],
      boardRgb: [0.95, 0.93, 0.89],
      boardHex: '#F2EDE3',
      frameHex: '#0D214D'
    },
    {
      id: 'sunset_coral',
      name: 'Coral Sunset',
      cost: 75,
      c1: '#F43F5E',
      c3: '#881337',
      outerRgb: [0.48, 0.13, 0.24],
      accentRgb: [0.98, 0.50, 0.42],
      frameRgb: [0.29, 0.07, 0.14],
      trimRgb: [0.96, 0.76, 0.58],
      boardRgb: [0.98, 0.93, 0.86],
      boardHex: '#FAEDDB',
      frameHex: '#4A1224'
    },
    {
      id: 'royal_violet',
      name: 'Royal Amethyst',
      cost: 120,
      c1: '#8B5CF6',
      c3: '#4C1D95',
      outerRgb: [0.26, 0.14, 0.48],
      accentRgb: [0.64, 0.42, 0.98],
      frameRgb: [0.15, 0.08, 0.30],
      trimRgb: [0.94, 0.82, 0.48],
      boardRgb: [0.96, 0.92, 0.97],
      boardHex: '#F5EBF7',
      frameHex: '#26144D'
    }
  ];

  const SCREW_SKINS = [
    { id: 'brass',   name: 'Golden Brass', cost: 0,   rgb: [0.92, 0.68, 0.18], light: '#FDE68A', mid: '#D49B42', dark: '#8C5819' },
    { id: 'steel',   name: 'Chrome Steel', cost: 40,  rgb: [0.84, 0.88, 0.94], light: '#F8FAFC', mid: '#94A3B8', dark: '#475569' },
    { id: 'ruby',    name: 'Ruby Gold',    cost: 75,  rgb: [0.95, 0.25, 0.38], light: '#FECDD3', mid: '#F43F5E', dark: '#9F1239' },
    { id: 'emerald', name: 'Emerald Gem',  cost: 120, rgb: [0.08, 0.78, 0.52], light: '#A7F3D0', mid: '#10B981', dark: '#065F46' }
  ];

  const defaultSave = {
    unlockedLevel: 1,
    currentLevel: 1,
    stars: {},
    coins: 25,
    tickets: 2,
    musicOn: true,
    sfxOn: true,
    ownedBoardSkins: ['emerald_studio'],
    equippedBoardSkin: 'emerald_studio',
    ownedScrewSkins: ['brass'],
    equippedScrewSkin: 'brass',
    dailyClaimed: false
  };

  let saveData = loadSave();

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = { ...defaultSave, ...JSON.parse(raw) };
        parsed.unlockedLevel = Math.max(1, Math.min(50, Number(parsed.unlockedLevel) || 1));
        return parsed;
      }
    } catch (e) {}
    return { ...defaultSave };
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (e) {}
  }

  // ==================== SCREEN REFERENCES ====================
  const screenLoading = document.getElementById('screen-loading');
  const screenHome = document.getElementById('screen-home');
  const screenPlay = document.getElementById('screen-play');
  const screenMap = document.getElementById('screen-map');

  function showOnlyScreen(target) {
    [screenLoading, screenHome, screenPlay, screenMap].forEach(s => s.classList.remove('active'));
    target.classList.add('active');
    updateAllUI();
  }

  // ==================== 1. LOADING SCREEN SEQUENCE (0% -> 100%) ====================
  function runInitialLoading() {
    const fillEl = document.getElementById('loading-fill');
    const pctEl = document.getElementById('loading-percent-text');
    const statusEl = document.getElementById('loading-status-text');

    const stages = [
      { at: 0,  text: 'Loading 3D Tin Workshop...' },
      { at: 35, text: 'Polishing 3D Nuts & Bolts...' },
      { at: 70, text: 'Preparing 50 Levels...' },
      { at: 95, text: 'Ready to Play!' }
    ];

    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      if (progress > 100) progress = 100;
      fillEl.style.width = `${progress}%`;
      pctEl.textContent = `${progress}%`;
      for (const st of stages) {
        if (progress >= st.at) statusEl.textContent = st.text;
      }
      if (progress >= 100) {
        clearInterval(interval);
        setTimeout(() => showOnlyScreen(screenHome), 160);
      }
    }, 35);
  }

  // ==================== 2. START MENU & STRICT STEP-BY-STEP 50-LEVEL SELECTOR ====================
  const hudLevelTitle = document.getElementById('hud-level-title');
  const dotStage1 = document.getElementById('dot-stage-1');
  const dotStage2 = document.getElementById('dot-stage-2');
  const hudTimer = document.getElementById('hud-timer');
  const hudCoins = document.getElementById('hud-coins');
  const hudTickets = document.getElementById('hud-tickets');

  const toastMsg = document.getElementById('toast-msg');
  const mapToast = document.getElementById('map-toast');
  const stepBanner = document.getElementById('step-banner');
  const hardSideBadge = document.getElementById('hard-side-badge');

  const modalUnlock = document.getElementById('modal-unlock-hole');
  const modalPause = document.getElementById('modal-pause');
  const modalWorkshop = document.getElementById('modal-workshop');
  const modalDaily = document.getElementById('modal-daily');
  const modalTimeup = document.getElementById('modal-timeup');

  let gameState = null;
  let undoStack = [];
  let timerInterval = null;
  let toastTimeout = null;
  let mapToastTimeout = null;
  let currentMapRange = 'all';

  function showToast(text) {
    toastMsg.textContent = text;
    toastMsg.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastMsg.classList.add('hidden'), 1450);
  }

  function showMapToast(text) {
    mapToast.textContent = text;
    mapToast.classList.remove('hidden');
    clearTimeout(mapToastTimeout);
    mapToastTimeout = setTimeout(() => mapToast.classList.add('hidden'), 1750);
  }

  function updateAllUI() {
    const totalStars = Object.values(saveData.stars).reduce((a, b) => a + b, 0);

    document.getElementById('home-coins').textContent = saveData.coins;
    document.getElementById('home-tickets').textContent = saveData.tickets;
    document.getElementById('home-unlocked-lvl').textContent = `Level ${saveData.unlockedLevel} / 50`;
    document.getElementById('home-total-stars').textContent = `${totalStars} / 150 ★`;
    document.getElementById('btn-start-lvl-tag').textContent = `LEVEL ${saveData.unlockedLevel}`;
    document.getElementById('btn-home-sound').textContent = (saveData.musicOn || saveData.sfxOn) ? '🔊' : '🔇';
    document.getElementById('daily-dot').classList.toggle('hidden', saveData.dailyClaimed);

    hudCoins.textContent = saveData.coins;
    hudTickets.textContent = saveData.tickets;
    document.getElementById('map-coins').textContent = saveData.coins;
    document.getElementById('btn-map-next').textContent = `PLAY LEVEL ${saveData.unlockedLevel}`;

    if (gameState) {
      hudLevelTitle.textContent = `LEVEL ${gameState.level}`;
      dotStage1.classList.toggle('active', gameState.stage >= 1);
      dotStage2.classList.toggle('active', gameState.stage >= 2);
      hudTimer.textContent = formatTime(gameState.timeLeft);
      hudTimer.classList.toggle('low', gameState.timeLeft <= 20);
      hardSideBadge.classList.toggle('hidden', gameState.stage !== 2);
    }

    document.getElementById('btn-screwdriver').classList.toggle('active-tool', !!(gameState && gameState.activeTool === 'screwdriver'));
    document.getElementById('btn-hammer').classList.toggle('active-tool', !!(gameState && gameState.activeTool === 'hammer'));

    document.getElementById('btn-toggle-music').textContent = `🎵 Music: ${saveData.musicOn ? 'ON' : 'OFF'}`;
    document.getElementById('btn-toggle-sfx').textContent = `🔊 Sounds: ${saveData.sfxOn ? 'ON' : 'OFF'}`;
    window.woodSound.musicOn = saveData.musicOn;
    window.woodSound.sfxOn = saveData.sfxOn;
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  document.getElementById('btn-start-play').addEventListener('click', () => {
    window.woodSound.init();
    startStage(saveData.unlockedLevel, 1);
  });

  document.getElementById('btn-start-levels').addEventListener('click', () => {
    window.woodSound.init();
    openLevelsScreen(false);
  });

  document.getElementById('btn-home-sound').addEventListener('click', () => {
    const nextState = !(saveData.musicOn || saveData.sfxOn);
    saveData.musicOn = nextState;
    saveData.sfxOn = nextState;
    persistSave();
    window.woodSound.init();
    updateAllUI();
  });

  document.querySelectorAll('.range-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.range-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentMapRange = tab.dataset.range;
      renderLevelsGrid();
    });
  });

  function openLevelsScreen(justCompleted = false) {
    clearInterval(timerInterval);
    showOnlyScreen(screenMap);
    const ribbon = document.getElementById('map-ribbon');
    ribbon.querySelector('span').textContent = justCompleted
      ? `LEVEL ${Math.max(1, saveData.unlockedLevel - 1)} COMPLETED!`
      : 'LEVELS (1–50)';
    renderLevelsGrid();
  }

  function renderLevelsGrid() {
    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';

    let startLvl = 1, endLvl = 50;
    if (currentMapRange !== 'all') {
      const parts = currentMapRange.split('-').map(Number);
      startLvl = parts[0];
      endLvl = parts[1];
    }

    for (let lvl = startLvl; lvl <= endLvl; lvl++) {
      const unlocked = lvl <= saveData.unlockedLevel;
      const stars = saveData.stars[lvl] || 0;
      const isCompleted = stars > 0 || lvl < saveData.unlockedLevel;
      const isCurrent = lvl === saveData.unlockedLevel;

      const node = document.createElement('button');
      node.type = 'button';
      node.className = 'stone-node' + (!unlocked ? ' locked' : '') + (isCompleted ? ' completed' : '') + (isCurrent ? ' current' : '');

      const subHtml = !unlocked
        ? `<span class="node-lock-sub">🔒</span>`
        : stars > 0
          ? `<span class="node-stars">${'★'.repeat(stars)}</span>`
          : `<span class="node-play-sub">${isCurrent ? '▶ PLAY' : 'PLAY'}</span>`;

      node.innerHTML = `<span>${lvl}</span>${subHtml}`;
      node.addEventListener('click', () => {
        window.woodSound.init();
        if (unlocked) {
          startStage(lvl, 1);
        } else {
          window.woodSound.playBlocked();
          node.classList.remove('shake');
          void node.offsetWidth;
          node.classList.add('shake');
          showMapToast(`Locked! Complete Level ${saveData.unlockedLevel} first`);
        }
      });

      grid.appendChild(node);
    }

    const scrollBox = document.getElementById('map-scroll');
    if (scrollBox) scrollBox.scrollTop = 0;
  }

  // ==================== 3. HYBRID 3D WEBGL + 2D FALLBACK ENGINE ====================
  const boardStage = document.getElementById('board-stage');
  const glCanvas = document.getElementById('webgl-canvas');
  const fbCanvas = document.getElementById('fallback-canvas');
  const fbCtx = fbCanvas.getContext('2d');

  let gl = null;
  try {
    gl = glCanvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true }) ||
         glCanvas.getContext('experimental-webgl');
  } catch (e) {
    gl = null;
  }

  const Mat4 = {
    identity() { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); },
    multiply(a, b) {
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          out[c * 4 + r] =
            a[0 * 4 + r] * b[c * 4 + 0] +
            a[1 * 4 + r] * b[c * 4 + 1] +
            a[2 * 4 + r] * b[c * 4 + 2] +
            a[3 * 4 + r] * b[c * 4 + 3];
        }
      }
      return out;
    },
    perspective(fovRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovRad / 2);
      const nf = 1 / (near - far);
      return new Float32Array([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0]);
    },
    translate(m, x, y, z) {
      const t = Mat4.identity();
      t[12] = x; t[13] = y; t[14] = z;
      return Mat4.multiply(m, t);
    },
    rotateX(m, rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      return Mat4.multiply(m, new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]));
    },
    rotateY(m, rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      return Mat4.multiply(m, new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]));
    },
    rotateZ(m, rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      return Mat4.multiply(m, new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]));
    },
    scale(m, sx, sy, sz) {
      return Mat4.multiply(m, new Float32Array([sx,0,0,0, 0,sy,0,0, 0,0,sz,0, 0,0,0,1]));
    },
    invert(m) {
      const out = new Float32Array(16);
      const m00=m[0],m01=m[1],m02=m[2],m03=m[3], m10=m[4],m11=m[5],m12=m[6],m13=m[7];
      const m20=m[8],m21=m[9],m22=m[10],m23=m[11], m30=m[12],m31=m[13],m32=m[14],m33=m[15];
      const b00=m00*m11-m01*m10, b01=m00*m12-m02*m10, b02=m00*m13-m03*m10;
      const b03=m01*m12-m02*m11, b04=m01*m13-m03*m11, b05=m02*m13-m03*m12;
      const b06=m20*m31-m21*m30, b07=m20*m32-m22*m30, b08=m20*m33-m23*m30;
      const b09=m21*m32-m22*m31, b10=m21*m33-m23*m31, b11=m22*m33-m23*m32;
      let det = b00*b11 - b01*b10 + b02*b09 + b03*b08 - b04*b07 + b05*b06;
      if (!det) return Mat4.identity();
      det = 1.0 / det;
      out[0]=(m11*b11-m12*b10+m13*b09)*det; out[1]=(m02*b10-m01*b11-m03*b09)*det;
      out[2]=(m31*b05-m32*b04+m33*b03)*det; out[3]=(m22*b04-m21*b05-m23*b03)*det;
      out[4]=(m12*b08-m10*b11-m13*b07)*det; out[5]=(m00*b11-m02*b08+m03*b07)*det;
      out[6]=(m32*b02-m30*b05-m33*b01)*det; out[7]=(m20*b05-m22*b02+m23*b01)*det;
      out[8]=(m10*b10-m11*b08+m13*b06)*det; out[9]=(m01*b08-m00*b10-m03*b06)*det;
      out[10]=(m30*b04-m31*b02+m33*b00)*det; out[11]=(m21*b02-m20*b04-m23*b00)*det;
      out[12]=(m11*b07-m10*b09-m12*b06)*det; out[13]=(m00*b09-m01*b07+m02*b06)*det;
      out[14]=(m31*b01-m30*b03-m32*b00)*det; out[15]=(m20*b03-m21*b01+m22*b00)*det;
      return out;
    },
    transformVec4(m, v) {
      const x=v[0],y=v[1],z=v[2],w=v[3];
      return [
        m[0]*x+m[4]*y+m[8]*z+m[12]*w,
        m[1]*x+m[5]*y+m[9]*z+m[13]*w,
        m[2]*x+m[6]*y+m[10]*z+m[14]*w,
        m[3]*x+m[7]*y+m[11]*z+m[15]*w
      ];
    }
  };

  const VS_SRC = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    uniform mat4 uProj;
    uniform mat4 uView;
    uniform mat4 uModel;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec3 vLocalPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vLocalPos = aPos;
      vNormal = normalize(mat3(uModel) * aNorm);
      gl_Position = uProj * uView * wp;
    }
  `;

  // Rich Upgraded Fragment Shader:
  // uPattern 1.0 = Lacquered 3D Hardwood Stick Grain
  // uPattern 2.0 = Animated Studio Backdrop (spotlight + diagonal satin rays + drifting soft bokeh orbs + subtle grid)
  // uPattern 3.0 = Crafted Cream-Maple Studio Pegboard Card (whisper-light wood grain + soft inner border bevel)
  const FS_SRC = `
    precision mediump float;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec3 vLocalPos;
    uniform vec3 uColor;
    uniform vec3 uAccent;
    uniform float uPattern;
    uniform float uMetalness;
    uniform float uAlpha;
    uniform float uTime;
    uniform vec3 uLightDir;

    void main() {
      vec3 N = normalize(vNormal);
      vec3 L = normalize(uLightDir);
      vec3 V = normalize(vec3(0.0, 0.0, 32.0) - vWorldPos);
      vec3 H = normalize(L + V);

      vec3 baseCol = uColor;

      if (uPattern > 0.5 && uPattern < 1.5) {
        // Rich warm hardwood stick grain + longitudinal satin sheen
        float warp = sin(vLocalPos.x * 2.4) * 1.4 + sin(vLocalPos.x * 5.8 + 1.2) * 0.45;
        float ring = sin((vLocalPos.y * 15.0) + warp) * 0.5 + 0.5;
        float fine = sin(vLocalPos.y * 46.0 + vLocalPos.x * 1.1) * 0.5 + 0.5;
        float grain = (ring * 0.65 + fine * 0.35 - 0.5) * 0.14;
        float edgeGlow = smoothstep(0.32, 0.56, abs(vLocalPos.y)) * 0.04;
        baseCol = clamp(baseCol + vec3(grain + edgeGlow), 0.0, 1.0);
      } else if (uPattern > 1.5 && uPattern < 2.5) {
        // Rich Animated Studio Backdrop
        vec2 p = vWorldPos.xy;
        float dist = length(p * vec2(0.95, 0.78));
        float spotlight = smoothstep(13.5, 0.0, dist);
        vec3 bg = mix(uColor * 0.68, mix(uColor, uAccent, 0.42), spotlight);

        // Soft drifting diagonal satin studio rays
        float rayCoord = p.x * 0.32 + p.y * 0.18 - uTime * 0.12;
        float ray = pow(max(0.0, sin(rayCoord)), 4.0) * 0.09;
        bg += uAccent * ray;

        // Subtle architectural studio blueprint grid fading near board
        float gx = smoothstep(0.962, 1.0, abs(sin(p.x * 1.45)));
        float gy = smoothstep(0.962, 1.0, abs(sin(p.y * 1.45)));
        float gridMask = smoothstep(3.5, 8.5, dist);
        bg += vec3(1.0) * max(gx, gy) * 0.055 * gridMask;

        // Soft drifting bokeh light orbs
        float b1 = smoothstep(2.6, 0.0, length(p - vec2(-4.8 + sin(uTime * 0.28) * 0.8, 5.2 + cos(uTime * 0.22) * 0.7)));
        float b2 = smoothstep(3.2, 0.0, length(p - vec2(4.9 + cos(uTime * 0.24) * 0.9, -4.6 + sin(uTime * 0.31) * 0.8)));
        float b3 = smoothstep(2.1, 0.0, length(p - vec2(-5.2 + cos(uTime * 0.33) * 0.6, -3.5 + sin(uTime * 0.25) * 0.9)));
        float b4 = smoothstep(2.5, 0.0, length(p - vec2(4.5 + sin(uTime * 0.21) * 0.7, 5.8 + cos(uTime * 0.27) * 0.6)));
        bg += mix(uAccent, vec3(1.0, 0.96, 0.85), 0.35) * (b1 * 0.22 + b2 * 0.20 + b3 * 0.15 + b4 * 0.18);

        gl_FragColor = vec4(clamp(bg, 0.0, 1.0), 1.0);
        return;
      } else if (uPattern > 2.5) {
        // Crafted Warm Ivory-Maple Pegboard Surface
        float maple = sin(vLocalPos.y * 10.5 + sin(vLocalPos.x * 1.4) * 0.9) * 0.5 + 0.5;
        float fineM = sin(vLocalPos.y * 34.0) * 0.5 + 0.5;
        float gVal = (maple * 0.6 + fineM * 0.4 - 0.5) * 0.032;

        // Subtle inner satin ambient-occlusion bevel near the rounded border
        float ex = abs(vLocalPos.x) / 4.10;
        float ey = abs(vLocalPos.y) / 5.30;
        float edgeShade = smoothstep(0.76, 1.0, max(ex, ey)) * 0.075;

        // Micro dot studio pegboard pattern
        vec2 cell = fract(vLocalPos.xy * 1.55) - 0.5;
        float dotP = smoothstep(0.08, 0.04, length(cell)) * 0.03;

        baseCol = clamp(baseCol + vec3(gVal) - vec3(edgeShade + dotP), 0.0, 1.0);
      }

      float diff = max(dot(N, L), 0.0);
      float specPower = mix(26.0, 68.0, uMetalness);
      float specStrength = mix(0.22, 0.85, uMetalness);
      float spec = pow(max(dot(N, H), 0.0), specPower) * specStrength;

      vec3 ambient = baseCol * 0.58;
      vec3 lit = baseCol * diff * 0.58 + vec3(1.0, 0.98, 0.92) * spec;

      gl_FragColor = vec4(clamp(ambient + lit, 0.0, 1.0), uAlpha);
    }
  `;

  let glProg = null;
  let useWebGL = false;
  let attribs = {};
  let uniforms = {};
  let staticMeshes = {};
  let plankMeshCache = {};
  let startClock = performance.now();

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
    return sh;
  }

  function initWebGL() {
    if (!gl) return;
    try {
      const vs = compileShader(gl.VERTEX_SHADER, VS_SRC);
      const fs = compileShader(gl.FRAGMENT_SHADER, FS_SRC);
      if (!vs || !fs) return;
      glProg = gl.createProgram();
      gl.attachShader(glProg, vs);
      gl.attachShader(glProg, fs);
      gl.linkProgram(glProg);
      if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) return;
      gl.useProgram(glProg);

      attribs.aPos = gl.getAttribLocation(glProg, 'aPos');
      attribs.aNorm = gl.getAttribLocation(glProg, 'aNorm');

      uniforms.uProj = gl.getUniformLocation(glProg, 'uProj');
      uniforms.uView = gl.getUniformLocation(glProg, 'uView');
      uniforms.uModel = gl.getUniformLocation(glProg, 'uModel');
      uniforms.uColor = gl.getUniformLocation(glProg, 'uColor');
      uniforms.uAccent = gl.getUniformLocation(glProg, 'uAccent');
      uniforms.uPattern = gl.getUniformLocation(glProg, 'uPattern');
      uniforms.uMetalness = gl.getUniformLocation(glProg, 'uMetalness');
      uniforms.uAlpha = gl.getUniformLocation(glProg, 'uAlpha');
      uniforms.uTime = gl.getUniformLocation(glProg, 'uTime');
      uniforms.uLightDir = gl.getUniformLocation(glProg, 'uLightDir');

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      buildStaticPrimitives();
      useWebGL = true;
    } catch (e) {
      useWebGL = false;
    }
  }

  function uploadGeometry(positions, normals) {
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);

    return { posBuf, normBuf, count: positions.length / 3 };
  }

  function pushQuad(pos, norm, p1, p2, p3, p4, n) {
    pos.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
    for (let i = 0; i < 6; i++) norm.push(...n);
  }

  function pushTri(pos, norm, p1, p2, p3, n) {
    pos.push(...p1, ...p2, ...p3);
    for (let i = 0; i < 3; i++) norm.push(...n);
  }

  function createBoxGeo(w, h, d) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const p = [], n = [];
    pushQuad(p, n, [-hw,-hh,hd], [hw,-hh,hd], [hw,hh,hd], [-hw,hh,hd], [0,0,1]);
    pushQuad(p, n, [hw,-hh,-hd], [-hw,-hh,-hd], [-hw,hh,-hd], [hw,hh,-hd], [0,0,-1]);
    pushQuad(p, n, [-hw,hh,hd], [hw,hh,hd], [hw,hh,-hd], [-hw,hh,-hd], [0,1,0]);
    pushQuad(p, n, [-hw,-hh,-hd], [hw,-hh,-hd], [hw,-hh,hd], [-hw,-hh,hd], [0,-1,0]);
    pushQuad(p, n, [hw,-hh,hd], [hw,-hh,-hd], [hw,hh,-hd], [hw,hh,hd], [1,0,0]);
    pushQuad(p, n, [-hw,-hh,-hd], [-hw,-hh,hd], [-hw,hh,hd], [-hw,hh,-hd], [-1,0,0]);
    return uploadGeometry(p, n);
  }

  function createRoundedBoardGeo(w, h, r, d) {
    const hw = w / 2 - r;
    const hh = h / 2 - r;
    const pts = [];
    const cornerSegs = 12;
    const corners = [
      [hw, hh, 0, Math.PI / 2],
      [-hw, hh, Math.PI / 2, Math.PI],
      [-hw, -hh, Math.PI, Math.PI * 1.5],
      [hw, -hh, Math.PI * 1.5, Math.PI * 2]
    ];
    for (const [cx, cy, aStart, aEnd] of corners) {
      for (let i = 0; i <= cornerSegs; i++) {
        const a = aStart + (i / cornerSegs) * (aEnd - aStart);
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
    }

    const p = [], n = [];
    const hz = d / 2;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      pushTri(p, n, [0, 0, hz], [x0, y0, hz], [x1, y1, hz], [0, 0, 1]);
      pushTri(p, n, [0, 0, -hz], [x1, y1, -hz], [x0, y0, -hz], [0, 0, -1]);
      const dx = x1 - x0, dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      pushQuad(p, n, [x0, y0, -hz], [x1, y1, -hz], [x1, y1, hz], [x0, y0, hz], [dy / len, -dx / len, 0]);
    }
    return uploadGeometry(p, n);
  }

  function createCylinderGeo(rTop, rBot, height, sides) {
    const p = [], n = [];
    const hz = height / 2;
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);

      pushTri(p, n, [0, 0, hz], [rTop * c0, rTop * s0, hz], [rTop * c1, rTop * s1, hz], [0, 0, 1]);
      pushTri(p, n, [0, 0, -hz], [rBot * c1, rBot * s1, -hz], [rBot * c0, rBot * s0, -hz], [0, 0, -1]);
      const nx = Math.cos((a0 + a1) * 0.5);
      const ny = Math.sin((a0 + a1) * 0.5);
      pushQuad(p, n, [rBot*c0, rBot*s0, -hz], [rBot*c1, rBot*s1, -hz], [rTop*c1, rTop*s1, hz], [rTop*c0, rTop*s0, hz], [nx, ny, 0]);
    }
    return uploadGeometry(p, n);
  }

  function createRingGeo(rIn, rOut, height, sides) {
    const p = [], n = [];
    const hz = height / 2;
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);

      pushQuad(p, n, [rIn*c0, rIn*s0, hz], [rOut*c0, rOut*s0, hz], [rOut*c1, rOut*s1, hz], [rIn*c1, rIn*s1, hz], [0,0,1]);
      pushQuad(p, n, [rOut*c0, rOut*s0, -hz], [rOut*c1, rOut*s1, -hz], [rOut*c1, rOut*s1, hz], [rOut*c0, rOut*s0, hz], [c0,s0,0]);
      pushQuad(p, n, [rIn*c1, rIn*s1, -hz], [rIn*c0, rIn*s0, -hz], [rIn*c0, rIn*s0, hz], [rIn*c1, rIn*s1, hz], [-c0,-s0,0]);
    }
    return uploadGeometry(p, n);
  }

  // ==================== EXACT WATERTIGHT 3D STICK GEOMETRY (ZERO MISSING CHUNKS!) ====================
  // Constructs exact CCW corner-included cell boundaries per hole + seamless continuous stadium side wall & bevel.
  function getOrCreate3DPlankGeo(plank) {
    if (!useWebGL) return null;
    const key = `${Math.round(plank.len)}_${plank.width}_${plank.holes.map(h => Math.round(h.lx)).join(',')}`;
    if (plankMeshCache[key]) return plankMeshCache[key];

    const wLen = plank.len * WORLD_SCALE;
    const R = (plank.width * 0.5) * WORLD_SCALE;
    const bevel = 0.042;
    const R_top = Math.max(0.2, R - bevel);
    const rHole = HOLE_RADIUS * WORLD_SCALE;
    const H = PLANK_THICKNESS;
    const CAP_SEGS = 24;
    const RAIL_STEP = 0.35;

    const p = [], n = [];
    const holeXs = plank.holes.map(h => h.lx * WORLD_SCALE);
    const m = holeXs.length;

    function addLinePts(lst, x0, y0, x1, y1) {
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(1, Math.ceil(dist / RAIL_STEP));
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        lst.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
      }
    }

    function buildCellPoly(idx, radiusY) {
      const hx = holeXs[idx];
      const hasLeft = (idx === 0);
      const hasRight = (idx === m - 1);
      const xMin = hasLeft ? -radiusY : (holeXs[idx - 1] + hx) * 0.5;
      const xMax = hasRight ? wLen + radiusY : (hx + holeXs[idx + 1]) * 0.5;
      const outer = [];

      // 1. Right boundary (CCW: bottom -> top)
      if (hasRight) {
        for (let k = 0; k < CAP_SEGS; k++) {
          const a = -Math.PI / 2 + (k / CAP_SEGS) * Math.PI;
          outer.push([wLen + radiusY * Math.cos(a), radiusY * Math.sin(a)]);
        }
      } else {
        addLinePts(outer, xMax, -radiusY, xMax, radiusY);
      }

      // 2. Top straight rail (right -> left)
      const xTopR = hasRight ? wLen : xMax;
      const xTopL = hasLeft ? 0 : xMin;
      addLinePts(outer, xTopR, radiusY, xTopL, radiusY);

      // 3. Left boundary (top -> bottom)
      if (hasLeft) {
        for (let k = 0; k < CAP_SEGS; k++) {
          const a = Math.PI / 2 + (k / CAP_SEGS) * Math.PI;
          outer.push([radiusY * Math.cos(a), radiusY * Math.sin(a)]);
        }
      } else {
        addLinePts(outer, xMin, radiusY, xMin, -radiusY);
      }

      // 4. Bottom straight rail (left -> right)
      const xBotL = hasLeft ? 0 : xMin;
      const xBotR = hasRight ? wLen : xMax;
      addLinePts(outer, xBotL, -radiusY, xBotR, -radiusY);

      return outer;
    }

    // Build Top Face (z = H using R_top for clean 45-deg bevel), Bottom Face (z = 0 using R), and Inner Hole Walls
    for (let i = 0; i < m; i++) {
      const hx = holeXs[i];
      const topPoly = buildCellPoly(i, R_top);
      const botPoly = buildCellPoly(i, R);

      // Top face (CCW facing +Z)
      for (let k = 0; k < topPoly.length; k++) {
        const [ox0, oy0] = topPoly[k];
        const [ox1, oy1] = topPoly[(k + 1) % topPoly.length];
        const a0 = Math.atan2(oy0, ox0 - hx);
        const a1 = Math.atan2(oy1, ox1 - hx);
        const ix0 = hx + rHole * Math.cos(a0);
        const iy0 = rHole * Math.sin(a0);
        const ix1 = hx + rHole * Math.cos(a1);
        const iy1 = rHole * Math.sin(a1);

        pushQuad(p, n, [ix0, iy0, H], [ox0, oy0, H], [ox1, oy1, H], [ix1, iy1, H], [0, 0, 1]);

        // Inner cylindrical hole wall (facing inward toward hole center)
        const inNx = -Math.cos((a0 + a1) * 0.5);
        const inNy = -Math.sin((a0 + a1) * 0.5);
        pushQuad(p, n, [ix1, iy1, 0], [ix0, iy0, 0], [ix0, iy0, H], [ix1, iy1, H], [inNx, inNy, 0]);
      }

      // Bottom face (CW facing -Z)
      for (let k = 0; k < botPoly.length; k++) {
        const [ox0, oy0] = botPoly[k];
        const [ox1, oy1] = botPoly[(k + 1) % botPoly.length];
        const a0 = Math.atan2(oy0, ox0 - hx);
        const a1 = Math.atan2(oy1, ox1 - hx);
        const ix0 = hx + rHole * Math.cos(a0);
        const iy0 = rHole * Math.sin(a0);
        const ix1 = hx + rHole * Math.cos(a1);
        const iy1 = rHole * Math.sin(a1);

        pushQuad(p, n, [ix1, iy1, 0], [ox1, oy1, 0], [ox0, oy0, 0], [ix0, iy0, 0], [0, 0, -1]);
      }
    }

    // Build ONE UNBROKEN continuous outer perimeter side wall + crisp 45° top bevel around the whole stick!
    const perim = [];
    // Right semicircle (-PI/2 -> +PI/2)
    for (let k = 0; k <= CAP_SEGS; k++) {
      const a = -Math.PI / 2 + (k / CAP_SEGS) * Math.PI;
      const nx = Math.cos(a), ny = Math.sin(a);
      perim.push({ wx: wLen + R * nx, wy: R * ny, tx: wLen + R_top * nx, ty: R_top * ny, nx, ny });
    }
    // Top rail (wLen -> 0)
    perim.push({ wx: wLen, wy: R, tx: wLen, ty: R_top, nx: 0, ny: 1 });
    perim.push({ wx: 0, wy: R, tx: 0, ty: R_top, nx: 0, ny: 1 });
    // Left semicircle (+PI/2 -> +3*PI/2)
    for (let k = 0; k <= CAP_SEGS; k++) {
      const a = Math.PI / 2 + (k / CAP_SEGS) * Math.PI;
      const nx = Math.cos(a), ny = Math.sin(a);
      perim.push({ wx: R * nx, wy: R * ny, tx: R_top * nx, ty: R_top * ny, nx, ny });
    }
    // Bottom rail (0 -> wLen)
    perim.push({ wx: 0, wy: -R, tx: 0, ty: -R_top, nx: 0, ny: -1 });
    perim.push({ wx: wLen, wy: -R, tx: wLen, ty: -R_top, nx: 0, ny: -1 });

    for (let k = 0; k < perim.length; k++) {
      const v0 = perim[k];
      const v1 = perim[(k + 1) % perim.length];
      if (Math.hypot(v1.wx - v0.wx, v1.wy - v0.wy) < 1e-5) continue;

      const avgNx = (v0.nx + v1.nx) * 0.5;
      const avgNy = (v0.ny + v1.ny) * 0.5;
      const nLen = Math.hypot(avgNx, avgNy) || 1;
      const sx = avgNx / nLen, sy = avgNy / nLen;

      // Solid vertical outer side wall (z: 0 -> H - bevel)
      pushQuad(p, n, [v0.wx, v0.wy, 0], [v1.wx, v1.wy, 0], [v1.wx, v1.wy, H - bevel], [v0.wx, v0.wy, H - bevel], [sx, sy, 0]);
      // Crisp 45-degree specular bevel (z: H - bevel -> H) connecting R -> R_top seamlessly!
      pushQuad(p, n, [v0.wx, v0.wy, H - bevel], [v1.wx, v1.wy, H - bevel], [v1.tx, v1.ty, H], [v0.tx, v0.ty, H], [sx * 0.707, sy * 0.707, 0.707]);
    }

    const geo = uploadGeometry(p, n);
    plankMeshCache[key] = geo;
    return geo;
  }

  function buildStaticPrimitives() {
    staticMeshes.box = createBoxGeo(1, 1, 1);
    staticMeshes.boardCard = createRoundedBoardGeo(8.2, 10.6, 0.55, 0.24);
    staticMeshes.boardTrim = createRoundedBoardGeo(8.36, 10.76, 0.60, 0.21);
    staticMeshes.boardFrame = createRoundedBoardGeo(8.72, 11.12, 0.70, 0.22);
    staticMeshes.disc = createCylinderGeo(1, 1, 1, 32);
    staticMeshes.hexNut = createCylinderGeo(1, 1, 1, 6);
    staticMeshes.ring = createRingGeo(0.90, 1.07, 1, 32);
    staticMeshes.glowRing = createRingGeo(0.95, 1.24, 1, 32);
    staticMeshes.threadRing = createRingGeo(0.85, 1.08, 1, 24);
  }

  initWebGL();

  if (!useWebGL) {
    glCanvas.classList.add('hidden');
    fbCanvas.classList.remove('hidden');
  }

  function syncViewportDimensions() {
    const rect = boardStage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (useWebGL) {
      if (glCanvas.width !== targetW || glCanvas.height !== targetH) {
        glCanvas.width = targetW;
        glCanvas.height = targetH;
      }
      gl.viewport(0, 0, targetW, targetH);
    } else {
      if (fbCanvas.width !== targetW || fbCanvas.height !== targetH) {
        fbCanvas.width = targetW;
        fbCanvas.height = targetH;
      }
    }
    return true;
  }

  function toWorldX(lx) { return (lx - LOGICAL_CX) * WORLD_SCALE; }
  function toWorldY(ly) { return -(ly - LOGICAL_CY) * WORLD_SCALE; }

  // ==================== WORKSHOP & DAILY GIFT MODALS ====================
  document.getElementById('btn-open-workshop').addEventListener('click', () => {
    window.woodSound.init();
    renderWorkshop();
    modalWorkshop.classList.remove('hidden');
  });

  document.getElementById('btn-close-workshop').addEventListener('click', () => {
    modalWorkshop.classList.add('hidden');
  });

  function renderWorkshop() {
    const boardGrid = document.getElementById('board-skins-grid');
    boardGrid.innerHTML = '';
    BOARD_SKINS.forEach(skin => {
      const owned = saveData.ownedBoardSkins.includes(skin.id);
      const equipped = saveData.equippedBoardSkin === skin.id;
      const card = document.createElement('div');
      card.className = 'skin-card' + (equipped ? ' equipped' : '');
      card.innerHTML = `
        <div class="skin-swatch" style="background: linear-gradient(90deg, ${skin.c1}, ${skin.c3});"></div>
        <span>${skin.name}</span>
        <span>${equipped ? '✓ EQUIPPED' : owned ? 'EQUIP' : `🪙 ${skin.cost}`}</span>
      `;
      card.addEventListener('click', () => {
        if (owned) {
          saveData.equippedBoardSkin = skin.id;
        } else if (saveData.coins >= skin.cost) {
          saveData.coins -= skin.cost;
          saveData.ownedBoardSkins.push(skin.id);
          saveData.equippedBoardSkin = skin.id;
          window.woodSound.playVictory();
        } else {
          showToast(`Need ${skin.cost} coins!`);
          return;
        }
        persistSave();
        updateAllUI();
        renderWorkshop();
      });
      boardGrid.appendChild(card);
    });

    const screwGrid = document.getElementById('screw-skins-grid');
    screwGrid.innerHTML = '';
    SCREW_SKINS.forEach(skin => {
      const owned = saveData.ownedScrewSkins.includes(skin.id);
      const equipped = saveData.equippedScrewSkin === skin.id;
      const card = document.createElement('div');
      card.className = 'skin-card' + (equipped ? ' equipped' : '');
      card.innerHTML = `
        <div class="skin-swatch" style="background: radial-gradient(circle, ${skin.light}, ${skin.mid}, ${skin.dark});"></div>
        <span>${skin.name}</span>
        <span>${equipped ? '✓ EQUIPPED' : owned ? 'EQUIP' : `🪙 ${skin.cost}`}</span>
      `;
      card.addEventListener('click', () => {
        if (owned) {
          saveData.equippedScrewSkin = skin.id;
        } else if (saveData.coins >= skin.cost) {
          saveData.coins -= skin.cost;
          saveData.ownedScrewSkins.push(skin.id);
          saveData.equippedScrewSkin = skin.id;
          window.woodSound.playVictory();
        } else {
          showToast(`Need ${skin.cost} coins!`);
          return;
        }
        persistSave();
        updateAllUI();
        renderWorkshop();
      });
      screwGrid.appendChild(card);
    });
  }

  document.getElementById('btn-open-daily').addEventListener('click', () => {
    window.woodSound.init();
    const btnClaim = document.getElementById('btn-claim-daily');
    const desc = document.getElementById('daily-desc');
    if (saveData.dailyClaimed) {
      desc.innerHTML = 'You have already claimed today&apos;s Gift Chest! Come back tomorrow for more Coins &amp; Tickets.';
      btnClaim.textContent = 'CLAIMED ✓';
    } else {
      desc.innerHTML = 'Claim your daily starter reward: <strong>+35 🪙</strong> &amp; <strong>+1 🎫</strong>!';
      btnClaim.textContent = 'CLAIM REWARD';
    }
    modalDaily.classList.remove('hidden');
  });

  document.getElementById('btn-close-daily').addEventListener('click', () => modalDaily.classList.add('hidden'));

  document.getElementById('btn-claim-daily').addEventListener('click', () => {
    if (saveData.dailyClaimed) {
      modalDaily.classList.add('hidden');
      return;
    }
    saveData.dailyClaimed = true;
    saveData.coins += 35;
    saveData.tickets += 1;
    persistSave();
    window.woodSound.playVictory();
    updateAllUI();
    modalDaily.classList.add('hidden');
  });

  // ==================== LEVEL & STAGE INITIALIZATION ====================
  function startStage(levelNum, stageNum) {
    const requestedLevel = Math.max(1, Math.min(50, Number(levelNum) || 1));
    const safeLevel = Math.min(requestedLevel, saveData.unlockedLevel);
    const safeStage = stageNum === 2 ? 2 : 1;
    const tpl = window.getStageTemplate(safeLevel, safeStage);
    saveData.currentLevel = safeLevel;
    persistSave();

    const holes = [];
    const screws = [];
    const planks = [];

    const addOrFindHole = (x, y, locked = false) => {
      const existing = holes.find(h => Math.hypot(h.x - x, h.y - y) < 8);
      if (existing) return existing;
      const h = { id: `h_${holes.length}`, x: Math.round(x), y: Math.round(y), locked };
      holes.push(h);
      return h;
    };

    tpl.freeHoles.forEach(fh => addOrFindHole(fh.x, fh.y, !!fh.locked));

    tpl.planks.forEach((pTpl, idx) => {
      const plank = {
        id: pTpl.id,
        order: idx,
        color: pTpl.color,
        pivotX: pTpl.x1,
        pivotY: pTpl.y1,
        angle: pTpl.angle,
        len: pTpl.len,
        width: pTpl.width,
        holes: pTpl.holes.map(h => ({ ...h })),
        omega: 0,
        sleeping: false,
        detached: false,
        vx: 0, vy: 0, vz: 0, zLift: 0,
        rotX: 0, rotY: 0,
        vrotX: (Math.random() - 0.5) * 0.05,
        vrotY: (Math.random() - 0.5) * 0.05,
        vrotZ: (Math.random() - 0.5) * 0.05,
        alpha: 1,
        geo: useWebGL ? getOrCreate3DPlankGeo(pTpl) : null
      };

      plank.holes.forEach(lh => {
        const wx = plank.pivotX + Math.cos(plank.angle) * lh.lx - Math.sin(plank.angle) * lh.ly;
        const wy = plank.pivotY + Math.sin(plank.angle) * lh.lx + Math.cos(plank.angle) * lh.ly;
        const bHole = addOrFindHole(wx, wy, false);

        if (!screws.some(s => s.holeId === bHole.id)) {
          screws.push({ id: `s_${screws.length}`, holeId: bHole.id, x: bHole.x, y: bHole.y, liftAnim: 0 });
        }
      });

      planks.push(plank);
    });

    gameState = {
      level: safeLevel,
      stage: safeStage,
      timeLeft: tpl.timeLimit,
      holes, screws, planks,
      selectedScrewId: null,
      activeTool: null,
      pendingUnlockHoleId: null,
      particles: [],
      stageClearing: false,
      paused: false
    };

    undoStack = [];
    stepBanner.classList.add('hidden');
    modalUnlock.classList.add('hidden');
    modalPause.classList.add('hidden');
    modalTimeup.classList.add('hidden');

    showOnlyScreen(screenPlay);
    requestAnimationFrame(syncViewportDimensions);
    updateAllUI();

    if (safeStage === 2) window.woodSound.playHardLevel();
    startTimer();
  }

  function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (!gameState || gameState.paused || gameState.stageClearing) return;
      gameState.timeLeft--;
      updateAllUI();
      if (gameState.timeLeft <= 0) {
        clearInterval(timerInterval);
        modalTimeup.classList.remove('hidden');
      }
    }, 1000);
  }

  function wakeAllPlanks() {
    if (!gameState) return;
    for (const p of gameState.planks) p.sleeping = false;
  }

  function pushUndoSnapshot() {
    if (!gameState) return;
    undoStack.push(JSON.stringify({
      holes: gameState.holes,
      screws: gameState.screws.map(s => ({ id: s.id, holeId: s.holeId, x: s.x, y: s.y })),
      planks: gameState.planks.map(p => ({
        id: p.id, order: p.order, color: p.color,
        pivotX: p.pivotX, pivotY: p.pivotY, angle: p.angle,
        len: p.len, width: p.width, holes: p.holes,
        detached: p.detached, alpha: p.alpha
      }))
    }));
    if (undoStack.length > 25) undoStack.shift();
  }

  // ==================== GEOMETRY, HINGE PHYSICS & PER-NUT SEATING HEIGHT ====================
  function getPlankWorldHole(plank, localHole) {
    const cos = Math.cos(plank.angle), sin = Math.sin(plank.angle);
    return {
      x: plank.pivotX + cos * localHole.lx - sin * localHole.ly,
      y: plank.pivotY + sin * localHole.lx + cos * localHole.ly
    };
  }

  function getPinnedScrewsForPlank(plank) {
    const pinned = [];
    for (const lh of plank.holes) {
      const wp = getPlankWorldHole(plank, lh);
      for (const s of gameState.screws) {
        if (Math.hypot(wp.x - s.x, wp.y - s.y) < 12) {
          pinned.push({ screw: s, localHole: lh, worldPos: wp });
          break;
        }
      }
    }
    return pinned;
  }

  // Returns the EXACT Z height where a nut sits flush on either the board or the highest pinned wooden stick!
  function getNutSeatZ(screw) {
    let seatZ = 0.015;
    for (const p of gameState.planks) {
      if (p.detached) continue;
      for (const lh of p.holes) {
        const wp = getPlankWorldHole(p, lh);
        if (Math.hypot(wp.x - screw.x, wp.y - screw.y) < 12) {
          const plankTop = 0.04 + p.order * PLANK_STEP_Z + PLANK_THICKNESS + 0.005;
          if (plankTop > seatZ) seatZ = plankTop;
          break;
        }
      }
    }
    return seatZ;
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function plankCollidesWithOtherScrew(plank, pivotScrewId) {
    const endPos = getPlankWorldHole(plank, plank.holes[plank.holes.length - 1]);
    const halfW = plank.width * 0.50;

    for (const s of gameState.screws) {
      if (s.id === pivotScrewId) continue;
      const inOwnHole = plank.holes.some(lh => {
        const wp = getPlankWorldHole(plank, lh);
        return Math.hypot(wp.x - s.x, wp.y - s.y) < 12;
      });
      if (inOwnHole) continue;

      const d = pointToSegmentDist(s.x, s.y, plank.pivotX, plank.pivotY, endPos.x, endPos.y);
      if (d < halfW + HOLE_RADIUS * 1.02) {
        return true;
      }
    }
    return false;
  }

  function detachPlank(plank, isSmash = false) {
    if (plank.detached) return;
    plank.detached = true;
    plank.sleeping = false;
    plank.vy = 2.4;
    plank.vz = 0.22;
    plank.zLift = 1.05; // Immediately clear above remaining sticks so zero clipping while falling!
    plank.vx = (Math.random() - 0.5) * 1.1;

    if (isSmash) window.woodSound.playHammerSmash();
    else window.woodSound.playPlankDrop();

    const mid = getPlankWorldHole(plank, { lx: plank.len * 0.5, ly: 0 });
    spawn3DParticles(toWorldX(mid.x), toWorldY(mid.y), 1.6, 16);

    saveData.coins += 2;
    persistSave();
    updateAllUI();
    wakeAllPlanks();
    checkStageClear();
  }

  function stepPhysics() {
    if (!gameState || gameState.paused) return;

    for (const plank of gameState.planks) {
      if (plank.detached) {
        plank.pivotX += plank.vx;
        plank.pivotY += plank.vy;
        plank.vy += 0.62;
        plank.zLift = (plank.zLift || 1.05) + plank.vz;
        plank.angle += plank.vrotZ;
        plank.rotX += plank.vrotX * 0.5;
        plank.rotY += plank.vrotY * 0.5;
        if (plank.pivotY > 720) plank.alpha = 0;
        continue;
      }

      const pinned = getPinnedScrewsForPlank(plank);

      if (pinned.length === 0) {
        detachPlank(plank, false);
      } else if (pinned.length === 1) {
        const pInfo = pinned[0];
        const oldWorld = getPlankWorldHole(plank, pInfo.localHole);
        plank.pivotX += (pInfo.screw.x - oldWorld.x);
        plank.pivotY += (pInfo.screw.y - oldWorld.y);

        if (plank.sleeping) {
          plank.omega = 0;
        } else {
          const cmLocalX = plank.len * 0.5 - pInfo.localHole.lx;
          if (Math.abs(cmLocalX) <= 4) {
            plank.omega = 0;
            plank.sleeping = true;
          } else {
            const targetAngle = cmLocalX > 0 ? Math.PI / 2 : -Math.PI / 2;
            const alphaAcc = Math.cos(plank.angle) * (cmLocalX > 0 ? 1 : -1) * 0.0042;
            plank.omega = (plank.omega + alphaAcc) * 0.88;
            plank.omega = Math.max(-0.075, Math.min(0.075, plank.omega));

            const angleDiff = Math.atan2(Math.sin(plank.angle - targetAngle), Math.cos(plank.angle - targetAngle));
            if (Math.abs(angleDiff) < 0.016 && Math.abs(plank.omega) < 0.012) {
              plank.angle = targetAngle;
              plank.omega = 0;
              plank.sleeping = true;
            } else {
              const SUB_STEPS = 8;
              const stepOmega = plank.omega / SUB_STEPS;
              for (let step = 0; step < SUB_STEPS; step++) {
                const prevAngle = plank.angle;
                plank.angle += stepOmega;
                if (plankCollidesWithOtherScrew(plank, pInfo.screw.id)) {
                  plank.angle = prevAngle;
                  plank.omega = 0;
                  plank.sleeping = true;
                  break;
                }
              }
            }
          }
        }
      } else {
        plank.omega = 0;
        plank.sleeping = true;
      }
    }

    for (const s of gameState.screws) {
      const targetLift = (s.id === gameState.selectedScrewId) ? 1 : 0;
      s.liftAnim += (targetLift - s.liftAnim) * 0.30;
      if (Math.abs(targetLift - s.liftAnim) < 0.004) s.liftAnim = targetLift;
    }

    for (let i = gameState.particles.length - 1; i >= 0; i--) {
      const pt = gameState.particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.z += pt.vz;
      pt.vz -= 0.008; pt.life -= 0.036;
      if (pt.life <= 0) gameState.particles.splice(i, 1);
    }
  }

  function checkStageClear() {
    if (!gameState || gameState.stageClearing) return;
    if (gameState.planks.every(p => p.detached)) {
      gameState.stageClearing = true;
      clearInterval(timerInterval);
      window.woodSound.playVictory();
      stepBanner.classList.remove('hidden');

      setTimeout(() => {
        if (!gameState) return;
        stepBanner.classList.add('hidden');
        if (gameState.stage === 1) {
          startStage(gameState.level, 2);
        } else {
          const earnedStars = gameState.timeLeft >= 110 ? 3 : gameState.timeLeft >= 55 ? 2 : 1;
          const prevStars = saveData.stars[gameState.level] || 0;
          if (earnedStars > prevStars) saveData.stars[gameState.level] = earnedStars;
          if (gameState.level === saveData.unlockedLevel && saveData.unlockedLevel < 50) {
            saveData.unlockedLevel = gameState.level + 1;
          }
          saveData.coins += 10;
          persistSave();
          openLevelsScreen(true);
        }
      }, 1350);
    }
  }

  // ==================== STRICT WOOD-HOLE & BOARD-HOLE ALIGNMENT CHECK ====================
  function canInsertScrewAtHole(hole, autoAlignPlanks = false) {
    const STRICT_HOLE_ALIGN = 7.5;
    const PLANK_CLEARANCE = HOLE_RADIUS * 0.98;

    for (const plank of gameState.planks) {
      if (plank.detached) continue;
      const endPos = getPlankWorldHole(plank, plank.holes[plank.holes.length - 1]);
      const distToBar = pointToSegmentDist(hole.x, hole.y, plank.pivotX, plank.pivotY, endPos.x, endPos.y);

      if (distToBar < plank.width * 0.50 + PLANK_CLEARANCE) {
        let closestLh = null;
        let closestDist = Infinity;
        for (const lh of plank.holes) {
          const wp = getPlankWorldHole(plank, lh);
          const d = Math.hypot(wp.x - hole.x, wp.y - hole.y);
          if (d < closestDist) {
            closestDist = d;
            closestLh = lh;
          }
        }

        if (closestLh && closestDist <= STRICT_HOLE_ALIGN) {
          if (autoAlignPlanks) {
            const pinned = getPinnedScrewsForPlank(plank);
            if (pinned.length === 1 && pinned[0].localHole !== closestLh) {
              const pScrew = pinned[0].screw;
              const prevAngle = plank.angle;
              plank.angle = Math.atan2(hole.y - pScrew.y, hole.x - pScrew.x);
              if (plankCollidesWithOtherScrew(plank, pScrew.id)) {
                plank.angle = prevAngle;
                return false;
              }
              plank.omega = 0;
              plank.sleeping = true;
            }
          }
        } else {
          return false;
        }
      }
    }
    return true;
  }

  // ==================== CRISP NARROW-FOV CAMERA (MINIMAL EDGE PARALLAX) ====================
  function getCameraMatrices() {
    const rect = boardStage.getBoundingClientRect();
    const aspect = (rect.width || 400) / (rect.height || 540);
    const fovRad = (22 * Math.PI) / 180;
    const tanHalfFov = Math.tan(fovRad / 2);

    const camZVertical = 5.95 / tanHalfFov;
    const camZHorizontal = 4.75 / (tanHalfFov * aspect);
    const camZ = Math.max(camZVertical, camZHorizontal);

    const proj = Mat4.perspective(fovRad, aspect, 0.1, 160);
    const view = Mat4.translate(Mat4.identity(), 0, 0.0, -camZ);

    return { proj, view, invPV: Mat4.invert(Mat4.multiply(proj, view)) };
  }

  function screenToBoardRay(clientX, clientY) {
    const rect = boardStage.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    const { invPV } = getCameraMatrices();
    const nearW = Mat4.transformVec4(invPV, [ndcX, ndcY, -1, 1]);
    const farW = Mat4.transformVec4(invPV, [ndcX, ndcY, 1, 1]);
    const origin = [nearW[0]/nearW[3], nearW[1]/nearW[3], nearW[2]/nearW[3]];
    const farPt = [farW[0]/farW[3], farW[1]/farW[3], farW[2]/farW[3]];
    const dx = farPt[0]-origin[0], dy = farPt[1]-origin[1], dz = farPt[2]-origin[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    return { origin, dir: [dx/len, dy/len, dz/len] };
  }

  function intersectRayPlaneZ(ray, planeZ) {
    if (Math.abs(ray.dir[2]) < 1e-5) return [0, 0, planeZ];
    const t = (planeZ - ray.origin[2]) / ray.dir[2];
    return [ray.origin[0] + ray.dir[0]*t, ray.origin[1] + ray.dir[1]*t, planeZ];
  }

  function handleBoardPointerDown(e) {
    if (!gameState || gameState.paused || gameState.stageClearing) return;
    e.preventDefault();
    window.woodSound.init();

    const ray = screenToBoardRay(e.clientX, e.clientY);

    // 0. Hammer Power-Up
    if (gameState.activeTool === 'hammer') {
      for (let i = gameState.planks.length - 1; i >= 0; i--) {
        const p = gameState.planks[i];
        if (p.detached) continue;
        const zPlane = 0.04 + p.order * PLANK_STEP_Z + PLANK_THICKNESS * 0.5;
        const hitW = intersectRayPlaneZ(ray, zPlane);
        const lx = hitW[0] / WORLD_SCALE + LOGICAL_CX;
        const ly = -hitW[1] / WORLD_SCALE + LOGICAL_CY;
        const endPos = getPlankWorldHole(p, p.holes[p.holes.length - 1]);
        const d = pointToSegmentDist(lx, ly, p.pivotX, p.pivotY, endPos.x, endPos.y);
        if (d <= p.width * 0.72) {
          pushUndoSnapshot();
          gameState.activeTool = null;
          detachPlank(p, true);
          return;
        }
      }
      showToast('Tap a 3D wooden stick to smash!');
      return;
    }

    // 1. Check 3D Flanged Hex Nut Hits using each nut's EXACT seatZ!
    let bestScrew = null;
    let bestScrewDist = 0.85;
    for (const s of gameState.screws) {
      const sz = getNutSeatZ(s) + s.liftAnim * 0.95 + 0.14;
      const hitW = intersectRayPlaneZ(ray, sz);
      const d = Math.hypot(hitW[0] - toWorldX(s.x), hitW[1] - toWorldY(s.y));
      if (d < bestScrewDist) {
        bestScrewDist = d;
        bestScrew = s;
      }
    }

    if (bestScrew) {
      if (gameState.activeTool === 'screwdriver') {
        pushUndoSnapshot();
        const sz = getNutSeatZ(bestScrew) + 0.3;
        gameState.screws = gameState.screws.filter(s => s.id !== bestScrew.id);
        gameState.selectedScrewId = null;
        gameState.activeTool = null;
        window.woodSound.playUnscrew();
        spawn3DParticles(toWorldX(bestScrew.x), toWorldY(bestScrew.y), sz, 14);
        wakeAllPlanks();
        updateAllUI();
        return;
      }

      if (gameState.selectedScrewId === bestScrew.id) {
        gameState.selectedScrewId = null;
        window.woodSound.playScrewIn();
      } else {
        gameState.selectedScrewId = bestScrew.id;
        window.woodSound.playUnscrew();
      }
      return;
    }

    // 2. Check Empty Board Hole / Stick Cutout Hole Hits
    const hitBoardW = intersectRayPlaneZ(ray, 0.04);
    let bestHole = null;
    let bestHoleDist = 0.85;
    for (const h of gameState.holes) {
      if (gameState.screws.some(s => s.holeId === h.id)) continue;
      const d = Math.hypot(hitBoardW[0] - toWorldX(h.x), hitBoardW[1] - toWorldY(h.y));
      if (d < bestHoleDist) {
        bestHoleDist = d;
        bestHole = h;
      }
    }

    if (bestHole) {
      if (bestHole.locked) {
        gameState.pendingUnlockHoleId = bestHole.id;
        window.woodSound.playBlocked();
        showToast('Not unlocked yet');
        modalUnlock.classList.remove('hidden');
        return;
      }

      if (gameState.selectedScrewId) {
        if (!canInsertScrewAtHole(bestHole, false)) {
          window.woodSound.playBlocked();
          showToast('No hole on wood stick! Hole is blocked');
          return;
        }

        const movingScrew = gameState.screws.find(s => s.id === gameState.selectedScrewId);
        if (movingScrew) {
          pushUndoSnapshot();
          canInsertScrewAtHole(bestHole, true);
          movingScrew.holeId = bestHole.id;
          movingScrew.x = bestHole.x;
          movingScrew.y = bestHole.y;
          gameState.selectedScrewId = null;
          window.woodSound.playScrewIn();
          wakeAllPlanks();
        }
      }
    }
  }

  glCanvas.addEventListener('pointerdown', handleBoardPointerDown);
  fbCanvas.addEventListener('pointerdown', handleBoardPointerDown);

  // ==================== POWER-UP & MODAL CONTROLS ====================
  document.getElementById('btn-undo').addEventListener('click', () => {
    if (!gameState || gameState.stageClearing) return;
    window.woodSound.init();
    if (undoStack.length === 0) {
      showToast('Nothing to undo');
      return;
    }
    const prev = JSON.parse(undoStack.pop());
    gameState.holes = prev.holes;
    gameState.screws = prev.screws.map(s => ({ ...s, liftAnim: 0 }));
    gameState.planks = prev.planks.map(p => ({
      ...p,
      omega: 0, sleeping: false, vx: 0, vy: 0, vz: 0, zLift: 0,
      rotX: 0, rotY: 0,
      vrotX: (Math.random() - 0.5) * 0.05,
      vrotY: (Math.random() - 0.5) * 0.05,
      vrotZ: (Math.random() - 0.5) * 0.05,
      geo: useWebGL ? getOrCreate3DPlankGeo(p) : null
    }));
    gameState.selectedScrewId = null;
    gameState.activeTool = null;
    window.woodSound.playUndo();
    updateAllUI();
  });

  document.getElementById('btn-screwdriver').addEventListener('click', () => {
    if (!gameState || gameState.stageClearing) return;
    window.woodSound.init();
    if (gameState.activeTool === 'screwdriver') {
      gameState.activeTool = null; updateAllUI(); return;
    }
    if (saveData.coins < 15) { showToast('Need 15 coins for Screwdriver!'); return; }
    saveData.coins -= 15; persistSave();
    gameState.activeTool = 'screwdriver'; gameState.selectedScrewId = null;
    updateAllUI(); showToast('Tap any 3D nut & bolt to remove it!');
  });

  document.getElementById('btn-hammer').addEventListener('click', () => {
    if (!gameState || gameState.stageClearing) return;
    window.woodSound.init();
    if (gameState.activeTool === 'hammer') {
      gameState.activeTool = null; updateAllUI(); return;
    }
    if (saveData.coins < 25) { showToast('Need 25 coins for Hammer!'); return; }
    saveData.coins -= 25; persistSave();
    gameState.activeTool = 'hammer'; gameState.selectedScrewId = null;
    updateAllUI(); showToast('Tap any 3D wooden stick to smash!');
  });

  document.getElementById('btn-restart').addEventListener('click', () => {
    if (!gameState) return;
    window.woodSound.init();
    startStage(gameState.level, gameState.stage);
  });

  document.getElementById('btn-close-unlock').addEventListener('click', () => modalUnlock.classList.add('hidden'));
  document.getElementById('btn-unlock-ticket').addEventListener('click', () => {
    if (saveData.tickets < 1) { showToast('No tickets left!'); return; }
    saveData.tickets -= 1; persistSave(); unlockPendingHole();
  });
  document.getElementById('btn-unlock-coin').addEventListener('click', () => {
    if (saveData.coins < 20) { showToast('Need 20 coins!'); return; }
    saveData.coins -= 20; persistSave(); unlockPendingHole();
  });
  function unlockPendingHole() {
    if (gameState && gameState.pendingUnlockHoleId) {
      const h = gameState.holes.find(item => item.id === gameState.pendingUnlockHoleId);
      if (h) h.locked = false;
      gameState.pendingUnlockHoleId = null;
    }
    modalUnlock.classList.add('hidden');
    window.woodSound.playVictory();
    updateAllUI();
  }

  document.getElementById('btn-pause').addEventListener('click', () => {
    if (!gameState) return;
    gameState.paused = true; updateAllUI(); modalPause.classList.remove('hidden');
  });
  document.getElementById('btn-close-pause').addEventListener('click', () => {
    modalPause.classList.add('hidden'); if (gameState) gameState.paused = false;
  });
  document.getElementById('btn-resume').addEventListener('click', () => {
    modalPause.classList.add('hidden'); if (gameState) gameState.paused = false;
  });
  document.getElementById('btn-toggle-music').addEventListener('click', () => {
    saveData.musicOn = !saveData.musicOn; persistSave(); window.woodSound.init(); updateAllUI();
  });
  document.getElementById('btn-toggle-sfx').addEventListener('click', () => {
    saveData.sfxOn = !saveData.sfxOn; persistSave(); updateAllUI();
  });
  document.getElementById('btn-open-map').addEventListener('click', () => {
    modalPause.classList.add('hidden'); openLevelsScreen(false);
  });
  document.getElementById('btn-pause-home').addEventListener('click', () => {
    modalPause.classList.add('hidden'); clearInterval(timerInterval); showOnlyScreen(screenHome);
  });
  document.getElementById('btn-map-home').addEventListener('click', () => {
    clearInterval(timerInterval); showOnlyScreen(screenHome);
  });
  document.getElementById('btn-map-next').addEventListener('click', () => {
    window.woodSound.init(); startStage(saveData.unlockedLevel, 1);
  });
  document.getElementById('btn-add-time').addEventListener('click', () => {
    if (saveData.coins < 15) { showToast('Need 15 coins!'); return; }
    saveData.coins -= 15; persistSave(); gameState.timeLeft += 60;
    modalTimeup.classList.add('hidden'); updateAllUI(); startTimer();
  });
  document.getElementById('btn-timeup-retry').addEventListener('click', () => {
    modalTimeup.classList.add('hidden'); startStage(gameState.level, gameState.stage);
  });

  // ==================== 3D PARTICLES & DUAL RENDER LOOP ====================
  function spawn3DParticles(x, y, z, count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.05 + Math.random() * 0.13;
      gameState.particles.push({
        x, y, z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: 0.06 + Math.random() * 0.13,
        life: 1.0
      });
    }
  }

  function drawMesh(geo, modelMat, rgb, pattern = 0.0, metalness = 0.0, alpha = 1.0, accent = [0.2, 0.8, 0.6]) {
    if (!gl || !geo) return;
    gl.uniformMatrix4fv(uniforms.uModel, false, modelMat);
    gl.uniform3f(uniforms.uColor, rgb[0], rgb[1], rgb[2]);
    gl.uniform3f(uniforms.uAccent, accent[0], accent[1], accent[2]);
    gl.uniform1f(uniforms.uPattern, pattern);
    gl.uniform1f(uniforms.uMetalness, metalness);
    gl.uniform1f(uniforms.uAlpha, alpha);

    gl.bindBuffer(gl.ARRAY_BUFFER, geo.posBuf);
    gl.enableVertexAttribArray(attribs.aPos);
    gl.vertexAttribPointer(attribs.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, geo.normBuf);
    gl.enableVertexAttribArray(attribs.aNorm);
    gl.vertexAttribPointer(attribs.aNorm, 3, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.TRIANGLES, 0, geo.count);
  }

  function renderFallback2D() {
    if (!fbCtx) return;
    const w = fbCanvas.width, h = fbCanvas.height;
    if (w <= 0 || h <= 0) return;

    const bSkin = BOARD_SKINS.find(s => s.id === saveData.equippedBoardSkin) || BOARD_SKINS[0];
    const sSkin = SCREW_SKINS.find(s => s.id === saveData.equippedScrewSkin) || SCREW_SKINS[0];

    fbCtx.setTransform(1, 0, 0, 1, 0, 0);
    const bgGrad = fbCtx.createRadialGradient(w * 0.5, h * 0.45, w * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bgGrad.addColorStop(0, bSkin.c1);
    bgGrad.addColorStop(1, bSkin.c3);
    fbCtx.fillStyle = bgGrad;
    fbCtx.fillRect(0, 0, w, h);

    if (!gameState) return;

    const scale = Math.min(w / 320, h / 420);
    const ox = (w - 400 * scale) / 2;
    const oy = (h - 500 * scale) / 2;
    fbCtx.setTransform(scale, 0, 0, scale, ox, oy);

    // Crafted Rounded Frame + Inner Card
    fbCtx.fillStyle = bSkin.frameHex;
    fbCtx.beginPath();
    fbCtx.roundRect(62, 62, 276, 371, 26);
    fbCtx.fill();

    fbCtx.fillStyle = bSkin.boardHex;
    fbCtx.beginPath();
    fbCtx.roundRect(72, 72, 256, 351, 20);
    fbCtx.fill();

    // Open Holes
    for (const hole of gameState.holes) {
      fbCtx.save();
      fbCtx.translate(hole.x, hole.y);
      fbCtx.beginPath();
      fbCtx.arc(0, 0, HOLE_RADIUS + 1.2, 0, Math.PI * 2);
      fbCtx.fillStyle = '#786852';
      fbCtx.fill();
      fbCtx.beginPath();
      fbCtx.arc(0, 0, HOLE_RADIUS, 0, Math.PI * 2);
      fbCtx.fillStyle = '#181410';
      fbCtx.fill();
      if (hole.locked) {
        fbCtx.beginPath();
        fbCtx.arc(10, -10, 7, 0, Math.PI * 2);
        fbCtx.fillStyle = '#EA580C';
        fbCtx.fill();
      }
      fbCtx.restore();
    }

    // Complete Unbroken 3D-Shaded Sticks
    for (const p of gameState.planks) {
      if (p.alpha <= 0) continue;
      const pal = window.PLANK_COLORS[p.color] || window.PLANK_COLORS.brown;
      const r = p.width / 2;
      fbCtx.save();
      fbCtx.translate(p.pivotX, p.pivotY);
      fbCtx.rotate(p.angle);
      fbCtx.shadowColor = 'rgba(0,0,0,0.34)';
      fbCtx.shadowBlur = 8;
      fbCtx.shadowOffsetY = 5;

      const grad = fbCtx.createLinearGradient(0, -r, 0, r);
      grad.addColorStop(0, pal.light);
      grad.addColorStop(0.45, pal.main);
      grad.addColorStop(1, pal.dark);

      fbCtx.beginPath();
      fbCtx.arc(0, 0, r, Math.PI / 2, -Math.PI / 2, false);
      fbCtx.lineTo(p.len, -r);
      fbCtx.arc(p.len, 0, r, -Math.PI / 2, Math.PI / 2, false);
      fbCtx.closePath();
      fbCtx.fillStyle = grad;
      fbCtx.fill();
      fbCtx.shadowColor = 'transparent';

      for (const lh of p.holes) {
        fbCtx.beginPath();
        fbCtx.arc(lh.lx, lh.ly, HOLE_RADIUS, 0, Math.PI * 2);
        fbCtx.fillStyle = '#181410';
        fbCtx.fill();
      }
      fbCtx.restore();
    }

    // Full-Coverage Flanged Hex Nuts (covers entire hole + rim!)
    const NUT_VIS_R = 16.5;
    for (const s of gameState.screws) {
      const liftY = s.liftAnim * 9;
      fbCtx.save();
      fbCtx.translate(s.x, s.y - liftY);

      // Circular Chrome Flange Washer (completely seals hole!)
      fbCtx.beginPath();
      fbCtx.arc(0, 0, NUT_VIS_R, 0, Math.PI * 2);
      fbCtx.fillStyle = '#DCE3EC';
      fbCtx.fill();
      fbCtx.lineWidth = 1.5;
      fbCtx.strokeStyle = '#334155';
      fbCtx.stroke();

      // Hex Nut Body
      const grad = fbCtx.createRadialGradient(-4, -4, 2, 0, 0, NUT_VIS_R - 1);
      grad.addColorStop(0, sSkin.light);
      grad.addColorStop(0.55, sSkin.mid);
      grad.addColorStop(1, sSkin.dark);
      fbCtx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + s.liftAnim * 1.5;
        const px = Math.cos(a) * (NUT_VIS_R - 1);
        const py = Math.sin(a) * (NUT_VIS_R - 1);
        if (i === 0) fbCtx.moveTo(px, py);
        else fbCtx.lineTo(px, py);
      }
      fbCtx.closePath();
      fbCtx.fillStyle = grad;
      fbCtx.fill();
      fbCtx.strokeStyle = '#1E293B';
      fbCtx.stroke();

      // Phillips Cross Slot
      fbCtx.strokeStyle = '#1E293B';
      fbCtx.lineWidth = 3;
      fbCtx.beginPath();
      fbCtx.moveTo(-6, 0); fbCtx.lineTo(6, 0);
      fbCtx.moveTo(0, -6); fbCtx.lineTo(0, 6);
      fbCtx.stroke();
      fbCtx.restore();
    }
  }

  function renderFrame() {
    requestAnimationFrame(renderFrame);
    if (gameState) stepPhysics();
    if (!screenPlay.classList.contains('active')) return;
    if (!syncViewportDimensions()) return;

    if (!useWebGL) {
      renderFallback2D();
      return;
    }

    const elapsedSec = (performance.now() - startClock) * 0.001;
    const bSkin = BOARD_SKINS.find(s => s.id === saveData.equippedBoardSkin) || BOARD_SKINS[0];
    const sSkin = SCREW_SKINS.find(s => s.id === saveData.equippedScrewSkin) || SCREW_SKINS[0];

    gl.clearColor(bSkin.outerRgb[0] * 0.65, bSkin.outerRgb[1] * 0.65, bSkin.outerRgb[2] * 0.65, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const { proj, view } = getCameraMatrices();
    gl.uniformMatrix4fv(uniforms.uProj, false, proj);
    gl.uniformMatrix4fv(uniforms.uView, false, view);
    gl.uniform1f(uniforms.uTime, elapsedSec);
    gl.uniform3f(uniforms.uLightDir, 0.28, 0.42, 0.86);

    // 1. UPGRADED ANIMATED STUDIO BACKDROP + DOUBLE-BEVELED 3D PEGBOARD WITH BRASS CORNER RIVETS
    let mOuter = Mat4.translate(Mat4.identity(), 0, 0, -0.90);
    mOuter = Mat4.scale(mOuter, 38.0, 48.0, 0.2);
    drawMesh(staticMeshes.box, mOuter, bSkin.outerRgb, 2.0, 0.05, 1.0, bSkin.accentRgb);

    let mCardShadow = Mat4.translate(Mat4.identity(), 0.14, -0.22, -0.32);
    drawMesh(staticMeshes.boardFrame, mCardShadow, [0.01, 0.04, 0.03], 0.0, 0.0, 0.45);

    let mFrame = Mat4.translate(Mat4.identity(), 0, 0, -0.22);
    drawMesh(staticMeshes.boardFrame, mFrame, bSkin.frameRgb, 0.0, 0.35, 1.0);

    let mTrim = Mat4.translate(Mat4.identity(), 0, 0, -0.17);
    drawMesh(staticMeshes.boardTrim, mTrim, bSkin.trimRgb, 0.0, 0.72, 1.0);

    let mCard = Mat4.translate(Mat4.identity(), 0, 0, -0.12);
    drawMesh(staticMeshes.boardCard, mCard, bSkin.boardRgb, 3.0, 0.05, 1.0);

    // 4 Real 3D Corner Mounting Rivets on the Board Frame
    for (const [rx, ry] of [[-3.75, 4.95], [3.75, 4.95], [-3.75, -4.95], [3.75, -4.95]]) {
      let mRiv = Mat4.translate(Mat4.identity(), rx, ry, 0.015);
      mRiv = Mat4.scale(mRiv, 0.16, 0.16, 0.05);
      drawMesh(staticMeshes.disc, mRiv, bSkin.trimRgb, 0.0, 0.85, 1.0);
    }

    if (!gameState) return;

    // 2. CRISP OPEN BOARD SOCKET HOLES (Tighter rim so seated nuts cover 100% of every hole & rim!)
    const holeR = HOLE_RADIUS * WORLD_SCALE;
    for (const h of gameState.holes) {
      const wx = toWorldX(h.x);
      const wy = toWorldY(h.y);

      let mRim = Mat4.translate(Mat4.identity(), wx, wy, 0.012);
      mRim = Mat4.scale(mRim, holeR, holeR, 0.018);
      drawMesh(staticMeshes.ring, mRim, [0.46, 0.39, 0.30], 0.0, 0.55, 0.95);

      let mSock = Mat4.translate(Mat4.identity(), wx, wy, 0.008);
      mSock = Mat4.scale(mSock, holeR * 0.98, holeR * 0.98, 0.012);
      drawMesh(staticMeshes.disc, mSock, [0.09, 0.08, 0.07], 0.0, 0.0, 1.0);

      const occupied = gameState.screws.some(s => s.holeId === h.id);
      if (gameState.selectedScrewId && !occupied && !h.locked && canInsertScrewAtHole(h)) {
        let mGlow = Mat4.translate(Mat4.identity(), wx, wy, 0.025);
        mGlow = Mat4.scale(mGlow, holeR * 1.15, holeR * 1.15, 0.02);
        drawMesh(staticMeshes.glowRing, mGlow, [0.08, 0.85, 0.45], 0.0, 0.2, 0.95);
      }

      if (h.locked) {
        let mLock = Mat4.translate(Mat4.identity(), wx + holeR * 0.82, wy + holeR * 0.82, 0.06);
        mLock = Mat4.scale(mLock, 0.21, 0.21, 0.055);
        drawMesh(staticMeshes.disc, mLock, [0.92, 0.35, 0.05], 0.0, 0.2, 1.0);

        let mPlusH = Mat4.translate(Mat4.identity(), wx + holeR * 0.82, wy + holeR * 0.82, 0.095);
        mPlusH = Mat4.scale(mPlusH, 0.18, 0.048, 0.02);
        drawMesh(staticMeshes.box, mPlusH, [1, 1, 1], 0.0, 0.0, 1.0);

        let mPlusV = Mat4.translate(Mat4.identity(), wx + holeR * 0.82, wy + holeR * 0.82, 0.095);
        mPlusV = Mat4.scale(mPlusV, 0.048, 0.18, 0.02);
        drawMesh(staticMeshes.box, mPlusV, [1, 1, 1], 0.0, 0.0, 1.0);
      }
    }

    // 3. COMPLETE, WATERTIGHT, SOLID 3D EXTRUDED BEVELED WOODEN STICKS + SOFT CAST SHADOWS
    for (const p of gameState.planks) {
      if (p.alpha <= 0 || !p.geo) continue;
      const pal = window.PLANK_COLORS[p.color] || window.PLANK_COLORS.brown;
      const wx = toWorldX(p.pivotX);
      const wy = toWorldY(p.pivotY);
      const wz = 0.04 + p.order * PLANK_STEP_Z + (p.detached ? (p.zLift || 1.05) : 0);

      if (!p.detached) {
        let mShad = Mat4.translate(Mat4.identity(), wx + 0.09, wy - 0.13, 0.018 + p.order * 0.005);
        mShad = Mat4.rotateZ(mShad, -p.angle);
        mShad = Mat4.scale(mShad, 1.0, 1.0, 0.012);
        drawMesh(p.geo, mShad, [0.12, 0.10, 0.08], 0.0, 0.0, 0.28);
      }

      let mPlank = Mat4.translate(Mat4.identity(), wx, wy, wz);
      mPlank = Mat4.rotateZ(mPlank, -p.angle);
      if (p.detached) {
        mPlank = Mat4.rotateX(mPlank, p.rotX);
        mPlank = Mat4.rotateY(mPlank, p.rotY);
      }
      drawMesh(p.geo, mPlank, pal.rgb, 1.0, 0.10, 1.0);
    }

    // 4. ZERO-PEEK FLANGED 3D HEXAGONAL NUTS (SEATED FLUSH AT EACH NUT'S EXACT HEIGHT!)
    // Washer radius 0.515 & Hex apothem 0.420 fully cover holeR 0.368 + rim 0.394 + tiny parallax < 0.08!
    for (const s of gameState.screws) {
      const wx = toWorldX(s.x);
      const wy = toWorldY(s.y);
      const seatZ = getNutSeatZ(s);
      const wz = seatZ + s.liftAnim * 0.95;
      const spin = s.liftAnim * Math.PI * 1.5;

      // Wide Chrome Circular Flange Washer (radius 0.515 seals 100% of hole & rim from every angle!)
      let mWash = Mat4.translate(Mat4.identity(), wx, wy, wz + 0.018);
      mWash = Mat4.scale(mWash, 0.515, 0.515, 0.048);
      drawMesh(staticMeshes.disc, mWash, [0.86, 0.89, 0.93], 0.0, 0.88, 1.0);

      // Threaded 3D Bolt Shaft extending straight down from nut into the board
      const shaftLen = Math.max(0.18, wz + 0.06);
      let mShaft = Mat4.translate(Mat4.identity(), wx, wy, wz - shaftLen * 0.5 + 0.04);
      mShaft = Mat4.scale(mShaft, 0.22, 0.22, shaftLen);
      drawMesh(staticMeshes.disc, mShaft, [0.78, 0.82, 0.88], 0.0, 0.9, 1.0);

      // 3D Spiral Thread Rings visible when nut is lifted
      if (s.liftAnim > 0.05) {
        for (let t = 0; t < 5; t++) {
          const tz = wz - 0.14 - t * 0.18;
          if (tz > 0.02) {
            let mThr = Mat4.translate(Mat4.identity(), wx, wy, tz);
            mThr = Mat4.scale(mThr, 0.23, 0.23, 0.04);
            drawMesh(staticMeshes.threadRing, mThr, [0.50, 0.55, 0.62], 0.0, 0.9, 1.0);
          }
        }
      }

      // Chunky 3D Hexagonal Nut Collar (circumradius 0.485 => apothem 0.420 > rim 0.394!)
      let mNut = Mat4.translate(Mat4.identity(), wx, wy, wz + 0.115);
      mNut = Mat4.rotateZ(mNut, spin);
      mNut = Mat4.scale(mNut, 0.485, 0.485, 0.17);
      drawMesh(staticMeshes.hexNut, mNut, sSkin.rgb, 0.0, 0.85, 1.0);

      // Domed Bolt Cap + 3D Phillips Cross Slot
      let mCap = Mat4.translate(Mat4.identity(), wx, wy, wz + 0.22);
      mCap = Mat4.rotateZ(mCap, spin);
      mCap = Mat4.scale(mCap, 0.32, 0.32, 0.08);
      drawMesh(staticMeshes.disc, mCap, sSkin.rgb, 0.0, 0.85, 1.0);

      let mSlotH = Mat4.translate(Mat4.identity(), wx, wy, wz + 0.265);
      mSlotH = Mat4.rotateZ(mSlotH, spin);
      mSlotH = Mat4.scale(mSlotH, 0.34, 0.072, 0.026);
      drawMesh(staticMeshes.box, mSlotH, [0.12, 0.06, 0.02], 0.0, 0.2, 1.0);

      let mSlotV = Mat4.translate(Mat4.identity(), wx, wy, wz + 0.265);
      mSlotV = Mat4.rotateZ(mSlotV, spin);
      mSlotV = Mat4.scale(mSlotV, 0.072, 0.34, 0.026);
      drawMesh(staticMeshes.box, mSlotV, [0.12, 0.06, 0.02], 0.0, 0.2, 1.0);

      if (s.liftAnim > 0.05) {
        let mHalo = Mat4.translate(Mat4.identity(), wx, wy, wz + 0.025);
        mHalo = Mat4.scale(mHalo, 0.56, 0.56, 0.02);
        drawMesh(staticMeshes.glowRing, mHalo, [1.0, 0.94, 0.45], 0.0, 0.2, s.liftAnim * 0.9);
      }
    }

    // 5. 3D SPARK PARTICLES
    for (const pt of gameState.particles) {
      let mPt = Mat4.translate(Mat4.identity(), pt.x, pt.y, pt.z);
      const sc = 0.13 * pt.life;
      mPt = Mat4.scale(mPt, sc, sc, sc);
      drawMesh(staticMeshes.hexNut, mPt, [1.0, 0.94, 0.45], 0.0, 0.5, pt.life);
    }
  }

  renderFrame();
  updateAllUI();
  runInitialLoading();
})();
