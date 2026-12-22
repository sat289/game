/* Castle Cannon Infinity — Configuration, Levels, Ball Store & Persistence */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'castle_cannon_infinity_save_v2';

  const BALL_SKINS = [
    {
      id: 'steel',
      name: 'Iron Steel',
      price: 0,
      core: '#788ea6',
      mid: '#2d3948',
      dark: '#0f1620',
      rim: '#b6cce3',
      trail: 'rgba(255,255,255,0.42)',
      special: null
    },
    {
      id: 'emerald',
      name: 'Emerald Mint',
      price: 100,
      core: '#a8ffbf',
      mid: '#23a63e',
      dark: '#0b4a18',
      rim: '#d4ffe0',
      trail: 'rgba(84,235,112,0.52)',
      special: null
    },
    {
      id: 'gold',
      name: 'Solar Gold',
      price: 150,
      core: '#fff5b0',
      mid: '#e6a30b',
      dark: '#6e4500',
      rim: '#fff08a',
      trail: 'rgba(255,212,64,0.58)',
      special: 'sparkle'
    },
    {
      id: 'crimson',
      name: 'Crimson Ruby',
      price: 150,
      core: '#ff9ea6',
      mid: '#d61c2e',
      dark: '#5e0510',
      rim: '#ffc9ce',
      trail: 'rgba(255,72,90,0.52)',
      special: null
    },
    {
      id: 'violet',
      name: 'Royal Violet',
      price: 200,
      core: '#e2b5ff',
      mid: '#8729d4',
      dark: '#380961',
      rim: '#f0d6ff',
      trail: 'rgba(182,102,255,0.52)',
      special: null
    },
    {
      id: 'arctic',
      name: 'Arctic Cyan',
      price: 200,
      core: '#d1fbff',
      mid: '#0aa3cf',
      dark: '#04425c',
      rim: '#e8fdff',
      trail: 'rgba(64,224,255,0.58)',
      special: 'sparkle'
    },
    {
      id: 'rose',
      name: 'Rose Quartz',
      price: 250,
      core: '#ffe0f0',
      mid: '#e04f96',
      dark: '#69143f',
      rim: '#ffd1ea',
      trail: 'rgba(255,118,186,0.52)',
      special: null
    },
    {
      id: 'ember',
      name: 'Obsidian Ember',
      price: 300,
      core: '#ffe27a',
      mid: '#e84c13',
      dark: '#261414',
      rim: '#ff9933',
      trail: 'rgba(255,120,30,0.68)',
      special: 'ember'
    },
    {
      id: 'cobalt',
      name: 'Volt Cobalt',
      price: 350,
      core: '#cce9ff',
      mid: '#1f5eff',
      dark: '#0b1e59',
      rim: '#7ef3ff',
      trail: 'rgba(94,218,255,0.68)',
      special: 'lightning'
    },
    {
      id: 'prism',
      name: 'Rainbow Prism',
      price: 500,
      core: '#ffffff',
      mid: '#ff66cc',
      dark: '#331155',
      rim: '#fff59d',
      trail: 'rainbow',
      special: 'rainbow'
    }
  ];

  // Build 24 gentle, step-by-step escalating levels
  const LEVELS = [];
  for (let i = 1; i <= 24; i++) {
    const wavesToClear = Math.min(18, 9 + Math.floor(i * 0.45));
    const startBalls = i === 1 ? 1 : Math.min(28, 2 + Math.floor((i - 1) * 1.15));
    const hpBase = i === 1 ? 1 : Math.round(1.6 + (i - 1) * 1.15);
    const hpSlope = 0.28 + Math.min(0.9, (i - 1) * 0.032);
    const chestReward = 50 + Math.floor((i - 1) / 3) * 10;
    const clearBonus = 100 + (i - 1) * 20;
    const tier = i <= 4 ? 'Easy' : i <= 10 ? 'Warm' : i <= 16 ? 'Bold' : 'Master';
    LEVELS.push({
      level: i,
      wavesToClear,
      startBalls,
      hpBase,
      hpSlope,
      chestReward,
      clearBonus,
      tier
    });
  }

  const POWERUP_COSTS = {
    push: 60,
    balls: 75,
    fire: 90,
    bomb: 110
  };

  const SPEED_STEPS = [1, 2, 3, 5];

  const DEFAULT_SAVE = {
    bestScore: 0,
    coins: 300,
    unlockedLevel: 1,
    selectedLevel: 1,
    clearedLevels: [],
    ownedSkins: ['steel'],
    equippedSkin: 'steel',
    soundOn: true
  };

  function loadSave() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_SAVE, { clearedLevels: [], ownedSkins: ['steel'] });
      const parsed = JSON.parse(raw);
      return {
        bestScore: Math.max(0, Number(parsed.bestScore) || 0),
        coins: Math.max(0, Number.isFinite(Number(parsed.coins)) ? Number(parsed.coins) : DEFAULT_SAVE.coins),
        unlockedLevel: Math.min(LEVELS.length, Math.max(1, Number(parsed.unlockedLevel) || 1)),
        selectedLevel: Math.min(LEVELS.length, Math.max(1, Number(parsed.selectedLevel) || 1)),
        clearedLevels: Array.isArray(parsed.clearedLevels) ? parsed.clearedLevels.filter((n) => Number.isInteger(n)) : [],
        ownedSkins: Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length ? Array.from(new Set(['steel', ...parsed.ownedSkins])) : ['steel'],
        equippedSkin: typeof parsed.equippedSkin === 'string' ? parsed.equippedSkin : 'steel',
        soundOn: parsed.soundOn !== false
      };
    } catch (_) {
      return Object.assign({}, DEFAULT_SAVE, { clearedLevels: [], ownedSkins: ['steel'] });
    }
  }

  function persistSave(save) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {
      // Ignore storage quota or private-mode restrictions
    }
  }

  function getSkin(id) {
    return BALL_SKINS.find((s) => s.id === id) || BALL_SKINS[0];
  }

  function getLevelConfig(levelNum) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(levelNum) - 1));
    return LEVELS[idx];
  }

  global.CCI_CONFIG = {
    COLS: 6,
    ROWS: 9,
    BALL_SKINS,
    LEVELS,
    POWERUP_COSTS,
    SPEED_STEPS,
    loadSave,
    persistSave,
    getSkin,
    getLevelConfig
  };
})(window);
