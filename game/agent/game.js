/* ============================================================================
   AGENT TRIGGER — 30-Level Action Shooter (Complete Clean Production Build)
   - Original 0%-100% Sunburst Animated Loading Screen
   - Main Menu with Play + 30-Level Selector & Strict Menu-Only Ad Banner
   - Protected 60FPS dt-Driven Loop & Deterministic Camera (Zero Blue Screen)
   - Unwrapped 360° Swept Laser Aiming, Focus-Assist & 110ms Coyote Buffer
   - Body-Only 1.0s Enemy Counter-Fire ("Reverse Shoot & Auto Level Restart")
   - 30 Escalating Levels across 6 Vibrant Biomes + 3 Multi-Phase Bosses
   ============================================================================ */

(function () {
  'use strict';

  // Safe roundRect polyfill for older mobile WebViews / Safari
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      var rad = typeof r === 'number' ? r : (Array.isArray(r) ? (r[0] || 0) : 0);
      rad = Math.min(rad, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
      this.moveTo(x + rad, y);
      this.lineTo(x + w - rad, y);
      this.quadraticCurveTo(x + w, y, x + w, y + rad);
      this.lineTo(x + w, y + h - rad);
      this.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      this.lineTo(x + rad, y + h);
      this.quadraticCurveTo(x, y + h, x, y + h - rad);
      this.lineTo(x, y + rad);
      this.quadraticCurveTo(x, y, x + rad, y);
      this.closePath();
      return this;
    };
  }

  // ==================== SAFE STORAGE ====================
  var STORAGE_KEY = 'agent_trigger_save_v30';
  function loadSave() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          unlocked: Math.max(1, Math.min(30, Number(parsed.unlocked) || 1)),
          stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
          muted: Boolean(parsed.muted),
          unlockAll: Boolean(parsed.unlockAll)
        };
      }
    } catch (e) {}
    return { unlocked: 1, stars: {}, muted: false, unlockAll: false };
  }

  function persistSave(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  var saveData = loadSave();

  // ==================== DOM REFERENCES ====================
  var appRoot = document.getElementById('app-root');
  var canvas = document.getElementById('game-canvas');
  var ctx = canvas.getContext('2d', { alpha: false });

  var loadingScreen = document.getElementById('loading-screen');
  var loadingStatusEl = document.getElementById('loading-status');
  var loadingPercentEl = document.getElementById('loading-percent');
  var progressFillEl = document.getElementById('progress-fill');
  var bulletTicks = Array.prototype.slice.call(document.querySelectorAll('#bullet-ticks .btick'));

  var menuScreen = document.getElementById('menu-screen');
  var menuAdSlot = document.getElementById('menu-ad-banner-slot');
  var menuAdHost = document.getElementById('menu-ad-host');
  var btnPlay = document.getElementById('btn-play');
  var btnPlayLabel = document.getElementById('btn-play-label');
  var btnLevels = document.getElementById('btn-levels');

  var levelsScreen = document.getElementById('levels-screen');
  var btnLevelsBack = document.getElementById('btn-levels-back');
  var btnUnlockAll = document.getElementById('btn-unlock-all');
  var levelsProgressText = document.getElementById('levels-progress-text');
  var levelsGridScroll = document.getElementById('levels-grid-scroll');

  var hudEl = document.getElementById('hud');
  var btnHudHome = document.getElementById('btn-hud-home');
  var btnHudRestart = document.getElementById('btn-hud-restart');
  var hudLevelEl = document.getElementById('hud-level');
  var hudWaveEl = document.getElementById('hud-wave');
  var hudBiomeEl = document.getElementById('hud-biome');
  var bossHpWrap = document.getElementById('boss-hp-wrap');
  var bossNameEl = document.getElementById('boss-name');
  var bossHpFillEl = document.getElementById('boss-hp-fill');
  var hudAmmoEl = document.getElementById('hud-ammo');
  var hudAlertEl = document.getElementById('hud-alert');
  var hudHintEl = document.getElementById('hud-hint');

  var completeModal = document.getElementById('complete-modal');
  var winTitleEl = document.getElementById('win-title');
  var winStarsEl = document.getElementById('win-stars');
  var winStatsEl = document.getElementById('win-stats');
  var btnWinHome = document.getElementById('btn-win-home');
  var btnWinNext = document.getElementById('btn-win-next');

  var failModal = document.getElementById('fail-modal');
  var failTitleEl = document.getElementById('fail-title');
  var failReasonEl = document.getElementById('fail-reason');
  var btnFailHome = document.getElementById('btn-fail-home');
  var btnFailRetry = document.getElementById('btn-fail-retry');

  var btnSound = document.getElementById('btn-sound');
  var soundIcon = document.getElementById('sound-icon');

  // ==================== STRICT MAIN-MENU-ONLY AD MANAGER ====================
  var MenuAdManager = (function () {
    var injected = false;
    var visible = false;
    var trackedNodes = [];
    var observer = null;

    function isProtectedNode(node) {
      if (!node || node.nodeType !== 1) return true;
      if (node === appRoot || appRoot.contains(node)) return true;
      var tag = node.tagName;
      if (tag === 'HEAD' || tag === 'TITLE' || tag === 'META' || tag === 'LINK' || tag === 'STYLE' || tag === 'SCRIPT') {
        return true;
      }
      return false;
    }

    function applyNodeVisibility(node, show) {
      if (!node || isProtectedNode(node)) return;
      if (show) {
        if (node.dataset && node.dataset.agOrigDisplay !== undefined) {
          node.style.display = node.dataset.agOrigDisplay;
          node.style.visibility = node.dataset.agOrigVis || '';
          node.style.pointerEvents = node.dataset.agOrigPtr || '';
        } else {
          node.style.removeProperty('display');
          node.style.removeProperty('visibility');
          node.style.removeProperty('pointer-events');
        }
      } else {
        if (node.dataset && node.dataset.agOrigDisplay === undefined) {
          node.dataset.agOrigDisplay = node.style.display || '';
          node.dataset.agOrigVis = node.style.visibility || '';
          node.dataset.agOrigPtr = node.style.pointerEvents || '';
        }
        node.style.setProperty('display', 'none', 'important');
        node.style.setProperty('visibility', 'hidden', 'important');
        node.style.setProperty('pointer-events', 'none', 'important');
      }
    }

    function startObserver() {
      if (observer || typeof MutationObserver === 'undefined') return;
      try {
        observer = new MutationObserver(function (mutations) {
          for (var i = 0; i < mutations.length; i++) {
            var added = mutations[i].addedNodes;
            for (var j = 0; j < added.length; j++) {
              var n = added[j];
              if (!isProtectedNode(n)) {
                if (trackedNodes.indexOf(n) === -1) {
                  trackedNodes.push(n);
                }
                if (!visible) {
                  applyNodeVisibility(n, false);
                }
              }
            }
          }
        });
        observer.observe(document.documentElement, { childList: true, subtree: false });
        if (document.body) {
          observer.observe(document.body, { childList: true, subtree: false });
        }
      } catch (e) {}
    }

    function injectOnce() {
      if (injected) return;
      injected = true;
      startObserver();
      try {
        var host = menuAdHost || document.body || document.documentElement;
        var s = document.createElement('script');
        s.dataset.zone = '12574529';
        s.src = 'https://nap5k.com/tag.min.js';
        s.async = true;
        host.appendChild(s);
      } catch (e) {}
    }

    function setVisible(show) {
      visible = Boolean(show);
      if (visible) {
        if (menuAdSlot) menuAdSlot.style.display = 'flex';
        injectOnce();
      } else {
        if (menuAdSlot) menuAdSlot.style.display = 'none';
      }
      for (var i = trackedNodes.length - 1; i >= 0; i--) {
        var node = trackedNodes[i];
        if (!node || !node.parentNode) {
          trackedNodes.splice(i, 1);
          continue;
        }
        applyNodeVisibility(node, visible);
      }
    }

    return { setVisible: setVisible };
  })();

  // Ensure ads stay completely hidden during loading
  MenuAdManager.setVisible(false);

  // ==================== WEB AUDIO SYNTHESIZER ====================
  var SFX = (function () {
    var audioCtx = null;

    function getCtx() {
      if (saveData.muted) return null;
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          try { audioCtx = new AC(); } catch (e) { audioCtx = null; }
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        try { audioCtx.resume(); } catch (e) {}
      }
      return audioCtx;
    }

    function unlock() {
      getCtx();
    }

    function tone(freq, endFreq, dur, type, vol, delay) {
      var c = getCtx();
      if (!c) return;
      try {
        var now = c.currentTime + (delay || 0);
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.type = type || 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
        }
        gain.gain.setValueAtTime(vol || 0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + dur + 0.01);
      } catch (e) {}
    }

    function noise(dur, vol, highpass) {
      var c = getCtx();
      if (!c) return;
      try {
        var len = Math.max(1, Math.floor(c.sampleRate * dur));
        var buf = c.createBuffer(1, len, c.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
        }
        var src = c.createBufferSource();
        src.buffer = buf;
        var filter = c.createBiquadFilter();
        filter.type = highpass ? 'highpass' : 'lowpass';
        filter.frequency.value = highpass ? 1100 : 850;
        var gain = c.createGain();
        gain.gain.setValueAtTime(vol || 0.2, c.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);
        src.start();
      } catch (e) {}
    }

    return {
      unlock: unlock,
      shoot: function () {
        noise(0.09, 0.24, true);
        tone(340, 80, 0.09, 'sawtooth', 0.15);
      },
      headshot: function () {
        tone(880, 1480, 0.11, 'sine', 0.18);
        tone(1320, 1760, 0.15, 'triangle', 0.14, 0.04);
      },
      hit: function () {
        tone(220, 95, 0.09, 'square', 0.12);
      },
      armorHit: function () {
        tone(520, 260, 0.08, 'square', 0.13);
      },
      explosion: function () {
        noise(0.38, 0.34, false);
        tone(140, 32, 0.36, 'sawtooth', 0.24);
      },
      lockTick: function () {
        tone(1280, 1520, 0.032, 'sine', 0.065);
      },
      counterWarn: function (stage) {
        var f = stage === 2 ? 1280 : stage === 1 ? 980 : 760;
        tone(f, f * 1.12, 0.065, 'square', 0.11);
      },
      counterShot: function () {
        noise(0.18, 0.3, false);
        tone(260, 55, 0.22, 'sawtooth', 0.22);
      },
      jump: function () {
        tone(240, 520, 0.16, 'sine', 0.11);
      },
      checkpoint: function () {
        tone(523, 659, 0.1, 'triangle', 0.15, 0);
        tone(659, 784, 0.12, 'triangle', 0.15, 0.08);
        tone(784, 1046, 0.18, 'triangle', 0.16, 0.16);
      },
      win: function () {
        var notes = [523, 659, 784, 1046];
        for (var i = 0; i < notes.length; i++) {
          tone(notes[i], notes[i], 0.18, 'triangle', 0.15, i * 0.09);
        }
      },
      fail: function () {
        tone(340, 190, 0.18, 'sawtooth', 0.14, 0);
        tone(220, 110, 0.28, 'sawtooth', 0.16, 0.16);
      }
    };
  })();

  function updateSoundUI() {
    soundIcon.textContent = saveData.muted ? '🔇' : '🔊';
  }
  updateSoundUI();

  // ==================== BIOMES (6 VIBRANT PALETTES) ====================
  var BIOMES = [
    {
      name: 'SUNNY ROOFTOPS',
      swatch: '#38bdf8',
      skyTop: '#2494ea',
      skyMid: '#76ceff',
      skyBot: '#ffefba',
      sunColor: '#fff6b0',
      sunGlow: 'rgba(255, 240, 150, 0.36)',
      cloudColor: 'rgba(255, 255, 255, 0.88)',
      farCity: '#4b86bf',
      nearCity: '#305c8c',
      windowLit: '#ffeaa7',
      roofTop: '#e1e7ef',
      roofSide: '#7f93ab',
      roofTrim: '#ff9f1a',
      crateFill: '#d99142',
      crateStroke: '#7d4a18',
      steelFill: '#4d6580'
    },
    {
      name: 'SUNSET HARBOR',
      swatch: '#fb7185',
      skyTop: '#5b2c6f',
      skyMid: '#e6634f',
      skyBot: '#ffd166',
      sunColor: '#fff0a8',
      sunGlow: 'rgba(255, 200, 100, 0.38)',
      cloudColor: 'rgba(255, 224, 194, 0.78)',
      farCity: '#733559',
      nearCity: '#471e3f',
      windowLit: '#ffd166',
      roofTop: '#d7c3b2',
      roofSide: '#6d5751',
      roofTrim: '#ff595e',
      crateFill: '#c97b36',
      crateStroke: '#6b3a12',
      steelFill: '#5c4b5c'
    },
    {
      name: 'NEON SKYBRIDGE',
      swatch: '#22d3ee',
      skyTop: '#16336e',
      skyMid: '#2c65b8',
      skyBot: '#68e1fd',
      sunColor: '#d0f8ff',
      sunGlow: 'rgba(72, 232, 255, 0.32)',
      cloudColor: 'rgba(205, 244, 255, 0.65)',
      farCity: '#1f4485',
      nearCity: '#162f61',
      windowLit: '#00f5d4',
      roofTop: '#c4d5e8',
      roofSide: '#516987',
      roofTrim: '#00e5ff',
      crateFill: '#4a78a8',
      crateStroke: '#1e3a5c',
      steelFill: '#3b5678'
    },
    {
      name: 'CRANE HEIGHTS',
      swatch: '#facc15',
      skyTop: '#1d7ac4',
      skyMid: '#5eb9eb',
      skyBot: '#d9f4ff',
      sunColor: '#fff7c2',
      sunGlow: 'rgba(255, 242, 160, 0.35)',
      cloudColor: 'rgba(255, 255, 255, 0.85)',
      farCity: '#3d7199',
      nearCity: '#294e6e',
      windowLit: '#ffe066',
      roofTop: '#d2dae3',
      roofSide: '#68798a',
      roofTrim: '#ffb703',
      crateFill: '#d48d3b',
      crateStroke: '#6e4214',
      steelFill: '#c98e12'
    },
    {
      name: 'GOLDEN CITADEL',
      swatch: '#f59e0b',
      skyTop: '#1e6c88',
      skyMid: '#48b2a8',
      skyBot: '#ffe28a',
      sunColor: '#fff7ad',
      sunGlow: 'rgba(255, 224, 120, 0.38)',
      cloudColor: 'rgba(255, 248, 220, 0.78)',
      farCity: '#75644a',
      nearCity: '#524431',
      windowLit: '#ffd54f',
      roofTop: '#ead8b2',
      roofSide: '#967c52',
      roofTrim: '#ff9800',
      crateFill: '#c48337',
      crateStroke: '#693f10',
      steelFill: '#7d6338'
    },
    {
      name: 'SKY FORTRESS',
      swatch: '#f43f5e',
      skyTop: '#2b1954',
      skyMid: '#7d2c62',
      skyBot: '#ff7b7b',
      sunColor: '#ffe082',
      sunGlow: 'rgba(255, 118, 118, 0.36)',
      cloudColor: 'rgba(255, 200, 200, 0.65)',
      farCity: '#452463',
      nearCity: '#2a1642',
      windowLit: '#ffcf4d',
      roofTop: '#b9c4d8',
      roofSide: '#555d78',
      roofTrim: '#ff3b5c',
      crateFill: '#8c5346',
      crateStroke: '#452019',
      steelFill: '#49456b'
    }
  ];

  // ==================== WORLD CONSTANTS ====================
  var GROUND_Y = 460;
  var HERO_SPEED = 295;
  var COUNTER_LIMIT = 1.0; // 1.00 second real-time body-only counter-fire

  // ==================== 30 PROGRESSIVE LEVELS GENERATOR ====================
  function makeEnemyDef(dx, dy, kind, opts) {
    opts = opts || {};
    var hp = kind === 'boss' ? (opts.hp || 6)
      : kind === 'miniboss' ? (opts.hp || 5)
      : kind === 'heavy' ? 3
      : kind === 'armored' ? 2
      : 1;
    return {
      dx: dx,
      dy: dy, // height above GROUND_Y (positive = up)
      kind: kind || 'regular', // regular | armored | heavy | drone | miniboss | boss
      hp: hp,
      name: opts.name || '',
      platform: opts.platform || 'crate', // crate | scaffold | truss | ledge | none
      patrolX: opts.patrolX || 0,
      patrolY: opts.patrolY || 0,
      patrolSpeed: opts.patrolSpeed || 1.8,
      phase: opts.phase || 0
    };
  }

  function makeBarrelDef(dx, dy) {
    return { dx: dx, dy: dy };
  }

  function buildAllLevels() {
    var levels = [];

    // ---- LEVEL 1: Faithful Smooth Tutorial (2 Waves) ----
    levels.push({
      id: 1,
      biome: 0,
      isBoss: false,
      title: 'ROOFTOP DEBUT',
      waves: [
        {
          jumpDist: 320,
          flipDur: 3.7,
          ammo: 6,
          sweepSpeed: 1.02,
          checkpoint: false,
          enemies: [
            makeEnemyDef(255, 48, 'regular', { platform: 'crate' })
          ],
          barrels: []
        },
        {
          jumpDist: 340,
          flipDur: 4.1,
          ammo: 7,
          sweepSpeed: 1.08,
          checkpoint: false,
          enemies: [
            makeEnemyDef(205, 48, 'regular', { platform: 'crate' }),
            makeEnemyDef(370, 118, 'regular', { platform: 'scaffold' })
          ],
          barrels: []
        }
      ]
    });

    // ---- LEVEL 2: Faithful Checkpoint + Left Bracket / Overhead Truss / Right Ledge ----
    levels.push({
      id: 2,
      biome: 0,
      isBoss: false,
      title: 'SCAFFOLD RUN',
      waves: [
        {
          jumpDist: 340,
          flipDur: 3.9,
          ammo: 7,
          sweepSpeed: 1.12,
          checkpoint: false,
          enemies: [
            makeEnemyDef(210, 48, 'regular', { platform: 'crate' }),
            makeEnemyDef(380, 115, 'regular', { platform: 'scaffold' })
          ],
          barrels: []
        },
        {
          jumpDist: 360,
          flipDur: 4.45,
          ammo: 8,
          sweepSpeed: 1.14,
          checkpoint: true,
          enemies: [
            makeEnemyDef(125, 138, 'regular', { platform: 'ledge' }),
            makeEnemyDef(285, 220, 'regular', { platform: 'truss' }),
            makeEnemyDef(435, 122, 'regular', { platform: 'ledge' })
          ],
          barrels: []
        }
      ]
    });

    // ---- HELPER FOR LEVELS 3 - 29 ----
    function seededRand(seed) {
      var x = Math.sin(seed * 9301 + 49297) * 233280;
      return x - Math.floor(x);
    }

    var levelTitles = [
      '', '', '',
      'SKYLINE HOP', 'CRATE AMBUSH', 'ROOFTOP CLEANUP',
      'HARBOR BLAST', 'TNT DOCKS', 'ARMORED PIER', 'SUNSET SIEGE', 'BOSS: THE BARON',
      'NEON DRONES', 'CYBER BRIDGE', 'LIGHTSPEED FLIP', 'TOWER ASSAULT', 'SKYBRIDGE LOCK',
      'CRANE JUMP', 'STEEL BEAMS', 'HIGH ALTITUDE', 'VIPER ESCORT', 'BOSS: CAPT. VIPER',
      'GOLDEN GATES', 'SANDSTONE RUN', 'CITADEL GUARD', 'SUN TEMPLE', 'ROYAL ARMADA',
      'FORTRESS WALL', 'STORM DECK', 'IRON CORRIDOR', 'FINAL APPROACH', 'KINGPIN ZERO'
    ];

    for (var lvl = 3; lvl <= 29; lvl++) {
      var biome = Math.min(5, Math.floor((lvl - 1) / 5));
      var isBoss = (lvl === 10 || lvl === 20);
      var waveCount;
      if (lvl <= 5) waveCount = lvl === 3 ? 2 : 3;
      else if (lvl <= 10) waveCount = lvl <= 7 ? 3 : 4;
      else if (lvl <= 15) waveCount = lvl <= 12 ? 4 : 5;
      else if (lvl <= 20) waveCount = lvl <= 17 ? 5 : 6;
      else if (lvl <= 25) waveCount = 7 + Math.floor((lvl - 21) / 2);
      else waveCount = 9 + (lvl - 26);

      var waves = [];
      for (var w = 0; w < waveCount; w++) {
        var r1 = seededRand(lvl * 37 + w * 13 + 1);
        var r2 = seededRand(lvl * 53 + w * 19 + 7);
        var isFinalBossWave = isBoss && w === waveCount - 1;
        var isMidMiniBoss = !isBoss && lvl >= 21 && w === Math.floor(waveCount / 2);

        // Checkpoints placed fairly every 2-3 waves
        var hasCP = false;
        if (waveCount >= 3 && w > 0) {
          if (waveCount <= 4 && w === 2) hasCP = true;
          else if (waveCount <= 6 && (w === 2 || w === 4)) hasCP = true;
          else if (waveCount >= 7 && (w % 3 === 0)) hasCP = true;
        }

        var enemies = [];
        var barrels = [];
        var baseSweep = 1.15 + (lvl - 2) * 0.045 + w * 0.03;
        var sweepSpeed = Math.min(2.65, baseSweep);

        if (isFinalBossWave) {
          var bossHp = lvl === 10 ? 6 : 9;
          var bossName = lvl === 10 ? 'THE BARON' : 'CAPT. VIPER';
          var isViper = lvl === 20;
          enemies.push(makeEnemyDef(370, isViper ? 170 : 95, 'boss', {
            hp: bossHp,
            name: bossName,
            platform: isViper ? 'none' : 'scaffold',
            patrolX: isViper ? 48 : 0,
            patrolY: isViper ? 34 : 0,
            patrolSpeed: 2.1
          }));
          enemies.push(makeEnemyDef(185, 55, lvl >= 20 ? 'armored' : 'regular', { platform: 'crate' }));
          if (lvl === 20) {
            enemies.push(makeEnemyDef(255, 225, 'drone', { platform: 'none', patrolX: 40, patrolY: 16, patrolSpeed: 2.3 }));
          } else {
            enemies.push(makeEnemyDef(260, 195, 'regular', { platform: 'truss' }));
          }
          barrels.push(makeBarrelDef(285, 44));
        } else if (isMidMiniBoss) {
          enemies.push(makeEnemyDef(340, 125, 'miniboss', {
            hp: lvl >= 26 ? 6 : 5,
            name: lvl >= 26 ? 'FORTRESS WARDEN' : 'CITADEL GUARD',
            platform: 'scaffold'
          }));
          enemies.push(makeEnemyDef(175, 52, 'armored', { platform: 'crate' }));
          enemies.push(makeEnemyDef(435, 210, 'drone', { platform: 'none', patrolX: 36, patrolY: 22, patrolSpeed: 2.2 }));
          barrels.push(makeBarrelDef(255, 52));
        } else {
          // Progressive regular/mixed squad
          var count = 2 + (lvl >= 5 ? 1 : 0) + (lvl >= 14 && (w % 2 === 1) ? 1 : 0) + (lvl >= 24 && w >= 4 ? 1 : 0);
          count = Math.min(5, count);

          var slots = [
            { dx: 155, dy: 50, platform: 'crate' },
            { dx: 255, dy: 145, platform: 'scaffold' },
            { dx: 335, dy: 220, platform: 'truss' },
            { dx: 415, dy: 92, platform: 'ledge' },
            { dx: 205, dy: 210, platform: 'truss' }
          ];

          for (var e = 0; e < count; e++) {
            var sl = slots[(e + w) % slots.length];
            var jitterX = Math.round((seededRand(lvl * 17 + w * 29 + e * 7) - 0.5) * 34);
            var ex = Math.max(125, Math.min(460, sl.dx + jitterX));
            var ey = sl.dy;
            var kind = 'regular';
            var plat = sl.platform;
            var pX = 0, pY = 0, pSpd = 1.8;

            if (lvl >= 21 && e === count - 1 && (w + lvl) % 2 === 0) {
              kind = 'heavy';
            } else if (lvl >= 11 && e === 1 && (w + e) % 2 === 0) {
              kind = 'drone';
              plat = 'none';
              ey = 175 + Math.round(r1 * 55);
              pX = 32 + Math.round(r2 * 24);
              pY = 18;
              pSpd = 1.9 + (lvl - 11) * 0.05;
            } else if (lvl >= 8 && e === 0 && (w + lvl) % 2 === 1) {
              kind = 'armored';
            }

            enemies.push(makeEnemyDef(ex, ey, kind, {
              platform: plat,
              patrolX: pX,
              patrolY: pY,
              patrolSpeed: pSpd,
              phase: e * 1.4
            }));
          }

          // TNT Barrels from Level 6+
          if (lvl >= 6 && (w % 2 === 0 || lvl >= 15)) {
            var bTarget = enemies[0];
            barrels.push(makeBarrelDef(Math.max(145, bTarget.dx + 46), Math.max(42, bTarget.dy)));
            if (lvl >= 18 && count >= 4) {
              barrels.push(makeBarrelDef(355, 42));
            }
          }
        }

        // Compute fair ammo & flip duration
        var totalHp = 0;
        for (var k = 0; k < enemies.length; k++) totalHp += enemies[k].hp;
        var ammo = Math.max(6, Math.min(12, totalHp + (lvl <= 10 ? 4 : 3)));
        var flipDur = Math.max(3.4, Math.min(5.2, 3.85 + enemies.length * 0.28 - (lvl > 20 ? 0.25 : 0)));

        waves.push({
          jumpDist: 345 + (w % 2) * 20,
          flipDur: flipDur,
          ammo: ammo,
          sweepSpeed: sweepSpeed,
          checkpoint: hasCP,
          isBossWave: isFinalBossWave || isMidMiniBoss,
          enemies: enemies,
          barrels: barrels
        });
      }

      levels.push({
        id: lvl,
        biome: biome,
        isBoss: isBoss,
        title: levelTitles[lvl] || ('MISSION ' + lvl),
        waves: waves
      });
    }

    // ---- LEVEL 30: 16-WAVE 5-MINUTE FINAL GAUNTLET (KINGPIN ZERO) ----
    var l30Waves = [];
    for (var w30 = 0; w30 < 16; w30++) {
      var cp30 = (w30 === 3 || w30 === 7 || w30 === 11 || w30 === 14);
      var sweep30 = Math.min(2.75, 2.05 + w30 * 0.045);
      var e30 = [];
      var b30 = [];
      var bossFlag = false;

      if (w30 === 5) {
        // Act 2 Mini-Boss: IRON WARDEN
        bossFlag = true;
        e30.push(makeEnemyDef(355, 115, 'miniboss', { hp: 6, name: 'IRON WARDEN', platform: 'scaffold' }));
        e30.push(makeEnemyDef(175, 52, 'armored', { platform: 'crate' }));
        e30.push(makeEnemyDef(255, 225, 'drone', { platform: 'none', patrolX: 44, patrolY: 18, patrolSpeed: 2.4 }));
        b30.push(makeBarrelDef(265, 52));
      } else if (w30 === 11) {
        // Act 4 Mini-Bosses: TWIN VIPERS
        bossFlag = true;
        e30.push(makeEnemyDef(230, 175, 'miniboss', { hp: 5, name: 'VIPER ALPHA', platform: 'none', patrolX: 36, patrolY: 26, patrolSpeed: 2.3 }));
        e30.push(makeEnemyDef(400, 195, 'miniboss', { hp: 5, name: 'VIPER OMEGA', platform: 'none', patrolX: 36, patrolY: 26, patrolSpeed: 2.5, phase: 2.1 }));
        b30.push(makeBarrelDef(315, 50));
      } else if (w30 === 15) {
        // Act 5 FINAL BOSS: KINGPIN ZERO (14 HP)
        bossFlag = true;
        e30.push(makeEnemyDef(375, 145, 'boss', {
          hp: 14,
          name: 'KINGPIN ZERO',
          platform: 'none',
          patrolX: 52,
          patrolY: 36,
          patrolSpeed: 2.25
        }));
        e30.push(makeEnemyDef(165, 55, 'armored', { platform: 'crate' }));
        e30.push(makeEnemyDef(245, 230, 'drone', { platform: 'none', patrolX: 42, patrolY: 16, patrolSpeed: 2.5 }));
        b30.push(makeBarrelDef(260, 50));
      } else {
        // Intense multi-tier fortress squads (4-5 enemies)
        var squadSlots = [
          { dx: 145, dy: 52, platform: 'crate' },
          { dx: 240, dy: 145, platform: 'scaffold' },
          { dx: 325, dy: 230, platform: 'truss' },
          { dx: 425, dy: 105, platform: 'ledge' },
          { dx: 370, dy: 215, platform: 'none' }
        ];
        var cnt = w30 < 4 ? 4 : 5;
        for (var idx = 0; idx < cnt; idx++) {
          var s = squadSlots[(idx + w30) % squadSlots.length];
          var k = 'regular';
          var pl = s.platform;
          var px = 0, py = 0, ps = 2.3;
          if (idx === 0) k = 'armored';
          else if (idx === 2) { k = 'drone'; pl = 'none'; px = 38; py = 20; }
          else if (idx === 3 && w30 >= 6) k = 'heavy';
          e30.push(makeEnemyDef(s.dx, s.dy, k, {
            platform: pl,
            patrolX: px,
            patrolY: py,
            patrolSpeed: ps,
            phase: idx * 1.3
          }));
        }
        b30.push(makeBarrelDef(200 + (w30 % 3) * 75, 50));
      }

      l30Waves.push({
        jumpDist: 360,
        flipDur: bossFlag ? 4.8 : 4.5,
        ammo: 12,
        sweepSpeed: sweep30,
        checkpoint: cp30,
        isBossWave: bossFlag,
        enemies: e30,
        barrels: b30
      });
    }

    levels.push({
      id: 30,
      biome: 5,
      isBoss: true,
      title: 'FINAL GAUNTLET: KINGPIN ZERO',
      waves: l30Waves
    });

    return levels;
  }

  var LEVELS = buildAllLevels();

  // ==================== GAME STATE ====================
  var state = 'LOADING'; // LOADING | MENU | LEVELS | PLAYING | LEVEL_COMPLETE | GAME_OVER
  var playPhase = 'RUNNING'; // RUNNING | FLIPPING | LANDING | DYING | VICTORY_RUN
  var viewW = 800;
  var viewH = 480;
  var dpr = 1;
  var worldScale = 1;

  // Loading state (dt-driven)
  var loadProgress = 0;
  var loadElapsed = 0;
  var loadMessages = [
    'Calibrating Laser Sight...',
    'Loading 30 Rooftop Missions...',
    'Arming Silenced Pistol...',
    'Syncing 60FPS Slow-Mo Engine...',
    'Mission Ready!'
  ];

  // Live background animation time
  var animTime = 0;

  // Active Level Runtime
  var currentLevelIndex = 0; // 0..29
  var currentLevel = LEVELS[0];
  var activeWaveIndex = 0;
  var checkpointWaveIndex = 0;
  var wavesRuntime = [];

  // Stats
  var levelShots = 0;
  var levelHits = 0;
  var levelHeadshots = 0;

  // Hero state
  var hero = {
    x: 100,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    startX: 100,
    endX: 420,
    flipTimer: 0,
    flipDur: 3.8,
    spinAngle: 0,
    gunAngle: 0,
    prevGunAngle: 0,
    sweepMin: -0.6,
    sweepMax: 0.6,
    sweepDir: 1,
    ammo: 6,
    maxAmmo: 6,
    recoil: 0,
    runCycle: 0,
    gunX: 100,
    gunY: GROUND_Y - 38
  };

  // Aiming & Coyote Buffer
  var lockedTarget = null;
  var coyoteTarget = null;
  var coyoteTimer = 0;
  var lastLockId = null;

  // Camera
  var camX = 0;
  var camY = 0;
  var shakeTime = 0;
  var shakeMag = 0;

  // Timers & Feedback (100% dt-driven, ZERO setTimeout!)
  var hitstopTimer = 0;
  var redFlashAlpha = 0;
  var deathTimer = 0;
  var deathAutoRestart = false;
  var deathReason = '';
  var alertTimer = 0;

  // Visual FX Arrays
  var tracers = [];
  var particles = [];
  var floatTexts = [];
  var shells = [];

  // Clouds for parallax sky
  var clouds = [];
  for (var ci = 0; ci < 9; ci++) {
    clouds.push({
      x: ci * 190 + (ci % 3) * 40,
      y: 45 + (ci % 4) * 38,
      scale: 0.75 + (ci % 3) * 0.35,
      speed: 12 + (ci % 4) * 5
    });
  }

  // ==================== CANVAS RESIZE & DETERMINISTIC CAMERA ====================
  function computeScale() {
    if (viewW < viewH) {
      // Mobile Portrait: keep rooftop arena clearly readable
      worldScale = Math.max(0.46, Math.min(1.25, Math.min(viewW / 640, viewH / 560)));
    } else {
      // Landscape / Desktop
      worldScale = Math.max(0.48, Math.min(1.55, Math.min(viewW / 900, viewH / 520)));
    }
    if (!Number.isFinite(worldScale) || worldScale <= 0.1) worldScale = 1;
  }

  function resizeCanvas() {
    viewW = Math.max(320, window.innerWidth || document.documentElement.clientWidth || 800);
    viewH = Math.max(240, window.innerHeight || document.documentElement.clientHeight || 480);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    computeScale();
    if (state === 'PLAYING') {
      hardSnapCamera();
    }
  }

  function getDesiredCamera() {
    var visibleWorldW = viewW / worldScale;
    var visibleWorldH = viewH / worldScale;
    var desiredY = GROUND_Y - visibleWorldH * 0.78;
    var focusX = hero.x + 175;

    var wave = wavesRuntime[activeWaveIndex];
    if (wave && (playPhase === 'FLIPPING' || playPhase === 'LANDING')) {
      focusX = (wave.jumpX + wave.landX) * 0.5 + 45;
    } else if (wave) {
      focusX = hero.x + visibleWorldW * 0.22;
    }

    var desiredX = focusX - visibleWorldW * 0.5;
    if (!Number.isFinite(desiredX)) desiredX = 0;
    if (!Number.isFinite(desiredY)) desiredY = GROUND_Y - 380;
    return { x: desiredX, y: desiredY };
  }

  function hardSnapCamera() {
    var d = getDesiredCamera();
    camX = d.x;
    camY = d.y;
  }

  function updateCamera(dt) {
    var d = getDesiredCamera();
    var smooth = 1 - Math.exp(-7.5 * dt);
    camX += (d.x - camX) * smooth;
    camY += (d.y - camY) * smooth;
    if (!Number.isFinite(camX) || !Number.isFinite(camY)) {
      hardSnapCamera();
    }
  }

  // ==================== LEVEL INITIALIZATION ====================
  var nextEntityUid = 1;

  function buildWavesRuntime(levelObj) {
    var list = [];
    var cursorX = 300;
    for (var i = 0; i < levelObj.waves.length; i++) {
      var def = levelObj.waves[i];
      var jumpX = cursorX;
      var landX = jumpX + def.jumpDist;
      var cpX = jumpX - 110;

      var enemies = [];
      for (var j = 0; j < def.enemies.length; j++) {
        var ed = def.enemies[j];
        var isBossType = (ed.kind === 'boss' || ed.kind === 'miniboss');
        var isDrone = (ed.kind === 'drone');
        var bodyW = isBossType ? 38 : (isDrone ? 34 : 26);
        var bodyH = isBossType ? 64 : (isDrone ? 26 : 50);
        var headR = isBossType ? 16 : (isDrone ? 13 : 12);
        var baseX = jumpX + ed.dx;
        var baseY = GROUND_Y - ed.dy;

        enemies.push({
          uid: nextEntityUid++,
          kind: ed.kind,
          name: ed.name || '',
          platform: ed.platform || 'crate',
          baseX: baseX,
          baseY: baseY,
          x: baseX,
          y: baseY,
          bodyW: bodyW,
          bodyH: bodyH,
          headR: headR,
          headX: baseX,
          headY: baseY - bodyH - headR + 4,
          hp: ed.hp,
          maxHp: ed.hp,
          alive: true,
          patrolX: ed.patrolX || 0,
          patrolY: ed.patrolY || 0,
          patrolSpeed: ed.patrolSpeed || 1.8,
          phase: ed.phase || 0,
          counterActive: false,
          counterTimer: 0,
          counterWarnStage: -1,
          staggerTimer: 0,
          hitFlash: 0
        });
      }

      var barrels = [];
      for (var b = 0; b < (def.barrels || []).length; b++) {
        var bd = def.barrels[b];
        barrels.push({
          uid: nextEntityUid++,
          x: jumpX + bd.dx,
          y: GROUND_Y - bd.dy,
          r: 18,
          alive: true
        });
      }

      list.push({
        index: i,
        jumpX: jumpX,
        landX: landX,
        checkpoint: Boolean(def.checkpoint),
        checkpointX: cpX,
        checkpointTriggered: false,
        flipDur: def.flipDur,
        ammo: def.ammo,
        sweepSpeed: def.sweepSpeed,
        isBossWave: Boolean(def.isBossWave),
        enemies: enemies,
        barrels: barrels
      });

      cursorX = landX + 270;
    }
    return list;
  }

  function showAlert(text, duration, isCheckpoint) {
    hudAlertEl.textContent = text;
    hudAlertEl.classList.remove('hidden', 'checkpoint');
    if (isCheckpoint) hudAlertEl.classList.add('checkpoint');
    alertTimer = duration || 1.6;
  }

  function updateHUD() {
    hudLevelEl.textContent = 'LVL ' + currentLevel.id;
    hudWaveEl.textContent = 'WAVE ' + (activeWaveIndex + 1) + '/' + wavesRuntime.length;
    hudBiomeEl.textContent = BIOMES[currentLevel.biome].name;

    // Ammo shells
    var html = '';
    for (var i = 0; i < hero.maxAmmo; i++) {
      html += '<span class="ammo-shell' + (i >= hero.ammo ? ' spent' : '') + '"></span>';
    }
    hudAmmoEl.innerHTML = html;

    // Boss HP bar
    var wave = wavesRuntime[activeWaveIndex];
    var activeBoss = null;
    if (wave) {
      for (var j = 0; j < wave.enemies.length; j++) {
        var e = wave.enemies[j];
        if (e.alive && (e.kind === 'boss' || e.kind === 'miniboss')) {
          activeBoss = e;
          break;
        }
      }
    }
    if (activeBoss) {
      bossHpWrap.classList.remove('hidden');
      bossNameEl.textContent = activeBoss.name || 'BOSS';
      bossHpFillEl.style.width = Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100) + '%';
    } else {
      bossHpWrap.classList.add('hidden');
    }

    // Hint on Level 1 during flip
    if (currentLevel.id === 1 && playPhase === 'FLIPPING') {
      hudHintEl.classList.remove('hidden');
    } else {
      hudHintEl.classList.add('hidden');
    }
  }

  function resetEnemyCounters(wave) {
    if (!wave) return;
    for (var i = 0; i < wave.enemies.length; i++) {
      wave.enemies[i].counterActive = false;
      wave.enemies[i].counterTimer = 0;
      wave.enemies[i].counterWarnStage = -1;
      wave.enemies[i].staggerTimer = 0;
    }
  }

  function setupHeroAtWave(waveIndex) {
    activeWaveIndex = waveIndex;
    var wave = wavesRuntime[waveIndex];
    playPhase = 'RUNNING';
    hero.x = wave.jumpX - 210;
    hero.y = GROUND_Y;
    hero.vx = HERO_SPEED;
    hero.vy = 0;
    hero.spinAngle = 0;
    hero.gunAngle = 0;
    hero.prevGunAngle = 0;
    hero.ammo = wave.ammo;
    hero.maxAmmo = wave.ammo;
    hero.recoil = 0;
    lockedTarget = null;
    coyoteTarget = null;
    coyoteTimer = 0;
    lastLockId = null;
    resetEnemyCounters(wave);
    hardSnapCamera();
    updateHUD();
  }

  function startLevel(levelIdx, fromCheckpoint) {
    currentLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
    currentLevel = LEVELS[currentLevelIndex];

    if (!fromCheckpoint) {
      checkpointWaveIndex = 0;
      levelShots = 0;
      levelHits = 0;
      levelHeadshots = 0;
    }

    wavesRuntime = buildWavesRuntime(currentLevel);
    // Mark earlier waves dead if respawning at checkpoint
    for (var i = 0; i < checkpointWaveIndex; i++) {
      wavesRuntime[i].checkpointTriggered = true;
      for (var j = 0; j < wavesRuntime[i].enemies.length; j++) {
        wavesRuntime[i].enemies[j].alive = false;
      }
    }

    tracers = [];
    particles = [];
    floatTexts = [];
    shells = [];
    hitstopTimer = 0;
    redFlashAlpha = 0;
    deathTimer = 0;
    deathAutoRestart = false;
    alertTimer = 0;
    hudAlertEl.classList.add('hidden');

    setScreenState('PLAYING');
    setupHeroAtWave(checkpointWaveIndex);
    if (fromCheckpoint && checkpointWaveIndex > 0) {
      showAlert('CHECKPOINT RESTORED — WAVE ' + (checkpointWaveIndex + 1), 1.4, true);
    } else {
      showAlert('LEVEL ' + currentLevel.id + ' — ' + currentLevel.title, 1.4, true);
    }
  }

  // ==================== SCREEN ROUTING ====================
  function setScreenState(nextState) {
    state = nextState;

    loadingScreen.classList.toggle('active', state === 'LOADING');
    menuScreen.classList.toggle('active', state === 'MENU');
    levelsScreen.classList.toggle('active', state === 'LEVELS');

    var inGame = (state === 'PLAYING' || state === 'LEVEL_COMPLETE' || state === 'GAME_OVER');
    hudEl.classList.toggle('hidden', !inGame);
    completeModal.classList.toggle('hidden', state !== 'LEVEL_COMPLETE');
    failModal.classList.toggle('hidden', state !== 'GAME_OVER');

    // STRICT MAIN-MENU-ONLY AD VISIBILITY
    MenuAdManager.setVisible(state === 'MENU');

    if (state === 'MENU') {
      var nextLvl = Math.min(30, saveData.unlocked);
      btnPlayLabel.textContent = 'PLAY — LEVEL ' + nextLvl;
    } else if (state === 'LEVELS') {
      renderLevelsGrid();
    }
  }

  function renderLevelsGrid() {
    var unlockedCount = saveData.unlockAll ? 30 : saveData.unlocked;
    levelsProgressText.textContent = unlockedCount + ' / 30 UNLOCKED';
    btnUnlockAll.textContent = saveData.unlockAll ? 'ALL UNLOCKED ✓' : 'UNLOCK ALL';

    var html = '';
    for (var b = 0; b < BIOMES.length; b++) {
      var startLvl = b * 5 + 1;
      var endLvl = startLvl + 4;
      html += '<div class="biome-section">';
      html += '<div class="biome-header">';
      html += '<div class="biome-name"><span class="biome-swatch" style="background:' + BIOMES[b].swatch + '"></span>' + BIOMES[b].name + '</div>';
      html += '<div class="biome-range">LEVELS ' + startLvl + '–' + endLvl + '</div>';
      html += '</div>';
      html += '<div class="level-row">';

      for (var lv = startLvl; lv <= endLvl; lv++) {
        var lvlObj = LEVELS[lv - 1];
        var isUnlocked = saveData.unlockAll || lv <= saveData.unlocked;
        var st = saveData.stars[lv] || 0;
        var cls = 'level-tile';
        if (!isUnlocked) cls += ' locked';
        else if (lvlObj.isBoss) cls += ' boss';
        else if (st > 0) cls += ' completed';

        html += '<button type="button" class="' + cls + '" data-lvl="' + (lv - 1) + '"' + (isUnlocked ? '' : ' disabled') + '>';
        if (lvlObj.isBoss) html += '<span class="boss-tag">BOSS</span>';
        html += '<span class="level-num">' + lv + '</span>';
        if (!isUnlocked) {
          html += '<span class="level-meta">🔒</span>';
        } else if (st > 0) {
          html += '<span class="level-meta">' + '★'.repeat(st) + '</span>';
        } else {
          html += '<span class="level-meta">' + lvlObj.waves.length + 'W</span>';
        }
        html += '</button>';
      }
      html += '</div></div>';
    }
    levelsGridScroll.innerHTML = html;
  }

  // ==================== GEOMETRY & AIMING MATH ====================
  function unwrapNear(angle, ref) {
    var diff = angle - ref;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return ref + diff;
  }

  function rayCircleHit(ox, oy, dx, dy, cx, cy, r) {
    var fx = cx - ox;
    var fy = cy - oy;
    var proj = fx * dx + fy * dy;
    if (proj < 0) return -1;
    var perpSq = (fx * fx + fy * fy) - proj * proj;
    if (perpSq <= r * r) {
      return Math.max(0, proj - Math.sqrt(Math.max(0, r * r - perpSq)));
    }
    return -1;
  }

  function rayAABBHit(ox, oy, dx, dy, minX, minY, maxX, maxY) {
    var invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
    var invY = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;
    var t1 = (minX - ox) * invX;
    var t2 = (maxX - ox) * invX;
    var t3 = (minY - oy) * invY;
    var t4 = (maxY - oy) * invY;
    var tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
    var tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));
    if (tmax < 0 || tmin > tmax) return -1;
    return tmin >= 0 ? tmin : tmax;
  }

  // STRICT TIGHT BODY/HEAD HIT TEST FOR 1.0s COUNTER-FIRE
  function isLaserOnEnemyBody(gx, gy, angle, e) {
    if (!e || !e.alive) return false;
    var dx = Math.cos(angle);
    var dy = Math.sin(angle);
    // Tight head circle
    if (rayCircleHit(gx, gy, dx, dy, e.headX, e.headY, e.headR) >= 0) {
      return true;
    }
    // Tight torso AABB
    var halfW = e.bodyW * 0.5;
    if (rayAABBHit(gx, gy, dx, dy, e.x - halfW, e.y - e.bodyH, e.x + halfW, e.y) >= 0) {
      return true;
    }
    return false;
  }

  // GENEROUS RETICLE LOCK-ON TEST FOR PLAYER SHOOTING
  function evaluateRayTarget(gx, gy, angle, wave) {
    if (!wave) return null;
    var dx = Math.cos(angle);
    var dy = Math.sin(angle);
    var best = null;
    var bestScore = Infinity;

    for (var i = 0; i < wave.enemies.length; i++) {
      var e = wave.enemies[i];
      if (!e.alive) continue;

      // 1. Golden Headshot Bullseye (priority!)
      var hDist = rayCircleHit(gx, gy, dx, dy, e.headX, e.headY, e.headR + 8);
      if (hDist >= 0) {
        var scoreH = hDist - 120; // prefer headshot when crossing head
        if (scoreH < bestScore) {
          bestScore = scoreH;
          best = {
            type: 'enemy',
            enemy: e,
            headshot: true,
            uid: e.uid,
            hitX: e.headX,
            hitY: e.headY,
            dist: hDist
          };
        }
        continue;
      }

      // 2. Body Reticle
      var padW = e.bodyW * 0.5 + 10;
      var bDist = rayAABBHit(gx, gy, dx, dy, e.x - padW, e.y - e.bodyH - 6, e.x + padW, e.y + 6);
      if (bDist >= 0 && bDist < bestScore) {
        bestScore = bDist;
        best = {
          type: 'enemy',
          enemy: e,
          headshot: false,
          uid: e.uid,
          hitX: e.x,
          hitY: e.y - e.bodyH * 0.55,
          dist: bDist
        };
      }
    }

    // 3. TNT Barrels
    for (var b = 0; b < wave.barrels.length; b++) {
      var br = wave.barrels[b];
      if (!br.alive) continue;
      var brDist = rayCircleHit(gx, gy, dx, dy, br.x, br.y - br.r, br.r + 12);
      if (brDist >= 0 && brDist < bestScore) {
        bestScore = brDist;
        best = {
          type: 'barrel',
          barrel: br,
          headshot: false,
          uid: br.uid,
          hitX: br.x,
          hitY: br.y - br.r,
          dist: brDist
        };
      }
    }

    return best;
  }

  // 12-STEP CONTINUOUS SWEPT RAY DETECTION
  function getSweptLaserTarget(gx, gy, prevAngle, currAngle, wave) {
    var steps = 12;
    var best = null;
    for (var s = steps; s >= 0; s--) {
      var a = prevAngle + (currAngle - prevAngle) * (s / steps);
      var hit = evaluateRayTarget(gx, gy, a, wave);
      if (hit) {
        if (!best || (hit.headshot && !best.headshot)) {
          best = hit;
          if (best.headshot) break;
        }
      }
    }
    return best;
  }

  function computeUnwrappedSweepArc(wave) {
    var angles = [];
    for (var i = 0; i < wave.enemies.length; i++) {
      var e = wave.enemies[i];
      if (!e.alive) continue;
      var aBody = Math.atan2((e.y - e.bodyH * 0.5) - hero.gunY, e.x - hero.gunX);
      var aHead = Math.atan2(e.headY - hero.gunY, e.headX - hero.gunX);
      angles.push(unwrapNear(aBody, hero.gunAngle));
      angles.push(unwrapNear(aHead, hero.gunAngle));
    }
    for (var b = 0; b < wave.barrels.length; b++) {
      var br = wave.barrels[b];
      if (!br.alive) continue;
      var aBar = Math.atan2((br.y - br.r) - hero.gunY, br.x - hero.gunX);
      angles.push(unwrapNear(aBar, hero.gunAngle));
    }
    if (angles.length === 0) return;

    var minA = angles[0];
    var maxA = angles[0];
    for (var k = 1; k < angles.length; k++) {
      if (angles[k] < minA) minA = angles[k];
      if (angles[k] > maxA) maxA = angles[k];
    }
    var margin = 0.24;
    hero.sweepMin = minA - margin;
    hero.sweepMax = maxA + margin;
  }

  function updateHeroGunPos() {
    var centerY = hero.y - 34;
    hero.gunX = hero.x + Math.cos(hero.gunAngle) * 20;
    hero.gunY = centerY + Math.sin(hero.gunAngle) * 20;
  }

  // ==================== VISUAL FX HELPERS ====================
  function spawnParticles(x, y, color, count, speed, gravity) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = (0.35 + Math.random() * 0.85) * speed;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 45,
        r: 2.5 + Math.random() * 3.8,
        color: color,
        life: 0.35 + Math.random() * 0.38,
        maxLife: 0.7,
        g: gravity !== undefined ? gravity : 520
      });
    }
  }

  function spawnFloatText(x, y, text, color, size) {
    floatTexts.push({
      x: x,
      y: y,
      vy: -56,
      text: text,
      color: color || '#ffd43b',
      size: size || 18,
      life: 0.85,
      maxLife: 0.85
    });
  }

  function triggerShake(mag, dur) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  // ==================== COMBAT & SHOOTING ====================
  function countAliveEnemies(wave) {
    if (!wave) return 0;
    var n = 0;
    for (var i = 0; i < wave.enemies.length; i++) {
      if (wave.enemies[i].alive) n++;
    }
    return n;
  }

  function explodeBarrel(barrel, wave) {
    if (!barrel.alive) return;
    barrel.alive = false;
    SFX.explosion();
    triggerShake(12, 0.28);
    spawnParticles(barrel.x, barrel.y - barrel.r, '#ff6b00', 26, 280, 260);
    spawnParticles(barrel.x, barrel.y - barrel.r, '#ffe066', 18, 210, 120);
    spawnParticles(barrel.x, barrel.y - barrel.r, '#333333', 12, 140, -60);
    spawnFloatText(barrel.x, barrel.y - 45, 'BOOM!', '#ff8c00', 24);

    var blastR = 165;
    for (var i = 0; i < wave.enemies.length; i++) {
      var e = wave.enemies[i];
      if (!e.alive) continue;
      var dist = Math.hypot(e.x - barrel.x, (e.y - e.bodyH * 0.5) - (barrel.y - barrel.r));
      if (dist <= blastR) {
        damageEnemy(e, 3, false, wave);
      }
    }
    for (var b = 0; b < wave.barrels.length; b++) {
      var other = wave.barrels[b];
      if (!other.alive) continue;
      if (Math.hypot(other.x - barrel.x, other.y - barrel.y) <= blastR) {
        explodeBarrel(other, wave);
      }
    }
  }

  function damageEnemy(enemy, dmg, isHeadshot, wave) {
    if (!enemy || !enemy.alive) return;
    enemy.hp -= dmg;
    enemy.hitFlash = 0.16;
    // Instant Shot Protection: always cancel/reset enemy counter-fire on hit!
    enemy.counterActive = false;
    enemy.counterTimer = 0;
    enemy.counterWarnStage = -1;

    if (enemy.hp <= 0) {
      enemy.alive = false;
      spawnParticles(enemy.x, enemy.y - enemy.bodyH * 0.55, isHeadshot ? '#ffd43b' : '#ff4757', 16, 200, 480);
      if (isHeadshot) {
        SFX.headshot();
        spawnFloatText(enemy.headX, enemy.headY - 18, 'HEADSHOT!', '#ffd43b', 20);
      } else {
        SFX.hit();
        spawnFloatText(enemy.x, enemy.y - enemy.bodyH - 12, 'KO!', '#ffffff', 16);
      }
    } else {
      // Stagger armored/boss enemies cleanly for 0.28s
      enemy.staggerTimer = 0.28;
      SFX.armorHit();
      spawnParticles(enemy.x, enemy.y - enemy.bodyH * 0.6, '#90e0ef', 10, 150, 400);
      spawnFloatText(enemy.x, enemy.y - enemy.bodyH - 16, isHeadshot ? 'CRIT -' + dmg : 'ARMOR -' + dmg, '#ffe066', 16);
    }

    if (countAliveEnemies(wave) === 0 && playPhase === 'FLIPPING') {
      // Wave cleared mid-air! Smoothly speed up landing
      playPhase = 'LANDING';
      lockedTarget = null;
      coyoteTarget = null;
      coyoteTimer = 0;
    }
    updateHUD();
  }

  function fireShot() {
    if (state !== 'PLAYING' || playPhase !== 'FLIPPING') return;
    if (hero.ammo <= 0) return;

    SFX.unlock();
    var wave = wavesRuntime[activeWaveIndex];
    if (!wave) return;

    hero.ammo--;
    levelShots++;
    hero.recoil = 1;
    SFX.shoot();
    triggerShake(4, 0.08);

    // Eject brass shell casing
    shells.push({
      x: hero.gunX,
      y: hero.gunY,
      vx: -70 - Math.random() * 55,
      vy: -130 - Math.random() * 60,
      rot: 0,
      vrot: 10 + Math.random() * 8,
      life: 0.7
    });

    // Resolve hit immediately on the tap frame (zero unfair mid-flight deaths!)
    var target = lockedTarget || (coyoteTimer > 0 ? coyoteTarget : null);
    // Clear coyote buffer immediately after firing so stale target never double-hits
    coyoteTarget = null;
    coyoteTimer = 0;

    var endX = hero.gunX + Math.cos(hero.gunAngle) * 760;
    var endY = hero.gunY + Math.sin(hero.gunAngle) * 760;

    if (target) {
      if (target.type === 'enemy' && target.enemy && target.enemy.alive) {
        levelHits++;
        if (target.headshot) levelHeadshots++;
        endX = target.hitX;
        endY = target.hitY;
        hitstopTimer = 0.042;
        damageEnemy(target.enemy, target.headshot ? 2 : 1, target.headshot, wave);
      } else if (target.type === 'barrel' && target.barrel && target.barrel.alive) {
        levelHits++;
        endX = target.hitX;
        endY = target.hitY;
        hitstopTimer = 0.045;
        explodeBarrel(target.barrel, wave);
      }
    }

    tracers.push({
      x1: hero.gunX,
      y1: hero.gunY,
      x2: endX,
      y2: endY,
      color: '#fff3a1',
      width: 3.5,
      life: 0.14,
      maxLife: 0.14
    });

    spawnParticles(hero.gunX, hero.gunY, '#ffe066', 6, 120, 80);
    updateHUD();
  }

  function triggerCounterFireDeath(enemy) {
    if (playPhase === 'DYING') return;
    playPhase = 'DYING';
    deathTimer = 1.3;
    deathAutoRestart = true;
    deathReason = 'COUNTER-FIRED! TOO SLOW! (1.0s)';

    SFX.counterShot();
    redFlashAlpha = 0.68;
    triggerShake(14, 0.35);

    // Bright red reverse-shot tracer from enemy to hero
    tracers.push({
      x1: enemy.x - 10,
      y1: enemy.y - enemy.bodyH * 0.65,
      x2: hero.x,
      y2: hero.y - 34,
      color: '#ff2442',
      width: 5.5,
      life: 0.42,
      maxLife: 0.42
    });
    spawnParticles(hero.x, hero.y - 34, '#ff2442', 22, 240, 420);
    spawnFloatText(hero.x, hero.y - 75, 'COUNTER-FIRED!', '#ff3b5c', 22);
    showAlert('COUNTER-FIRED! TOO SLOW! (1.0s) — RESTARTING LEVEL...', 1.35, false);
  }

  function triggerLandingFail(reason) {
    if (playPhase === 'DYING') return;
    playPhase = 'DYING';
    deathTimer = 0.85;
    deathAutoRestart = false;
    deathReason = reason || 'Enemies survived the jump!';
    SFX.fail();
    redFlashAlpha = 0.45;
    triggerShake(8, 0.2);

    var wave = wavesRuntime[activeWaveIndex];
    if (wave) {
      for (var i = 0; i < wave.enemies.length; i++) {
        var e = wave.enemies[i];
        if (e.alive) {
          tracers.push({
            x1: e.x,
            y1: e.y - e.bodyH * 0.6,
            x2: hero.x,
            y2: hero.y - 30,
            color: '#ff3b5c',
            width: 4,
            life: 0.35,
            maxLife: 0.35
          });
        }
      }
    }
  }

  function completeCurrentLevel() {
    var lvlNum = currentLevel.id;
    var acc = levelShots > 0 ? Math.round((levelHits / levelShots) * 100) : 100;
    var stars = acc >= 80 ? 3 : (acc >= 55 ? 2 : 1);

    if (!saveData.stars[lvlNum] || stars > saveData.stars[lvlNum]) {
      saveData.stars[lvlNum] = stars;
    }
    if (lvlNum >= saveData.unlocked && lvlNum < 30) {
      saveData.unlocked = lvlNum + 1;
    }
    persistSave(saveData);

    SFX.win();
    winTitleEl.textContent = lvlNum === 30 ? 'ALL 30 LEVELS CONQUERED!' : ('LEVEL ' + lvlNum + ' COMPLETE!');
    winStarsEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    winStatsEl.textContent = 'Headshots: ' + levelHeadshots + ' • Accuracy: ' + acc + '%';
    btnWinNext.textContent = lvlNum < 30 ? 'NEXT LEVEL ▶' : 'PLAY AGAIN ↻';
    setScreenState('LEVEL_COMPLETE');
  }

  // ==================== UPDATE LOOP (CLAMPED DT) ====================
  function updateLoading(dt) {
    loadElapsed += dt;
    var targetDur = 2.35;
    loadProgress = Math.min(100, (loadElapsed / targetDur) * 100);
    var pct = Math.floor(loadProgress);
    loadingPercentEl.textContent = pct + '%';
    progressFillEl.style.width = loadProgress.toFixed(1) + '%';

    var msgIdx = Math.min(loadMessages.length - 1, Math.floor((pct / 100) * loadMessages.length));
    loadingStatusEl.textContent = loadMessages[msgIdx];

    var litCount = Math.floor(pct / 10);
    for (var i = 0; i < bulletTicks.length; i++) {
      bulletTicks[i].classList.toggle('lit', i < litCount);
    }

    if (loadProgress >= 100) {
      setScreenState('MENU');
    }
  }

  function updateWaveEntities(wave, simDt, rawDt) {
    if (!wave) return;
    for (var i = 0; i < wave.enemies.length; i++) {
      var e = wave.enemies[i];
      if (!e.alive) continue;

      if (e.patrolX || e.patrolY) {
        e.x = e.baseX + Math.sin(animTime * e.patrolSpeed + e.phase) * e.patrolX;
        e.y = e.baseY + Math.cos(animTime * e.patrolSpeed * 1.15 + e.phase) * e.patrolY;
      } else {
        e.x = e.baseX;
        e.y = e.baseY;
      }
      e.headX = e.x;
      e.headY = e.y - e.bodyH - e.headR + 4;

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - rawDt);
      if (e.staggerTimer > 0) e.staggerTimer = Math.max(0, e.staggerTimer - rawDt);

      // BODY-ONLY 1.0s COUNTER-FIRE UPDATE (only during FLIPPING)
      if (playPhase === 'FLIPPING' && e.staggerTimer <= 0) {
        if (!e.counterActive && isLaserOnEnemyBody(hero.gunX, hero.gunY, hero.gunAngle, e)) {
          e.counterActive = true;
          e.counterTimer = 0;
          e.counterWarnStage = -1;
        }
        if (e.counterActive) {
          e.counterTimer += rawDt; // Real-time 1.00 second!
          var stage = e.counterTimer >= 0.78 ? 2 : (e.counterTimer >= 0.48 ? 1 : (e.counterTimer >= 0.22 ? 0 : -1));
          if (stage > e.counterWarnStage) {
            e.counterWarnStage = stage;
            SFX.counterWarn(stage);
          }
          if (e.counterTimer >= COUNTER_LIMIT) {
            triggerCounterFireDeath(e);
            return;
          }
        }
      }
    }
  }

  function updateFX(dt) {
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMag = 0;
    }
    if (redFlashAlpha > 0) {
      redFlashAlpha = Math.max(0, redFlashAlpha - dt * 1.4);
    }
    if (alertTimer > 0) {
      alertTimer = Math.max(0, alertTimer - dt);
      if (alertTimer === 0) hudAlertEl.classList.add('hidden');
    }
    if (hero.recoil > 0) {
      hero.recoil = Math.max(0, hero.recoil - dt * 7);
    }

    for (var i = tracers.length - 1; i >= 0; i--) {
      tracers[i].life -= dt;
      if (tracers[i].life <= 0) tracers.splice(i, 1);
    }
    for (var j = particles.length - 1; j >= 0; j--) {
      var p = particles[j];
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(j, 1);
    }
    for (var k = floatTexts.length - 1; k >= 0; k--) {
      var ft = floatTexts[k];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(k, 1);
    }
    for (var s = shells.length - 1; s >= 0; s--) {
      var sh = shells[s];
      sh.vy += 650 * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += sh.vrot * dt;
      sh.life -= dt;
      if (sh.life <= 0) shells.splice(s, 1);
    }
  }

  function beginWaveFlip(wave) {
    playPhase = 'FLIPPING';
    hero.startX = wave.jumpX;
    hero.endX = wave.landX;
    hero.flipTimer = 0;
    hero.flipDur = wave.flipDur;
    hero.ammo = wave.ammo;
    hero.maxAmmo = wave.ammo;
    hero.spinAngle = 0;
    lockedTarget = null;
    coyoteTarget = null;
    coyoteTimer = 0;
    lastLockId = null;
    resetEnemyCounters(wave);

    updateHeroGunPos();
    // Point initial laser just above the first alive enemy so sweep starts smoothly
    var firstEnemy = null;
    for (var i = 0; i < wave.enemies.length; i++) {
      if (wave.enemies[i].alive) { firstEnemy = wave.enemies[i]; break; }
    }
    if (firstEnemy) {
      var initA = Math.atan2(firstEnemy.headY - hero.gunY, firstEnemy.x - hero.gunX);
      hero.gunAngle = initA - 0.32;
    } else {
      hero.gunAngle = -0.3;
    }
    hero.prevGunAngle = hero.gunAngle;
    computeUnwrappedSweepArc(wave);
    hero.gunAngle = hero.sweepMin;
    hero.prevGunAngle = hero.gunAngle;
    hero.sweepDir = 1;

    SFX.jump();
    updateHUD();
  }

  function updateGameplay(rawDt) {
    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - rawDt);
      updateFX(rawDt * 0.35);
      return;
    }

    var wave = wavesRuntime[activeWaveIndex];

    if (playPhase === 'DYING') {
      deathTimer -= rawDt;
      hero.y = Math.min(GROUND_Y, hero.y + 220 * rawDt);
      updateFX(rawDt);
      if (deathTimer <= 0) {
        if (deathAutoRestart) {
          // Counter-Fire rule: automatic full level restart!
          startLevel(currentLevelIndex, false);
        } else {
          failTitleEl.textContent = 'ENEMY SURVIVED!';
          failReasonEl.textContent = deathReason;
          btnFailRetry.textContent = checkpointWaveIndex > 0 ? '↻ CHECKPOINT' : '↻ RETRY';
          setScreenState('GAME_OVER');
        }
      }
      return;
    }

    if (playPhase === 'RUNNING') {
      hero.x += HERO_SPEED * rawDt;
      hero.y = GROUND_Y;
      hero.runCycle += rawDt * 14;
      hero.spinAngle = 0;
      hero.gunAngle = 0;
      updateHeroGunPos();

      if (wave && wave.checkpoint && !wave.checkpointTriggered && hero.x >= wave.checkpointX) {
        wave.checkpointTriggered = true;
        checkpointWaveIndex = activeWaveIndex;
        SFX.checkpoint();
        showAlert('✓ CHECKPOINT SAVED!', 1.4, true);
        spawnParticles(wave.checkpointX, GROUND_Y - 55, '#22c55e', 18, 170, 320);
      }

      if (wave && hero.x >= wave.jumpX) {
        hero.x = wave.jumpX;
        beginWaveFlip(wave);
      }
    } else if (playPhase === 'FLIPPING') {
      hero.flipTimer += rawDt;
      var t = Math.min(1, hero.flipTimer / hero.flipDur);
      hero.x = hero.startX + (hero.endX - hero.startX) * t;
      var arcH = 195;
      hero.y = GROUND_Y - Math.sin(t * Math.PI) * arcH;
      hero.spinAngle = t * Math.PI * 2;
      updateHeroGunPos();

      // Update enemy positions first (patrols), then compute exact dynamic unwrapped sweep
      if (wave) {
        for (var pIdx = 0; pIdx < wave.enemies.length; pIdx++) {
          var pe = wave.enemies[pIdx];
          if (!pe.alive) continue;
          if (pe.patrolX || pe.patrolY) {
            pe.x = pe.baseX + Math.sin(animTime * pe.patrolSpeed + pe.phase) * pe.patrolX;
            pe.y = pe.baseY + Math.cos(animTime * pe.patrolSpeed * 1.15 + pe.phase) * pe.patrolY;
          }
          pe.headX = pe.x;
          pe.headY = pe.y - pe.bodyH - pe.headR + 4;
        }

        computeUnwrappedSweepArc(wave);
        hero.prevGunAngle = hero.gunAngle;

        // Focus-Assist: slow down 0.55x while crossing a target reticle
        var focusFactor = lockedTarget ? 0.55 : 1.0;
        var stepAngle = wave.sweepSpeed * focusFactor * rawDt * hero.sweepDir;
        hero.gunAngle += stepAngle;

        if (hero.gunAngle >= hero.sweepMax) {
          hero.gunAngle = hero.sweepMax;
          hero.sweepDir = -1;
        } else if (hero.gunAngle <= hero.sweepMin) {
          hero.gunAngle = hero.sweepMin;
          hero.sweepDir = 1;
        }

        updateHeroGunPos();

        // 12-Step continuous swept target detection
        var sweptHit = getSweptLaserTarget(hero.gunX, hero.gunY, hero.prevGunAngle, hero.gunAngle, wave);
        if (sweptHit) {
          if (sweptHit.uid !== lastLockId) {
            lastLockId = sweptHit.uid;
            SFX.lockTick();
          }
          lockedTarget = sweptHit;
          coyoteTarget = sweptHit;
          coyoteTimer = 0.11;
        } else {
          lockedTarget = null;
          lastLockId = null;
          if (coyoteTimer > 0) {
            coyoteTimer = Math.max(0, coyoteTimer - rawDt);
            if (coyoteTimer === 0) coyoteTarget = null;
          }
        }

        // Now run counter-fire body checks
        updateWaveEntities(wave, rawDt * 0.45, rawDt);
        if (playPhase === 'DYING') {
          updateFX(rawDt);
          return;
        }
      }

      // End of Flip check
      if (t >= 1) {
        hero.y = GROUND_Y;
        hero.spinAngle = 0;
        var aliveLeft = countAliveEnemies(wave);
        if (aliveLeft === 0) {
          advanceAfterWaveCleared();
        } else if (wave.isBossWave) {
          // Automatic Boss Re-Jump Pass with reloaded ammo!
          showAlert('BOSS RE-ENGAGE! RELOADING...', 1.2, true);
          hero.x = wave.jumpX - 95;
          playPhase = 'RUNNING';
          resetEnemyCounters(wave);
          updateHUD();
        } else {
          triggerLandingFail(aliveLeft + ' target' + (aliveLeft > 1 ? 's' : '') + ' survived the jump!');
        }
      }
    } else if (playPhase === 'LANDING') {
      // Smooth fast finish of arc after wave cleared mid-air
      hero.flipTimer += rawDt * 2.7;
      var tl = Math.min(1, hero.flipTimer / hero.flipDur);
      hero.x = hero.startX + (hero.endX - hero.startX) * tl;
      hero.y = GROUND_Y - Math.sin(tl * Math.PI) * 195;
      hero.spinAngle = tl * Math.PI * 2;
      updateHeroGunPos();

      if (tl >= 1) {
        hero.y = GROUND_Y;
        hero.spinAngle = 0;
        advanceAfterWaveCleared();
      }
    } else if (playPhase === 'VICTORY_RUN') {
      hero.x += HERO_SPEED * 0.85 * rawDt;
      hero.y = GROUND_Y;
      hero.runCycle += rawDt * 14;
      deathTimer -= rawDt;
      if (deathTimer <= 0) {
        completeCurrentLevel();
      }
    }

    updateCamera(rawDt);
    updateFX(rawDt);
  }

  function advanceAfterWaveCleared() {
    if (activeWaveIndex + 1 < wavesRuntime.length) {
      activeWaveIndex++;
      playPhase = 'RUNNING';
      lockedTarget = null;
      coyoteTarget = null;
      coyoteTimer = 0;
      updateHUD();
    } else {
      playPhase = 'VICTORY_RUN';
      deathTimer = 0.7;
      showAlert('★ ALL TARGETS ELIMINATED! ★', 0.9, true);
    }
  }

  function update(dt) {
    animTime += dt;
    for (var i = 0; i < clouds.length; i++) {
      clouds[i].x += clouds[i].speed * dt;
      if (clouds[i].x > 1800) clouds[i].x = -220;
    }

    if (state === 'LOADING') {
      updateLoading(dt);
    } else if (state === 'PLAYING') {
      updateGameplay(dt);
    } else {
      updateFX(dt);
    }
  }

  // ==================== RENDERING ====================
  function drawSkyAndParallax(biome, camOffsetX) {
    // Vibrant vertical gradient sky
    var grad = ctx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, biome.skyTop);
    grad.addColorStop(0.62, biome.skyMid);
    grad.addColorStop(1, biome.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Glowing Sun
    var sunX = viewW * 0.78;
    var sunY = viewH * 0.22;
    var sunR = Math.min(viewW, viewH) * 0.085;
    ctx.fillStyle = biome.sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = biome.sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy Drifting Clouds
    ctx.fillStyle = biome.cloudColor;
    for (var c = 0; c < clouds.length; c++) {
      var cl = clouds[c];
      var cx = ((cl.x - camOffsetX * 0.08) % (viewW + 300) + (viewW + 300)) % (viewW + 300) - 150;
      var cy = cl.y;
      var s = cl.scale;
      ctx.beginPath();
      ctx.arc(cx, cy, 22 * s, 0, Math.PI * 2);
      ctx.arc(cx + 20 * s, cy - 8 * s, 26 * s, 0, Math.PI * 2);
      ctx.arc(cx + 44 * s, cy, 20 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far City Skyline (Parallax 0.16)
    var baseLineY = viewH * 0.84;
    ctx.fillStyle = biome.farCity;
    var farSpacing = 88;
    var farStart = Math.floor((camOffsetX * 0.16) / farSpacing) - 2;
    var farCount = Math.ceil(viewW / farSpacing) + 5;
    for (var f = farStart; f < farStart + farCount; f++) {
      var h = 75 + Math.abs(Math.sin(f * 2.3)) * 135;
      var bx = f * farSpacing - camOffsetX * 0.16;
      ctx.fillRect(bx, baseLineY - h, farSpacing - 8, h + viewH * 0.3);
    }

    // Near City Skyline with Lit Windows (Parallax 0.34)
    var nearSpacing = 112;
    var nearStart = Math.floor((camOffsetX * 0.34) / nearSpacing) - 2;
    var nearCount = Math.ceil(viewW / nearSpacing) + 5;
    for (var n = nearStart; n < nearStart + nearCount; n++) {
      var nh = 65 + Math.abs(Math.cos(n * 1.9)) * 115;
      var nbx = n * nearSpacing - camOffsetX * 0.34;
      ctx.fillStyle = biome.nearCity;
      ctx.fillRect(nbx, baseLineY - nh + 20, nearSpacing - 12, nh + viewH * 0.3);

      // Subtle glowing windows
      ctx.fillStyle = biome.windowLit;
      ctx.globalAlpha = 0.42;
      for (var wy = baseLineY - nh + 34; wy < baseLineY - 12; wy += 22) {
        for (var wx = nbx + 12; wx < nbx + nearSpacing - 28; wx += 22) {
          if (((n * 7 + Math.floor(wy)) % 3) !== 0) {
            ctx.fillRect(wx, wy, 9, 12);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawTuxedoAgent(x, y, spinAngle, gunAngle, runCycle, isFlipping, recoil) {
    ctx.save();
    ctx.translate(x, y - 34);
    ctx.rotate(spinAngle);

    var legSwing = isFlipping ? 0.45 : Math.sin(runCycle) * 0.65;

    // Back leg
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 10);
    ctx.lineTo(-2 - Math.sin(legSwing) * 14, 30);
    ctx.stroke();

    // Front leg
    ctx.beginPath();
    ctx.moveTo(3, 10);
    ctx.lineTo(3 + Math.sin(legSwing) * 14, 30);
    ctx.stroke();

    // Tuxedo Jacket
    ctx.fillStyle = '#161f33';
    ctx.beginPath();
    ctx.roundRect(-11, -14, 22, 27, 5);
    ctx.fill();

    // Crisp White Shirt V + Red Tie
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(6, -14);
    ctx.lineTo(2, 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ef233c';
    ctx.beginPath();
    ctx.moveTo(1, -13);
    ctx.lineTo(4, -13);
    ctx.lineTo(2.5, 4);
    ctx.closePath();
    ctx.fill();

    // Head + Stylish Hair + Sunglasses
    ctx.fillStyle = '#ffcfb3';
    ctx.beginPath();
    ctx.arc(1, -24, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b1b24';
    ctx.beginPath();
    ctx.arc(0, -27, 11, Math.PI * 1.05, Math.PI * 2.05);
    ctx.fill();

    // Dark tactical shades
    ctx.fillStyle = '#0a0f1c';
    ctx.fillRect(2, -27, 10, 4.5);

    ctx.restore();

    // Aiming Arm & Silenced Pistol (rotates directly with gunAngle!)
    ctx.save();
    ctx.translate(x, y - 34);
    ctx.rotate(gunAngle);
    var kick = -(recoil || 0) * 5;
    // Arm
    ctx.strokeStyle = '#161f33';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(15 + kick, 0);
    ctx.stroke();
    // Pistol + Silencer
    ctx.fillStyle = '#2b3445';
    ctx.fillRect(13 + kick, -4, 14, 6);
    ctx.fillStyle = '#111622';
    ctx.fillRect(27 + kick, -3, 10, 4);
    ctx.restore();
  }

  function drawLoadingScene() {
    var biome = BIOMES[0];
    // Bright Sunburst Sky
    var grad = ctx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, '#1c86e8');
    grad.addColorStop(0.58, '#66c8ff');
    grad.addColorStop(1, '#ffe699');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Rotating Sunburst Rays
    var cx = viewW * 0.5;
    var cy = viewH * 0.46;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(animTime * 0.25);
    var rayCount = 16;
    var maxR = Math.hypot(viewW, viewH);
    ctx.fillStyle = 'rgba(255, 250, 210, 0.14)';
    for (var i = 0; i < rayCount; i++) {
      var a1 = (i / rayCount) * Math.PI * 2;
      var a2 = a1 + (Math.PI / rayCount);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, a1, a2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Clouds & Rooftop Silhouette
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var c = 0; c < 6; c++) {
      var cl = clouds[c];
      var clx = ((cl.x * 1.2) % (viewW + 240)) - 120;
      ctx.beginPath();
      ctx.arc(clx, cl.y + 30, 20 * cl.scale, 0, Math.PI * 2);
      ctx.arc(clx + 22 * cl.scale, cl.y + 22, 24 * cl.scale, 0, Math.PI * 2);
      ctx.arc(clx + 42 * cl.scale, cl.y + 30, 18 * cl.scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#1b4973';
    for (var b = 0; b < 14; b++) {
      var bw = viewW / 12;
      var bh = 70 + Math.abs(Math.sin(b * 1.7)) * 100;
      ctx.fillRect(b * bw, viewH - bh, bw + 2, bh);
    }

    // Center Flipping Secret Agent Illustration + Sweeping Red Laser
    var heroX = viewW * 0.5;
    var heroY = viewH * 0.50 + Math.sin(animTime * 2.8) * 14;
    var sweepA = Math.sin(animTime * 2.6) * 0.55;
    var spinA = animTime * 1.45;

    // Laser beam
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 45, 70, 0.85)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ff2a4b';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(heroX + Math.cos(sweepA) * 24, heroY - 34 + Math.sin(sweepA) * 24);
    ctx.lineTo(heroX + Math.cos(sweepA) * 320, heroY - 34 + Math.sin(sweepA) * 320);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(heroX, heroY);
    ctx.scale(1.35, 1.35);
    drawTuxedoAgent(0, 0, spinA, sweepA, animTime * 10, true, 0);
    ctx.restore();
  }

  function drawMenuBackdrop() {
    var biomeIdx = Math.min(5, Math.floor((Math.min(30, saveData.unlocked) - 1) / 5));
    var biome = BIOMES[biomeIdx];
    drawSkyAndParallax(biome, animTime * 26);

    // Clean Rooftop Deck at bottom
    var deckY = viewH * 0.80;
    ctx.fillStyle = biome.roofSide;
    ctx.fillRect(0, deckY, viewW, viewH - deckY);
    ctx.fillStyle = biome.roofTop;
    ctx.fillRect(0, deckY, viewW, 16);
    ctx.fillStyle = biome.roofTrim;
    ctx.fillRect(0, deckY + 14, viewW, 5);

    // Perched Tuxedo Agent on Left Rooftop
    var ax = Math.max(72, viewW * 0.16);
    var ay = deckY;
    var aimA = -0.18 + Math.sin(animTime * 1.6) * 0.14;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 50, 75, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax + 18, ay - 34);
    ctx.lineTo(ax + Math.cos(aimA) * 280, ay - 34 + Math.sin(aimA) * 280);
    ctx.stroke();
    ctx.restore();

    drawTuxedoAgent(ax, ay, 0, aimA, 0, false, 0);
  }

  function drawPlatformForEnemy(e, biome) {
    if (e.platform === 'none' || e.kind === 'drone') return;
    var px = e.baseX;
    var py = e.baseY;
    if (py >= GROUND_Y - 2) return;

    if (e.platform === 'crate') {
      var h = GROUND_Y - py;
      var w = 48;
      ctx.fillStyle = biome.crateFill;
      ctx.strokeStyle = biome.crateStroke;
      ctx.lineWidth = 3;
      ctx.fillRect(px - w * 0.5, py, w, h);
      ctx.strokeRect(px - w * 0.5, py, w, h);
      // Cross planks
      ctx.beginPath();
      ctx.moveTo(px - w * 0.5, py);
      ctx.lineTo(px + w * 0.5, py + h);
      ctx.moveTo(px + w * 0.5, py);
      ctx.lineTo(px - w * 0.5, py + h);
      ctx.stroke();
    } else if (e.platform === 'scaffold') {
      var sw = 68;
      ctx.strokeStyle = biome.steelFill;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px - sw * 0.42, py + 8);
      ctx.lineTo(px - sw * 0.42, GROUND_Y);
      ctx.moveTo(px + sw * 0.42, py + 8);
      ctx.lineTo(px + sw * 0.42, GROUND_Y);
      // X-brace
      ctx.moveTo(px - sw * 0.42, py + 12);
      ctx.lineTo(px + sw * 0.42, GROUND_Y);
      ctx.moveTo(px + sw * 0.42, py + 12);
      ctx.lineTo(px - sw * 0.42, GROUND_Y);
      ctx.stroke();

      ctx.fillStyle = biome.roofTrim;
      ctx.fillRect(px - sw * 0.5, py, sw, 11);
      ctx.strokeStyle = '#1c2536';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - sw * 0.5, py, sw, 11);
    } else if (e.platform === 'truss') {
      // Overhead hanging steel truss
      var tw = 74;
      ctx.strokeStyle = '#2d3b4e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px - tw * 0.36, py - 240);
      ctx.lineTo(px - tw * 0.36, py);
      ctx.moveTo(px + tw * 0.36, py - 240);
      ctx.lineTo(px + tw * 0.36, py);
      ctx.stroke();

      ctx.fillStyle = biome.steelFill;
      ctx.fillRect(px - tw * 0.5, py, tw, 12);
      ctx.fillStyle = biome.roofTrim;
      ctx.fillRect(px - tw * 0.5, py, tw, 4);
    } else {
      // Elevated wall bracket / ledge
      var lw = 64;
      ctx.fillStyle = biome.steelFill;
      ctx.fillRect(px - lw * 0.5, py, lw, 12);
      ctx.beginPath();
      ctx.moveTo(px - lw * 0.45, py + 12);
      ctx.lineTo(px, py + 34);
      ctx.lineTo(px + lw * 0.45, py + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = biome.roofTrim;
      ctx.fillRect(px - lw * 0.5, py, lw, 4);
    }
  }

  function drawEnemy(e) {
    if (!e.alive) return;
    ctx.save();
    if (e.staggerTimer > 0) {
      ctx.translate(Math.sin(animTime * 60) * 3, 0);
    }

    if (e.kind === 'drone') {
      // Hover-Drone
      var dy = e.y - 16;
      // Thruster glow
      ctx.fillStyle = 'rgba(0, 229, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(e.x, dy + 16, 8 + Math.sin(animTime * 22) * 2, 0, Math.PI * 2);
      ctx.fill();

      // Drone chassis
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#2b364d';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(e.x - 19, dy - 12, 38, 22, 8);
      ctx.fill();
      ctx.stroke();

      // Upper sensor dome housing the red eye lens (headshot zone)
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.headX, e.headY, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(e.headX, e.headY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(e.headX - 2, e.headY - 2, 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Humanoid Henchman / Armored / Heavy / Boss
      var isBoss = (e.kind === 'boss' || e.kind === 'miniboss');
      var isArmored = (e.kind === 'armored' || e.kind === 'heavy');
      var w = e.bodyW;
      var h = e.bodyH;

      // Legs
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = isBoss ? 8 : 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(e.x - w * 0.22, e.y - h * 0.35);
      ctx.lineTo(e.x - w * 0.26, e.y);
      ctx.moveTo(e.x + w * 0.22, e.y - h * 0.35);
      ctx.lineTo(e.x + w * 0.26, e.y);
      ctx.stroke();

      // Torso
      var torsoTop = e.y - h;
      var torsoH = h * 0.68;
      if (e.hitFlash > 0) {
        ctx.fillStyle = '#ffffff';
      } else if (isBoss) {
        ctx.fillStyle = '#7f1d1d';
      } else if (e.kind === 'heavy') {
        ctx.fillStyle = '#334155';
      } else if (e.kind === 'armored') {
        ctx.fillStyle = '#1e3a5f';
      } else {
        ctx.fillStyle = '#f8fafc';
      }
      ctx.beginPath();
      ctx.roundRect(e.x - w * 0.5, torsoTop, w, torsoH, 6);
      ctx.fill();

      // Classic Bandit Stripes (regular) or Tactical Armor Vest
      if (e.kind === 'regular' && e.hitFlash <= 0) {
        ctx.fillStyle = '#1e293b';
        for (var sy = torsoTop + 6; sy < torsoTop + torsoH - 4; sy += 9) {
          ctx.fillRect(e.x - w * 0.5, sy, w, 4);
        }
      } else if (isArmored && e.hitFlash <= 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(e.x - w * 0.42, torsoTop + 4, w * 0.84, torsoH - 8);
      } else if (isBoss && e.hitFlash <= 0) {
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(e.x - w * 0.44, torsoTop + 4, w * 0.88, torsoH - 8);
      }

      // Enemy Gun pointing left toward hero
      ctx.fillStyle = '#111827';
      ctx.fillRect(e.x - w * 0.5 - 14, torsoTop + 10, 18, 5);

      // Head
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#ffcaa8';
      ctx.beginPath();
      ctx.arc(e.headX, e.headY, e.headR, 0, Math.PI * 2);
      ctx.fill();

      // Bandit mask / Armored helmet / Boss golden crown
      if (isBoss) {
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath();
        ctx.moveTo(e.headX - 13, e.headY - 9);
        ctx.lineTo(e.headX - 9, e.headY - 22);
        ctx.lineTo(e.headX - 2, e.headY - 13);
        ctx.lineTo(e.headX + 4, e.headY - 23);
        ctx.lineTo(e.headX + 12, e.headY - 9);
        ctx.closePath();
        ctx.fill();
      } else if (isArmored) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(e.headX, e.headY - 2, e.headR + 1, Math.PI, Math.PI * 2);
        ctx.fill();
      } else {
        // Black eye mask
        ctx.fillStyle = '#111827';
        ctx.fillRect(e.headX - e.headR + 1, e.headY - 4, e.headR * 1.6, 5);
      }
    }

    // Multi-HP Pips above Armored/Heavy/Boss
    if (e.maxHp > 1 && e.kind !== 'boss') {
      var pipW = 9;
      var totalW = e.maxHp * (pipW + 3);
      var startX = e.x - totalW * 0.5;
      var py = e.headY - e.headR - 14;
      for (var hpI = 0; hpI < e.maxHp; hpI++) {
        ctx.fillStyle = hpI < e.hp ? '#ff4757' : 'rgba(0,0,0,0.45)';
        ctx.fillRect(startX + hpI * (pipW + 3), py, pipW, 5);
      }
    }

    ctx.restore();
  }

  function drawEnemyReticleAndCounter(e) {
    if (!e.alive || playPhase !== 'FLIPPING') return;

    var isLocked = lockedTarget && lockedTarget.type === 'enemy' && lockedTarget.enemy === e;
    var isHeadLocked = isLocked && lockedTarget.headshot;
    var bodyCy = e.y - e.bodyH * 0.52;

    // 1. Body Target Ring
    ctx.save();
    ctx.strokeStyle = isLocked ? '#ff2a4b' : 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = isLocked ? 3 : 2;
    ctx.beginPath();
    ctx.arc(e.x, bodyCy, e.bodyW * 0.68, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Golden Headshot Bullseye Ring
    ctx.strokeStyle = isHeadLocked ? '#ffe600' : 'rgba(255, 212, 59, 0.88)';
    ctx.lineWidth = isHeadLocked ? 3.2 : 2;
    ctx.beginPath();
    ctx.arc(e.headX, e.headY, e.headR + 4, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshair ticks on headshot
    var hr = e.headR + 7;
    ctx.beginPath();
    ctx.moveTo(e.headX - hr, e.headY); ctx.lineTo(e.headX - hr + 5, e.headY);
    ctx.moveTo(e.headX + hr, e.headY); ctx.lineTo(e.headX + hr - 5, e.headY);
    ctx.stroke();

    // Lock-On Signal Banner ("HEADSHOT!" or "TAP!")
    if (isLocked) {
      ctx.font = '900 13px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isHeadLocked ? '#ffe600' : '#ff4d6d';
      ctx.strokeStyle = '#0a1222';
      ctx.lineWidth = 3.5;
      var lbl = isHeadLocked ? 'HEADSHOT!' : 'TAP!';
      var ly = e.headY - e.headR - 20;
      ctx.strokeText(lbl, e.x, ly);
      ctx.fillText(lbl, e.x, ly);
    }

    // 3. BODY-ONLY 1.0s COUNTER-FIRE COUNTDOWN RING & ENEMY COUNTER-LASER
    if (e.counterActive && e.staggerTimer <= 0) {
      var frac = Math.min(1, e.counterTimer / COUNTER_LIMIT);
      var remain = Math.max(0, COUNTER_LIMIT - e.counterTimer);

      // Flashing Enemy Counter-Laser pointing back at Hero
      if (Math.floor(animTime * 22) % 2 === 0 || frac > 0.65) {
        ctx.strokeStyle = 'rgba(255, 28, 58, ' + (0.45 + frac * 0.5) + ')';
        ctx.lineWidth = 1.8 + frac * 2.4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x - 10, e.y - e.bodyH * 0.65);
        ctx.lineTo(hero.x, hero.y - 34);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Circular Countdown Ring around Enemy
      var ringR = Math.max(e.bodyW, e.bodyH) * 0.62;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(e.x, bodyCy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = frac > 0.65 ? '#ff1e3c' : '#ff9f1a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(e.x, bodyCy, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + (1 - frac) * Math.PI * 2);
      ctx.stroke();

      // Numeric Countdown Alert Tag
      ctx.font = '900 14px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      var ty = e.headY - e.headR - 36;
      var txt = '⚠ ' + remain.toFixed(1) + 's';
      ctx.strokeStyle = '#1c050a';
      ctx.lineWidth = 4;
      ctx.strokeText(txt, e.x, ty);
      ctx.fillStyle = '#ffeb3b';
      ctx.fillText(txt, e.x, ty);
    }

    ctx.restore();
  }

  function drawBarrel(br) {
    if (!br.alive) return;
    var bx = br.x;
    var by = br.y - br.r * 2;
    ctx.save();
    ctx.fillStyle = '#e63946';
    ctx.strokeStyle = '#5c1118';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx - 14, by, 28, 36, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(bx - 14, by + 11, 28, 13);
    ctx.fillStyle = '#1f1300';
    ctx.font = '900 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TNT', bx, by + 21);

    if (playPhase === 'FLIPPING') {
      var lockedB = lockedTarget && lockedTarget.type === 'barrel' && lockedTarget.barrel === br;
      ctx.strokeStyle = lockedB ? '#ffe600' : 'rgba(255, 165, 0, 0.85)';
      ctx.lineWidth = lockedB ? 3 : 2;
      ctx.beginPath();
      ctx.arc(bx, by + 18, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGameplayScene() {
    var biome = BIOMES[currentLevel.biome];
    drawSkyAndParallax(biome, camX);

    ctx.save();
    // Apply world transform + camera shake
    var sx = shakeTime > 0 ? (Math.random() - 0.5) * shakeMag : 0;
    var sy = shakeTime > 0 ? (Math.random() - 0.5) * shakeMag : 0;
    ctx.scale(worldScale, worldScale);
    ctx.translate(-camX + sx, -camY + sy);

    // Draw continuous Rooftop Platforms for every wave
    var worldLeft = camX - 240;
    var worldRight = camX + (viewW / worldScale) + 340;

    // Ground rooftop deck + building underside
    ctx.fillStyle = biome.roofSide;
    ctx.fillRect(worldLeft, GROUND_Y, worldRight - worldLeft, 500);
    ctx.fillStyle = biome.roofTop;
    ctx.fillRect(worldLeft, GROUND_Y, worldRight - worldLeft, 18);
    ctx.fillStyle = biome.roofTrim;
    ctx.fillRect(worldLeft, GROUND_Y + 16, worldRight - worldLeft, 6);

    // Architectural rooftop details & jump markers
    for (var i = 0; i < wavesRuntime.length; i++) {
      var wv = wavesRuntime[i];
      if (wv.landX < worldLeft - 300 || wv.jumpX > worldRight + 300) continue;

      // Launch Ramp Chevron at jumpX
      ctx.fillStyle = biome.roofTrim;
      ctx.beginPath();
      ctx.moveTo(wv.jumpX - 38, GROUND_Y);
      ctx.lineTo(wv.jumpX + 6, GROUND_Y);
      ctx.lineTo(wv.jumpX + 6, GROUND_Y - 16);
      ctx.closePath();
      ctx.fill();

      // Checkpoint Flag
      if (wv.checkpoint) {
        var fx = wv.checkpointX;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(fx, GROUND_Y);
        ctx.lineTo(fx, GROUND_Y - 66);
        ctx.stroke();

        ctx.fillStyle = wv.checkpointTriggered ? '#22c55e' : '#ff9f1a';
        ctx.beginPath();
        ctx.moveTo(fx, GROUND_Y - 66);
        ctx.lineTo(fx + 34, GROUND_Y - 54);
        ctx.lineTo(fx, GROUND_Y - 42);
        ctx.closePath();
        ctx.fill();
      }

      // Draw wave platforms, barrels, and enemies
      for (var eIdx = 0; eIdx < wv.enemies.length; eIdx++) {
        drawPlatformForEnemy(wv.enemies[eIdx], biome);
      }
      for (var bIdx = 0; bIdx < wv.barrels.length; bIdx++) {
        drawBarrel(wv.barrels[bIdx]);
      }
      for (var e2 = 0; e2 < wv.enemies.length; e2++) {
        drawEnemy(wv.enemies[e2]);
      }
    }

    // Sweeping Red Aiming Laser Beam during FLIPPING
    if (playPhase === 'FLIPPING') {
      var laserLen = 780;
      var lx2 = hero.gunX + Math.cos(hero.gunAngle) * laserLen;
      var ly2 = hero.gunY + Math.sin(hero.gunAngle) * laserLen;
      if (lockedTarget) {
        lx2 = lockedTarget.hitX;
        ly2 = lockedTarget.hitY;
      }

      ctx.save();
      ctx.strokeStyle = lockedTarget ? 'rgba(255, 225, 0, 0.95)' : 'rgba(255, 38, 66, 0.82)';
      ctx.lineWidth = lockedTarget ? 3.5 : 2.4;
      ctx.shadowColor = lockedTarget ? '#ffe600' : '#ff2442';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(hero.gunX, hero.gunY);
      ctx.lineTo(lx2, ly2);
      ctx.stroke();

      // Laser dot
      ctx.fillStyle = lockedTarget ? '#ffe600' : '#ff2442';
      ctx.beginPath();
      ctx.arc(lx2, ly2, lockedTarget ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw Hero
    drawTuxedoAgent(
      hero.x,
      hero.y,
      hero.spinAngle,
      hero.gunAngle,
      hero.runCycle,
      playPhase === 'FLIPPING' || playPhase === 'LANDING',
      hero.recoil
    );

    // Draw Target Reticles & Counter-Fire Overlays on active wave
    var activeWave = wavesRuntime[activeWaveIndex];
    if (activeWave) {
      for (var rIdx = 0; rIdx < activeWave.enemies.length; rIdx++) {
        drawEnemyReticleAndCounter(activeWave.enemies[rIdx]);
      }
    }

    // Draw Tracers
    for (var ti = 0; ti < tracers.length; ti++) {
      var tr = tracers[ti];
      ctx.save();
      ctx.globalAlpha = Math.max(0, tr.life / tr.maxLife);
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = tr.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.lineTo(tr.x2, tr.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw Shell Casings
    ctx.fillStyle = '#ffd43b';
    for (var si = 0; si < shells.length; si++) {
      var sh = shells[si];
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    }

    // Draw Particles
    for (var pi = 0; pi < particles.length; pi++) {
      var p = particles[pi];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw Floating Callout Text
    for (var fi = 0; fi < floatTexts.length; fi++) {
      var ft = floatTexts[fi];
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = '900 ' + ft.size + 'px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0c162b';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // Red Impact Flash Overlay
    if (redFlashAlpha > 0) {
      ctx.fillStyle = 'rgba(255, 20, 48, ' + redFlashAlpha.toFixed(3) + ')';
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  function render() {
    // Always hard-reset canvas transform every frame (eliminates blank/blue screen glitches!)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    if (state === 'LOADING') {
      drawLoadingScene();
    } else if (state === 'MENU' || state === 'LEVELS') {
      drawMenuBackdrop();
    } else {
      drawGameplayScene();
    }
    ctx.restore();
  }

  // ==================== PROTECTED 60FPS RAF LOOP ====================
  var lastTime = performance.now();
  function loop(now) {
    // Schedule next frame FIRST so an unexpected error can never freeze the loop
    window.requestAnimationFrame(loop);
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    try {
      update(dt);
    } catch (err) {
      if (window.console && console.error) console.error('Update error:', err);
    }
    try {
      render();
    } catch (err2) {
      if (window.console && console.error) console.error('Render error:', err2);
    }
  }

  // ==================== INPUT & UI EVENTS ====================
  function onCanvasTrigger(e) {
    if (state !== 'PLAYING') return;
    e.preventDefault();
    SFX.unlock();
    fireShot();
  }

  canvas.addEventListener('pointerdown', onCanvasTrigger, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'Enter') {
      if (state === 'PLAYING' && playPhase === 'FLIPPING') {
        e.preventDefault();
        SFX.unlock();
        fireShot();
      }
    }
  });

  // Isolate all UI buttons with stopPropagation so taps never misfire
  function bindButton(el, fn) {
    if (!el) return;
    el.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
    });
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      SFX.unlock();
      fn(e);
    });
  }

  bindButton(btnSound, function () {
    saveData.muted = !saveData.muted;
    persistSave(saveData);
    updateSoundUI();
  });

  bindButton(btnPlay, function () {
    var lvlIdx = Math.max(0, Math.min(29, saveData.unlocked - 1));
    startLevel(lvlIdx, false);
  });

  bindButton(btnLevels, function () {
    setScreenState('LEVELS');
  });

  bindButton(btnLevelsBack, function () {
    setScreenState('MENU');
  });

  bindButton(btnUnlockAll, function () {
    saveData.unlockAll = !saveData.unlockAll;
    persistSave(saveData);
    renderLevelsGrid();
  });

  levelsGridScroll.addEventListener('click', function (e) {
    e.stopPropagation();
    var btn = e.target.closest('.level-tile');
    if (!btn || btn.disabled) return;
    SFX.unlock();
    var idx = Number(btn.getAttribute('data-lvl'));
    if (Number.isFinite(idx)) {
      startLevel(idx, false);
    }
  });

  bindButton(btnHudHome, function () {
    setScreenState('MENU');
  });

  bindButton(btnHudRestart, function () {
    startLevel(currentLevelIndex, false);
  });

  bindButton(btnWinHome, function () {
    setScreenState('MENU');
  });

  bindButton(btnWinNext, function () {
    if (currentLevelIndex + 1 < LEVELS.length) {
      startLevel(currentLevelIndex + 1, false);
    } else {
      startLevel(0, false);
    }
  });

  bindButton(btnFailHome, function () {
    setScreenState('MENU');
  });

  bindButton(btnFailRetry, function () {
    startLevel(currentLevelIndex, checkpointWaveIndex > 0);
  });

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', function () {
    resizeCanvas();
  });

  // Boot Game
  resizeCanvas();
  setScreenState('LOADING');
  window.requestAnimationFrame(loop);
})();
