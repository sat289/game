/* Fruit Slice — ST GAMES | Bug-Free Arcade Engine */
(() => {
  'use strict';

  const SAVE_KEY = 'st_games_fruit_slice_v3';
  const MAX_LEVELS = 50;

  const STATES = {
    LOADING: 'LOADING',
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    LEVEL_WIN_DELAY: 'LEVEL_WIN_DELAY',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAMEOVER: 'GAMEOVER'
  };

  /* -------------------- TRANSLATIONS (EN / TE) -------------------- */
  const I18N = {
    en: {
      loadingSubtitle: 'Slice juicy fruits • Avoid bombs • Master 50 levels',
      loadingStages: ['Preparing blades...', 'Chilling special fruits...', 'Loading 50 levels...', 'Ready to slice!'],
      menuTagline: 'Swipe to Slice • Chase High Combos',
      playGame: 'PLAY GAME',
      levels: 'LEVELS',
      rewards: 'REWARDS',
      settings: 'SETTINGS',
      slowMo: 'Slow',
      chooseMode: 'CHOOSE MODE',
      modeClassic: 'Classic Mode',
      modeClassicDesc: 'Slice fruits, avoid bombs. 3 lives limit!',
      modeTime: 'Time Attack',
      modeTimeDesc: 'Score maximum points in 60 seconds!',
      modeZen: 'Zen Mode',
      modeZenDesc: 'No timer, no bombs. Pure relaxing slicing!',
      best: 'Best',
      openLevels: 'Play 50 Levels',
      levelsTitle: '50 LEVELS',
      tierEasy: 'Easy',
      tierMedium: 'Medium',
      tierHard: 'Hard',
      tierExpert: 'Expert',
      tierMaster: 'Master',
      rewardsTitle: 'REWARDS',
      tabBlades: 'Blades',
      tabBackgrounds: 'Backgrounds',
      tabAchievements: 'Achievements',
      settingsTitle: 'SETTINGS',
      language: 'Language',
      languageDesc: 'English / తెలుగు',
      soundFx: 'Sound Effects',
      soundFxDesc: 'Blade slices, bonuses & alerts',
      hoverSlice: 'Mouse Hover Slice',
      hoverSliceDesc: 'Slice by moving mouse without clicking',
      vibration: 'Touch Vibration',
      vibrationDesc: 'Haptic feedback on supported devices',
      controlsInfo: 'Controls',
      controlsDesc: 'Mobile/Tablet: Swipe • PC: Drag or Hover',
      resetProgress: 'Reset Progress',
      resetProgressDesc: 'Clear coins, levels, blades & scores',
      resetBtn: 'RESET',
      hudScore: 'SCORE',
      pausedTitle: 'PAUSED',
      resume: 'RESUME',
      restart: 'RESTART',
      mainMenu: 'MAIN MENU',
      levelComplete: 'LEVEL COMPLETE!',
      bestCombo: 'Max Combo',
      coinsEarned: 'Coins Earned',
      nextUnlocked: 'Unlocked',
      nextLevel: 'NEXT LEVEL',
      replay: 'REPLAY',
      gameOver: 'GAME OVER',
      timeUp: 'TIME UP!',
      bombHit: 'Oops! You sliced a bomb!',
      noLives: 'Out of lives!',
      targetScore: 'Target',
      bestScore: 'Best',
      fruitsSliced: 'Fruits Sliced',
      tryAgain: 'PLAY AGAIN',
      confirmResetTitle: 'Reset All Progress?',
      confirmResetDesc: 'All coins, stars, unlocked levels, blades, backgrounds, and achievements will be permanently cleared.',
      cancel: 'CANCEL',
      confirmDelete: 'RESET',
      equip: 'EQUIP',
      equipped: 'EQUIPPED',
      buy: 'BUY',
      done: 'DONE',
      locked: 'LOCKED',
      needCoins: 'Need more coins!',
      unlockedToast: 'Achievement Unlocked',
      levelShort: 'LVL',
      allCleared: 'All 50 Mastered!',
      unlockedLevel: 'Level',
      starsLabel: 'Stars',
      unlockedLabel: 'Unlocked',
      comboText: 'COMBO',
      freezeText: 'FREEZE!',
      goldenText: 'GOLDEN!',
      rainbowText: 'MULTIPLIER!',
      bombPenalty: '-10 PTS • -3s',
      zenRelax: 'Zen Mode • Relax & Slice',
      progressReset: 'Progress cleared!',
      levelWinBanner: 'LEVEL COMPLETE!',
      freeplayClassic: 'Classic Mode',
      freeplayTime: 'Time Attack',
      freeplayZen: 'Zen Mode',
      on: 'ON',
      off: 'OFF'
    },
    te: {
      loadingSubtitle: 'ఫ్రూట్స్ స్లైస్ చేయండి • బాంబులను తప్పించుకోండి • 50 లెవల్స్ గెలవండి',
      loadingStages: ['బ్లేడ్స్ సిద్ధం అవుతున్నాయి...', 'స్పెషల్ ఫ్రూట్స్ లోడ్ అవుతున్నాయి...', '50 లెవల్స్ సిద్ధం...', 'ఆడటానికి సిద్ధం!'],
      menuTagline: 'స్వైప్ చేసి స్లైస్ చేయండి • భారీ కాంబోలు సాధించండి',
      playGame: 'గేమ్ ఆడండి',
      levels: 'లెవల్స్',
      rewards: 'రివార్డ్స్',
      settings: 'సెట్టింగ్స్',
      slowMo: 'స్లో మోషన్',
      chooseMode: 'మోడ్ ఎంచుకోండి',
      modeClassic: 'క్లాసిక్ మోడ్',
      modeClassicDesc: 'ఫ్రూట్స్ స్లైస్ చేయండి, బాంబులను తప్పించుకోండి. 3 లైవ్స్ మాత్రమే!',
      modeTime: 'టైమ్ అటాక్',
      modeTimeDesc: '60 సెకన్లలో ఎక్కువ స్కోర్ సాధించండి!',
      modeZen: 'జెన్ మోడ్',
      modeZenDesc: 'టైమర్ మరియు బాంబులు లేకుండా హాయిగా స్లైస్ చేయండి!',
      best: 'బెస్ట్',
      openLevels: '50 లెవల్స్ ఆడండి',
      levelsTitle: '50 లెవల్స్',
      tierEasy: 'సులభం',
      tierMedium: 'మధ్యమం',
      tierHard: 'కష్టం',
      tierExpert: 'ఎక్స్‌పర్ట్',
      tierMaster: 'మాస్టర్',
      rewardsTitle: 'రివార్డ్స్',
      tabBlades: 'బ్లేడ్స్',
      tabBackgrounds: 'బ్యాక్‌గ్రౌండ్స్',
      tabAchievements: 'అచీవ్‌మెంట్స్',
      settingsTitle: 'సెట్టింగ్స్',
      language: 'భాష (Language)',
      languageDesc: 'తెలుగు / English',
      soundFx: 'సౌండ్ ఎఫెక్ట్స్',
      soundFxDesc: 'స్లైస్ సౌండ్స్, బోనస్ మరియు అలర్ట్స్',
      hoverSlice: 'మౌస్ హోవర్ స్లైస్',
      hoverSliceDesc: 'క్లిక్ చేయకుండానే మౌస్ కదిపితే స్లైస్ అవుతుంది',
      vibration: 'టచ్ వైబ్రేషన్',
      vibrationDesc: 'సపోర్ట్ ఉన్న ఫోన్లలో వైబ్రేషన్',
      controlsInfo: 'కంట్రోల్స్',
      controlsDesc: 'మొబైల్/టాబ్లెట్: స్వైప్ • కంప్యూటర్: డ్రాగ్ లేదా హోవర్',
      resetProgress: 'ప్రోగ్రెస్ రీసెట్',
      resetProgressDesc: 'కాయిన్స్, లెవల్స్, బ్లేడ్స్ మరియు స్కోర్స్ క్లియర్ చేయండి',
      resetBtn: 'రీసెట్',
      hudScore: 'స్కోర్',
      pausedTitle: 'పాజ్ చేయబడింది',
      resume: 'కొనసాగించు',
      restart: 'మళ్లీ ప్రారంభించు',
      mainMenu: 'మెయిన్ మెనూ',
      levelComplete: 'లెవల్ పూర్తయింది!',
      bestCombo: 'బెస్ట్ కాంబో',
      coinsEarned: 'వచ్చిన కాయిన్స్',
      nextUnlocked: 'అన్‌లాక్',
      nextLevel: 'తర్వాతి లెవల్',
      replay: 'మళ్లీ ఆడు',
      gameOver: 'గేమ్ ఓవర్',
      timeUp: 'సమయం ముగిసింది!',
      bombHit: 'బాంబు స్లైస్ అయ్యింది!',
      noLives: 'లైవ్స్ అయిపోయాయి!',
      targetScore: 'టార్గెట్',
      bestScore: 'బెస్ట్',
      fruitsSliced: 'స్లైస్ చేసిన ఫ్రూట్స్',
      tryAgain: 'మళ్లీ ఆడండి',
      confirmResetTitle: 'మొత్తం ప్రోగ్రెస్ రీసెట్ చేయాలా?',
      confirmResetDesc: 'కాయిన్స్, స్టార్స్, లెవల్స్, బ్లేడ్స్, బ్యాక్‌గ్రౌండ్స్ మరియు అచీవ్‌మెంట్స్ అన్నీ తొలగించబడతాయి.',
      cancel: 'రద్దు',
      confirmDelete: 'రీసెట్',
      equip: 'సెలెక్ట్',
      equipped: 'వాడుతున్నది',
      buy: 'కొను',
      done: 'పూర్తి',
      locked: 'లాక్',
      needCoins: 'సరిపడా కాయిన్స్ లేవు!',
      unlockedToast: 'అచీవ్‌మెంట్ అన్‌లాక్',
      levelShort: 'లెవల్',
      allCleared: 'అన్ని 50 పూర్తయ్యాయి!',
      unlockedLevel: 'లెవల్',
      starsLabel: 'స్టార్స్',
      unlockedLabel: 'అన్‌లాక్',
      comboText: 'కాంబో',
      freezeText: 'ఫ్రీజ్!',
      goldenText: 'గోల్డెన్!',
      rainbowText: 'బోనస్ x!',
      bombPenalty: '-10 పాయింట్లు • -3 సె.',
      zenRelax: 'జెన్ మోడ్ • హాయిగా ఆడండి',
      progressReset: 'ప్రోగ్రెస్ క్లియర్ చేయబడింది!',
      levelWinBanner: 'లెవల్ పూర్తయింది!',
      freeplayClassic: 'క్లాసిక్ మోడ్',
      freeplayTime: 'టైమ్ అటాక్',
      freeplayZen: 'జెన్ మోడ్',
      on: 'ఆన్',
      off: 'ఆఫ్'
    }
  };

  /* -------------------- GAME CATALOG -------------------- */
  const FRUITS = [
    { id: 'watermelon', name: 'Watermelon', points: 10, radius: 42, juice: '#ff3b5c', rind: '#1f8a4c', flesh: '#ff4260' },
    { id: 'orange',     name: 'Orange',     points: 10, radius: 34, juice: '#ff9500', rind: '#ff8c00', flesh: '#ffaa33' },
    { id: 'apple',      name: 'Apple',      points: 10, radius: 34, juice: '#ff4d5a', rind: '#d92638', flesh: '#fff3d6' },
    { id: 'banana',     name: 'Banana',     points: 10, radius: 38, juice: '#ffe04d', rind: '#ffd000', flesh: '#fff7c2' },
    { id: 'kiwi',       name: 'Kiwi',       points: 10, radius: 32, juice: '#7be058', rind: '#7c5333', flesh: '#82d945' },
    { id: 'pineapple',  name: 'Pineapple',  points: 15, radius: 41, juice: '#ffd166', rind: '#e09f1f', flesh: '#ffe478' },
    { id: 'strawberry', name: 'Strawberry', points: 10, radius: 31, juice: '#ff2e55', rind: '#e61c45', flesh: '#ff708a' },
    { id: 'grapes',     name: 'Grapes',     points: 12, radius: 36, juice: '#a855f7', rind: '#7e22ce', flesh: '#c084fc' }
  ];

  const BLADES = [
    {
      id: 'blue', cost: 0, icon: '🔵',
      nameEn: 'Blue Blade', nameTe: 'బ్లూ బ్లేడ్',
      descEn: 'Crisp ocean slash & sapphire glow', descTe: 'కూల్ బ్లూ గ్లో మరియు నీటి శబ్దం',
      swatch: 'linear-gradient(135deg, #0077ff, #00f5d4)',
      color: '#38bdf8', core: '#e0f7ff', spark: '#00f5d4', sfx: 'blue'
    },
    {
      id: 'golden', cost: 150, icon: '🟡',
      nameEn: 'Golden Blade', nameTe: 'గోల్డెన్ బ్లేడ్',
      descEn: 'Radiant gold arc & metallic ring', descTe: 'బంగారు మెరుపు మరియు రింగ్ శబ్దం',
      swatch: 'linear-gradient(135deg, #ffb703, #fff3b0)',
      color: '#ffb703', core: '#fffbe0', spark: '#ffd166', sfx: 'golden'
    },
    {
      id: 'rainbow', cost: 350, icon: '🌈',
      nameEn: 'Rainbow Blade', nameTe: 'రెయిన్‌బో బ్లేడ్',
      descEn: 'Prismatic trail & chime sweep', descTe: 'రంగురంగుల ట్రెయిల్ మరియు చైమ్ సౌండ్',
      swatch: 'linear-gradient(135deg, #ff3b5c, #ffb703, #2ee59d, #4ea8de, #b565f2)',
      color: 'rainbow', core: '#ffffff', spark: '#ff9de2', sfx: 'rainbow'
    },
    {
      id: 'lightning', cost: 600, icon: '⚡',
      nameEn: 'Lightning Blade', nameTe: 'లైట్నింగ్ బ్లేడ్',
      descEn: 'Crackling bolt trail & electric zap', descTe: 'మెరుపు ట్రెయిల్ మరియు ఎలక్ట్రిక్ జాప్',
      swatch: 'linear-gradient(135deg, #4361ee, #72efdd, #ffffff)',
      color: '#60a5fa', core: '#ffffff', spark: '#c084fc', sfx: 'lightning'
    }
  ];

  const BACKGROUNDS = [
    {
      id: 'dojo', cost: 0, icon: '🪵',
      nameEn: 'Dojo Wood', nameTe: 'డోజో వుడ్',
      descEn: 'Classic warm lantern timber wall', descTe: 'క్లాసిక్ వార్మ్ డోజో బ్యాక్‌గ్రౌండ్',
      swatch: 'linear-gradient(160deg, #5a3420, #2b160c)'
    },
    {
      id: 'garden', cost: 120, icon: '🌙',
      nameEn: 'Night Garden', nameTe: 'నైట్ గార్డెన్',
      descEn: 'Moonlit indigo sky & fireflies', descTe: 'వెన్నెల ఆకాశం మరియు మిణుగురు పురుగులు',
      swatch: 'linear-gradient(160deg, #1b2a4a, #0e1326)'
    },
    {
      id: 'galaxy', cost: 250, icon: '🌌',
      nameEn: 'Cosmic Galaxy', nameTe: 'కాస్మిక్ గెలాక్సీ',
      descEn: 'Nebula clouds & twinkling stars', descTe: 'మెరిసే నక్షత్రాలు మరియు నెబ్యులా',
      swatch: 'linear-gradient(160deg, #3c1464, #0a1432)'
    },
    {
      id: 'beach', cost: 400, icon: '🏝️',
      nameEn: 'Tropical Beach', nameTe: 'బీచ్ సన్‌సెట్',
      descEn: 'Sunset ocean waves & warm breeze', descTe: 'సాయంత్రం సముద్రం మరియు అలలు',
      swatch: 'linear-gradient(180deg, #ff7e5f, #feb47b 50%, #0077b6 100%)'
    },
    {
      id: 'cyber', cost: 550, icon: '🌆',
      nameEn: 'Neon Cyber', nameTe: 'నియాన్ సైబర్',
      descEn: 'Synthwave horizon & neon grid', descTe: 'నియాన్ గ్రిడ్ మరియు రంగుల వెలుగులు',
      swatch: 'linear-gradient(180deg, #1a0633, #5f0f40 55%, #00b4d8)'
    }
  ];

  const ACHIEVEMENTS = [
    { id: 'first_slice',   icon: '🍉', reward: 20,  nameEn: 'First Slice',      nameTe: 'మొదటి స్లైస్',     descEn: 'Slice your first fruit',         descTe: 'మొదటి ఫ్రూట్ స్లైస్ చేయండి',     check: d => d.stats.totalSliced >= 1 },
    { id: 'slice_50',      icon: '🔪', reward: 40,  nameEn: 'Fruit Chopper',    nameTe: 'ఫ్రూట్ చాపర్',      descEn: 'Slice 50 total fruits',          descTe: 'మొత్తం 50 ఫ్రూట్స్ స్లైస్ చేయండి', check: d => d.stats.totalSliced >= 50 },
    { id: 'slice_250',     icon: '⚔️', reward: 80,  nameEn: 'Blade Master',     nameTe: 'బ్లేడ్ మాస్టర్',    descEn: 'Slice 250 total fruits',         descTe: 'మొత్తం 250 ఫ్రూట్స్ స్లైస్ చేయండి',check: d => d.stats.totalSliced >= 250 },
    { id: 'slice_1000',    icon: '👑', reward: 150, nameEn: 'Fruit Legend',     nameTe: 'ఫ్రూట్ లెజెండ్',    descEn: 'Slice 1000 total fruits',        descTe: 'మొత్తం 1000 ఫ్రూట్స్ స్లైస్ చేయండి',check: d => d.stats.totalSliced >= 1000 },
    { id: 'score_200',     icon: '🏆', reward: 30,  nameEn: 'Score 200',        nameTe: 'స్కోర్ 200',        descEn: 'Score 200+ in a single run',     descTe: 'ఒకే గేమ్‌లో 200+ స్కోర్',        check: d => d.stats.highScore >= 200 },
    { id: 'score_500',     icon: '🔥', reward: 60,  nameEn: 'Score 500',        nameTe: 'స్కోర్ 500',        descEn: 'Score 500+ in a single run',     descTe: 'ఒకే గేమ్‌లో 500+ స్కోర్',        check: d => d.stats.highScore >= 500 },
    { id: 'score_1000',    icon: '🌟', reward: 120, nameEn: 'Score 1000',       nameTe: 'స్కోర్ 1000',       descEn: 'Score 1000+ in a single run',    descTe: 'ఒకే గేమ్‌లో 1000+ స్కోర్',       check: d => d.stats.highScore >= 1000 },
    { id: 'combo_4',       icon: '💥', reward: 35,  nameEn: 'Combo Striker',    nameTe: 'కాంబో స్ట్రైకర్',   descEn: 'Hit a 4+ fruit combo',           descTe: '4+ ఫ్రూట్స్ కాంబో కొట్టండి',      check: d => d.stats.bestCombo >= 4 },
    { id: 'combo_7',       icon: '⚡', reward: 90,  nameEn: 'Combo Storm',      nameTe: 'కాంబో స్టార్మ్',    descEn: 'Hit a 7+ fruit combo',           descTe: '7+ ఫ్రూట్స్ కాంబో కొట్టండి',      check: d => d.stats.bestCombo >= 7 },
    { id: 'golden_hunter', icon: '🍍', reward: 50,  nameEn: 'Golden Hunter',    nameTe: 'గోల్డెన్ హంటర్',    descEn: 'Slice 5 Golden Fruits',          descTe: '5 గోల్డెన్ ఫ్రూట్స్ స్లైస్ చేయండి',check: d => d.stats.goldenSliced >= 5 },
    { id: 'lvl_1',         icon: '🟢', reward: 25,  nameEn: 'Level 1 Clear',    nameTe: 'లెవల్ 1 గెలుపు',    descEn: 'Complete Level 1',               descTe: 'లెవల్ 1 పూర్తి చేయండి',           check: d => (d.levelStars[1] || 0) >= 1 },
    { id: 'lvl_10',        icon: '🎖️', reward: 100, nameEn: 'Easy Champion',    nameTe: 'ఈజీ ఛాంపియన్',     descEn: 'Complete Level 10',              descTe: 'లెవల్ 10 పూర్తి చేయండి',          check: d => (d.levelStars[10] || 0) >= 1 }
  ];

  const TIERS = [
    { id: 0, start: 1,  end: 10, emoji: '🟢', color: '#2ee59d', nameKey: 'tierEasy' },
    { id: 1, start: 11, end: 20, emoji: '🟡', color: '#ffd166', nameKey: 'tierMedium' },
    { id: 2, start: 21, end: 30, emoji: '🔴', color: '#ff5c7c', nameKey: 'tierHard' },
    { id: 3, start: 31, end: 40, emoji: '💜', color: '#b565f2', nameKey: 'tierExpert' },
    { id: 4, start: 41, end: 50, emoji: '🔥', color: '#ff7b00', nameKey: 'tierMaster' }
  ];

  /* -------------------- SINGLE SOURCE OF TRUTH: LEVEL CONFIG -------------------- */
  function getLevelConfig(levelNum) {
    const level = Math.max(1, Math.min(MAX_LEVELS, Math.floor(levelNum)));
    const tierIndex = Math.floor((level - 1) / 10);
    const tier = TIERS[tierIndex];

    // Smooth, genuinely achievable target scores (Easy 100->290, Medium 330->610, Hard 660->1020, Expert 1080->1540, Master 1610->2180)
    let targetScore;
    if (level <= 10) {
      targetScore = 100 + (level - 1) * 20;
    } else if (level <= 20) {
      targetScore = 320 + (level - 11) * 32;
    } else if (level <= 30) {
      targetScore = 650 + (level - 21) * 42;
    } else if (level <= 40) {
      targetScore = 1080 + (level - 31) * 52;
    } else {
      targetScore = 1610 + (level - 41) * 65;
    }

    const lives = tierIndex === 0 ? 5 : tierIndex <= 2 ? 4 : 3;
    const timeLimit = Math.min(115, 65 + Math.floor((level - 1) * 0.95));
    const spawnInterval = Math.max(0.75, 1.85 - (level - 1) * 0.022);
    const bombChance = Math.min(0.28, 0.05 + (level - 1) * 0.0048);
    const specialChance = 0.14;
    const maxWave = Math.min(6, 2 + Math.floor((level + 6) / 12));
    const speedMult = 1 + (level - 1) * 0.007;
    const clearBonusCoins = 20 + level * 5;

    return {
      level,
      tierIndex,
      tier,
      targetScore,
      lives,
      timeLimit,
      spawnInterval,
      bombChance,
      specialChance,
      maxWave,
      speedMult,
      clearBonusCoins
    };
  }

  /* -------------------- SAVE DATA -------------------- */
  function defaultSave() {
    return {
      coins: 0,
      unlockedLevel: 1,
      levelStars: {},
      unlockedBlades: ['blue'],
      selectedBlade: 'blue',
      unlockedBackgrounds: ['dojo'],
      selectedBackground: 'dojo',
      achievements: [],
      bestScores: { classic: 0, timeAttack: 0, zen: 0 },
      stats: { totalSliced: 0, goldenSliced: 0, highScore: 0, bestCombo: 0 },
      settings: { lang: 'en', sfx: true, hoverSlice: false, vibration: true }
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      const base = defaultSave();
      return {
        coins: Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : 0,
        unlockedLevel: Number.isFinite(parsed.unlockedLevel) ? Math.max(1, Math.min(MAX_LEVELS, Math.floor(parsed.unlockedLevel))) : 1,
        levelStars: parsed.levelStars && typeof parsed.levelStars === 'object' ? parsed.levelStars : {},
        unlockedBlades: Array.isArray(parsed.unlockedBlades) && parsed.unlockedBlades.length ? Array.from(new Set(['blue', ...parsed.unlockedBlades])) : ['blue'],
        selectedBlade: typeof parsed.selectedBlade === 'string' ? parsed.selectedBlade : 'blue',
        unlockedBackgrounds: Array.isArray(parsed.unlockedBackgrounds) && parsed.unlockedBackgrounds.length ? Array.from(new Set(['dojo', ...parsed.unlockedBackgrounds])) : ['dojo'],
        selectedBackground: typeof parsed.selectedBackground === 'string' ? parsed.selectedBackground : 'dojo',
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
        bestScores: { ...base.bestScores, ...(parsed.bestScores || {}) },
        stats: { ...base.stats, ...(parsed.stats || {}) },
        settings: { ...base.settings, ...(parsed.settings || {}) }
      };
    } catch {
      return defaultSave();
    }
  }

  function persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota/privacy mode errors safely
    }
  }

  let save = loadSave();

  function t(key) {
    const dict = I18N[save.settings.lang] || I18N.en;
    return dict[key] !== undefined ? dict[key] : (I18N.en[key] || key);
  }

  function getBladeObj(id) {
    return BLADES.find(b => b.id === id) || BLADES[0];
  }

  function getBgObj(id) {
    return BACKGROUNDS.find(b => b.id === id) || BACKGROUNDS[0];
  }

  function getTotalStars() {
    let sum = 0;
    for (let i = 1; i <= MAX_LEVELS; i++) {
      sum += Math.min(3, Math.max(0, Number(save.levelStars[i] || 0)));
    }
    return sum;
  }

  /* -------------------- WEB AUDIO SYNTHESIZER -------------------- */
  let audioCtx = null;

  function ensureAudio() {
    if (!save.settings.sfx) return null;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playTone(freq, endFreq, dur, type = 'sine', vol = 0.14, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playNoiseBurst(dur = 0.09, vol = 0.09, freq = 1400) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, ctx.currentTime);
    filter.Q.setValueAtTime(1.4, ctx.currentTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  function playBladeSliceSfx() {
    const blade = getBladeObj(save.selectedBlade);
    if (blade.sfx === 'golden') {
      playNoiseBurst(0.08, 0.08, 2200);
      playTone(880, 1320, 0.14, 'triangle', 0.1);
    } else if (blade.sfx === 'rainbow') {
      playNoiseBurst(0.07, 0.07, 1900);
      playTone(587, 1174, 0.12, 'sine', 0.09);
      playTone(880, 1480, 0.14, 'sine', 0.07, 0.03);
    } else if (blade.sfx === 'lightning') {
      playNoiseBurst(0.09, 0.11, 3200);
      playTone(950, 260, 0.11, 'sawtooth', 0.07);
    } else {
      playNoiseBurst(0.08, 0.09, 1500);
      playTone(520, 240, 0.09, 'sine', 0.07);
    }
  }

  function playGoldenSfx() {
    playTone(784, 784, 0.12, 'triangle', 0.13, 0);
    playTone(1046, 1046, 0.14, 'triangle', 0.13, 0.06);
    playTone(1568, 1568, 0.25, 'sine', 0.12, 0.12);
  }

  function playRainbowSfx() {
    [523, 659, 784, 1046, 1318].forEach((f, idx) => playTone(f, f * 1.04, 0.16, 'sine', 0.09, idx * 0.045));
  }

  function playFreezeSfx() {
    playNoiseBurst(0.18, 0.08, 3600);
    playTone(1400, 620, 0.28, 'sine', 0.11);
    playTone(1900, 950, 0.22, 'triangle', 0.07, 0.05);
  }

  function playBombSfx() {
    playNoiseBurst(0.45, 0.24, 240);
    playTone(140, 38, 0.42, 'sawtooth', 0.18);
  }

  function playComboSfx(count) {
    const base = Math.min(980, 440 + count * 65);
    playTone(base, base * 1.25, 0.14, 'triangle', 0.11);
  }

  function playLevelWinSfx() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => playTone(n, n, 0.28, 'triangle', 0.13, i * 0.09));
    playTone(1318, 1318, 0.45, 'sine', 0.12, 0.36);
  }

  function playUiClick() {
    playTone(620, 480, 0.05, 'sine', 0.06);
  }

  function vibrate(pattern) {
    if (!save.settings.vibration) return;
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch {}
  }

  /* -------------------- DOM REFERENCES -------------------- */
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas');
  const ctx = canvas.getContext('2d');
  const fxOverlay = $('fxOverlay');
  const toastContainer = $('toastContainer');

  const screens = {
    loading: $('loadingScreen'),
    menu: $('menuScreen')
  };
  const hud = $('hud');

  const modals = {
    mode: $('modeModal'),
    levels: $('levelsModal'),
    rewards: $('rewardsModal'),
    settings: $('settingsModal'),
    pause: $('pauseModal'),
    levelComplete: $('levelCompleteModal'),
    gameOver: $('gameOverModal'),
    resetConfirm: $('resetConfirmModal')
  };

  /* -------------------- GAME RUNTIME STATE -------------------- */
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = 1;

  let state = STATES.LOADING;
  let playKind = 'classic'; // 'classic' | 'timeAttack' | 'zen' | 'level'
  let activeLevelNum = 1;
  let activeLevelConfig = null;
  let levelWinTriggered = false;
  let winDelayTimer = 0;

  let score = 0;
  let runCoins = 0;
  let lives = 3;
  let maxLives = 3;
  let timeLeft = 60;
  let slicedThisRun = 0;
  let maxComboThisRun = 0;
  let startGraceTimer = 0;

  // Bonuses
  let freezeTimer = 0;
  let rainbowTimer = 0;
  let scoreMultiplier = 1;

  // Combo tracker (tracks rapid slices within 0.65s window)
  let comboCount = 0;
  let comboTimer = 0;

  // Juice / FX
  let screenShake = 0;
  let dangerFlash = 0;
  let spawnTimer = 0.6;
  let ambientSpawnTimer = 0.4;
  let globalTime = 0;
  let bgParticles = [];

  // Entities
  let entities = [];
  let halves = [];
  let particles = [];
  let splatters = [];
  let floatingTexts = [];
  let activePointers = new Map(); // pointerId -> { points: [{x,y,t}], lastX, lastY, isDown }
  let hoverCursor = null;

  // UI tab state
  let currentTierTab = 0;
  let currentRewardTab = 'blades';

  /* -------------------- RESIZE & DPR -------------------- */
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    viewW = Math.max(320, Math.round(rect.width || window.innerWidth));
    viewH = Math.max(320, Math.round(rect.height || window.innerHeight));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initBgParticles();
  }

  function initBgParticles() {
    bgParticles = [];
    const count = 42;
    for (let i = 0; i < count; i++) {
      bgParticles.push({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        r: 1 + Math.random() * 2.4,
        speed: 8 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() * 360
      });
    }
  }

  /* -------------------- UI HELPERS -------------------- */
  function showToast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    toastContainer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 2850);
  }

  function closeAllModals() {
    Object.values(modals).forEach(m => m.classList.remove('open'));
  }

  function openModal(name) {
    closeAllModals();
    if (modals[name]) modals[name].classList.add('open');
  }

  function setScreen(name) {
    Object.entries(screens).forEach(([k, el]) => {
      el.classList.toggle('active', k === name);
    });
  }

  function applyLanguage() {
    document.documentElement.lang = save.settings.lang === 'te' ? 'te' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    $('langEnBtn').classList.toggle('active', save.settings.lang === 'en');
    $('langTeBtn').classList.toggle('active', save.settings.lang === 'te');

    $('toggleSfx').setAttribute('aria-pressed', String(save.settings.sfx));
    $('toggleSfx').textContent = save.settings.sfx ? t('on') : t('off');
    $('toggleHover').setAttribute('aria-pressed', String(save.settings.hoverSlice));
    $('toggleHover').textContent = save.settings.hoverSlice ? t('on') : t('off');
    $('toggleVibe').setAttribute('aria-pressed', String(save.settings.vibration));
    $('toggleVibe').textContent = save.settings.vibration ? t('on') : t('off');

    refreshMenuStats();
    if (modals.levels.classList.contains('open')) renderLevelsGrid();
    if (modals.rewards.classList.contains('open')) renderRewards();
  }

  function refreshMenuStats() {
    $('menuCoins').textContent = save.coins;
    $('menuStars').textContent = `${getTotalStars()}/${MAX_LEVELS * 3}`;
    $('rewardsCoins').textContent = save.coins;
    $('bestClassic').textContent = save.bestScores.classic || 0;
    $('bestTime').textContent = save.bestScores.timeAttack || 0;
    $('bestZen').textContent = save.bestScores.zen || 0;
  }

  function renderLevelsGrid() {
    const tier = TIERS[currentTierTab] || TIERS[0];
    document.querySelectorAll('.tier-tab').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.tier) === currentTierTab);
    });
    $('levelsSummary').textContent = `${t('unlockedLabel')}: ${save.unlockedLevel}/${MAX_LEVELS} • ${t('starsLabel')}: ${getTotalStars()}/${MAX_LEVELS * 3}`;

    const grid = $('levelsGrid');
    grid.innerHTML = '';

    for (let lv = tier.start; lv <= tier.end; lv++) {
      const cfg = getLevelConfig(lv);
      const stars = Math.min(3, Number(save.levelStars[lv] || 0));
      const unlocked = lv <= save.unlockedLevel;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-card' + (!unlocked ? ' locked' : '') + (stars > 0 ? ' completed' : '');
      btn.disabled = !unlocked;

      const starStr = unlocked ? ('⭐'.repeat(stars) + '☆'.repeat(3 - stars)) : '🔒';
      btn.innerHTML = `
        <span class="level-num">${lv}</span>
        <span class="level-stars">${starStr}</span>
        <span class="level-target">🎯 ${cfg.targetScore}</span>
        <span class="level-tier-dot">${cfg.tier.emoji} ${t(cfg.tier.nameKey)}</span>
      `;
      if (unlocked) {
        btn.addEventListener('click', () => {
          playUiClick();
          startGame('level', lv);
        });
      }
      grid.appendChild(btn);
    }
  }

  function renderRewards() {
    $('rewardsCoins').textContent = save.coins;
    document.querySelectorAll('.reward-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === currentRewardTab);
    });
    const wrap = $('rewardsContent');
    wrap.innerHTML = '';
    const isTe = save.settings.lang === 'te';

    if (currentRewardTab === 'blades') {
      BLADES.forEach(blade => {
        const owned = save.unlockedBlades.includes(blade.id);
        const equipped = save.selectedBlade === blade.id;
        const card = document.createElement('div');
        card.className = 'reward-item' + (equipped ? ' equipped' : '');

        let actionHtml = '';
        if (equipped) {
          actionHtml = `<button class="btn btn-success btn-sm" type="button" disabled>${t('equipped')}</button>`;
        } else if (owned) {
          actionHtml = `<button class="btn btn-secondary btn-sm" type="button" data-action="equip-blade" data-id="${blade.id}">${t('equip')}</button>`;
        } else {
          actionHtml = `<button class="btn btn-primary btn-sm" type="button" data-action="buy-blade" data-id="${blade.id}">🪙 ${blade.cost}</button>`;
        }

        card.innerHTML = `
          <div class="reward-left">
            <div class="reward-swatch" style="background:${blade.swatch}">${blade.icon}</div>
            <div>
              <div class="reward-title">${isTe ? blade.nameTe : blade.nameEn}</div>
              <div class="reward-desc">${isTe ? blade.descTe : blade.descEn}</div>
            </div>
          </div>
          <div class="reward-action">${actionHtml}</div>
        `;
        wrap.appendChild(card);
      });
    } else if (currentRewardTab === 'backgrounds') {
      BACKGROUNDS.forEach(bg => {
        const owned = save.unlockedBackgrounds.includes(bg.id);
        const equipped = save.selectedBackground === bg.id;
        const card = document.createElement('div');
        card.className = 'reward-item' + (equipped ? ' equipped' : '');

        let actionHtml = '';
        if (equipped) {
          actionHtml = `<button class="btn btn-success btn-sm" type="button" disabled>${t('equipped')}</button>`;
        } else if (owned) {
          actionHtml = `<button class="btn btn-secondary btn-sm" type="button" data-action="equip-bg" data-id="${bg.id}">${t('equip')}</button>`;
        } else {
          actionHtml = `<button class="btn btn-primary btn-sm" type="button" data-action="buy-bg" data-id="${bg.id}">🪙 ${bg.cost}</button>`;
        }

        card.innerHTML = `
          <div class="reward-left">
            <div class="reward-swatch" style="background:${bg.swatch}">${bg.icon}</div>
            <div>
              <div class="reward-title">${isTe ? bg.nameTe : bg.nameEn}</div>
              <div class="reward-desc">${isTe ? bg.descTe : bg.descEn}</div>
            </div>
          </div>
          <div class="reward-action">${actionHtml}</div>
        `;
        wrap.appendChild(card);
      });
    } else {
      ACHIEVEMENTS.forEach(ach => {
        const done = save.achievements.includes(ach.id);
        const card = document.createElement('div');
        card.className = 'reward-item' + (done ? ' equipped' : ' locked-ach');
        card.innerHTML = `
          <div class="reward-left">
            <div class="reward-swatch" style="background:${done ? 'rgba(46,229,157,0.22)' : 'rgba(255,255,255,0.08)'}">${ach.icon}</div>
            <div>
              <div class="reward-title">${isTe ? ach.nameTe : ach.nameEn}</div>
              <div class="reward-desc">${isTe ? ach.descTe : ach.descEn}</div>
            </div>
          </div>
          <div class="reward-action">
            <span class="badge-soft">${done ? `✅ ${t('done')}` : `🪙 +${ach.reward}`}</span>
          </div>
        `;
        wrap.appendChild(card);
      });
    }

    wrap.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        const id = btn.dataset.id;
        if (action === 'equip-blade') {
          save.selectedBlade = id;
          persistSave();
          playUiClick();
          renderRewards();
        } else if (action === 'buy-blade') {
          const item = getBladeObj(id);
          if (save.coins >= item.cost) {
            save.coins -= item.cost;
            save.unlockedBlades.push(id);
            save.selectedBlade = id;
            persistSave();
            playLevelWinSfx();
            showToast(`⚔️ ${isTe ? item.nameTe : item.nameEn} ${t('unlockedLabel')}!`);
            refreshMenuStats();
            renderRewards();
          } else {
            showToast(`🪙 ${t('needCoins')}`);
          }
        } else if (action === 'equip-bg') {
          save.selectedBackground = id;
          persistSave();
          playUiClick();
          renderRewards();
        } else if (action === 'buy-bg') {
          const item = getBgObj(id);
          if (save.coins >= item.cost) {
            save.coins -= item.cost;
            save.unlockedBackgrounds.push(id);
            save.selectedBackground = id;
            persistSave();
            playLevelWinSfx();
            showToast(`🌌 ${isTe ? item.nameTe : item.nameEn} ${t('unlockedLabel')}!`);
            refreshMenuStats();
            renderRewards();
          } else {
            showToast(`🪙 ${t('needCoins')}`);
          }
        }
      });
    });
  }

  /* -------------------- ACHIEVEMENTS CHECK -------------------- */
  function checkAchievements() {
    let newlyUnlocked = false;
    const isTe = save.settings.lang === 'te';
    ACHIEVEMENTS.forEach(ach => {
      if (!save.achievements.includes(ach.id) && ach.check(save)) {
        save.achievements.push(ach.id);
        save.coins += ach.reward;
        newlyUnlocked = true;
        showToast(`${ach.icon} ${t('unlockedToast')}: ${isTe ? ach.nameTe : ach.nameEn} (+${ach.reward}🪙)`);
      }
    });
    if (newlyUnlocked) {
      persistSave();
      refreshMenuStats();
    }
  }

  /* -------------------- HUD UPDATE -------------------- */
  function updateHud() {
    $('hudScore').textContent = score;
    $('hudCoins').textContent = save.coins;

    // Timer display
    const timerChip = $('hudTimerChip');
    if (playKind === 'timeAttack' || playKind === 'level') {
      timerChip.classList.remove('hidden');
      const sec = Math.max(0, Math.ceil(timeLeft));
      $('hudTimer').textContent = `${sec}s`;
      timerChip.classList.toggle('urgent', sec <= 10 && state === STATES.PLAYING);
    } else if (playKind === 'zen') {
      timerChip.classList.remove('hidden');
      $('hudTimer').textContent = '∞';
      timerChip.classList.remove('urgent');
    } else {
      timerChip.classList.add('hidden');
    }

    // Lives display
    const livesChip = $('hudLivesChip');
    if (playKind === 'classic' || playKind === 'level') {
      livesChip.classList.remove('hidden');
      const full = Math.max(0, lives);
      const empty = Math.max(0, maxLives - full);
      $('hudLives').textContent = '❤️'.repeat(full) + '🖤'.repeat(empty);
    } else {
      livesChip.classList.add('hidden');
    }

    // Level Progress Bar (single source of truth: activeLevelConfig.targetScore)
    const lvlBar = $('hudLevelBar');
    if (playKind === 'level' && activeLevelConfig) {
      lvlBar.classList.remove('hidden');
      $('hudLevelTag').textContent = `${t('levelShort')} ${activeLevelConfig.level}`;
      const shownScore = Math.min(score, activeLevelConfig.targetScore);
      const pct = Math.min(100, Math.round((score / activeLevelConfig.targetScore) * 100));
      $('hudLevelScore').textContent = `${score} / ${activeLevelConfig.targetScore}`;
      $('hudLevelFill').style.width = `${pct}%`;
      if (shownScore >= activeLevelConfig.targetScore) {
        $('hudLevelFill').style.background = 'linear-gradient(90deg, #2ee59d, #ffe066)';
      } else {
        $('hudLevelFill').style.background = 'linear-gradient(90deg, #2ee59d, #ffb703, #ff3b5c)';
      }
    } else {
      lvlBar.classList.add('hidden');
    }

    // Combo badge
    const comboChip = $('hudComboChip');
    if (comboCount >= 2 && comboTimer > 0) {
      comboChip.classList.remove('hidden');
      $('hudCombo').textContent = `${comboCount}x`;
    } else {
      comboChip.classList.add('hidden');
    }

    // Bonus badges
    const badges = [];
    if (rainbowTimer > 0) badges.push(`<span class="bonus-pill rainbow">🌈 ${scoreMultiplier}x • ${Math.ceil(rainbowTimer)}s</span>`);
    if (freezeTimer > 0) badges.push(`<span class="bonus-pill freeze">❄️ ${Math.ceil(freezeTimer)}s</span>`);
    $('hudBonusBadges').innerHTML = badges.join('');

    // FX overlay classes
    fxOverlay.classList.toggle('freeze', freezeTimer > 0 && state === STATES.PLAYING);
    fxOverlay.classList.toggle('rainbow', rainbowTimer > 0 && state === STATES.PLAYING);
    fxOverlay.classList.toggle('danger', dangerFlash > 0);
    fxOverlay.classList.toggle('win', state === STATES.LEVEL_WIN_DELAY);
  }

  /* -------------------- START / PAUSE / MENU FLOW -------------------- */
  function clearPlayEntities() {
    entities = [];
    halves = [];
    particles = [];
    splatters = [];
    floatingTexts = [];
    activePointers.clear();
  }

  function startGame(kind, levelNum = 1) {
    ensureAudio();
    closeAllModals();
    setScreen(''); // hide menu/loading
    clearPlayEntities();

    playKind = kind;
    score = 0;
    runCoins = 0;
    slicedThisRun = 0;
    maxComboThisRun = 0;
    comboCount = 0;
    comboTimer = 0;
    freezeTimer = 0;
    rainbowTimer = 0;
    scoreMultiplier = 1;
    screenShake = 0;
    dangerFlash = 0;
    levelWinTriggered = false;
    winDelayTimer = 0;
    startGraceTimer = 0.25;
    spawnTimer = 0.45;

    if (kind === 'level') {
      activeLevelNum = Math.max(1, Math.min(MAX_LEVELS, Math.floor(levelNum)));
      activeLevelConfig = getLevelConfig(activeLevelNum);
      lives = activeLevelConfig.lives;
      maxLives = activeLevelConfig.lives;
      timeLeft = activeLevelConfig.timeLimit;
    } else if (kind === 'timeAttack') {
      activeLevelConfig = null;
      lives = 99;
      maxLives = 99;
      timeLeft = 60;
    } else if (kind === 'zen') {
      activeLevelConfig = null;
      lives = 99;
      maxLives = 99;
      timeLeft = 9999;
    } else {
      playKind = 'classic';
      activeLevelConfig = null;
      lives = 3;
      maxLives = 3;
      timeLeft = 9999;
    }

    state = STATES.PLAYING;
    hud.classList.remove('hidden');
    updateHud();

    // Launch an inviting first wave right away
    spawnWave(playKind === 'level' && activeLevelConfig.level <= 3 ? 2 : 2);
  }

  function pauseGame() {
    if (state !== STATES.PLAYING) return;
    state = STATES.PAUSED;
    activePointers.clear();
    $('pauseSubtitle').textContent = `${t('hudScore')}: ${score}` + (playKind === 'level' && activeLevelConfig ? ` / ${activeLevelConfig.targetScore}` : '');
    openModal('pause');
  }

  function resumeGame() {
    if (state !== STATES.PAUSED) return;
    closeAllModals();
    state = STATES.PLAYING;
    startGraceTimer = 0.22;
    activePointers.clear();
    updateHud();
  }

  function goToMenu() {
    closeAllModals();
    clearPlayEntities();
    hud.classList.add('hidden');
    fxOverlay.className = '';
    state = STATES.MENU;
    activeLevelConfig = null;
    levelWinTriggered = false;
    setScreen('menu');
    refreshMenuStats();
  }

  /* -------------------- CENTRALIZED SCORING & LEVEL WIN FIX -------------------- */
  function addScore(rawPoints, x, y, color = '#ffe066', labelExtra = '') {
    if (state !== STATES.PLAYING && state !== STATES.LEVEL_WIN_DELAY) return;

    const gained = Math.round(rawPoints * scoreMultiplier);
    score = Math.max(0, score + gained);

    if (score > save.stats.highScore) {
      save.stats.highScore = score;
    }
    if ((playKind === 'classic' || playKind === 'timeAttack' || playKind === 'zen') && score > (save.bestScores[playKind] || 0)) {
      save.bestScores[playKind] = score;
    }

    const txt = labelExtra ? `${labelExtra} +${gained}` : `+${gained}`;
    spawnFloatingText(x, y, txt, color, scoreMultiplier > 1 || rawPoints >= 50 ? 30 : 24);

    updateHud();
    checkLevelComplete();
  }

  function checkLevelComplete() {
    if (
      state === STATES.PLAYING &&
      playKind === 'level' &&
      !levelWinTriggered &&
      activeLevelConfig &&
      score >= activeLevelConfig.targetScore
    ) {
      triggerLevelWin();
    }
  }

  function triggerLevelWin() {
    if (levelWinTriggered || !activeLevelConfig) return;
    levelWinTriggered = true;
    state = STATES.LEVEL_WIN_DELAY;
    winDelayTimer = 1.15;
    activePointers.clear();

    playLevelWinSfx();
    vibrate([40, 30, 60]);

    // Convert any active bombs safely into sparkling bursts so nothing harms player
    entities.forEach(e => {
      if (e.kind === 'bomb') {
        spawnBurst(e.x, e.y, '#ffe066', 14);
        e.sliced = true;
      }
    });

    // Big confetti celebration
    for (let i = 0; i < 65; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const spd = 220 + Math.random() * 440;
      const colors = ['#ff3b5c', '#ffb703', '#2ee59d', '#00f5d4', '#b565f2', '#fff3b0'];
      particles.push({
        x: viewW * (0.25 + Math.random() * 0.5),
        y: viewH * 0.45,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 120,
        r: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 1.4 + Math.random() * 0.8,
        maxLife: 2.2,
        confetti: true,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 12
      });
    }

    spawnFloatingText(viewW / 2, viewH * 0.36, t('levelWinBanner'), '#ffe66d', 38);
    updateHud();
  }

  function finalizeLevelWin() {
    const cfg = activeLevelConfig;
    if (!cfg) return;

    // Fair 1-3 star calculation upon reaching targetScore immediately
    let stars = 1;
    const lifeRatio = maxLives > 0 ? lives / maxLives : 1;
    const timeRatio = cfg.timeLimit > 0 ? timeLeft / cfg.timeLimit : 0;

    if (lifeRatio >= 0.5 && (timeRatio >= 0.18 || maxComboThisRun >= 3)) {
      stars = 2;
    }
    if (lives >= maxLives || (lifeRatio >= 0.7 && (timeRatio >= 0.3 || maxComboThisRun >= 4))) {
      stars = 3;
    }

    const prevStars = Number(save.levelStars[cfg.level] || 0);
    if (stars > prevStars) save.levelStars[cfg.level] = stars;

    const bonusCoins = cfg.clearBonusCoins + stars * 10;
    save.coins += bonusCoins;
    runCoins += bonusCoins;

    let unlockedMsg = t('allCleared');
    if (cfg.level < MAX_LEVELS) {
      if (save.unlockedLevel < cfg.level + 1) {
        save.unlockedLevel = cfg.level + 1;
      }
      unlockedMsg = `${t('unlockedLevel')} ${cfg.level + 1}`;
    }

    checkAchievements();
    persistSave();
    refreshMenuStats();

    state = STATES.LEVEL_COMPLETE;
    $('winLevelBadge').textContent = `${t('levelShort')} ${cfg.level} • ${cfg.tier.emoji} ${t(cfg.tier.nameKey)}`;
    $('winStars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    $('winScore').textContent = `${score} / ${cfg.targetScore}`;
    $('winCombo').textContent = `${maxComboThisRun}x`;
    $('winCoins').textContent = `+${runCoins} 🪙`;
    $('winUnlock').textContent = unlockedMsg;
    $('btnNextLevel').style.display = cfg.level < MAX_LEVELS ? 'inline-flex' : 'none';

    updateHud();
    openModal('levelComplete');
  }

  function triggerGameOver(reasonKey, emoji = '💥') {
    if (levelWinTriggered || state !== STATES.PLAYING) return;
    state = STATES.GAMEOVER;
    activePointers.clear();

    // Update best scores for freeplay modes
    if (playKind === 'classic' || playKind === 'timeAttack' || playKind === 'zen') {
      if (score > (save.bestScores[playKind] || 0)) {
        save.bestScores[playKind] = score;
      }
    }

    checkAchievements();
    persistSave();
    refreshMenuStats();

    $('gameOverEmoji').textContent = emoji;
    $('gameOverTitle').textContent = reasonKey === 'timeUp' ? t('timeUp') : t('gameOver');
    $('gameOverReason').textContent = t(reasonKey);
    $('overScore').textContent = score;
    $('overSliced').textContent = slicedThisRun;
    $('overCoins').textContent = `+${runCoins} 🪙`;

    if (playKind === 'level' && activeLevelConfig) {
      $('overTargetRow').classList.remove('hidden');
      $('overTarget').textContent = activeLevelConfig.targetScore;
      $('overBest').textContent = `${t('levelShort')} ${activeLevelConfig.level}`;
    } else {
      $('overTargetRow').classList.add('hidden');
      $('overBest').textContent = save.bestScores[playKind] || score;
    }

    updateHud();
    openModal('gameOver');
  }

  /* -------------------- SPAWNING -------------------- */
  function createEntity(kind, fruitDef = null, isAmbient = false) {
    const baseRadius = kind === 'bomb'
      ? 33
      : kind === 'golden'
        ? 42
        : kind === 'rainbow' || kind === 'freeze'
          ? 36
          : fruitDef.radius;

    // Responsive scale so fruits feel great on both tiny phones & big desktops
    const scale = Math.max(0.84, Math.min(1.18, Math.min(viewW, viewH) / 680));
    const r = baseRadius * scale;

    const marginX = Math.max(r + 24, viewW * 0.12);
    const startX = marginX + Math.random() * Math.max(60, viewW - marginX * 2);
    const startY = viewH + r + 14;

    const gravity = Math.max(540, Math.min(900, viewH * 1.12));
    // Desired apex strictly within visible playfield [14% H, 38% H]
    const apexY = viewH * (0.14 + Math.random() * 0.24);
    const rise = Math.max(180, startY - apexY);
    const speedMult = (playKind === 'level' && activeLevelConfig && !isAmbient) ? Math.min(1.18, activeLevelConfig.speedMult) : 1;
    const vy = -Math.sqrt(2 * gravity * rise) * (0.98 + Math.random() * 0.04);

    // Aim comfortably toward screen center
    const targetX = viewW * (0.2 + Math.random() * 0.6);
    const flightTime = (2 * Math.abs(vy)) / gravity;
    const vx = (targetX - startX) / Math.max(0.85, flightTime) * (0.85 + Math.random() * 0.3);

    return {
      kind, // 'fruit' | 'bomb' | 'golden' | 'rainbow' | 'freeze'
      fruit: fruitDef,
      x: startX,
      y: startY,
      vx,
      vy,
      g: gravity * (speedMult > 1 ? 1 + (speedMult - 1) * 0.35 : 1),
      r,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 3.6,
      sliced: false,
      escaped: false,
      ambient: isAmbient,
      age: 0
    };
  }

  function spawnWave(forcedCount = null) {
    let bombChance = 0.14;
    let specialChance = 0.14;
    let maxWave = 4;

    if (playKind === 'zen') {
      bombChance = 0;
      specialChance = 0.16;
      maxWave = 4;
    } else if (playKind === 'timeAttack') {
      bombChance = 0.13;
      specialChance = 0.18;
      maxWave = 5;
    } else if (playKind === 'level' && activeLevelConfig) {
      bombChance = activeLevelConfig.bombChance;
      specialChance = activeLevelConfig.specialChance;
      maxWave = activeLevelConfig.maxWave;
    }

    const count = forcedCount || (1 + Math.floor(Math.random() * maxWave));
    let spawnedBomb = false;

    for (let i = 0; i < count; i++) {
      const roll = Math.random();
      if (bombChance > 0 && !spawnedBomb && roll < bombChance) {
        entities.push(createEntity('bomb'));
        spawnedBomb = true;
      } else if (roll < bombChance + specialChance) {
        const sp = Math.random();
        if (sp < 0.42) entities.push(createEntity('golden'));
        else if (sp < 0.72) entities.push(createEntity('rainbow'));
        else entities.push(createEntity('freeze'));
      } else {
        const f = FRUITS[Math.floor(Math.random() * FRUITS.length)];
        entities.push(createEntity('fruit', f));
      }
    }
  }

  /* -------------------- COLLISION & SLICING -------------------- */
  function distPointToSegSq(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.0001) {
      const ex = px - x1;
      const ey = py - y1;
      return ex * ex + ey * ey;
    }
    const tParam = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    const projX = x1 + tParam * dx;
    const projY = y1 + tParam * dy;
    const ex = px - projX;
    const ey = py - projY;
    return ex * ex + ey * ey;
  }

  function handleSwipeSegment(x1, y1, x2, y2) {
    if (state !== STATES.PLAYING || levelWinTriggered) return;
    if (startGraceTimer > 0) return;

    const segDist = Math.hypot(x2 - x1, y2 - y1);
    if (segDist < 3.5) return; // ignore micro-jitter / stationary taps

    const swipeAngle = Math.atan2(y2 - y1, x2 - x1);

    for (let i = 0; i < entities.length; i++) {
      const ent = entities[i];
      if (ent.sliced || ent.escaped || ent.ambient) continue;

      // Generous fruit hitbox, forgiving bomb hitbox
      const hitFactor = ent.kind === 'bomb' ? 0.72 : 1.18;
      const hitR = ent.r * hitFactor;
      const dSq = distPointToSegSq(ent.x, ent.y, x1, y1, x2, y2);

      if (dSq <= hitR * hitR) {
        sliceEntity(ent, swipeAngle);
        // Stop processing further slices immediately if bomb ended the run or win triggered
        if (state !== STATES.PLAYING) break;
      }
    }
  }

  function spawnHalves(ent, angle) {
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    const push = 95 + Math.random() * 55;
    [-1, 1].forEach(side => {
      halves.push({
        kind: ent.kind,
        fruit: ent.fruit,
        x: ent.x + nx * side * 4,
        y: ent.y + ny * side * 4,
        vx: ent.vx * 0.55 + nx * side * push,
        vy: Math.min(ent.vy * 0.5, -70) + ny * side * push * 0.4,
        g: ent.g * 0.95,
        r: ent.r,
        rot: angle,
        vr: side * (2.6 + Math.random() * 2.5),
        side,
        life: 1.6,
        maxLife: 1.6
      });
    });
  }

  function spawnBurst(x, y, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        r: 2.5 + Math.random() * 4.5,
        color,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        confetti: false
      });
    }
    if (splatters.length > 18) splatters.shift();
    splatters.push({
      x, y, color, r: 22 + Math.random() * 20, alpha: 0.42
    });
  }

  function spawnFloatingText(x, y, text, color = '#fff', size = 24) {
    floatingTexts.push({
      x: Math.max(60, Math.min(viewW - 60, x)),
      y: Math.max(70, Math.min(viewH - 60, y)),
      text,
      color,
      size,
      life: 1.0,
      maxLife: 1.0
    });
  }

  function sliceEntity(ent, angle) {
    ent.sliced = true;

    // BOMB!
    if (ent.kind === 'bomb') {
      playBombSfx();
      vibrate([120, 40, 180]);
      screenShake = 18;
      dangerFlash = 0.45;
      spawnBurst(ent.x, ent.y, '#ff5e3a', 34);
      spawnBurst(ent.x, ent.y, '#ffd166', 18);

      if (playKind === 'timeAttack') {
        score = Math.max(0, score - 10);
        timeLeft = Math.max(0, timeLeft - 3);
        comboCount = 0;
        spawnFloatingText(ent.x, ent.y, t('bombPenalty'), '#ff4d6d', 28);
        updateHud();
      } else {
        triggerGameOver('bombHit', '💥');
      }
      return;
    }

    // Regular or Special Fruit
    slicedThisRun++;
    save.stats.totalSliced++;

    // Update rapid-slice combo window
    comboTimer = 0.72;
    comboCount++;
    if (comboCount > maxComboThisRun) maxComboThisRun = comboCount;
    if (comboCount > save.stats.bestCombo) save.stats.bestCombo = comboCount;

    spawnHalves(ent, angle);
    vibrate(14);

    if (ent.kind === 'golden') {
      playGoldenSfx();
      spawnBurst(ent.x, ent.y, '#ffd700', 28);
      save.stats.goldenSliced++;
      save.coins += 10;
      runCoins += 10;
      addScore(50, ent.x, ent.y, '#ffe66d', `🍍 ${t('goldenText')}`);
    } else if (ent.kind === 'rainbow') {
      playRainbowSfx();
      spawnBurst(ent.x, ent.y, '#ff70e0', 26);
      rainbowTimer = 8.0;
      scoreMultiplier = scoreMultiplier >= 2 ? 3 : 2;
      save.coins += 3;
      runCoins += 3;
      addScore(20, ent.x, ent.y, '#a5f3fc', `🌈 ${scoreMultiplier}x`);
    } else if (ent.kind === 'freeze') {
      playFreezeSfx();
      spawnBurst(ent.x, ent.y, '#67e8f9', 26);
      freezeTimer = 6.0;
      save.coins += 3;
      runCoins += 3;
      addScore(15, ent.x, ent.y, '#7dd3fc', `❄️ ${t('freezeText')}`);
    } else {
      playBladeSliceSfx();
      spawnBurst(ent.x, ent.y, ent.fruit.juice, 18);
      const basePts = ent.fruit.points;
      const comboCoinBonus = comboCount >= 3 ? 2 : 1;
      save.coins += comboCoinBonus;
      runCoins += comboCoinBonus;
      addScore(basePts, ent.x, ent.y, ent.fruit.juice);
    }

    // Bonus points on 3+ combos!
    if (comboCount >= 3 && state === STATES.PLAYING) {
      playComboSfx(comboCount);
      spawnFloatingText(ent.x, ent.y - 36, `🔥 ${comboCount}x ${t('comboText')} +5`, '#ff9f1c', 22);
      addScore(5, ent.x, ent.y - 16, '#ffb703');
    }

    checkAchievements();
    persistSave();
  }

  /* -------------------- POINTER INPUT (TOUCH / MOUSE / PEN) -------------------- */
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function pushTrailPoint(pid, x, y, isDown) {
    const now = performance.now();
    let rec = activePointers.get(pid);
    if (!rec) {
      rec = { points: [{ x, y, t: now }], lastX: x, lastY: y, isDown };
      activePointers.set(pid, rec);
      return;
    }
    const px = rec.lastX;
    const py = rec.lastY;
    rec.lastX = x;
    rec.lastY = y;
    rec.isDown = isDown;
    rec.points.push({ x, y, t: now });
    if (rec.points.length > 22) rec.points.shift();

    handleSwipeSegment(px, py, x, y);
  }

  canvas.addEventListener('pointerdown', e => {
    ensureAudio();
    if (state !== STATES.PLAYING) return;
    const p = getCanvasPos(e);
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    activePointers.set(e.pointerId, { points: [{ x: p.x, y: p.y, t: performance.now() }], lastX: p.x, lastY: p.y, isDown: true });
  });

  canvas.addEventListener('pointermove', e => {
    const p = getCanvasPos(e);
    if (e.pointerType === 'mouse') {
      hoverCursor = p;
    }
    if (state !== STATES.PLAYING) return;
    const rec = activePointers.get(e.pointerId);
    const shouldSlice = (rec && rec.isDown) || (e.pointerType === 'mouse' && save.settings.hoverSlice);
    if (shouldSlice) {
      pushTrailPoint(e.pointerId, p.x, p.y, Boolean(rec && rec.isDown));
    }
  });

  function releasePointer(e) {
    const rec = activePointers.get(e.pointerId);
    if (rec) rec.isDown = false;
  }

  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', e => activePointers.delete(e.pointerId));
  canvas.addEventListener('pointerleave', () => { hoverCursor = null; });

  window.addEventListener('blur', () => {
    activePointers.clear();
    if (state === STATES.PLAYING) pauseGame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === STATES.PLAYING) {
      pauseGame();
    }
  });

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      if (state === STATES.PLAYING) pauseGame();
      else if (state === STATES.PAUSED) resumeGame();
    }
  });

  /* -------------------- UPDATE LOOP -------------------- */
  function update(dt) {
    globalTime += dt;

    // Update trails age & prune old points
    const now = performance.now();
    for (const [pid, rec] of activePointers.entries()) {
      rec.points = rec.points.filter(pt => now - pt.t < 210);
      if (!rec.isDown && rec.points.length === 0) activePointers.delete(pid);
    }

    // Background particle drift
    bgParticles.forEach(bp => {
      bp.y -= bp.speed * dt * (freezeTimer > 0 ? 0.35 : 1);
      if (bp.y < -12) {
        bp.y = viewH + 12;
        bp.x = Math.random() * viewW;
      }
    });

    // FX decay
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 42);
    if (dangerFlash > 0) dangerFlash = Math.max(0, dangerFlash - dt * 1.4);

    // Ambient fruits during Loading / Menu
    if (state === STATES.LOADING || state === STATES.MENU) {
      ambientSpawnTimer -= dt;
      if (ambientSpawnTimer <= 0 && entities.length < 7) {
        const f = FRUITS[Math.floor(Math.random() * FRUITS.length)];
        entities.push(createEntity('fruit', f, true));
        ambientSpawnTimer = 0.75 + Math.random() * 0.8;
      }
      for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        e.age += dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vy += e.g * dt;
        e.rot += e.vr * dt;
        if (e.vy > 0 && e.y > viewH + e.r * 1.8) entities.splice(i, 1);
      }
      return;
    }

    if (state === STATES.PAUSED || state === STATES.LEVEL_COMPLETE || state === STATES.GAMEOVER) {
      return;
    }

    // Level win celebratory slow-mo delay
    if (state === STATES.LEVEL_WIN_DELAY) {
      const slowDt = dt * 0.45;
      stepVisualEntities(slowDt);
      winDelayTimer -= dt;
      if (winDelayTimer <= 0) {
        finalizeLevelWin();
      }
      updateHud();
      return;
    }

    // STATE === PLAYING
    // Check Level Complete FIRST every frame before any loss/timer checks!
    checkLevelComplete();
    if (state !== STATES.PLAYING) return;

    if (startGraceTimer > 0) startGraceTimer = Math.max(0, startGraceTimer - dt);

    // Combo timer
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        comboCount = 0;
        updateHud();
      }
    }

    // Bonus timers
    if (freezeTimer > 0) {
      freezeTimer = Math.max(0, freezeTimer - dt);
    }
    if (rainbowTimer > 0) {
      rainbowTimer = Math.max(0, rainbowTimer - dt);
      if (rainbowTimer <= 0) scoreMultiplier = 1;
    }

    const timeScale = freezeTimer > 0 ? 0.42 : 1.0;
    const simDt = dt * timeScale;

    // Timer countdown
    if (playKind === 'timeAttack' || playKind === 'level') {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        // Double check if score reached target at exact final frame!
        checkLevelComplete();
        if (state === STATES.PLAYING) {
          triggerGameOver('timeUp', '⏱️');
        }
        return;
      }
    }

    // Spawner
    spawnTimer -= simDt;
    if (spawnTimer <= 0) {
      spawnWave();
      if (playKind === 'level' && activeLevelConfig) {
        spawnTimer = activeLevelConfig.spawnInterval * (0.85 + Math.random() * 0.3);
      } else if (playKind === 'timeAttack') {
        spawnTimer = 1.05 + Math.random() * 0.45;
      } else if (playKind === 'zen') {
        spawnTimer = 1.35 + Math.random() * 0.5;
      } else {
        spawnTimer = 1.3 + Math.random() * 0.55;
      }
    }

    // Step entities
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      if (e.sliced) {
        entities.splice(i, 1);
        continue;
      }
      e.age += simDt;
      e.x += e.vx * simDt;
      e.y += e.vy * simDt;
      e.vy += e.g * simDt;
      e.rot += e.vr * simDt;

      // Bomb fuse spark
      if (e.kind === 'bomb' && Math.random() < 0.45) {
        const sparkX = e.x + Math.cos(e.rot - 1.2) * (e.r * 1.18);
        const sparkY = e.y + Math.sin(e.rot - 1.2) * (e.r * 1.18);
        particles.push({
          x: sparkX, y: sparkY,
          vx: (Math.random() - 0.5) * 90,
          vy: -40 - Math.random() * 90,
          r: 2 + Math.random() * 2,
          color: Math.random() < 0.5 ? '#ffe66d' : '#ff5e3a',
          life: 0.25, maxLife: 0.25, confetti: false
        });
      }

      // Missed fruit check (only regular fruits cost lives in classic / level mode)
      if (!e.escaped && e.vy > 0 && e.y > viewH + e.r * 1.35) {
        e.escaped = true;
        if (e.kind === 'fruit' && (playKind === 'classic' || playKind === 'level') && !levelWinTriggered) {
          lives = Math.max(0, lives - 1);
          dangerFlash = 0.22;
          vibrate(60);
          spawnFloatingText(Math.max(50, Math.min(viewW - 50, e.x)), viewH - 60, '-1 ❤️', '#ff4d6d', 24);
          updateHud();
          if (lives <= 0) {
            triggerGameOver('noLives', '💔');
            return;
          }
        }
        entities.splice(i, 1);
      }
    }

    stepVisualEntities(simDt);
    updateHud();
  }

  function stepVisualEntities(dt) {
    for (let i = halves.length - 1; i >= 0; i--) {
      const h = halves[i];
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.vy += h.g * dt;
      h.rot += h.vr * dt;
      h.life -= dt;
      if (h.life <= 0 || h.y > viewH + h.r * 3) halves.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.confetti ? 360 : 520) * dt;
      if (p.confetti) p.rot += p.vr * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = splatters.length - 1; i >= 0; i--) {
      splatters[i].alpha -= dt * 0.085;
      if (splatters[i].alpha <= 0) splatters.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 52 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  /* -------------------- RENDERING: BACKGROUNDS -------------------- */
  function drawBackground() {
    const bgId = save.selectedBackground || 'dojo';

    if (bgId === 'garden') {
      const g = ctx.createLinearGradient(0, 0, 0, viewH);
      g.addColorStop(0, '#0c1229');
      g.addColorStop(0.65, '#192647');
      g.addColorStop(1, '#10241d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, viewW, viewH);
      // Moon
      ctx.save();
      ctx.fillStyle = 'rgba(255, 246, 200, 0.9)';
      ctx.shadowColor = 'rgba(255, 238, 170, 0.55)';
      ctx.shadowBlur = 40;
      ctx.beginPath();
      ctx.arc(viewW * 0.82, viewH * 0.18, Math.min(48, viewW * 0.07), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Fireflies
      bgParticles.forEach(p => {
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(globalTime * 2.5 + p.phase));
        ctx.fillStyle = `rgba(180, 255, 130, ${a})`;
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(globalTime + p.phase) * 12, p.y, p.r * 1.3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (bgId === 'galaxy') {
      const g = ctx.createRadialGradient(viewW * 0.3, viewH * 0.25, 20, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH));
      g.addColorStop(0, '#4a1b7a');
      g.addColorStop(0.5, '#1b1145');
      g.addColorStop(1, '#070917');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, viewW, viewH);
      // Nebula cloud glow
      ctx.fillStyle = 'rgba(0, 210, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(viewW * 0.72, viewH * 0.62, viewW * 0.32, 0, Math.PI * 2);
      ctx.fill();
      bgParticles.forEach(p => {
        const a = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(globalTime * 3 + p.phase));
        ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (bgId === 'beach') {
      const g = ctx.createLinearGradient(0, 0, 0, viewH);
      g.addColorStop(0, '#ff6b6b');
      g.addColorStop(0.42, '#ffd166');
      g.addColorStop(0.66, '#00b4d8');
      g.addColorStop(1, '#023e8a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, viewW, viewH);
      // Sun
      ctx.fillStyle = 'rgba(255, 245, 190, 0.85)';
      ctx.beginPath();
      ctx.arc(viewW * 0.5, viewH * 0.58, Math.min(82, viewW * 0.14), 0, Math.PI * 2);
      ctx.fill();
      // Shimmer waves
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const y = viewH * (0.68 + i * 0.055);
        ctx.beginPath();
        for (let x = 0; x <= viewW; x += 40) {
          const wy = y + Math.sin(x * 0.02 + globalTime * (1.2 + i * 0.25) + i) * 5;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
    } else if (bgId === 'cyber') {
      const g = ctx.createLinearGradient(0, 0, 0, viewH);
      g.addColorStop(0, '#0f0424');
      g.addColorStop(0.55, '#3b0764');
      g.addColorStop(1, '#0c1638');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, viewW, viewH);
      // Neon grid floor
      const horizonY = viewH * 0.62;
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.26)';
      ctx.lineWidth = 1.5;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(viewW * 0.5 + i * 32, horizonY);
        ctx.lineTo(viewW * 0.5 + i * 160, viewH);
        ctx.stroke();
      }
      const scroll = (globalTime * 45) % 36;
      for (let y = horizonY; y < viewH; y += 36) {
        const gy = y + scroll;
        if (gy <= viewH) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(viewW, gy);
          ctx.stroke();
        }
      }
      // Synth sun
      const sunGrad = ctx.createLinearGradient(0, horizonY - 120, 0, horizonY + 10);
      sunGrad.addColorStop(0, '#ffbe0b');
      sunGrad.addColorStop(1, '#ff006e');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(viewW * 0.5, horizonY - 15, Math.min(92, viewW * 0.16), Math.PI, Math.PI * 2);
      ctx.fill();
    } else {
      // Classic Dojo Wood
      const g = ctx.createRadialGradient(viewW * 0.5, viewH * 0.35, 40, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.85);
      g.addColorStop(0, '#5a321e');
      g.addColorStop(0.6, '#331a0f');
      g.addColorStop(1, '#1a0c06');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, viewW, viewH);
      // Wood planks
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 2;
      const plankW = Math.max(85, viewW / 8);
      for (let x = 0; x < viewW; x += plankW) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, viewH);
        ctx.stroke();
      }
      // Ambient warm dust motes
      bgParticles.forEach(p => {
        ctx.fillStyle = 'rgba(255, 210, 140, 0.16)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  /* -------------------- RENDERING: FRUITS, SPECIALS & BOMB -------------------- */
  function drawWholeFruit(id, r) {
    if (id === 'watermelon') {
      ctx.fillStyle = '#1b7a3d';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0e4722';
      ctx.lineWidth = r * 0.12;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(i * r * 0.32, 0, r * 0.85, -1.1, 1.1);
        ctx.stroke();
      }
      // Soft highlight
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.32, -r * 0.32, r * 0.26, r * 0.14, -0.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'orange') {
      const og = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      og.addColorStop(0, '#ffbe3d');
      og.addColorStop(1, '#e66e00');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      // Leaf
      ctx.fillStyle = '#2ecc71';
      ctx.beginPath();
      ctx.ellipse(r * 0.15, -r * 0.92, r * 0.28, r * 0.13, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#784c24';
      ctx.fillRect(-2, -r * 1.05, 4, r * 0.2);
    } else if (id === 'apple') {
      const ag = ctx.createRadialGradient(-r * 0.3, -r * 0.25, r * 0.12, 0, 0, r * 1.05);
      ag.addColorStop(0, '#ff5c6c');
      ag.addColorStop(1, '#a60d21');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(-r * 0.26, 0, r * 0.72, 0, Math.PI * 2);
      ctx.arc(r * 0.26, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6c421e';
      ctx.fillRect(-2.5, -r * 1.08, 5, r * 0.42);
      ctx.fillStyle = '#2ecc71';
      ctx.beginPath();
      ctx.ellipse(r * 0.26, -r * 0.82, r * 0.28, r * 0.14, -0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'banana') {
      ctx.strokeStyle = '#ffd000';
      ctx.lineWidth = r * 0.56;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, r * 0.32, r * 0.88, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = '#fff27a';
      ctx.lineWidth = r * 0.18;
      ctx.beginPath();
      ctx.arc(0, r * 0.28, r * 0.88, Math.PI * 1.22, Math.PI * 1.78);
      ctx.stroke();
    } else if (id === 'kiwi') {
      ctx.fillStyle = '#7e5534';
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c3c22';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.48, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'pineapple') {
      // Crown leaves
      ctx.fillStyle = '#27ae60';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.12, -r * 0.65);
        ctx.lineTo(i * r * 0.34, -r * 1.32 + Math.abs(i) * r * 0.12);
        ctx.lineTo(i * r * 0.08 + r * 0.14, -r * 0.58);
        ctx.fill();
      }
      ctx.fillStyle = '#f39c12';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.08, r * 0.72, r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c27100';
      ctx.lineWidth = 2;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, k * r * 0.25);
        ctx.lineTo(r * 0.55, k * r * 0.25 + r * 0.35);
        ctx.moveTo(r * 0.55, k * r * 0.25);
        ctx.lineTo(-r * 0.55, k * r * 0.25 + r * 0.35);
        ctx.stroke();
      }
    } else if (id === 'strawberry') {
      ctx.fillStyle = '#e61c45';
      ctx.beginPath();
      ctx.moveTo(0, r * 0.96);
      ctx.bezierCurveTo(r * 1.05, r * 0.28, r * 0.95, -r * 0.72, 0, -r * 0.68);
      ctx.bezierCurveTo(-r * 0.95, -r * 0.72, -r * 1.05, r * 0.28, 0, r * 0.96);
      ctx.fill();
      ctx.fillStyle = '#2ecc71';
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        ctx.ellipse(i * r * 0.18, -r * 0.66, r * 0.2, r * 0.12, i * 0.3, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      [[-0.35, -0.15], [0, -0.2], [0.35, -0.15], [-0.22, 0.2], [0.22, 0.2], [0, 0.45]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx * r, sy * r, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (id === 'grapes') {
      const coords = [
        [-0.38, -0.32], [0, -0.36], [0.38, -0.32],
        [-0.5, 0.04], [-0.16, 0.02], [0.18, 0.02], [0.5, 0.04],
        [-0.32, 0.38], [0, 0.4], [0.32, 0.38],
        [0, 0.7]
      ];
      coords.forEach(([gx, gy]) => {
        const gg = ctx.createRadialGradient(gx * r - 4, gy * r - 4, 2, gx * r, gy * r, r * 0.29);
        gg.addColorStop(0, '#d8b4fe');
        gg.addColorStop(1, '#6b21a8');
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(gx * r, gy * r, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(0, -r * 0.96);
      ctx.stroke();
    }
  }

  function drawSpecialOrb(ent) {
    const { kind, r } = ent;
    const pulse = 1 + 0.08 * Math.sin(globalTime * 8);

    if (kind === 'golden') {
      // Shimmering aura
      ctx.save();
      ctx.rotate(globalTime * 1.4);
      ctx.fillStyle = 'rgba(255, 220, 60, 0.28)';
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-r * 0.16, -r * 1.45 * pulse);
        ctx.lineTo(r * 0.16, -r * 1.45 * pulse);
        ctx.fill();
      }
      ctx.restore();

      const gd = ctx.createRadialGradient(-r * 0.22, -r * 0.25, 4, 0, 0, r * 0.95);
      gd.addColorStop(0, '#fffce0');
      gd.addColorStop(0.55, '#ffd000');
      gd.addColorStop(1, '#c97b00');
      ctx.fillStyle = gd;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.05, r * 0.72, r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe66d';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.1, -r * 0.65);
        ctx.lineTo(i * r * 0.3, -r * 1.25);
        ctx.lineTo(i * r * 0.12 + r * 0.12, -r * 0.62);
        ctx.fill();
      }
      ctx.fillStyle = '#3b1e00';
      ctx.font = `700 ${Math.round(r * 0.42)}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+50', 0, r * 0.08);
    } else if (kind === 'rainbow') {
      const hue = (globalTime * 160) % 360;
      ctx.fillStyle = `hsla(${hue}, 100%, 65%, 0.28)`;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.32 * pulse, 0, Math.PI * 2);
      ctx.fill();

      const rg = ctx.createLinearGradient(-r, -r, r, r);
      rg.addColorStop(0, `hsl(${hue}, 95%, 60%)`);
      rg.addColorStop(0.35, `hsl(${(hue + 90) % 360}, 95%, 60%)`);
      rg.addColorStop(0.7, `hsl(${(hue + 180) % 360}, 95%, 60%)`);
      rg.addColorStop(1, `hsl(${(hue + 270) % 360}, 95%, 60%)`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#140b24';
      ctx.font = `700 ${Math.round(r * 0.48)}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(scoreMultiplier >= 2 ? '3x' : '2x', 0, 1);
    } else if (kind === 'freeze') {
      ctx.fillStyle = 'rgba(100, 235, 255, 0.26)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.3 * pulse, 0, Math.PI * 2);
      ctx.fill();
      const fg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 4, 0, 0, r);
      fg.addColorStop(0, '#e0faff');
      fg.addColorStop(0.55, '#38bdf8');
      fg.addColorStop(1, '#0369a1');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.round(r * 0.95)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('❄️', 0, 2);
    }
  }

  function drawBomb(r) {
    // Pulsing danger halo so players unmistakably see bombs
    const pulse = 0.55 + 0.45 * Math.sin(globalTime * 11);
    ctx.strokeStyle = `rgba(255, 45, 70, ${0.35 + pulse * 0.45})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * (1.16 + pulse * 0.08), 0, Math.PI * 2);
    ctx.stroke();

    const bg = ctx.createRadialGradient(-r * 0.28, -r * 0.28, 4, 0, 0, r);
    bg.addColorStop(0, '#5a5f6b');
    bg.addColorStop(0.55, '#1e2026');
    bg.addColorStop(1, '#050608');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Fuse cap & cord
    ctx.fillStyle = '#3f4450';
    ctx.fillRect(-r * 0.22, -r * 1.1, r * 0.44, r * 0.26);
    ctx.strokeStyle = '#d4a373';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.1);
    ctx.quadraticCurveTo(r * 0.35, -r * 1.45, r * 0.46, -r * 1.18);
    ctx.stroke();
    // Bright tip spark
    ctx.fillStyle = pulse > 0.5 ? '#ffe66d' : '#ff5e3a';
    ctx.beginPath();
    ctx.arc(r * 0.46, -r * 1.18, 6 + pulse * 3, 0, Math.PI * 2);
    ctx.fill();

    // Danger skull/X mark
    ctx.strokeStyle = '#ff3b5c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.26, -r * 0.26);
    ctx.lineTo(r * 0.26, r * 0.26);
    ctx.moveTo(r * 0.26, -r * 0.26);
    ctx.lineTo(-r * 0.26, r * 0.26);
    ctx.stroke();
  }

  function drawHalf(h) {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.rot);
    ctx.globalAlpha = Math.max(0, Math.min(1, h.life / 0.55));
    ctx.beginPath();
    if (h.side < 0) ctx.rect(-h.r * 1.5, -h.r * 1.5, h.r * 3, h.r * 1.5);
    else ctx.rect(-h.r * 1.5, 0, h.r * 3, h.r * 1.5);
    ctx.clip();

    if (h.kind === 'fruit' && h.fruit) {
      drawWholeFruit(h.fruit.id, h.r);
      // Exposed juicy inner face near cut line
      ctx.fillStyle = h.fruit.flesh;
      ctx.beginPath();
      ctx.ellipse(0, 0, h.r * 0.86, h.r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawSpecialOrb(h);
    }
    ctx.restore();
  }

  function drawBladeTrails() {
    const blade = getBladeObj(save.selectedBlade);
    const now = performance.now();

    for (const rec of activePointers.values()) {
      const pts = rec.points;
      if (pts.length < 2) continue;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const ageFactor = Math.max(0, 1 - (now - p1.t) / 210);
        const w = (i / pts.length) * 16 * ageFactor;
        if (w < 0.8) continue;

        const strokeColor = blade.color === 'rainbow'
          ? `hsl(${(globalTime * 400 + i * 24) % 360}, 98%, 62%)`
          : blade.color;

        ctx.shadowColor = strokeColor;
        ctx.shadowBlur = blade.id === 'lightning' ? 20 : 14;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // Bright inner blade core
        ctx.shadowBlur = 0;
        ctx.strokeStyle = blade.core;
        ctx.lineWidth = Math.max(1, w * 0.36);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // Extra electric jagged arc for Lightning Blade
        if (blade.id === 'lightning' && i % 2 === 0 && ageFactor > 0.3) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          const mx = (p0.x + p1.x) * 0.5 + (Math.random() - 0.5) * 16;
          const my = (p0.y + p1.y) * 0.5 + (Math.random() - 0.5) * 16;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(mx, my);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Subtle blade dot when Hover Slice is ON on PC
    if (hoverCursor && save.settings.hoverSlice && state === STATES.PLAYING) {
      ctx.save();
      ctx.fillStyle = blade.core;
      ctx.shadowColor = blade.color === 'rainbow' ? '#ff9de2' : blade.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(hoverCursor.x, hoverCursor.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    if (screenShake > 0) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    drawBackground();

    // Juice splatters behind fruits
    splatters.forEach(s => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Whole entities
    entities.forEach(ent => {
      if (ent.sliced) return;
      ctx.save();
      ctx.translate(ent.x, ent.y);
      ctx.rotate(ent.rot);
      if (ent.ambient) ctx.globalAlpha = 0.65;
      if (ent.kind === 'bomb') drawBomb(ent.r);
      else if (ent.kind === 'fruit') drawWholeFruit(ent.fruit.id, ent.r);
      else drawSpecialOrb(ent);
      ctx.restore();
    });

    // Sliced halves
    halves.forEach(drawHalf);

    // Particles / Confetti
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      if (p.confetti) {
        ctx.rotate(p.rot);
        ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Floating score / status popups
    floatingTexts.forEach(ft => {
      ctx.save();
      const a = Math.max(0, ft.life / ft.maxLife);
      ctx.globalAlpha = a;
      ctx.font = `700 ${ft.size}px Fredoka, 'Noto Sans Telugu', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.72)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });

    // Blade trails on top
    if (state === STATES.PLAYING || state === STATES.LEVEL_WIN_DELAY) {
      drawBladeTrails();
    }

    ctx.restore();
  }

  /* -------------------- MAIN RAF LOOP -------------------- */
  let lastFrame = performance.now();
  function gameLoop(now) {
    const rawDt = (now - lastFrame) / 1000;
    lastFrame = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  /* -------------------- LOADING SEQUENCE (0% - 100%) -------------------- */
  function startLoadingSequence() {
    let pct = 0;
    const fill = $('loadingFill');
    const pctText = $('loadingPercent');
    const statusText = $('loadingStatus');
    const bar = $('loadingProgressBar');
    const stages = (I18N[save.settings.lang] || I18N.en).loadingStages;

    const timer = setInterval(() => {
      pct = Math.min(100, pct + 3 + Math.random() * 5);
      const rounded = Math.round(pct);
      fill.style.width = `${rounded}%`;
      pctText.textContent = `${rounded}%`;
      bar.setAttribute('aria-valuenow', String(rounded));
      const stageIdx = Math.min(stages.length - 1, Math.floor((rounded / 100) * stages.length));
      statusText.textContent = stages[stageIdx];

      if (rounded >= 100) {
        clearInterval(timer);
        setTimeout(() => {
          state = STATES.MENU;
          setScreen('menu');
          refreshMenuStats();
        }, 280);
      }
    }, 55);
  }

  /* -------------------- BIND UI EVENTS -------------------- */
  function bindEvents() {
    window.addEventListener('resize', resizeCanvas);

    // Close buttons
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        playUiClick();
        modals[btn.dataset.close]?.classList.remove('open');
      });
    });

    // Menu buttons
    $('btnPlayGame').addEventListener('click', () => {
      ensureAudio();
      playUiClick();
      refreshMenuStats();
      openModal('mode');
    });

    $('btnLevels').addEventListener('click', () => {
      ensureAudio();
      playUiClick();
      currentTierTab = Math.floor((save.unlockedLevel - 1) / 10);
      renderLevelsGrid();
      openModal('levels');
    });

    $('btnModeToLevels').addEventListener('click', () => {
      playUiClick();
      currentTierTab = Math.floor((save.unlockedLevel - 1) / 10);
      renderLevelsGrid();
      openModal('levels');
    });

    $('btnRewards').addEventListener('click', () => {
      ensureAudio();
      playUiClick();
      renderRewards();
      openModal('rewards');
    });

    $('btnSettings').addEventListener('click', () => {
      ensureAudio();
      playUiClick();
      applyLanguage();
      openModal('settings');
    });

    $('menuLangBtn').addEventListener('click', () => {
      save.settings.lang = save.settings.lang === 'en' ? 'te' : 'en';
      persistSave();
      playUiClick();
      applyLanguage();
    });

    // Mode select cards
    document.querySelectorAll('.mode-card[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        playUiClick();
        startGame(btn.dataset.mode);
      });
    });

    // Tier tabs
    document.querySelectorAll('.tier-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        playUiClick();
        currentTierTab = Number(btn.dataset.tier);
        renderLevelsGrid();
      });
    });

    // Reward tabs
    document.querySelectorAll('.reward-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        playUiClick();
        currentRewardTab = btn.dataset.tab;
        renderRewards();
      });
    });

    // Settings controls
    $('langEnBtn').addEventListener('click', () => {
      save.settings.lang = 'en';
      persistSave();
      playUiClick();
      applyLanguage();
    });
    $('langTeBtn').addEventListener('click', () => {
      save.settings.lang = 'te';
      persistSave();
      playUiClick();
      applyLanguage();
    });
    $('toggleSfx').addEventListener('click', () => {
      save.settings.sfx = !save.settings.sfx;
      persistSave();
      applyLanguage();
      if (save.settings.sfx) playUiClick();
    });
    $('toggleHover').addEventListener('click', () => {
      save.settings.hoverSlice = !save.settings.hoverSlice;
      persistSave();
      playUiClick();
      applyLanguage();
    });
    $('toggleVibe').addEventListener('click', () => {
      save.settings.vibration = !save.settings.vibration;
      persistSave();
      playUiClick();
      applyLanguage();
    });

    $('btnAskReset').addEventListener('click', () => {
      playUiClick();
      openModal('resetConfirm');
    });
    $('btnCancelReset').addEventListener('click', () => {
      playUiClick();
      openModal('settings');
    });
    $('btnConfirmReset').addEventListener('click', () => {
      const keepLang = save.settings.lang;
      save = defaultSave();
      save.settings.lang = keepLang;
      persistSave();
      applyLanguage();
      showToast(t('progressReset'));
      closeAllModals();
    });

    // HUD / Pause
    $('btnPause').addEventListener('click', () => {
      playUiClick();
      pauseGame();
    });
    $('btnResume').addEventListener('click', () => {
      playUiClick();
      resumeGame();
    });
    $('btnPauseRestart').addEventListener('click', () => {
      playUiClick();
      startGame(playKind, activeLevelNum);
    });
    $('btnPauseLevels').addEventListener('click', () => {
      playUiClick();
      goToMenu();
      currentTierTab = Math.floor((save.unlockedLevel - 1) / 10);
      renderLevelsGrid();
      openModal('levels');
    });
    $('btnPauseMenu').addEventListener('click', () => {
      playUiClick();
      goToMenu();
    });

    // Level Complete buttons
    $('btnNextLevel').addEventListener('click', () => {
      playUiClick();
      const nextLv = Math.min(MAX_LEVELS, activeLevelNum + 1);
      startGame('level', nextLv);
    });
    $('btnWinReplay').addEventListener('click', () => {
      playUiClick();
      startGame('level', activeLevelNum);
    });
    $('btnWinLevels').addEventListener('click', () => {
      playUiClick();
      goToMenu();
      currentTierTab = Math.floor((save.unlockedLevel - 1) / 10);
      renderLevelsGrid();
      openModal('levels');
    });
    $('btnWinMenu').addEventListener('click', () => {
      playUiClick();
      goToMenu();
    });

    // Game Over buttons
    $('btnRetry').addEventListener('click', () => {
      playUiClick();
      startGame(playKind, activeLevelNum);
    });
    $('btnOverLevels').addEventListener('click', () => {
      playUiClick();
      goToMenu();
      currentTierTab = Math.floor((save.unlockedLevel - 1) / 10);
      renderLevelsGrid();
      openModal('levels');
    });
    $('btnOverMenu').addEventListener('click', () => {
      playUiClick();
      goToMenu();
    });
  }

  /* -------------------- BOOT -------------------- */
  resizeCanvas();
  applyLanguage();
  bindEvents();
  startLoadingSequence();
  requestAnimationFrame(gameLoop);
})();
