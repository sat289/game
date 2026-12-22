/* =========================================================================
   ST FOLD HOME 3D — FULL-SCREEN GAME ENGINE (ST GAMES)
   Strict 2-Fold Rule | 24 Telugu Comedy Clips | Bonus Coins | Win Streaks
   ========================================================================= */
const ASSET_MAP = window.ST_ASSET_MAP || {};
function getImgSrc(name) {
  return ASSET_MAP['img_' + name] || `./assets/images/${name}.png`;
}
function getAudioSrc(name) {
  return ASSET_MAP['aud_' + name] || `./assets/audio/${name}.mp3`;
}

// Preload all 9 real 3D PNG character/building models
const MODEL_NAMES = ['hero', 'rhino', 'home', 'lion', 'tiger', 'bear', 'panther', 'boar', 'stbot'];
const MODELS = {};
MODEL_NAMES.forEach(name => {
  const img = new Image();
  img.src = getImgSrc(name + '-3d');
  MODELS[name] = img;
});

const MAX_FOLDS = 2; // Official Rule: Strictly 2 Folds Max Per Level

/* =========================================================================
   1. 24 DEDICATED TELUGU COMEDY DIALOGUES (PLAYS CLEANLY IN GAMEPLAY ONLY)
   ========================================================================= */
const VOICE_CLIPS = {
  fans_waiting:     { label: 'Mee Fans Waiting Ikkada! 🔥' },
  mani_speaking:    { label: 'Atype Evaru? Itype Mani Speaking! 📞' },
  ippudu_ostunnara: { label: 'Ippudu Ostunnara? Aha, Alage! 😄' },
  ippudu_choodu:    { label: 'Ippudu Choodu... Waaah! 🚀' },
  reaction_choodu:  { label: 'Reaction Choodu Ela Untado! 😎' },
  pass_cheyali:     { label: 'Mammalni Pass Cheyali Sir! 🙏' },
  chinna_basha:     { label: 'Chinna Basha Ki Cheppu! 😂' },
  inkosari:         { label: 'Inkosari Inkosari Inkosari! 🔁' },
  respect:          { label: 'Give Respect & Take Respect! 🫡' },
  em_undi:          { label: 'Em Undi? Em Undi? 🤔' },
  enduku:           { label: 'Enduku?! Stapled / Limit! 📌' },
  bp_ochindi:       { label: 'Adentandi Antha BP Ochindi! 😅' },
  aa_ooha:          { label: 'Aa Ooha Entha Bagundo! 🤩' },
  sarada:           { label: 'Sarada! Just For Fun Man! 🤣' },
  idela_undi:       { label: 'Idela Undi? Super! 🏆' },
  whato_whatu:      { label: 'Datta... I Think Whato Whatu! 📞' },
  // 8 New Iconic Clips from Sarcastic Kurrodu Pack
  ee_technique:     { label: 'Ee Mathram Hint Isthe Chalu, Chelaregipothanu! 💡🔥' },
  shoes_bavunnai:   { label: 'Shoes Bavunnai Masteru, Parigettadaniki Super! 👟🚀' },
  naku_nachale:     { label: 'Naku Mathram Nachale! Undo/Reset! 😤' },
  devudu_unnadra:   { label: 'Devudu Unnadra! Safe Ga Intiki Vacham! 🙌🏆' },
  yesesadu:         { label: 'Yesesadu! Baaga Yesesadu! 💥😎' },
  next_class:       { label: 'Okay, We Will Meet In The Next Level! 🎓▶' },
  anna_rules:       { label: 'Anna Rules Pedatharu, Manam Follow Avvali! (Max 2 Folds!) 📜' },
  saripoyaru:       { label: 'Saripoyaru Iddarunu! Perfect Combo! 🤝💥' }
};

const BUTTON_POOLS = {
  play:    ['fans_waiting', 'next_class', 'mani_speaking', 'ippudu_ostunnara'],
  go:      ['shoes_bavunnai', 'ippudu_choodu', 'reaction_choodu'],
  hint:    ['ee_technique', 'pass_cheyali', 'chinna_basha'],
  reset:   ['naku_nachale', 'inkosari', 'respect'],
  undo:    ['naku_nachale', 'em_undi'],
  blocked: ['anna_rules', 'enduku', 'bp_ochindi'],
  combo:   ['saripoyaru', 'yesesadu', 'aa_ooha', 'reaction_choodu'],
  fail:    ['sarada', 'bp_ochindi', 'naku_nachale'],
  win:     ['yesesadu', 'devudu_unnadra', 'idela_undi', 'aa_ooha'],
  notice:  ['anna_rules', 'whato_whatu', 'mani_speaking']
};
const poolCursor = {};

const Sound = {
  sfxOn: true,
  voiceOn: true,
  ctx: null,
  activeAudio: null,

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  },

  playClip(key, customText) {
    const clip = VOICE_CLIPS[key];
    if (!clip) return;
    if (customText) showMemeBubble(customText);
    if (!this.voiceOn) return;
    try {
      if (this.activeAudio) { this.activeAudio.pause(); this.activeAudio.currentTime = 0; }
      const a = new Audio(getAudioSrc(key));
      a.volume = 0.94;
      this.activeAudio = a;
      a.play().catch(() => {});
    } catch (e) {}
  },

  playPool(poolName, customText) {
    const pool = BUTTON_POOLS[poolName];
    if (!pool || !pool.length) return;
    const idx = (poolCursor[poolName] || 0) % pool.length;
    poolCursor[poolName] = idx + 1;
    this.playClip(pool[idx], customText || VOICE_CLIPS[pool[idx]].label);
  },

  tone(freq, dur, type = 'sine', vol = 0.13, slide = null) {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, now);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(now); o.stop(now + dur);
  },

  click() { this.tone(540, 0.06, 'triangle', 0.1, 760); },
  fold() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.13);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.38));
    const s = this.ctx.createBufferSource(); s.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1750; f.Q.value = 1.1;
    const g = this.ctx.createGain(); g.gain.value = 0.28;
    s.connect(f); f.connect(g); g.connect(this.ctx.destination); s.start();
    this.tone(250, 0.1, 'triangle', 0.08, 430);
  },
  step() { this.tone(220 + Math.random() * 35, 0.055, 'triangle', 0.06, 130); },
  combo() { this.tone(440, 0.12, 'sine', 0.14, 660); setTimeout(() => this.tone(660, 0.18, 'triangle', 0.14, 940), 90); },
  coin() { this.tone(880, 0.09, 'sine', 0.15, 1380); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.14), i * 80)); },
  fail() { this.tone(290, 0.18, 'sawtooth', 0.11, 130); setTimeout(() => this.tone(175, 0.24, 'sawtooth', 0.11, 90), 130); },
  portal() { this.tone(320, 0.22, 'sine', 0.14, 960); },
  pickup() { this.tone(680, 0.12, 'sine', 0.12, 1040); }
};

/* =========================================================================
   2. 6 WORLD BIOMES, SKINS & 30 HANDCRAFTED 2-FOLD LEVELS
   ========================================================================= */
const BIOMES = {
  office: { label: '🏢 OFFICE',   groundA: '#475569', groundB: '#334155', road: '#3b4252', roadEdge: '#cbd5e1', line: 'rgba(255,255,255,0.45)', sidewalk: '#94a3b8' },
  market: { label: '🛒 MARKET',   groundA: '#92400e', groundB: '#78350f', road: '#d6c3a5', roadEdge: '#b45309', line: 'rgba(120,53,15,0.28)',   sidewalk: '#fcd34d' },
  forest: { label: '🌲 FOREST',   groundA: '#1e5128', groundB: '#163d1e', road: '#b58d63', roadEdge: '#7f5539', line: 'rgba(255,248,220,0.28)', sidewalk: '#2d6a4f' },
  house:  { label: '🏡 HOUSE',    groundA: '#3f6212', groundB: '#365314', road: '#c29b7f', roadEdge: '#9a3412', line: 'rgba(255,255,255,0.32)', sidewalk: '#e7e5e4' },
  canyon: { label: '🏔️ CANYON',   groundA: '#442429', groundB: '#2d161b', road: '#57534e', roadEdge: '#f97316', line: 'rgba(251,146,60,0.4)',   sidewalk: '#78716c' },
  neon:   { label: '🌃 ST NEON',  groundA: '#0b1930', groundB: '#071122', road: '#162a4a', roadEdge: '#00e5ff', line: 'rgba(0,229,255,0.55)',   sidewalk: '#1e3a5f' }
};

const SKINS = [
  { id: 'classic', name: 'Classic Suit', cost: 0,   aura: null,      ring: null },
  { id: 'gold',    name: 'Gold VIP',     cost: 150, aura: '#fbbf24', ring: 'rgba(251,191,36,0.55)' },
  { id: 'neon',    name: 'Cyber Neon',   cost: 300, aura: '#00e5ff', ring: 'rgba(0,229,255,0.55)' },
  { id: 'emerald', name: 'ST Legend',    cost: 500, aura: '#10b981', ring: 'rgba(16,185,129,0.58)' }
];

function R(t, s = false) { return { t, s }; }

const LEVELS = [
  { id: 1,  ch: 0, place: 'office', thumb: 'rhino',   name: 'Rhino Gate',       maxFold: 2, parFold: 1, quip: 'Office gate daggara Rhino! Max 2 Folds rule! 🦏', rows: [R('start'), R('coin'), R('road'), R('rhino'), R('road'), R('road'), R('home')], hint: [[3,3]] },
  { id: 2,  ch: 0, place: 'office', thumb: 'panther', name: 'Twin Panthers',    maxFold: 3, parFold: 2, quip: 'Overtime shift lo rendu Panthers! 🐆',            rows: [R('start'), R('coin'), R('panther'), R('road'), R('panther'), R('road'), R('home')], hint: [[2,2],[3,3]] },
  { id: 3,  ch: 0, place: 'office', thumb: 'boar',    name: 'Office Key',       maxFold: 2, parFold: 1, quip: 'Key & Coin marchipokunda Boar ni fold chey! 🔑🐗', rows: [R('start'), R('coin'), R('key'), R('boar'), R('road'), R('gate', true), R('home')], hint: [[3,3]] },
  { id: 4,  ch: 0, place: 'office', thumb: 'home',    name: 'Fire & Canal',     maxFold: 2, parFold: 2, quip: 'Fire + River madhyalo gap fold chey! 🔥🌊',       rows: [R('start'), R('coin'), R('fire', true), R('road'), R('road'), R('river', true), R('road'), R('home')], hint: [[3,4]] },
  { id: 5,  ch: 0, place: 'office', thumb: 'bear',    name: 'Lunch Break Bear', maxFold: 2, parFold: 2, quip: 'Bear ki Honey set chey! 🐻🍯',                    rows: [R('start'), R('coin'), R('bear', true), R('road'), R('road'), R('honey'), R('road'), R('home')], hint: [[3,4]] },
  { id: 6,  ch: 0, place: 'market', thumb: 'hero',    name: 'Bazaar Pit',       maxFold: 2, parFold: 2, quip: 'Market pit lo Boulder drop chey! 🪨🌉',           rows: [R('start'), R('coin'), R('pit', true), R('road'), R('road'), R('boulder'), R('road'), R('home')], hint: [[3,4]] },
  { id: 7,  ch: 0, place: 'market', thumb: 'lion',    name: 'Bazaar Rush',      maxFold: 3, parFold: 2, quip: 'Lion, Fire, River anni 2 folds lo! 🦁',           rows: [R('start'), R('lion'), R('fire', true), R('road'), R('river', true), R('road'), R('home')], hint: [[1,1],[2,2]] },
  { id: 8,  ch: 0, place: 'market', thumb: 'rhino',   name: 'Shopping Buddy',   maxFold: 3, parFold: 2, quip: 'Buddy ni marchipoku! 👩‍💼🛒',                     rows: [R('start'), R('rhino'), R('coin'), R('companion'), R('boar'), R('road'), R('home')], hint: [[1,1],[3,3]] },
  { id: 9,  ch: 0, place: 'market', thumb: 'lion',    name: 'Tight Deal',       maxFold: 2, parFold: 2, quip: 'Okka fold lo rendu panulu! 🧠',                   rows: [R('start'), R('pit', true), R('lion'), R('road'), R('boulder'), R('road'), R('home')], hint: [[2,3]] },
  { id: 10, ch: 0, place: 'market', thumb: 'panther', name: 'Market Boss',      maxFold: 4, parFold: 2, quip: 'Chapter 1 Boss! Royal 2-fold entry! 🏆',          rows: [R('start'), R('key'), R('panther'), R('pit', true), R('road'), R('boulder'), R('gate', true), R('home')], hint: [[2,2],[3,3]] },

  { id: 11, ch: 1, place: 'forest', thumb: 'boar',    name: 'Stapled Trail',    maxFold: 3, parFold: 2, quip: 'Steel staples touch cheyaku! 📌🌲',               rows: [R('start'), R('boar'), R('road', true), R('panther'), R('road', true), R('home')], hint: [[1,1],[2,2]] },
  { id: 12, ch: 1, place: 'forest', thumb: 'home',    name: 'Frozen Woods',     maxFold: 2, parFold: 2, quip: 'Ice Wall ni Fire tho melt chey! 🧊🔥',            rows: [R('start'), R('coin'), R('ice', true), R('road'), R('road'), R('fire'), R('road'), R('home')], hint: [[3,4]] },
  { id: 13, ch: 1, place: 'forest', thumb: 'hero',    name: 'Ranger Fence',     maxFold: 2, parFold: 1, quip: 'Switch meeda Boulder veyyi! ⚡🪨',                rows: [R('start'), R('coin'), R('switch', true), R('road'), R('boulder'), R('fence', true), R('home')], hint: [[3,3]] },
  { id: 14, ch: 1, place: 'forest', thumb: 'lion',    name: 'Wildfire Chain',   maxFold: 3, parFold: 2, quip: 'Fire -> Ice -> River -> Fire! 🎬🔥',              rows: [R('start'), R('fire'), R('road'), R('ice_deep', true), R('road'), R('fire', true), R('home')], hint: [[2,2],[3,3]] },
  { id: 15, ch: 1, place: 'forest', thumb: 'rhino',   name: 'Spike Trap',       maxFold: 2, parFold: 2, quip: 'Spikes meeda Boulder drop chey! 🛡️',              rows: [R('start'), R('coin'), R('spikes', true), R('road'), R('road'), R('boulder'), R('road'), R('home')], hint: [[3,4]] },
  { id: 16, ch: 1, place: 'house',  thumb: 'tiger',   name: 'Surprise Tiger!',  maxFold: 3, parFold: 2, quip: 'Level 16 lo surprise Tiger! Keys jagratha! 🐯🔑', rows: [R('start'), R('key'), R('tiger'), R('key'), R('rhino'), R('gate', true), R('gate', true), R('home')], hint: [[2,2],[3,3]] },
  { id: 17, ch: 1, place: 'house',  thumb: 'home',    name: 'Winter Yard',      maxFold: 3, parFold: 2, quip: 'Inti mundu Ice & Pit clear chey! 🏡🧊',           rows: [R('start'), R('ice', true), R('road'), R('fire'), R('pit', true), R('road'), R('boulder'), R('home')], hint: [[2,2],[4,4]] },
  { id: 18, ch: 1, place: 'house',  thumb: 'bear',    name: 'Street Guards',    maxFold: 2, parFold: 2, quip: 'Bear ki Honey, Fire ki River! 🍯🌊',              rows: [R('start'), R('bear', true), R('road'), R('honey'), R('river', true), R('road'), R('fire', true), R('home')], hint: [[2,2],[4,4]] },
  { id: 19, ch: 1, place: 'house',  thumb: 'boar',    name: 'Double Security',  maxFold: 3, parFold: 2, quip: 'Rendu Boulders, rendu traps! 🪨⚡',               rows: [R('start'), R('spikes', true), R('road'), R('boulder'), R('switch', true), R('road'), R('boulder'), R('fence', true), R('home')], hint: [[2,2],[4,4]] },
  { id: 20, ch: 1, place: 'house',  thumb: 'lion',    name: 'House Boss',       maxFold: 3, parFold: 2, quip: 'Chapter 2 Finale! 2 Folds lo Lion + Traps clear! 🏡🔥', rows: [R('start'), R('key'), R('ice', true), R('lion'), R('fire'), R('spikes', true), R('road'), R('boulder'), R('gate', true), R('home')], hint: [[3,3],[5,5]] },

  { id: 21, ch: 2, place: 'canyon', thumb: 'lion',    name: 'Canyon Portal',    maxFold: 2, parFold: 1, quip: 'Portal A nunchi direct warp! 🌀',                 rows: [R('start'), R('lion'), R('portal_a', true), R('fence', true), R('portal_b', true), R('coin'), R('home')], hint: [[1,1]] },
  { id: 22, ch: 2, place: 'canyon', thumb: 'stbot',   name: 'Laser Ambush',     maxFold: 2, parFold: 2, quip: 'Laser mundu Shield pettu! 🛡️🔫',                  rows: [R('start'), R('coin'), R('laser', true), R('road'), R('road'), R('shield'), R('road'), R('home')], hint: [[3,4]] },
  { id: 23, ch: 2, place: 'canyon', thumb: 'rhino',   name: 'Portal Drop',      maxFold: 2, parFold: 1, quip: 'Boulder ni Portal loki fold chey! 🌀🪨',          rows: [R('start'), R('boulder'), R('road'), R('portal_a', true), R('road'), R('portal_b', true), R('spikes', true), R('home')], hint: [[2,2]] },
  { id: 24, ch: 2, place: 'canyon', thumb: 'panther', name: 'No Key Bypass',    maxFold: 2, parFold: 1, quip: 'Key ledu? Portal undi ga! 😎🌀',                  rows: [R('start'), R('panther'), R('portal_a', true), R('gate', true), R('spikes', true), R('portal_b', true), R('home')], hint: [[1,1]] },
  { id: 25, ch: 2, place: 'canyon', thumb: 'tiger',   name: 'Magma Heat',       maxFold: 3, parFold: 2, quip: 'Laser block + Fire/River combo! 🏔️🔥',            rows: [R('start'), R('laser', true), R('road'), R('shield'), R('fire', true), R('road'), R('river', true), R('home')], hint: [[2,2],[4,4]] },
  { id: 26, ch: 2, place: 'neon',   thumb: 'stbot',   name: 'Rescue ST-Bot',    maxFold: 3, parFold: 2, quip: 'Mana ST-Bot ni save chey! 🤖🌃',                  rows: [R('start'), R('stbot'), R('boar'), R('key'), R('laser', true), R('road'), R('shield'), R('gate', true), R('home')], hint: [[2,2],[4,4]] },
  { id: 27, ch: 2, place: 'neon',   thumb: 'tiger',   name: 'Mega Fold',        maxFold: 3, parFold: 3, quip: 'Rhino, Tiger, Lion okke fold lo pack! 🔥🌊',      rows: [R('start'), R('fire', true), R('rhino'), R('tiger'), R('lion'), R('river', true), R('home')], hint: [[2,4]] },
  { id: 28, ch: 2, place: 'neon',   thumb: 'stbot',   name: 'Cyber Warp',       maxFold: 3, parFold: 1, quip: 'Key + Portal + Shield! 🌃⚡',                     rows: [R('start'), R('key'), R('portal_a', true), R('spikes', true), R('portal_b', true), R('laser', true), R('road'), R('shield'), R('gate', true), R('home')], hint: [[6,6]] },
  { id: 29, ch: 2, place: 'neon',   thumb: 'bear',    name: 'Neon Crunch',      maxFold: 3, parFold: 2, quip: 'Bear ki Honey, Switch meeda Boulder! 🐻🔘',       rows: [R('start'), R('bear', true), R('road'), R('honey'), R('switch', true), R('road'), R('boulder'), R('fence', true), R('home')], hint: [[2,2],[4,4]] },
  { id: 30, ch: 2, place: 'neon',   thumb: 'home',    name: 'ST Champion',      maxFold: 4, parFold: 2, quip: 'GRAND FINALE! 2 Folds lo ST Trophy kottu! 🏆🔥',  rows: [R('start'), R('stbot'), R('fire', true), R('tiger'), R('river', true), R('laser', true), R('road'), R('shield'), R('portal_a', true), R('spikes', true), R('portal_b', true), R('home')], hint: [[3,3],[5,5]] }
];

/* =========================================================================
   3. SAVE STATE (COINS, STARS, STREAK, SKINS, DAILY GIFT, FREE PLAY)
   ========================================================================= */
const STORE_KEY = 'st_fold_home_3d_v4';
let progress = {
  unlocked: 1, stars: {}, coins: 100, streak: 0,
  skins: ['classic'], activeSkin: 'classic',
  lastGiftDay: '', freePlay: false
};
try {
  const s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  if (s && typeof s === 'object') progress = Object.assign(progress, s);
} catch (e) {}
function saveProgress() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) {}
}

let currentChapter = 0, currentLevelIdx = 0;
let L = null, rows = [], historyStack = [], foldedCount = 0, foldsUsed = 0, creases = [];
let usedHint = false, bonusCoinsRun = 0;
let dragStartRow = -1, dragEndRow = -1, isDragging = false, hintRange = null;
let mode = 'idle', heroY = 0, walkTargetIdx = 0, walkKeys = 0, walkCompanion = false;
let particles = [], floatTexts = [], failShake = 0, animTime = 0, rafId = null;

/* =========================================================================
   4. UI & NAVIGATION
   ========================================================================= */
const screens = {
  loading: document.getElementById('screen-loading'),
  opening: document.getElementById('screen-opening'),
  map: document.getElementById('screen-map'),
  game: document.getElementById('screen-game')
};
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let memeBubbleTimer = null;
function showMemeBubble(text) {
  const el = document.getElementById('meme-bubble');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(memeBubbleTimer);
  memeBubbleTimer = setTimeout(() => el.classList.remove('show'), 3300);
}

function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  } catch (e) {}
}

function getTotalStars() { return Object.values(progress.stars).reduce((a, b) => a + b, 0); }
function getStreakMultiplier() { return progress.streak >= 4 ? 3 : (progress.streak >= 2 ? 2 : 1); }

function syncTopBadges() {
  const stars = getTotalStars();
  const mult = getStreakMultiplier();
  const streakTxt = mult > 1 ? `🔥 ${progress.streak} (${mult}x)` : `🔥 ${progress.streak}`;
  document.getElementById('open-streak').textContent = streakTxt;
  document.getElementById('map-streak').textContent = streakTxt;
  document.getElementById('open-coins').textContent = `🪙 ${progress.coins}`;
  document.getElementById('open-stars').textContent = `★ ${stars}/90`;
  document.getElementById('map-coins').textContent = `🪙 ${progress.coins}`;
  document.getElementById('map-stars').textContent = `★ ${stars}/90`;
  document.getElementById('set-sfx-btn').textContent = Sound.sfxOn ? 'ON' : 'OFF';
  document.getElementById('set-voice-btn').textContent = Sound.voiceOn ? 'ON' : 'OFF';
  document.getElementById('set-free-btn').textContent = progress.freePlay ? 'ON (30/30)' : 'OFF';
  document.getElementById('btn-game-sfx').textContent = (Sound.sfxOn || Sound.voiceOn) ? '🔊' : '🔇';
}

function showScreen(name) {
  Object.keys(screens).forEach(k => screens[k].classList.toggle('active', k === name));
  syncTopBadges();
  if (name === 'map') renderMap();
  if (name === 'game') { resizeCanvas(); startLoop(); }
}

const LOADING_TIPS = [
  '📌 RULE: Strictly 2 Folds Max Per Level!',
  '🪙 Walk over Golden Coin rows for +50 ST Coins!',
  '🔥 Win streaks multiply your coin rewards up to 3x!',
  '🏆 Clear within Par & No Hint for 3-Star Mastery!'
];
let loadDone = false;
function runLoadingScreen() {
  const fill = document.getElementById('load-bar-fill');
  const pctEl = document.getElementById('load-pct');
  const tipEl = document.getElementById('load-tip');
  let p = 0;
  const timer = setInterval(() => {
    if (loadDone) { clearInterval(timer); return; }
    p = Math.min(100, p + Math.floor(8 + Math.random() * 14));
    fill.style.width = p + '%';
    pctEl.textContent = `LOADING ${p}%`;
    tipEl.textContent = LOADING_TIPS[Math.min(LOADING_TIPS.length - 1, Math.floor(p / 26))];
    if (p >= 100) {
      loadDone = true;
      clearInterval(timer);
      setTimeout(() => showScreen('opening'), 260);
    }
  }, 115);
}

function renderMap() {
  syncTopBadges();
  document.querySelectorAll('.world-card-btn').forEach(b => {
    b.classList.toggle('active', Number(b.dataset.chapter) === currentChapter);
  });
  const grid = document.getElementById('level-grid');
  grid.innerHTML = '';
  LEVELS.filter(lv => lv.ch === currentChapter).forEach((lv, i) => {
    const isUnlocked = progress.freePlay || lv.id <= progress.unlocked;
    const st = progress.stars[lv.id] || 0;
    const isCurrent = lv.id === progress.unlocked && !progress.freePlay;
    const tile = document.createElement('div');
    tile.className = 'lvl-tile' + (!isUnlocked ? ' locked' : '') + (st > 0 ? ' cleared' : '') + (isCurrent ? ' current' : '');
    tile.style.animationDelay = (i * 0.03) + 's';
    const starsHtml = [1, 2, 3].map(n => `<span class="${n <= st ? 'lit' : ''}">★</span>`).join('');
    tile.innerHTML = `
      <span class="lvl-place-tag">${BIOMES[lv.place].label}</span>
      <img class="lvl-sprite-thumb" src="${getImgSrc(lv.thumb + '-3d')}" alt="${lv.name}" />
      <div class="lvl-num-title">${isUnlocked ? 'LVL ' + lv.id : '🔒 LVL ' + lv.id}</div>
      <div class="lvl-sub-name">${lv.name}</div>
      <div class="lvl-stars">${starsHtml}</div>
    `;
    if (isUnlocked) {
      tile.addEventListener('click', () => {
        Sound.init(); Sound.click();
        loadLevel(lv.id - 1, true);
        showScreen('game');
      });
    } else {
      tile.addEventListener('click', () => Sound.tone(180, 0.12, 'sawtooth', 0.08));
    }
    grid.appendChild(tile);
  });
}

function renderSkinsModal() {
  const wrap = document.getElementById('skins-grid');
  wrap.innerHTML = '';
  SKINS.forEach(sk => {
    const owned = progress.skins.includes(sk.id);
    const eq = progress.activeSkin === sk.id;
    const card = document.createElement('div');
    card.className = 'skin-card' + (eq ? ' equipped' : '');
    const glow = sk.aura ? `filter: drop-shadow(0 0 12px ${sk.aura});` : '';
    card.innerHTML = `
      <img src="${getImgSrc('hero-3d')}" style="${glow}" alt="${sk.name}" />
      <strong>${sk.name}</strong>
      <span>${eq ? '✓ EQUIPPED' : (owned ? 'TAP TO EQUIP' : '🪙 ' + sk.cost)}</span>
    `;
    card.addEventListener('click', () => {
      Sound.init();
      if (owned) {
        progress.activeSkin = sk.id;
        saveProgress(); Sound.click(); renderSkinsModal();
      } else if (progress.coins >= sk.cost) {
        progress.coins -= sk.cost;
        progress.skins.push(sk.id);
        progress.activeSkin = sk.id;
        saveProgress(); Sound.win(); syncTopBadges(); renderSkinsModal();
      } else {
        Sound.fail();
      }
    });
    wrap.appendChild(card);
  });
}

/* =========================================================================
   5. GAMEPLAY ENGINE (STRICT 2-FOLD RULE, REACTIONS, BONUS COINS, STREAKS)
   ========================================================================= */
function cloneRows(src) { return src.map((r, i) => ({ id: i, t: r.t, s: !!r.s })); }

function loadLevel(idx, playIntroVoice = false) {
  currentLevelIdx = idx; L = LEVELS[idx]; currentChapter = L.ch;
  rows = cloneRows(L.rows); historyStack = []; foldedCount = 0; foldsUsed = 0; creases = [];
  usedHint = false; bonusCoinsRun = 0;
  dragStartRow = -1; dragEndRow = -1; isDragging = false; hintRange = null;
  mode = 'idle'; heroY = 0; walkKeys = 0; walkCompanion = false;
  particles = []; floatTexts = []; failShake = 0;
  updateHUD();
  document.getElementById('modal-result').classList.remove('open');
  if (playIntroVoice) Sound.playPool('play', L.quip);
  else showMemeBubble(L.quip);
}

function updateHUD() {
  if (!L) return;
  document.getElementById('hud-lvl-tag').textContent = `${BIOMES[L.place].label} • LVL ${L.id}`;
  document.getElementById('hud-lvl-name').textContent = L.name;
  const leftFolds = Math.max(0, MAX_FOLDS - foldsUsed);
  document.getElementById('hud-folds-label').textContent = `FOLDS: ${leftFolds}/${MAX_FOLDS}`;
  document.getElementById('fold-pip-0').classList.toggle('used', foldsUsed >= 1);
  document.getElementById('fold-pip-1').classList.toggle('used', foldsUsed >= 2);
}

function addFloatText(rowIdx, text, color = '#fde047') {
  const g = getBoardGeometry();
  floatTexts.push({ x: g.w / 2, y: rowIndexToCenterY(rowIdx, g) - 10, text, color, life: 1.0 });
}

function spawnParticles(rowIdx, color, count = 22) {
  const g = getBoardGeometry();
  const cx = g.w / 2, cy = rowIndexToCenterY(rowIdx, g);
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2, spd = 1.6 + Math.random() * 4.4;
    particles.push({
      x: cx + (Math.random() - 0.5) * g.w * 0.4,
      y: cy + (Math.random() - 0.5) * g.rowH * 0.4,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.1,
      r: 3 + Math.random() * 5, color, life: 1.0
    });
  }
}

function canFoldRange(r1, r2) {
  if (foldsUsed >= MAX_FOLDS) return { ok: false, reason: 'RULE: Max 2 Folds Only! Undo or Reset.' };
  const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
  if (lo <= 0 || hi >= rows.length - 1) return { ok: false, reason: 'Cannot fold START or HOME!' };
  const count = hi - lo + 1;
  if (foldedCount + count > L.maxFold) return { ok: false, reason: `Row Limit (${L.maxFold} max)! Fold fewer rows.` };
  for (let i = lo; i <= hi; i++) if (rows[i].s) return { ok: false, reason: 'Enduku?! That row is STAPLED! 📌' };
  return { ok: true, lo, hi, count };
}

function applyFold(r1, r2) {
  if (mode !== 'idle') return false;
  const check = canFoldRange(r1, r2);
  if (!check.ok) { Sound.playPool('blocked', check.reason); failShake = 10; return false; }
  historyStack.push({ rows: rows.map(r => ({ ...r })), foldedCount, foldsUsed, creases: [...creases] });
  rows.splice(check.lo, check.count);
  foldedCount += check.count;
  foldsUsed += 1;
  creases.push(check.lo - 1);
  hintRange = null;
  Sound.fold();
  const reacted = resolveReactions(check.lo - 1, check.lo);
  if (reacted) {
    Sound.combo();
    Sound.playPool('combo', reacted);
    addFloatText(check.lo, '+150 COMBO!', '#00e5ff');
  }
  updateHUD();
  return true;
}

function resolveReactions(idxA, idxB) {
  if (idxA < 0 || idxB >= rows.length) return null;
  const a = rows[idxA], b = rows[idxB];
  const has = (x, y) => (a.t === x && b.t === y) || (a.t === y && b.t === x);
  if (has('fire', 'river')) { a.t = 'stones'; b.t = 'stones'; a.s = false; b.s = false; spawnParticles(idxA, '#e2e8f0', 24); return 'Fire + River = Stepping Stones! 🤩'; }
  if (has('boulder', 'pit')) { a.t = 'bridge'; b.t = 'bridge'; a.s = false; b.s = false; spawnParticles(idxA, '#a8a29e', 24); return 'Boulder + Pit = Stone Bridge! 🌉'; }
  if (has('bear', 'honey')) { a.t = 'bear_happy'; b.t = 'road'; a.s = false; b.s = false; spawnParticles(idxA, '#fbbf24', 24); return 'Bear got Honey! Road clear! 🍯🐻'; }
  if (has('fire', 'ice')) { a.t = 'puddle'; b.t = 'puddle'; a.s = false; b.s = false; spawnParticles(idxA, '#7dd3fc', 24); return 'Fire melted Ice Wall! 💧🔥'; }
  if (has('fire', 'ice_deep')) { if (a.t === 'ice_deep') { a.t = 'river'; b.t = 'road'; } else { b.t = 'river'; a.t = 'road'; } spawnParticles(idxA, '#38bdf8', 24); return 'Deep Ice melted into River! 🌊'; }
  if (has('boulder', 'spikes')) { if (a.t === 'spikes') { a.t = 'covered_spikes'; b.t = 'road'; } else { b.t = 'covered_spikes'; a.t = 'road'; } spawnParticles(idxA, '#cbd5e1', 22); return 'Boulder covered Spikes! 🛡️'; }
  if (has('boulder', 'switch')) { if (a.t === 'switch') { a.t = 'switch_on'; b.t = 'road'; } else { b.t = 'switch_on'; a.t = 'road'; } rows.forEach(r => { if (r.t === 'fence') r.t = 'fence_off'; }); spawnParticles(idxA, '#34d399', 26); return 'Switch ON! Fence powered OFF! ⚡🟢'; }
  if (has('shield', 'laser')) { if (a.t === 'laser') a.t = 'laser_blocked'; else b.t = 'laser_blocked'; spawnParticles(idxA, '#00e5ff', 24); return 'Shield blocked Laser! 🛡️🔫'; }
  if (has('boulder', 'portal_a')) {
    if (a.t === 'boulder') a.t = 'road'; else b.t = 'road';
    const pbIdx = rows.findIndex(r => r.t === 'portal_b');
    if (pbIdx !== -1) {
      spawnParticles(pbIdx, '#a855f7', 26); Sound.portal();
      for (const ti of [pbIdx + 1, pbIdx - 1]) {
        if (rows[ti] && rows[ti].t === 'spikes') { rows[ti].t = 'covered_spikes'; spawnParticles(ti, '#cbd5e1', 20); return 'Portal Drop onto Spikes! 🌀🪨'; }
        if (rows[ti] && rows[ti].t === 'switch') { rows[ti].t = 'switch_on'; rows.forEach(r => { if (r.t === 'fence') r.t = 'fence_off'; }); return 'Portal Drop onto Switch! 🌀⚡'; }
      }
    }
  }
  return null;
}

function undoFold() {
  if (mode !== 'idle' || !historyStack.length) return;
  const snap = historyStack.pop();
  rows = snap.rows; foldedCount = snap.foldedCount; foldsUsed = snap.foldsUsed; creases = snap.creases; hintRange = null;
  Sound.tone(360, 0.08, 'triangle', 0.1, 240);
  Sound.playPool('undo');
  updateHUD();
}

function triggerHint() {
  if (mode !== 'idle') return;
  usedHint = true;
  Sound.playPool('hint');
  if (historyStack.length >= L.hint.length) {
    loadLevel(currentLevelIdx, false);
    usedHint = true;
  }
  const h = L.hint[historyStack.length] || L.hint[0];
  if (h) hintRange = [h[0], h[1]];
}

function startWalk() {
  if (mode !== 'idle') return;
  mode = 'walking'; heroY = 0; walkTargetIdx = 1; walkKeys = 0; walkCompanion = false; bonusCoinsRun = 0;
  Sound.playPool('go');
}

const SAFE_TYPES = new Set(['start','home','road','stones','bridge','bear_happy','puddle','covered_spikes','switch_on','fence_off','laser_blocked','honey','boulder','shield','switch','portal_b']);
const FAIL_MESSAGES = {
  rhino: 'Rhino knocked you back! Sarada, just for fun! 🦏😂',
  boar: 'Wild Boar tackled you! Fold it away! 🐗😂',
  panther: 'Black Panther caught you! Fold it! 🐆😂',
  lion: 'Fierce Lion roared you back! 🦁😂',
  tiger: 'Surprise Tiger caught you! 🐯😂',
  bear: 'Hungry Bear wants Honey! Combine Bear + Honey! 🐻🍯',
  fire: 'Too hot! Combine Fire with River or Ice! 🔥',
  river: 'Splash! Combine River with Fire! 🌊',
  pit: 'Fell in Pit! Drop a Boulder into it! 🕳️',
  ice: 'Ice Wall! Melt it with Fire! 🧊',
  ice_deep: 'Deep Ice! Melt it with Fire! 🧊',
  spikes: 'Sharp Spikes! Drop a Boulder on them! ⚡',
  fence: 'Electric Fence! Drop a Boulder on Switch! ⚡',
  laser: 'Neon Laser! Block it with Shield! 🔫',
  gate: 'Locked Gate! Keep the Key or warp past! 🔐'
};

function needsCompanionInLevel() { return L.rows.some(r => r.t === 'companion' || r.t === 'stbot'); }

function stepWalkLogic(dt) {
  if (mode !== 'walking') return;
  const speed = 3.9;
  heroY += speed * dt;
  if (Math.floor(heroY * 4) !== Math.floor((heroY - speed * dt) * 4)) Sound.step();
  if (heroY >= walkTargetIdx) {
    heroY = walkTargetIdx;
    const cell = rows[walkTargetIdx];
    if (!cell) { finishWin(); return; }
    if (cell.t === 'coin') {
      bonusCoinsRun += 50; cell.t = 'road'; Sound.coin();
      spawnParticles(walkTargetIdx, '#fbbf24', 20);
      addFloatText(walkTargetIdx, '+50 🪙 BONUS!', '#fde047');
    } else if (cell.t === 'key') {
      walkKeys++; cell.t = 'road'; Sound.pickup();
      spawnParticles(walkTargetIdx, '#fbbf24', 18);
      addFloatText(walkTargetIdx, '+KEY 🔑', '#fde047');
    } else if (cell.t === 'companion' || cell.t === 'stbot') {
      walkCompanion = true; cell.t = 'road'; Sound.pickup();
      spawnParticles(walkTargetIdx, '#00e5ff', 18);
      addFloatText(walkTargetIdx, 'RESCUED!', '#00e5ff');
    } else if (cell.t === 'gate') {
      if (walkKeys > 0) { walkKeys--; cell.t = 'road'; Sound.pickup(); spawnParticles(walkTargetIdx, '#34d399', 20); }
      else { finishFail(FAIL_MESSAGES.gate); return; }
    } else if (cell.t === 'portal_a') {
      const pb = rows.findIndex(r => r.t === 'portal_b');
      if (pb !== -1) { Sound.portal(); spawnParticles(walkTargetIdx, '#a855f7', 22); heroY = pb; walkTargetIdx = pb + 1; spawnParticles(pb, '#00e5ff', 22); return; }
    } else if (cell.t === 'home') {
      if (needsCompanionInLevel() && !walkCompanion) { finishFail('Hey! You folded away your Buddy! 😂'); return; }
      finishWin(); return;
    } else if (!SAFE_TYPES.has(cell.t)) {
      finishFail(FAIL_MESSAGES[cell.t] || 'Blocked!'); return;
    }
    walkTargetIdx++;
  }
}

function finishWin() {
  mode = 'won'; Sound.win();
  Sound.playPool('win');
  spawnParticles(rows.length - 1, '#fbbf24', 36);
  spawnParticles(rows.length - 1, '#00e5ff', 30);
  spawnParticles(rows.length - 1, '#10b981', 24);

  // Rule 4: 3-Star Mastery (<= 2 folds, within par rows, no hint)
  let stars = 3;
  if (foldedCount > L.parFold + 1) stars = 1;
  else if (foldedCount > L.parFold || usedHint) stars = 2;

  // Rule 3: Win Streak Multiplier
  progress.streak = (progress.streak || 0) + 1;
  const mult = getStreakMultiplier();
  const baseReward = stars * 30 * mult;
  const totalReward = baseReward + bonusCoinsRun;
  progress.coins += totalReward;
  if (stars > (progress.stars[L.id] || 0)) progress.stars[L.id] = stars;
  if (L.id >= progress.unlocked && L.id < LEVELS.length) progress.unlocked = L.id + 1;
  saveProgress(); syncTopBadges();

  setTimeout(() => {
    document.getElementById('res-pill').textContent = `${BIOMES[L.place].label} • LVL ${L.id}`;
    document.getElementById('res-title').textContent = L.id === 30 ? '🏆 ST CHAMPION!' : L.name + ' Cleared!';
    document.getElementById('res-stars').innerHTML = [1, 2, 3].map(n => `<span class="${n <= stars ? 'lit' : ''}">★</span>`).join('');
    const bonusTxt = bonusCoinsRun > 0 ? ` (+${bonusCoinsRun} Bonus)` : '';
    const streakTxt = mult > 1 ? ` • 🔥 ${progress.streak} Streak (${mult}x!)` : ` • 🔥 ${progress.streak} Streak`;
    document.getElementById('res-detail').textContent = `Folds: ${foldsUsed}/${MAX_FOLDS} • +${totalReward} 🪙${bonusTxt}${streakTxt}`;
    document.getElementById('res-quote').textContent = stars === 3
      ? '"Yesesadu! Baaga Yesesadu! 3-Star Mastery! 🏆"'
      : (usedHint ? '"Hint used (Max 2★)! Replay without Hint for 3★! 💡"' : '"Devudu Unnadra! Fewer rows = 3 Stars! 🙌"');
    document.getElementById('res-next').textContent = L.id < LEVELS.length ? `LEVEL ${L.id + 1} ▶` : '🗺️ WORLDS';
    document.getElementById('modal-result').classList.add('open');
  }, 520);
}

function finishFail(reason) {
  mode = 'failed'; failShake = 18;
  progress.streak = 0; saveProgress(); syncTopBadges();
  Sound.fail(); Sound.playPool('fail', reason);
  spawnParticles(Math.round(heroY), '#f43f5e', 26);
  setTimeout(() => { if (mode === 'failed') { mode = 'idle'; heroY = 0; } }, 1150);
}

/* =========================================================================
   6. FULL-SCREEN 3D MODEL + 6-PLACE RENDERER
   ========================================================================= */
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(300, Math.floor(window.innerWidth * dpr));
  canvas.height = Math.max(300, Math.floor(window.innerHeight * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function getBoardGeometry() {
  const w = window.innerWidth || 360, h = window.innerHeight || 640;
  const topSafe = 66, botSafe = 96;
  const n = Math.max(1, rows.length);
  const availH = Math.max(220, h - topSafe - botSafe);
  const rowH = availH / n;
  const roadW = Math.max(94, Math.min(168, w * 0.3));
  const roadX = (w - roadW) / 2;
  return { w, h, paperY: topSafe, paperH: availH, rowH, n, roadW, roadX };
}
function rowIndexToTopY(idx, g) { return g.paperY + (g.n - 1 - idx) * g.rowH; }
function rowIndexToCenterY(idx, g) { return rowIndexToTopY(idx, g) + g.rowH / 2; }
function clientYToRowIndex(clientY) {
  const g = getBoardGeometry();
  const rel = (clientY - g.paperY) / g.rowH;
  return Math.max(0, Math.min(g.n - 1, g.n - 1 - Math.floor(rel)));
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

function drawModelSprite(c, modelKey, cx, cy, size, t, bobAmp = 2.5, auraColor = null) {
  const img = MODELS[modelKey];
  const bob = Math.sin(t * 4.2) * bobAmp;
  c.fillStyle = 'rgba(0,0,0,0.42)';
  c.beginPath(); c.ellipse(cx, cy + size * 0.4, size * 0.36, size * 0.13, 0, 0, Math.PI * 2); c.fill();
  if (auraColor) {
    c.save();
    c.strokeStyle = auraColor; c.lineWidth = 3;
    c.beginPath(); c.ellipse(cx, cy + size * 0.36, size * 0.44, size * 0.16, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
  if (img && img.complete && img.naturalWidth > 0) {
    c.drawImage(img, cx - size / 2, cy - size / 2 - bob, size, size);
  }
}

function drawBiomeScenery(c, place, rowIdx, topY, rowH, g) {
  const cy = topY + rowH / 2, leftSpace = g.roadX, rightX = g.roadX + g.roadW, rightSpace = g.w - rightX;
  const s = Math.min(1, rowH / 56);
  if (place === 'office') {
    const tower = cxPos => {
      const bw = Math.min(76, leftSpace * 0.64), bh = rowH * 0.78, bx = cxPos - bw / 2, by = cy - bh / 2;
      c.fillStyle = 'rgba(0,0,0,0.3)'; rr(c, bx + 5, by + 5, bw, bh, 6); c.fill();
      const gr = c.createLinearGradient(bx, by, bx + bw, by + bh);
      gr.addColorStop(0, '#38bdf8'); gr.addColorStop(0.5, '#1e3a5f'); gr.addColorStop(1, '#0f172a');
      c.fillStyle = gr; rr(c, bx, by, bw, bh, 6); c.fill();
      c.fillStyle = 'rgba(224,242,254,0.68)';
      for (let wy = by + 6; wy < by + bh - 8; wy += 9) for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) c.fillRect(wx, wy, 7, 5);
    };
    if (leftSpace > 44) tower(leftSpace * 0.45);
    if (rightSpace > 44) tower(rightX + rightSpace * 0.55);
  } else if (place === 'market') {
    const stall = (cxPos, c1, c2) => {
      const sw = Math.min(70, leftSpace * 0.66), sh = rowH * 0.68, sx = cxPos - sw / 2, sy = cy - sh / 2;
      c.fillStyle = 'rgba(0,0,0,0.34)'; rr(c, sx + 4, sy + 5, sw, sh, 6); c.fill();
      for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? c2 : c1; c.fillRect(sx + i * (sw / 5), sy, sw / 5 + 0.5, sh * 0.72); }
      c.fillStyle = '#78350f'; c.fillRect(sx, sy + sh * 0.72, sw, sh * 0.28);
      ['#ef4444','#facc15','#22c55e'].forEach((fc, i) => { c.fillStyle = fc; c.beginPath(); c.arc(sx + 12 + i * 16, sy + sh * 0.85, 4.5 * s, 0, Math.PI * 2); c.fill(); });
    };
    if (leftSpace > 44) stall(leftSpace * 0.48, rowIdx % 2 ? '#ef4444' : '#0ea5e9', '#fef3c7');
    if (rightSpace > 44) stall(rightX + rightSpace * 0.52, rowIdx % 2 ? '#f59e0b' : '#10b981', '#fffbeb');
  } else if (place === 'forest') {
    const tree = (tx, ty, rad) => {
      c.fillStyle = 'rgba(0,0,0,0.32)'; c.beginPath(); c.ellipse(tx + 5, ty + 7, rad, rad * 0.7, 0, 0, Math.PI * 2); c.fill();
      const gr = c.createRadialGradient(tx - rad * 0.3, ty - rad * 0.3, 2, tx, ty, rad);
      gr.addColorStop(0, '#4ade80'); gr.addColorStop(0.55, '#15803d'); gr.addColorStop(1, '#14532d');
      c.fillStyle = gr; c.beginPath(); c.arc(tx, ty, rad, 0, Math.PI * 2); c.fill();
    };
    const r = Math.min(22, rowH * 0.38);
    if (leftSpace > 36) tree(leftSpace * (rowIdx % 2 ? 0.35 : 0.62), cy, r);
    if (rightSpace > 36) tree(rightX + rightSpace * (rowIdx % 2 ? 0.62 : 0.35), cy, r);
  } else if (place === 'house') {
    const cot = (cxPos, rc) => {
      const hw = Math.min(60, leftSpace * 0.6), hh = rowH * 0.68, hx = cxPos - hw / 2, hy = cy - hh / 2;
      c.fillStyle = 'rgba(0,0,0,0.3)'; rr(c, hx + 4, hy + 5, hw, hh, 5); c.fill();
      c.fillStyle = '#fef3c7'; rr(c, hx, hy, hw, hh, 4); c.fill();
      c.fillStyle = rc; rr(c, hx - 3, hy - 2, hw + 6, hh * 0.64, 5); c.fill();
      c.fillStyle = '#fef08a'; c.fillRect(hx + hw * 0.35, hy + hh * 0.72, hw * 0.3, hh * 0.22);
    };
    if (leftSpace > 44 && rowIdx % 2 === 0) cot(leftSpace * 0.46, '#ea580c');
    if (rightSpace > 44 && rowIdx % 2 === 1) cot(rightX + rightSpace * 0.54, '#dc2626');
  } else if (place === 'canyon') {
    const rock = cxPos => {
      const r = Math.min(22, rowH * 0.36);
      c.fillStyle = '#292524'; c.beginPath(); c.ellipse(cxPos, cy, r * 1.1, r * 0.8, 0.2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = rowIdx % 2 ? '#f97316' : '#38bdf8'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(cxPos - 6, cy - 2); c.lineTo(cxPos + 2, cy + 3); c.lineTo(cxPos + 7, cy - 1); c.stroke();
    };
    if (leftSpace > 36) rock(leftSpace * 0.45);
    if (rightSpace > 36) rock(rightX + rightSpace * 0.55);
  } else if (place === 'neon') {
    const cyb = (cxPos, col) => {
      const bw = Math.min(62, leftSpace * 0.6), bh = rowH * 0.72, bx = cxPos - bw / 2, by = cy - bh / 2;
      c.fillStyle = '#0f172a'; rr(c, bx, by, bw, bh, 6); c.fill();
      c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    };
    if (leftSpace > 44) cyb(leftSpace * 0.46, rowIdx % 2 ? '#00e5ff' : '#a855f7');
    if (rightSpace > 44) cyb(rightX + rightSpace * 0.54, rowIdx % 2 ? '#f43f5e' : '#00e5ff');
  }
}

function drawTag(c, text, x, y, color, maxW) {
  c.save(); c.font = '800 10px Inter, sans-serif';
  const tw = c.measureText(text).width + 12;
  const bx = Math.max(8, Math.min(x - tw / 2, maxW - tw - 8));
  c.fillStyle = 'rgba(6, 15, 30, 0.84)'; rr(c, bx, y - 9, tw, 18, 6); c.fill();
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, bx + tw / 2, y + 0.5); c.restore();
}

function drawEntity3D(c, type, g, cy, t) {
  const cx = g.w / 2;
  const s = Math.max(0.72, Math.min(1.16, g.rowH / 52));
  const mSize = Math.min(g.rowH * 1.12, 68);
  const tagX = g.roadX + g.roadW + 52;

  if (type === 'coin') {
    const pulse = 1 + Math.sin(t * 6) * 0.08;
    const rad = 14 * s * pulse;
    c.fillStyle = 'rgba(251,191,36,0.28)'; c.beginPath(); c.arc(cx, cy, rad + 6, 0, Math.PI * 2); c.fill();
    const cg = c.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, rad);
    cg.addColorStop(0, '#fef08a'); cg.addColorStop(0.55, '#fbbf24'); cg.addColorStop(1, '#b45309');
    c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fffbeb'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#78350f'; c.font = `900 ${Math.round(11 * s)}px Outfit, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ST', cx, cy + 0.5);
    drawTag(c, '+50 COIN', tagX, cy, '#fde047', g.w); return;
  }
  if (type === 'river') {
    const wg = c.createLinearGradient(0, cy - g.rowH / 2, 0, cy + g.rowH / 2);
    wg.addColorStop(0, '#0369a1'); wg.addColorStop(0.5, '#0284c7'); wg.addColorStop(1, '#075985');
    c.fillStyle = wg; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    c.strokeStyle = 'rgba(186,230,253,0.55)'; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = cy - g.rowH * 0.25 + i * g.rowH * 0.25;
      c.beginPath();
      for (let x = 0; x <= g.w; x += 18) { const dy = Math.sin(x * 0.05 + t * 3.5 + i) * 3; if (x === 0) c.moveTo(x, wy + dy); else c.lineTo(x, wy + dy); }
      c.stroke();
    }
    drawTag(c, 'RIVER', tagX, cy, '#7dd3fc', g.w); return;
  }
  if (type === 'fire') {
    const fg = c.createLinearGradient(0, cy - g.rowH / 2, 0, cy + g.rowH / 2);
    fg.addColorStop(0, '#7c2d12'); fg.addColorStop(0.5, '#dc2626'); fg.addColorStop(1, '#9a3412');
    c.fillStyle = fg; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    const cnt = Math.max(7, Math.floor(g.w / 46));
    for (let i = 0; i < cnt; i++) {
      const fx = (i + 0.5) * (g.w / cnt), fh = (14 + Math.sin(t * 9 + i * 1.7) * 5) * s;
      c.fillStyle = '#f97316'; c.beginPath(); c.moveTo(fx - 12 * s, cy + 12 * s); c.quadraticCurveTo(fx, cy - fh, fx + 12 * s, cy + 12 * s); c.fill();
      c.fillStyle = '#fef08a'; c.beginPath(); c.moveTo(fx - 6 * s, cy + 11 * s); c.quadraticCurveTo(fx, cy - fh * 0.55, fx + 6 * s, cy + 11 * s); c.fill();
    }
    drawTag(c, 'FIRE', tagX, cy, '#fdba74', g.w); return;
  }
  if (type === 'stones') {
    c.fillStyle = '#1e3a5f'; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    for (let i = -2; i <= 2; i++) {
      const sx = cx + i * 20 * s, sy = cy + (i % 2) * 3;
      c.fillStyle = '#cbd5e1'; c.beginPath(); c.ellipse(sx, sy, 11 * s, 7 * s, 0, 0, Math.PI * 2); c.fill();
    }
    drawTag(c, 'STONES ✓', tagX, cy, '#34d399', g.w); return;
  }
  if (type === 'pit') {
    c.fillStyle = '#0c0a09'; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    drawTag(c, 'DEEP PIT', tagX, cy, '#f87171', g.w); return;
  }
  if (type === 'bridge') {
    c.fillStyle = '#0c0a09'; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    c.fillStyle = '#a8a29e'; c.fillRect(g.roadX - 6, cy - g.rowH / 2, g.roadW + 12, g.rowH);
    drawTag(c, 'BRIDGE ✓', tagX, cy, '#34d399', g.w); return;
  }
  if (type === 'ice' || type === 'ice_deep') {
    c.fillStyle = type === 'ice_deep' ? '#0284c7' : '#38bdf8'; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    c.fillStyle = 'rgba(255,255,255,0.3)';
    for (let x = 20; x < g.w; x += 70) { c.beginPath(); c.moveTo(x, cy - g.rowH / 2); c.lineTo(x + 22, cy - g.rowH / 2); c.lineTo(x + 4, cy + g.rowH / 2); c.lineTo(x - 18, cy + g.rowH / 2); c.fill(); }
    drawTag(c, type === 'ice_deep' ? 'DEEP ICE' : 'ICE WALL', tagX, cy, '#e0f2fe', g.w); return;
  }
  if (type === 'puddle') {
    c.fillStyle = 'rgba(56,189,248,0.5)'; c.beginPath(); c.ellipse(cx, cy, g.roadW * 0.55, g.rowH * 0.34, 0, 0, Math.PI * 2); c.fill();
    drawTag(c, 'MELTED ✓', tagX, cy, '#7dd3fc', g.w); return;
  }
  if (type === 'spikes') {
    c.fillStyle = '#334155'; rr(c, g.roadX - 6, cy - g.rowH * 0.28, g.roadW + 12, g.rowH * 0.56, 5); c.fill();
    c.fillStyle = '#e2e8f0';
    for (let i = 0; i < 6; i++) { const sx = g.roadX + 6 + i * ((g.roadW - 12) / 5); c.beginPath(); c.moveTo(sx - 6, cy + 10 * s); c.lineTo(sx, cy - 12 * s); c.lineTo(sx + 6, cy + 10 * s); c.fill(); }
    drawTag(c, 'SPIKES', tagX, cy, '#fda4af', g.w); return;
  }
  if (type === 'covered_spikes') {
    c.fillStyle = '#94a3b8'; rr(c, g.roadX - 4, cy - g.rowH * 0.3, g.roadW + 8, g.rowH * 0.6, 8); c.fill();
    drawTag(c, 'COVERED ✓', tagX, cy, '#34d399', g.w); return;
  }
  if (type === 'fence') {
    c.strokeStyle = '#fde047'; c.lineWidth = 3.5; c.beginPath();
    for (let x = 0; x <= g.w; x += 14) { const dy = (Math.floor(x / 14) % 2 ? -6 : 6) + Math.sin(t * 18 + x) * 2; if (x === 0) c.moveTo(x, cy + dy); else c.lineTo(x, cy + dy); }
    c.stroke(); drawTag(c, 'FENCE ON', tagX, cy, '#fde047', g.w); return;
  }
  if (type === 'fence_off') {
    c.strokeStyle = 'rgba(148,163,184,0.35)'; c.setLineDash([6, 6]); c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, cy); c.lineTo(g.w, cy); c.stroke(); c.setLineDash([]);
    drawTag(c, 'POWER OFF ✓', tagX, cy, '#34d399', g.w); return;
  }
  if (type === 'laser') {
    c.strokeStyle = 'rgba(244,63,94,0.38)'; c.lineWidth = 11; c.beginPath(); c.moveTo(20, cy); c.lineTo(g.w - 20, cy); c.stroke();
    c.strokeStyle = '#fb7185'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(20, cy); c.lineTo(g.w - 20, cy); c.stroke();
    drawTag(c, 'LASER', tagX, cy, '#fda4af', g.w); return;
  }
  if (type === 'laser_blocked') {
    c.strokeStyle = '#fb7185'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(20, cy); c.lineTo(cx - 12, cy); c.stroke();
    c.fillStyle = '#00e5ff'; rr(c, cx - 12, cy - 14 * s, 14, 28 * s, 6); c.fill();
    drawTag(c, 'BLOCKED ✓', tagX, cy, '#34d399', g.w); return;
  }
  if (type === 'gate') {
    c.fillStyle = '#78350f'; rr(c, g.roadX - 6, cy - 11 * s, g.roadW + 12, 22 * s, 4); c.fill();
    c.fillStyle = '#fbbf24'; rr(c, cx - 9 * s, cy - 8 * s, 18 * s, 16 * s, 4); c.fill();
    drawTag(c, 'LOCKED', tagX, cy, '#fbbf24', g.w); return;
  }
  if (type === 'switch' || type === 'switch_on') {
    c.fillStyle = '#334155'; rr(c, cx - 18 * s, cy - 10 * s, 36 * s, 20 * s, 6); c.fill();
    c.fillStyle = type === 'switch_on' ? '#10b981' : '#ef4444'; c.beginPath(); c.ellipse(cx, cy, 12 * s, 7 * s, 0, 0, Math.PI * 2); c.fill();
    drawTag(c, type === 'switch_on' ? 'ON ✓' : 'SWITCH', tagX, cy, type === 'switch_on' ? '#34d399' : '#fde047', g.w); return;
  }
  if (type === 'boulder') {
    const gr = c.createRadialGradient(cx - 6 * s, cy - 6 * s, 2, cx, cy, 20 * s);
    gr.addColorStop(0, '#f1f5f9'); gr.addColorStop(0.55, '#94a3b8'); gr.addColorStop(1, '#334155');
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 17 * s, 0, Math.PI * 2); c.fill();
    drawTag(c, 'BOULDER', tagX, cy, '#cbd5e1', g.w); return;
  }
  if (type === 'honey') {
    const gr = c.createRadialGradient(cx - 3, cy - 4, 2, cx, cy, 14 * s);
    gr.addColorStop(0, '#fef08a'); gr.addColorStop(1, '#d97706');
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy + 2, 12 * s, 0, Math.PI * 2); c.fill();
    drawTag(c, 'HONEY', tagX, cy, '#fde047', g.w); return;
  }
  if (type === 'key') {
    c.strokeStyle = '#fbbf24'; c.lineWidth = 4 * s; c.beginPath(); c.arc(cx - 8 * s, cy, 7 * s, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#fde047'; rr(c, cx - 1 * s, cy - 2.5 * s, 18 * s, 5 * s, 2); c.fill();
    drawTag(c, 'KEY', tagX, cy, '#fde047', g.w); return;
  }
  if (type === 'shield') {
    c.fillStyle = '#0ea5e9'; c.beginPath(); c.arc(cx, cy, 14 * s, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#e0f2fe'; c.lineWidth = 2.5; c.stroke();
    drawTag(c, 'SHIELD', tagX, cy, '#38bdf8', g.w); return;
  }
  if (type === 'portal_a' || type === 'portal_b') {
    const col = type === 'portal_a' ? '#a855f7' : '#00e5ff';
    c.save(); c.translate(cx, cy); c.rotate(t * (type === 'portal_a' ? 3 : -3));
    c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 17 * s, 0, Math.PI * 1.5); c.stroke();
    c.fillStyle = col + '44'; c.beginPath(); c.arc(0, 0, 12 * s, 0, Math.PI * 2); c.fill(); c.restore();
    drawTag(c, type === 'portal_a' ? 'PORTAL A' : 'PORTAL B', tagX, cy, col, g.w); return;
  }

  switch (type) {
    case 'start': drawTag(c, 'START', g.roadX - 36, cy, '#00e5ff', g.w); break;
    case 'home': drawModelSprite(c, 'home', cx, cy, mSize * 1.15, t, 1.2, L.id === 30 ? '#fbbf24' : null); drawTag(c, L.id === 30 ? 'ST TROPHY' : 'HOME', tagX, cy, '#34d399', g.w); break;
    case 'rhino': drawModelSprite(c, 'rhino', cx + Math.sin(t * 5) * 3, cy, mSize, t, 2); drawTag(c, 'RHINO', tagX, cy, '#fca5a5', g.w); break;
    case 'boar': drawModelSprite(c, 'boar', cx + Math.sin(t * 6) * 3, cy, mSize, t, 2); drawTag(c, 'BOAR', tagX, cy, '#fca5a5', g.w); break;
    case 'panther': drawModelSprite(c, 'panther', cx + Math.sin(t * 5) * 4, cy, mSize, t, 2); drawTag(c, 'PANTHER', tagX, cy, '#fca5a5', g.w); break;
    case 'lion': drawModelSprite(c, 'lion', cx, cy, mSize, t, 2); drawTag(c, 'LION', tagX, cy, '#fcd34d', g.w); break;
    case 'tiger': drawModelSprite(c, 'tiger', cx, cy, mSize, t, 2); drawTag(c, 'TIGER', tagX, cy, '#fb923c', g.w); break;
    case 'bear': drawModelSprite(c, 'bear', cx, cy, mSize, t, 1.5); drawTag(c, 'BEAR', tagX, cy, '#fdba74', g.w); break;
    case 'bear_happy': drawModelSprite(c, 'bear', cx - g.roadW * 0.65, cy, mSize * 0.85, t, 1.5); drawTag(c, 'HAPPY ✓', tagX, cy, '#34d399', g.w); break;
    case 'companion': drawModelSprite(c, 'stbot', cx, cy, mSize * 0.9, t, 3, '#f472b6'); drawTag(c, 'BUDDY', tagX, cy, '#f9a8d4', g.w); break;
    case 'stbot': drawModelSprite(c, 'stbot', cx, cy, mSize * 0.95, t, 3, '#00e5ff'); drawTag(c, 'ST-BOT', tagX, cy, '#00e5ff', g.w); break;
  }
}

function renderFrame(dt) {
  animTime += dt;
  if (!screens.game.classList.contains('active') || !L) return;
  stepWalkLogic(dt);
  if (failShake > 0) failShake = Math.max(0, failShake - dt * 36);

  const g = getBoardGeometry();
  const biome = BIOMES[L.place];
  const shakeX = failShake > 0 ? Math.sin(animTime * 55) * failShake * 0.5 : 0;

  ctx.save();
  ctx.translate(shakeX, 0);

  const bg = ctx.createLinearGradient(0, 0, 0, g.h);
  bg.addColorStop(0, biome.groundA); bg.addColorStop(1, biome.groundB);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, g.w, g.h);

  ctx.fillStyle = biome.sidewalk; ctx.fillRect(g.roadX - 10, 0, g.roadW + 20, g.h);
  ctx.fillStyle = biome.road; ctx.fillRect(g.roadX, 0, g.roadW, g.h);
  ctx.fillStyle = biome.roadEdge; ctx.fillRect(g.roadX, 0, 4, g.h); ctx.fillRect(g.roadX + g.roadW - 4, 0, 4, g.h);

  ctx.strokeStyle = biome.line; ctx.setLineDash([10, 12]); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(g.w / 2, 0); ctx.lineTo(g.w / 2, g.h); ctx.stroke(); ctx.setLineDash([]);

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], topY = rowIndexToTopY(i, g), cy = topY + g.rowH / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, topY); ctx.lineTo(g.w, topY); ctx.stroke();
    if (!['river','fire','pit','ice','ice_deep','stones'].includes(r.t)) drawBiomeScenery(ctx, L.place, i, topY, g.rowH, g);
    drawEntity3D(ctx, r.t, g, cy, animTime);
    if (r.s) {
      [10, g.w - 26].forEach(sx => {
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, sx + 2, cy - 8, 16, 18, 4); ctx.fill();
        const sg = ctx.createLinearGradient(sx, cy - 9, sx + 16, cy + 9);
        sg.addColorStop(0, '#f8fafc'); sg.addColorStop(0.5, '#94a3b8'); sg.addColorStop(1, '#334155');
        ctx.fillStyle = sg; rr(ctx, sx, cy - 9, 16, 18, 4); ctx.fill();
        ctx.fillStyle = '#1e293b'; ctx.fillRect(sx + 5, cy - 4, 6, 8);
      });
    }
  }

  creases.forEach(cIdx => {
    if (cIdx >= 0 && cIdx < rows.length - 1) {
      const y = rowIndexToTopY(cIdx, g);
      const cg = ctx.createLinearGradient(0, y - 5, 0, y + 6);
      cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(0.45, 'rgba(255,255,255,0.92)');
      cg.addColorStop(0.55, 'rgba(15,23,42,0.86)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg; ctx.fillRect(0, y - 5, g.w, 11);
    }
  });

  if (hintRange && mode === 'idle') {
    const lo = Math.min(hintRange[0], hintRange[1]), hi = Math.max(hintRange[0], hintRange[1]);
    if (hi < rows.length) {
      const yTop = rowIndexToTopY(hi, g), hBox = (hi - lo + 1) * g.rowH;
      ctx.fillStyle = `rgba(0, 229, 255, ${0.22 + Math.sin(animTime * 6) * 0.12})`; ctx.fillRect(0, yTop, g.w, hBox);
      ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 3; ctx.setLineDash([10, 6]); ctx.strokeRect(3, yTop + 2, g.w - 6, hBox - 4); ctx.setLineDash([]);
      drawTag(ctx, 'FOLD THIS BAND 💡', g.w / 2, yTop + hBox / 2, '#00e5ff', g.w);
    }
  }

  if (isDragging && dragStartRow !== -1 && dragEndRow !== -1 && mode === 'idle') {
    const check = canFoldRange(dragStartRow, dragEndRow);
    const lo = Math.min(dragStartRow, dragEndRow), hi = Math.max(dragStartRow, dragEndRow);
    const yTop = rowIndexToTopY(hi, g), hBox = (hi - lo + 1) * g.rowH;
    ctx.fillStyle = check.ok ? 'rgba(251, 191, 36, 0.34)' : 'rgba(244, 63, 94, 0.36)'; ctx.fillRect(0, yTop, g.w, hBox);
    ctx.strokeStyle = check.ok ? '#fbbf24' : '#f43f5e'; ctx.lineWidth = 3; ctx.strokeRect(2, yTop + 2, g.w - 4, hBox - 4);
    drawTag(ctx, check.ok ? `RELEASE TO FOLD (${foldsUsed + 1}/${MAX_FOLDS})` : check.reason, g.w / 2, yTop + hBox / 2, check.ok ? '#fef08a' : '#fecdd3', g.w);
  }

  const hy = rowIndexToCenterY(heroY, g);
  const hSize = Math.min(g.rowH * 1.18, 72);
  const skinObj = SKINS.find(x => x.id === progress.activeSkin) || SKINS[0];
  drawModelSprite(ctx, 'hero', g.w / 2, hy, hSize, animTime, mode === 'walking' ? 6 : 2, skinObj.ring);
  if (walkCompanion) drawModelSprite(ctx, 'stbot', g.w / 2 - 34, hy + 4, hSize * 0.65, animTime, 3, '#00e5ff');

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life -= dt * 1.5;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const ft = floatTexts[i]; ft.y -= dt * 42; ft.life -= dt * 1.1;
    if (ft.life <= 0) { floatTexts.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = Math.max(0, ft.life);
    ctx.font = '900 18px Outfit, sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#04101f'; ctx.lineWidth = 4; ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore();
  }
  ctx.restore();
}

let lastTs = 0;
function startLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  lastTs = performance.now();
  function tick(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000); lastTs = ts;
    renderFrame(dt);
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);
}

/* =========================================================================
   7. INPUT & BUTTON WIRING (EXPLICITLY WIRED FOR 0 WARNINGS)
   ========================================================================= */
canvas.addEventListener('pointerdown', e => {
  if (mode !== 'idle') return;
  Sound.init(); isDragging = true;
  dragStartRow = clientYToRowIndex(e.clientY); dragEndRow = dragStartRow;
});
window.addEventListener('pointermove', e => { if (isDragging && mode === 'idle') dragEndRow = clientYToRowIndex(e.clientY); });
window.addEventListener('pointerup', () => {
  if (!isDragging) return;
  isDragging = false;
  if (mode === 'idle' && dragStartRow !== -1 && dragEndRow !== -1) applyFold(dragStartRow, dragEndRow);
  dragStartRow = -1; dragEndRow = -1;
});
window.addEventListener('resize', () => { if (screens.game.classList.contains('active')) resizeCanvas(); });

// Tap loading screen to skip early if user taps
document.getElementById('screen-loading').addEventListener('click', () => {
  if (!loadDone) { loadDone = true; showScreen('opening'); }
});

// Opening Page Buttons (Zero Meme Clutter!)
document.getElementById('btn-play-main').addEventListener('click', () => {
  Sound.init(); Sound.click();
  const nextIdx = Math.min(LEVELS.length - 1, Math.max(0, progress.unlocked - 1));
  loadLevel(nextIdx, true);
  showScreen('game');
});
document.getElementById('btn-open-worlds').addEventListener('click', () => { Sound.init(); Sound.click(); showScreen('map'); });
document.getElementById('btn-open-skins').addEventListener('click', () => { Sound.init(); Sound.click(); renderSkinsModal(); document.getElementById('modal-skins').classList.add('open'); });
document.getElementById('btn-open-gift').addEventListener('click', () => {
  Sound.init();
  const today = new Date().toISOString().slice(0, 10);
  const msgEl = document.getElementById('gift-msg');
  if (progress.lastGiftDay !== today) {
    progress.lastGiftDay = today; progress.coins += 150; saveProgress(); syncTopBadges(); Sound.win();
    msgEl.textContent = '🎉 Claimed +150 🪙 ST Coins! Spend them in the 3D Skins Shop!';
  } else {
    Sound.coin();
    msgEl.textContent = '✓ Today\'s +150 🪙 Gift already claimed! Build Win Streaks for 3x Coins!';
  }
  document.getElementById('modal-gift').classList.add('open');
});
document.getElementById('btn-open-notice').addEventListener('click', () => { Sound.init(); Sound.click(); document.getElementById('modal-notice').classList.add('open'); });
document.getElementById('btn-open-settings').addEventListener('click', () => { Sound.init(); Sound.click(); syncTopBadges(); document.getElementById('modal-settings').classList.add('open'); });
document.getElementById('btn-open-fs').addEventListener('click', toggleFullscreen);

// Main Page (Worlds) Buttons
document.getElementById('btn-map-home').addEventListener('click', () => { Sound.click(); showScreen('opening'); });
document.getElementById('btn-map-skins').addEventListener('click', () => { Sound.click(); renderSkinsModal(); document.getElementById('modal-skins').classList.add('open'); });
document.getElementById('btn-map-settings').addEventListener('click', () => { Sound.click(); syncTopBadges(); document.getElementById('modal-settings').classList.add('open'); });
document.getElementById('btn-map-notice').addEventListener('click', () => { Sound.click(); document.getElementById('modal-notice').classList.add('open'); });
document.getElementById('btn-map-fs').addEventListener('click', toggleFullscreen);
document.querySelectorAll('.world-card-btn').forEach(b => {
  b.addEventListener('click', () => { Sound.click(); currentChapter = Number(b.dataset.chapter); renderMap(); });
});

// Gameplay Buttons
document.getElementById('btn-game-map').addEventListener('click', () => { Sound.click(); showScreen('map'); });
document.getElementById('btn-game-fs').addEventListener('click', toggleFullscreen);
document.getElementById('btn-game-sfx').addEventListener('click', () => { const n = !(Sound.sfxOn || Sound.voiceOn); Sound.sfxOn = n; Sound.voiceOn = n; syncTopBadges(); });
document.getElementById('btn-game-notice').addEventListener('click', () => { Sound.playPool('notice'); document.getElementById('modal-notice').classList.add('open'); });
document.getElementById('btn-undo').addEventListener('click', undoFold);
document.getElementById('btn-reset').addEventListener('click', () => { Sound.playPool('reset'); loadLevel(currentLevelIdx, false); });
document.getElementById('btn-hint').addEventListener('click', triggerHint);
document.getElementById('btn-go').addEventListener('click', startWalk);

// Settings Modal
document.getElementById('set-sfx-btn').addEventListener('click', () => { Sound.sfxOn = !Sound.sfxOn; syncTopBadges(); if (Sound.sfxOn) Sound.click(); });
document.getElementById('set-voice-btn').addEventListener('click', () => { Sound.voiceOn = !Sound.voiceOn; syncTopBadges(); });
document.getElementById('set-free-btn').addEventListener('click', () => { progress.freePlay = !progress.freePlay; saveProgress(); syncTopBadges(); if (screens.map.classList.contains('active')) renderMap(); Sound.click(); });
document.getElementById('set-reset-save').addEventListener('click', () => {
  progress = { unlocked: 1, stars: {}, coins: 100, streak: 0, skins: ['classic'], activeSkin: 'classic', lastGiftDay: '', freePlay: false };
  saveProgress(); syncTopBadges(); renderMap(); document.getElementById('modal-settings').classList.remove('open');
});

// Explicit Modal Close Buttons
document.getElementById('close-notice').addEventListener('click', () => document.getElementById('modal-notice').classList.remove('open'));
document.getElementById('close-skins').addEventListener('click', () => document.getElementById('modal-skins').classList.remove('open'));
document.getElementById('close-settings').addEventListener('click', () => document.getElementById('modal-settings').classList.remove('open'));
document.getElementById('close-gift').addEventListener('click', () => document.getElementById('modal-gift').classList.remove('open'));
document.getElementById('btn-notice-ok').addEventListener('click', () => document.getElementById('modal-notice').classList.remove('open'));
document.getElementById('btn-gift-ok').addEventListener('click', () => document.getElementById('modal-gift').classList.remove('open'));

// Result Modal
document.getElementById('res-retry').addEventListener('click', () => { Sound.playPool('reset'); loadLevel(currentLevelIdx, false); });
document.getElementById('res-next').addEventListener('click', () => {
  document.getElementById('modal-result').classList.remove('open');
  if (currentLevelIdx + 1 < LEVELS.length) loadLevel(currentLevelIdx + 1, true);
  else showScreen('map');
});

window.addEventListener('keydown', e => {
  if (!screens.game.classList.contains('active')) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startWalk(); }
  if (e.key === 'z' || e.key === 'Z') undoFold();
  if (e.key === 'r' || e.key === 'R') { Sound.playPool('reset'); loadLevel(currentLevelIdx, false); }
  if (e.key === 'h' || e.key === 'H') triggerHint();
});

window.onload = () => {
  const coverSrc = ASSET_MAP['img_st-cover-logo'] || './assets/images/st-cover-logo.png';
  const logoSrc = ASSET_MAP['img_st-logo-3d'] || './assets/images/st-logo-3d.png';
  const heroBgSrc = ASSET_MAP['img_hero-banner'] || './assets/images/hero-banner.png';

  document.getElementById('load-bg').src = coverSrc;
  document.getElementById('load-logo').src = logoSrc;
  document.getElementById('open-icon').src = coverSrc;
  document.getElementById('open-logo').src = logoSrc;
  document.getElementById('map-logo').src = logoSrc;
  document.getElementById('game-icon').src = coverSrc;
  document.getElementById('notice-logo').src = logoSrc;
  document.getElementById('res-logo').src = logoSrc;
  document.getElementById('hero-bg-img').src = heroBgSrc;

  document.getElementById('m-hero').src = getImgSrc('hero-3d');
  document.getElementById('m-rhino').src = getImgSrc('rhino-3d');
  document.getElementById('w-img-0').src = getImgSrc('rhino-3d');
  document.getElementById('w-img-1').src = getImgSrc('tiger-3d');
  document.getElementById('w-img-2').src = getImgSrc('stbot-3d');

  syncTopBadges();
  runLoadingScreen();
};
