/* =========================================================================
   ST FOLD HOME 3D — HIGH-QUALITY PAPER-FOLDING ENGINE (ST GAMES)
   Per-Level Paper Notes | First-Time Welcome Popup | 3D Paper Fold VFX/SFX
   Strict 2-Fold Rule | 24 Telugu Comedy Clips | Bonus Coins | Win Streaks
   ========================================================================= */
const ASSET_MAP = window.ST_ASSET_MAP || {};
function getImgSrc(name) {
  return ASSET_MAP['img_' + name] || `./assets/images/${name}.png`;
}
function getAudioSrc(name) {
  return ASSET_MAP['aud_' + name] || `./assets/audio/${name}.mp3`;
}

const MODEL_NAMES = ['hero', 'rhino', 'home', 'lion', 'tiger', 'bear', 'panther', 'boar', 'stbot'];
const MODELS = {};
MODEL_NAMES.forEach(name => {
  const img = new Image();
  img.src = getImgSrc(name + '-3d');
  MODELS[name] = img;
});

const MAX_FOLDS = 2; // Official Rule: Strictly 2 Paper Folds Max Per Level

/* =========================================================================
   1. 24 DEDICATED TELUGU COMEDY DIALOGUES (IN-GAMEPLAY ONLY)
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

  click() { this.tone(580, 0.055, 'triangle', 0.1, 860); },
  fold() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    // Layered crisp paper-crinkle whoosh + crease snap
    const len = Math.floor(this.ctx.sampleRate * 0.16);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.34));
    const s = this.ctx.createBufferSource(); s.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1950; f.Q.value = 1.25;
    const g = this.ctx.createGain(); g.gain.value = 0.32;
    s.connect(f); f.connect(g); g.connect(this.ctx.destination); s.start();
    this.tone(240, 0.11, 'triangle', 0.1, 520);
    setTimeout(() => this.tone(720, 0.06, 'sine', 0.08, 420), 65);
  },
  step() { this.tone(240 + Math.random() * 40, 0.05, 'triangle', 0.06, 140); },
  combo() {
    [440, 554, 659, 880].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'triangle', 0.13, f * 1.08), i * 55));
  },
  coin() {
    this.tone(988, 0.08, 'sine', 0.15, 1318);
    setTimeout(() => this.tone(1318, 0.14, 'triangle', 0.13, 1760), 65);
  },
  win() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.tone(f, 0.24, 'triangle', 0.14), i * 75));
  },
  fail() {
    this.tone(280, 0.16, 'sawtooth', 0.11, 130);
    setTimeout(() => this.tone(175, 0.24, 'sawtooth', 0.11, 88), 120);
  },
  portal() {
    this.tone(300, 0.24, 'sine', 0.15, 1040);
    setTimeout(() => this.tone(620, 0.18, 'triangle', 0.1, 1280), 80);
  },
  pickup() { this.tone(720, 0.11, 'sine', 0.13, 1180); },
  starDrop() { this.tone(520, 0.1, 'triangle', 0.1, 340); setTimeout(() => this.tone(330, 0.14, 'triangle', 0.09, 220), 75); }
};

/* =========================================================================
   2. 6 VIBRANT GLOWING WORLD BIOMES, SKINS & 30 LEVELS WITH CLEAR PLAY NOTES
   ========================================================================= */
const BIOMES = {
  office: { label: '🏢 OFFICE',  groundA: '#3b4e73', groundB: '#1e2942', road: '#2d3748', roadEdge: '#00f0ff', line: 'rgba(0,240,255,0.52)',   sidewalk: '#64748b', ambient: '#38bdf8' },
  market: { label: '🛒 MARKET',  groundA: '#b45309', groundB: '#7c2d12', road: '#d6bc97', roadEdge: '#ffd700', line: 'rgba(120,53,15,0.34)',   sidewalk: '#fbbf24', ambient: '#fde047' },
  forest: { label: '🌲 FOREST',  groundA: '#166534', groundB: '#0d3b22', road: '#a67c52', roadEdge: '#00ff9d', line: 'rgba(255,248,220,0.36)', sidewalk: '#22c55e', ambient: '#4ade80' },
  house:  { label: '🏡 HOUSE',   groundA: '#4d7c0f', groundB: '#2f520a', road: '#c89f81', roadEdge: '#ff8a00', line: 'rgba(255,255,255,0.42)', sidewalk: '#e7e5e4', ambient: '#fef08a' },
  canyon: { label: '🏔️ CANYON',  groundA: '#6b212a', groundB: '#351018', road: '#44403c', roadEdge: '#ff5e00', line: 'rgba(255,120,40,0.55)',  sidewalk: '#78716c', ambient: '#fb923c' },
  neon:   { label: '🌃 ST NEON', groundA: '#131d47', groundB: '#070c24', road: '#16244f', roadEdge: '#ff2e93', line: 'rgba(0,240,255,0.72)',   sidewalk: '#2a1b5e', ambient: '#00f0ff' }
};

const SKINS = [
  { id: 'classic', name: 'Classic Suit', cost: 0,   aura: null,      ring: null },
  { id: 'gold',    name: 'Gold VIP',     cost: 150, aura: '#ffd700', ring: 'rgba(255,215,0,0.75)' },
  { id: 'neon',    name: 'Cyber Neon',   cost: 300, aura: '#00f0ff', ring: 'rgba(0,240,255,0.78)' },
  { id: 'emerald', name: 'ST Legend',    cost: 500, aura: '#00ff9d', ring: 'rgba(0,255,157,0.8)' }
];

function R(t, s = false) { return { t, s }; }

const LEVELS = [
  { id: 1,  ch: 0, place: 'office', thumb: 'rhino',   name: 'Rhino Gate',       maxFold: 2, parFold: 1,
    note: '👆 Drag on the 🦏 Rhino row to FOLD it under the paper, keep the 🪙 Coin, then tap 🚶‍♂️ WALK HOME!',
    quip: 'Office gate daggara Rhino! Okka fold tho pack chey! 🦏',
    rows: [R('start'), R('coin'), R('road'), R('rhino'), R('road'), R('road'), R('home')], hint: [[3,3]] },
  { id: 2,  ch: 0, place: 'office', thumb: 'panther', name: 'Twin Panthers',    maxFold: 3, parFold: 2,
    note: '🐆 Two Panthers block the road! Use your 2 folds to fold each 🐆 Panther row away while keeping the 🪙 Coin!',
    quip: 'Overtime shift lo rendu Panthers! 2 folds ready! 🐆',
    rows: [R('start'), R('coin'), R('panther'), R('road'), R('panther'), R('road'), R('home')], hint: [[2,2],[3,3]] },
  { id: 3,  ch: 0, place: 'office', thumb: 'boar',    name: 'Office Key',       maxFold: 2, parFold: 1,
    note: '🔑 Keep the Key & 🪙 Coin unfolded to unlock the 🔐 Gate! Only fold away the 🐗 Wild Boar row!',
    quip: 'Key marchipokunda Boar ni paper lo fold chey! 🔑🐗',
    rows: [R('start'), R('coin'), R('key'), R('boar'), R('road'), R('gate', true), R('home')], hint: [[3,3]] },
  { id: 4,  ch: 0, place: 'office', thumb: 'home',    name: 'Fire & Canal',     maxFold: 2, parFold: 2,
    note: '🔥 + 🌊 COMBO! Drag the 2 empty road rows between 🔥 Fire & 🌊 River to fold them together into safe Stepping Stones!',
    quip: 'Fire + River kalipithe stepping stones ready! 🔥🌊',
    rows: [R('start'), R('coin'), R('fire', true), R('road'), R('road'), R('river', true), R('road'), R('home')], hint: [[3,4]] },
  { id: 5,  ch: 0, place: 'office', thumb: 'bear',    name: 'Lunch Break Bear', maxFold: 2, parFold: 2,
    note: '🐻 + 🍯 COMBO! Fold the 2 road rows between 🐻 Bear and 🍯 Honey so the Bear eats Honey and clears the road!',
    quip: 'Bear ki Honey set chey, road clear aipothundi! 🐻🍯',
    rows: [R('start'), R('coin'), R('bear', true), R('road'), R('road'), R('honey'), R('road'), R('home')], hint: [[3,4]] },
  { id: 6,  ch: 0, place: 'market', thumb: 'hero',    name: 'Bazaar Pit',       maxFold: 2, parFold: 2,
    note: '🪨 + 🕳️ COMBO! Fold the 2 road rows between 🕳️ Deep Pit & 🪨 Boulder to build a solid 3D Stone Bridge!',
    quip: 'Market pit lo Boulder drop chey! Bridge ready! 🪨🌉',
    rows: [R('start'), R('coin'), R('pit', true), R('road'), R('road'), R('boulder'), R('road'), R('home')], hint: [[3,4]] },
  { id: 7,  ch: 0, place: 'market', thumb: 'lion',    name: 'Bazaar Rush',      maxFold: 3, parFold: 2,
    note: '🦁 Fold 1: hide the 🦁 Lion! Fold 2: fold the road between 🔥 Fire & 🌊 River to make Stepping Stones!',
    quip: 'Lion, Fire, River anni 2 folds lo finish chey! 🦁🔥',
    rows: [R('start'), R('lion'), R('fire', true), R('road'), R('river', true), R('road'), R('home')], hint: [[1,1],[2,2]] },
  { id: 8,  ch: 0, place: 'market', thumb: 'rhino',   name: 'Shopping Buddy',   maxFold: 3, parFold: 2,
    note: '🤖 Protect your Buddy & 🪙 Coin! Fold 1 hides 🦏 Rhino, Fold 2 hides 🐗 Boar — then walk home with your Buddy!',
    quip: 'Buddy ni marchipokunda animals ni fold chey! 🤖🛒',
    rows: [R('start'), R('rhino'), R('coin'), R('companion'), R('boar'), R('road'), R('home')], hint: [[1,1],[3,3]] },
  { id: 9,  ch: 0, place: 'market', thumb: 'lion',    name: 'Tight Deal',       maxFold: 2, parFold: 2,
    note: '🧠 SMART 1-FOLD! Drag BOTH the 🦁 Lion + road row together in ONE fold to hide the Lion AND drop 🪨 Boulder into 🕳️ Pit!',
    quip: 'Okka fold lo rendu panulu! Mass brain! 🧠🪨',
    rows: [R('start'), R('pit', true), R('lion'), R('road'), R('boulder'), R('road'), R('home')], hint: [[2,3]] },
  { id: 10, ch: 0, place: 'market', thumb: 'panther', name: 'Market Boss',      maxFold: 4, parFold: 2,
    note: '🏆 BOSS LEVEL! Keep 🔑 Key! Fold 1 hides 🐆 Panther; Fold 2 folds the road to drop 🪨 Boulder into 🕳️ Pit!',
    quip: 'Chapter 1 Boss! Royal 2-fold entry kottu! 🏆🐆',
    rows: [R('start'), R('key'), R('panther'), R('pit', true), R('road'), R('boulder'), R('gate', true), R('home')], hint: [[2,2],[3,3]] },

  { id: 11, ch: 1, place: 'forest', thumb: 'boar',    name: 'Stapled Trail',    maxFold: 3, parFold: 2,
    note: '📌 Stapled rows CANNOT fold! Fold around the steel staples: Fold 1 hides 🐗 Boar, Fold 2 hides 🐆 Panther!',
    quip: 'Steel staples touch cheyaku, animals mathrame fold chey! 📌🌲',
    rows: [R('start'), R('boar'), R('road', true), R('panther'), R('road', true), R('home')], hint: [[1,1],[2,2]] },
  { id: 12, ch: 1, place: 'forest', thumb: 'home',    name: 'Frozen Woods',     maxFold: 2, parFold: 2,
    note: '🔥 + 🧊 COMBO! Fold the 2 road rows between 🧊 Ice Wall & 🔥 Fire to melt the ice into a safe puddle!',
    quip: 'Ice Wall ni Fire tho melt chey! 🧊🔥',
    rows: [R('start'), R('coin'), R('ice', true), R('road'), R('road'), R('fire'), R('road'), R('home')], hint: [[3,4]] },
  { id: 13, ch: 1, place: 'forest', thumb: 'hero',    name: 'Ranger Fence',     maxFold: 2, parFold: 1,
    note: '🪨 + 🔘 COMBO! Fold the road between 🔘 Switch & 🪨 Boulder — pressing the Switch powers the ⚡ Electric Fence OFF!',
    quip: 'Switch meeda Boulder veyyi, fence power off! ⚡🪨',
    rows: [R('start'), R('coin'), R('switch', true), R('road'), R('boulder'), R('fence', true), R('home')], hint: [[3,3]] },
  { id: 14, ch: 1, place: 'forest', thumb: 'lion',    name: 'Wildfire Chain',   maxFold: 3, parFold: 2,
    note: '🎬 CHAIN COMBO! Fold 1 melts 🧊 Deep Ice with 🔥 Fire into a 🌊 River; Fold 2 merges that River with the 2nd 🔥 Fire!',
    quip: 'Fire -> Ice -> River -> Fire! Super chain reaction! 🎬🔥',
    rows: [R('start'), R('fire'), R('road'), R('ice_deep', true), R('road'), R('fire', true), R('home')], hint: [[2,2],[3,3]] },
  { id: 15, ch: 1, place: 'forest', thumb: 'rhino',   name: 'Spike Trap',       maxFold: 2, parFold: 2,
    note: '🪨 + ⚡ COMBO! Fold the 2 road rows between ⚡ Spikes & 🪨 Boulder so the Boulder crushes and covers the spikes!',
    quip: 'Spikes meeda Boulder drop chey, safe road ready! 🛡️🪨',
    rows: [R('start'), R('coin'), R('spikes', true), R('road'), R('road'), R('boulder'), R('road'), R('home')], hint: [[3,4]] },
  { id: 16, ch: 1, place: 'house',  thumb: 'tiger',   name: 'Surprise Tiger!',  maxFold: 3, parFold: 2,
    note: '🐯 SURPRISE TIGER! Keep BOTH 🔑 Keys for the 2 Gates! Fold 1 hides 🐯 Tiger, Fold 2 hides 🦏 Rhino!',
    quip: 'Level 16 lo surprise Tiger entry! Keys jagratha! 🐯🔑',
    rows: [R('start'), R('key'), R('tiger'), R('key'), R('rhino'), R('gate', true), R('gate', true), R('home')], hint: [[2,2],[3,3]] },
  { id: 17, ch: 1, place: 'house',  thumb: 'home',    name: 'Winter Yard',      maxFold: 3, parFold: 2,
    note: '❄️ DOUBLE COMBO! Fold 1 melts 🧊 Ice with 🔥 Fire; Fold 2 drops 🪨 Boulder into 🕳️ Deep Pit!',
    quip: 'Inti mundu Ice & Pit rendu 2 folds lo clear! 🏡🧊',
    rows: [R('start'), R('ice', true), R('road'), R('fire'), R('pit', true), R('road'), R('boulder'), R('home')], hint: [[2,2],[4,4]] },
  { id: 18, ch: 1, place: 'house',  thumb: 'bear',    name: 'Street Guards',    maxFold: 2, parFold: 2,
    note: '🍯 + 🌊 DOUBLE COMBO! Fold 1 feeds 🍯 Honey to 🐻 Bear; Fold 2 merges 🌊 River with 🔥 Fire!',
    quip: 'Bear ki Honey, Fire ki River — full smooth! 🍯🌊',
    rows: [R('start'), R('bear', true), R('road'), R('honey'), R('river', true), R('road'), R('fire', true), R('home')], hint: [[2,2],[4,4]] },
  { id: 19, ch: 1, place: 'house',  thumb: 'boar',    name: 'Double Security',  maxFold: 3, parFold: 2,
    note: '🪨 DOUBLE BOULDER! Fold 1 covers ⚡ Spikes with Boulder #1; Fold 2 drops Boulder #2 onto 🔘 Switch to turn Fence OFF!',
    quip: 'Rendu Boulders, rendu traps! Clean sweep! 🪨⚡',
    rows: [R('start'), R('spikes', true), R('road'), R('boulder'), R('switch', true), R('road'), R('boulder'), R('fence', true), R('home')], hint: [[2,2],[4,4]] },
  { id: 20, ch: 1, place: 'house',  thumb: 'lion',    name: 'House Boss',       maxFold: 3, parFold: 2,
    note: '🏡 HOUSE BOSS! Fold 1 hides 🦁 Lion AND melts 🧊 Ice with 🔥 Fire at once! Fold 2 drops 🪨 Boulder onto ⚡ Spikes!',
    quip: 'Chapter 2 Finale! 2 Folds lo Lion + Traps clear! 🏡🔥',
    rows: [R('start'), R('key'), R('ice', true), R('lion'), R('fire'), R('spikes', true), R('road'), R('boulder'), R('gate', true), R('home')], hint: [[3,3],[5,5]] },

  { id: 21, ch: 2, place: 'canyon', thumb: 'lion',    name: 'Canyon Portal',    maxFold: 2, parFold: 1,
    note: '🌀 PORTAL WARP! Fold away the 🦁 Lion so you enter 🌀 Portal A and warp right past the ⚡ Fence onto the 🪙 Coin!',
    quip: 'Portal A nunchi direct warp! Fence bypass! 🌀🦁',
    rows: [R('start'), R('lion'), R('portal_a', true), R('fence', true), R('portal_b', true), R('coin'), R('home')], hint: [[1,1]] },
  { id: 22, ch: 2, place: 'canyon', thumb: 'stbot',   name: 'Laser Ambush',     maxFold: 2, parFold: 2,
    note: '🛡️ + 🔫 COMBO! Fold the 2 road rows between 🔫 Neon Laser & 🛡️ Shield to block the laser beam safely!',
    quip: 'Laser mundu Shield pettu, beam block aipothundi! 🛡️🔫',
    rows: [R('start'), R('coin'), R('laser', true), R('road'), R('road'), R('shield'), R('road'), R('home')], hint: [[3,4]] },
  { id: 23, ch: 2, place: 'canyon', thumb: 'rhino',   name: 'Portal Drop',      maxFold: 2, parFold: 1,
    note: '🌀 + 🪨 PORTAL DROP! Fold the road between 🪨 Boulder & 🌀 Portal A — the Boulder teleports out of Portal B onto ⚡ Spikes!',
    quip: 'Boulder ni Portal loki fold chey — magic drop! 🌀🪨',
    rows: [R('start'), R('boulder'), R('road'), R('portal_a', true), R('road'), R('portal_b', true), R('spikes', true), R('home')], hint: [[2,2]] },
  { id: 24, ch: 2, place: 'canyon', thumb: 'panther', name: 'No Key Bypass',    maxFold: 2, parFold: 1,
    note: '😎 NO KEY NEEDED! Fold away the 🐆 Panther, enter 🌀 Portal A, and teleport straight past both the 🔐 Gate & ⚡ Spikes!',
    quip: 'Key ledu? Portal undi ga! Direct bypass! 😎🌀',
    rows: [R('start'), R('panther'), R('portal_a', true), R('gate', true), R('spikes', true), R('portal_b', true), R('home')], hint: [[1,1]] },
  { id: 25, ch: 2, place: 'canyon', thumb: 'tiger',   name: 'Magma Heat',       maxFold: 3, parFold: 2,
    note: '🏔️ CANYON DUO! Fold 1 blocks 🔫 Laser with 🛡️ Shield; Fold 2 merges 🔥 Fire & 🌊 River into Stepping Stones!',
    quip: 'Laser block + Fire/River combo! Full fire! 🏔️🔥',
    rows: [R('start'), R('laser', true), R('road'), R('shield'), R('fire', true), R('road'), R('river', true), R('home')], hint: [[2,2],[4,4]] },
  { id: 26, ch: 2, place: 'neon',   thumb: 'stbot',   name: 'Rescue ST-Bot',    maxFold: 3, parFold: 2,
    note: '🤖 RESCUE MISSION! Keep 🤖 ST-Bot & 🔑 Key! Fold 1 hides 🐗 Boar; Fold 2 blocks 🔫 Laser with 🛡️ Shield!',
    quip: 'Mana ST-Bot ni save chesi intiki theesukellu! 🤖🌃',
    rows: [R('start'), R('stbot'), R('boar'), R('key'), R('laser', true), R('road'), R('shield'), R('gate', true), R('home')], hint: [[2,2],[4,4]] },
  { id: 27, ch: 2, place: 'neon',   thumb: 'tiger',   name: 'Mega Fold',        maxFold: 3, parFold: 3,
    note: '💥 MEGA 1-FOLD! Drag across ALL THREE wild animals (🦏 Rhino + 🐯 Tiger + 🦁 Lion) in ONE fold to merge 🔥 Fire + 🌊 River!',
    quip: 'Rhino, Tiger, Lion okke paper fold lo pack! 🔥🌊',
    rows: [R('start'), R('fire', true), R('rhino'), R('tiger'), R('lion'), R('river', true), R('home')], hint: [[2,4]] },
  { id: 28, ch: 2, place: 'neon',   thumb: 'stbot',   name: 'Cyber Warp',       maxFold: 3, parFold: 1,
    note: '⚡ 1-FOLD GENIUS! Keep 🔑 Key (Portal A skips ⚡ Spikes automatically!) — just fold the road between 🔫 Laser & 🛡️ Shield!',
    quip: 'Key + Portal + Shield! Okka fold tho victory! 🌃⚡',
    rows: [R('start'), R('key'), R('portal_a', true), R('spikes', true), R('portal_b', true), R('laser', true), R('road'), R('shield'), R('gate', true), R('home')], hint: [[6,6]] },
  { id: 29, ch: 2, place: 'neon',   thumb: 'bear',    name: 'Neon Crunch',      maxFold: 3, parFold: 2,
    note: '🌃 PENULTIMATE! Fold 1 feeds 🍯 Honey to 🐻 Bear; Fold 2 drops 🪨 Boulder on 🔘 Switch to shut off the ⚡ Fence!',
    quip: 'Bear ki Honey, Switch meeda Boulder! Pro move! 🐻🔘',
    rows: [R('start'), R('bear', true), R('road'), R('honey'), R('switch', true), R('road'), R('boulder'), R('fence', true), R('home')], hint: [[2,2],[4,4]] },
  { id: 30, ch: 2, place: 'neon',   thumb: 'home',    name: 'ST Champion',      maxFold: 4, parFold: 2,
    note: '🏆 GRAND FINALE! Keep 🤖 ST-Bot! Fold 1 hides 🐯 Tiger (making 🔥+🌊 Stones!); Fold 2 blocks 🔫 Laser with 🛡️ Shield — Portal skips Spikes!',
    quip: 'GRAND FINALE! 2 Folds lo ST Trophy kottu! 🏆🔥',
    rows: [R('start'), R('stbot'), R('fire', true), R('tiger'), R('river', true), R('laser', true), R('road'), R('shield'), R('portal_a', true), R('spikes', true), R('portal_b', true), R('home')], hint: [[3,3],[5,5]] }
];

/* =========================================================================
   3. SAVE STATE (COINS, STARS, STREAK, SKINS, WELCOME NOTICE, FREE PLAY)
   ========================================================================= */
const STORE_KEY = 'st_fold_home_3d_v5';
let progress = {
  unlocked: 1, stars: {}, coins: 100, streak: 0,
  skins: ['classic'], activeSkin: 'classic',
  lastGiftDay: '', freePlay: false, seenWelcomeNotice: false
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
let usedHint = false, bonusCoinsRun = 0, lastProjectedStars = 3;
let dragStartRow = -1, dragEndRow = -1, isDragging = false, hintRange = null;
let mode = 'idle', heroY = 0, walkTargetIdx = 0, walkKeys = 0, walkCompanion = false;
let particles = [], shockwaves = [], floatTexts = [], ambientDots = [];
let foldAnim = null, screenFlash = 0, failShake = 0, animTime = 0, rafId = null;

// Init glowing ambient world particles
for (let i = 0; i < 24; i++) {
  ambientDots.push({
    x: Math.random(), y: Math.random(),
    r: 1.5 + Math.random() * 2.8,
    sp: 0.015 + Math.random() * 0.035,
    ph: Math.random() * Math.PI * 2
  });
}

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

function setLevelNoteVisible(show) {
  const wrap = document.getElementById('level-note-wrap');
  if (wrap) wrap.classList.toggle('hidden', !show);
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
  '📄 PAPER-FOLD GAME: Drag rows to fold the paper sheet!',
  '📌 RULE: Strictly 2 Folds Max Per Level!',
  '🪙 Walk over Golden Coin rows for +50 ST Coins!',
  '🔥 Win streaks multiply your coin rewards up to 3x!'
];
let loadDone = false;
function finishLoading() {
  if (loadDone) return;
  loadDone = true;
  showScreen('opening');
  // First-time open: automatically pop up the Welcome Paper-Folding Notice!
  if (!progress.seenWelcomeNotice) {
    setTimeout(() => {
      document.getElementById('modal-notice').classList.add('open');
    }, 260);
  }
}

function runLoadingScreen() {
  const fill = document.getElementById('load-bar-fill');
  const pctEl = document.getElementById('load-pct');
  const tipEl = document.getElementById('load-tip');
  let p = 0;
  const timer = setInterval(() => {
    if (loadDone) { clearInterval(timer); return; }
    p = Math.min(100, p + Math.floor(10 + Math.random() * 14));
    fill.style.width = p + '%';
    pctEl.textContent = `LOADING ${p}%`;
    tipEl.textContent = LOADING_TIPS[Math.min(LOADING_TIPS.length - 1, Math.floor(p / 26))];
    if (p >= 100) {
      clearInterval(timer);
      setTimeout(finishLoading, 220);
    }
  }, 105);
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
    const glow = sk.aura ? `filter: drop-shadow(0 0 14px ${sk.aura});` : '';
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
   5. GAMEPLAY ENGINE (PAPER FOLD VFX, 2-FOLD RULE, REACTIONS, BONUS COINS)
   ========================================================================= */
function cloneRows(src) { return src.map((r, i) => ({ id: i, t: r.t, s: !!r.s })); }

function loadLevel(idx, playIntroVoice = false) {
  currentLevelIdx = idx; L = LEVELS[idx]; currentChapter = L.ch;
  rows = cloneRows(L.rows); historyStack = []; foldedCount = 0; foldsUsed = 0; creases = [];
  usedHint = false; bonusCoinsRun = 0; lastProjectedStars = 3;
  dragStartRow = -1; dragEndRow = -1; isDragging = false; hintRange = null;
  mode = 'idle'; heroY = 0; walkKeys = 0; walkCompanion = false;
  particles = []; shockwaves = []; floatTexts = []; foldAnim = null; screenFlash = 0; failShake = 0;
  updateHUD();

  // Populate Per-Level Clear How-To-Play Paper Note + Dialogue
  document.getElementById('level-note-head').textContent = `📝 LEVEL ${L.id} PAPER-FOLD NOTE • ${BIOMES[L.place].label}`;
  document.getElementById('level-note-how').textContent = L.note;
  document.getElementById('level-note-dialogue').textContent = `💬 "${L.quip}"`;
  setLevelNoteVisible(L.id !== 1);

  document.getElementById('modal-result').classList.remove('open');
  if (playIntroVoice) Sound.playPool('play', L.quip);
  else showMemeBubble(L.quip);
}

function getProjectedStars() {
  if (!L) return 3;
  if (foldedCount > L.parFold + 1) return 1;
  if (foldedCount > L.parFold || usedHint) return 2;
  return 3;
}

function updateHUD() {
  if (!L) return;
  document.getElementById('hud-lvl-tag').textContent = `${BIOMES[L.place].label} • LVL ${L.id}`;
  document.getElementById('hud-lvl-name').textContent = L.name;
  const leftFolds = Math.max(0, MAX_FOLDS - foldsUsed);
  document.getElementById('hud-folds-label').textContent = `FOLDS: ${leftFolds}/${MAX_FOLDS}`;
  document.getElementById('fold-pip-0').classList.toggle('used', foldsUsed >= 1);
  document.getElementById('fold-pip-1').classList.toggle('used', foldsUsed >= 2);

  // Professional Live Stars Indication System
  const proj = getProjectedStars();
  const droppedNow = proj < lastProjectedStars;
  for (let i = 0; i < 3; i++) {
    const el = document.getElementById('live-star-' + i);
    if (!el) continue;
    if (i < proj) {
      el.classList.add('on');
      el.classList.remove('dropped');
    } else {
      el.classList.remove('on');
      if (droppedNow && i === proj) {
        el.classList.remove('dropped');
        void el.offsetWidth;
        el.classList.add('dropped');
      }
    }
  }
  const txtEl = document.getElementById('star-forecast-text');
  if (txtEl) {
    if (proj === 3) {
      txtEl.textContent = `3★ ON TRACK • PAR ${foldedCount}/${L.parFold} ROWS`;
      txtEl.classList.remove('warn');
    } else if (proj === 2) {
      txtEl.textContent = usedHint
        ? `MAX 2★ • HINT USED (NO 3★)`
        : `2★ • OVER PAR (${foldedCount}/${L.parFold} ROWS)`;
      txtEl.classList.add('warn');
    } else {
      txtEl.textContent = `1★ • ${foldedCount}/${L.parFold} ROWS (UNDO FOR ★★★)`;
      txtEl.classList.add('warn');
    }
  }
  if (droppedNow) {
    Sound.starDrop();
    addFloatText(Math.max(1, Math.floor(rows.length / 2)), usedHint ? '★ DROPPED (HINT USED)' : '★ DROPPED (OVER PAR)', '#ff85a2');
  }
  lastProjectedStars = proj;
  syncLevel1TutorialUI();
}

function syncLevel1TutorialUI() {
  const guide = document.getElementById('tut-dock-guide');
  const walkTip = document.getElementById('tut-walk-tip');
  const goBtn = document.getElementById('btn-go');
  if (!guide || !walkTip || !goBtn) return;
  const isL1 = L && L.id === 1 && mode === 'idle';
  guide.classList.toggle('show', !!isL1);
  const readyToWalk = isL1 && foldsUsed >= 1 && !rows.some(r => r.t === 'rhino');
  walkTip.classList.toggle('active-step', !!readyToWalk);
  walkTip.textContent = readyToWalk ? '👇 TAP WALK NOW!' : '🚶 Walk Home';
  goBtn.classList.toggle('tut-highlight', !!readyToWalk);
}

function addFloatText(rowIdx, text, color = '#ffe866') {
  const g = getBoardGeometry();
  floatTexts.push({ x: g.w / 2, y: rowIndexToCenterY(rowIdx, g) - 10, text, color, life: 1.0 });
}

function addShockwave(rowIdx, color = '#00f0ff') {
  const g = getBoardGeometry();
  shockwaves.push({ x: g.w / 2, y: rowIndexToCenterY(rowIdx, g), r: 12, maxR: Math.min(g.w * 0.45, 220), color, life: 1.0 });
}

function spawnParticles(rowIdx, color, count = 24) {
  const g = getBoardGeometry();
  const cx = g.w / 2, cy = rowIndexToCenterY(rowIdx, g);
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2, spd = 1.8 + Math.random() * 5.2;
    particles.push({
      x: cx + (Math.random() - 0.5) * g.w * 0.44,
      y: cy + (Math.random() - 0.5) * g.rowH * 0.4,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.3,
      r: 3 + Math.random() * 5, color, life: 1.0,
      rect: Math.random() > 0.55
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
  if (!check.ok) { Sound.playPool('blocked', check.reason); failShake = 12; return false; }
  historyStack.push({ rows: rows.map(r => ({ ...r })), foldedCount, foldsUsed, creases: [...creases] });
  rows.splice(check.lo, check.count);
  foldedCount += check.count;
  foldsUsed += 1;
  creases.push(check.lo - 1);
  hintRange = null;
  Sound.fold();

  // High-quality 3D paper-crease snap animation + VFX
  foldAnim = { creaseIdx: check.lo - 1, t: 1.0 };
  spawnParticles(Math.max(0, check.lo - 1), '#00f0ff', 22);
  spawnParticles(Math.max(0, check.lo - 1), '#ffd700', 14);
  addShockwave(Math.max(0, check.lo - 1), '#00f0ff');

  const reacted = resolveReactions(check.lo - 1, check.lo);
  if (reacted) {
    Sound.combo();
    Sound.playPool('combo', reacted);
    addFloatText(check.lo, '✨ +150 COMBO!', '#00f0ff');
    addShockwave(check.lo, '#ffd700');
    screenFlash = 0.45;
  }
  updateHUD();
  return true;
}

function resolveReactions(idxA, idxB) {
  if (idxA < 0 || idxB >= rows.length) return null;
  const a = rows[idxA], b = rows[idxB];
  const has = (x, y) => (a.t === x && b.t === y) || (a.t === y && b.t === x);
  if (has('fire', 'river')) { a.t = 'stones'; b.t = 'stones'; a.s = false; b.s = false; spawnParticles(idxA, '#e2e8f0', 28); return 'Fire + River = Stepping Stones! 🤩'; }
  if (has('boulder', 'pit')) { a.t = 'bridge'; b.t = 'bridge'; a.s = false; b.s = false; spawnParticles(idxA, '#fbbf24', 28); return 'Boulder + Pit = 3D Stone Bridge! 🌉'; }
  if (has('bear', 'honey')) { a.t = 'bear_happy'; b.t = 'road'; a.s = false; b.s = false; spawnParticles(idxA, '#ffd700', 28); return 'Bear got Honey! Road clear! 🍯🐻'; }
  if (has('fire', 'ice')) { a.t = 'puddle'; b.t = 'puddle'; a.s = false; b.s = false; spawnParticles(idxA, '#00f0ff', 28); return 'Fire melted Ice Wall! 💧🔥'; }
  if (has('fire', 'ice_deep')) { if (a.t === 'ice_deep') { a.t = 'river'; b.t = 'road'; } else { b.t = 'river'; a.t = 'road'; } spawnParticles(idxA, '#38bdf8', 28); return 'Deep Ice melted into River! 🌊'; }
  if (has('boulder', 'spikes')) { if (a.t === 'spikes') { a.t = 'covered_spikes'; b.t = 'road'; } else { b.t = 'covered_spikes'; a.t = 'road'; } spawnParticles(idxA, '#00ff9d', 26); return 'Boulder covered Spikes! 🛡️'; }
  if (has('boulder', 'switch')) { if (a.t === 'switch') { a.t = 'switch_on'; b.t = 'road'; } else { b.t = 'switch_on'; a.t = 'road'; } rows.forEach(r => { if (r.t === 'fence') r.t = 'fence_off'; }); spawnParticles(idxA, '#00ff9d', 30); return 'Switch ON! Fence powered OFF! ⚡🟢'; }
  if (has('shield', 'laser')) { if (a.t === 'laser') a.t = 'laser_blocked'; else b.t = 'laser_blocked'; spawnParticles(idxA, '#00f0ff', 28); return 'Shield blocked Laser! 🛡️🔫'; }
  if (has('boulder', 'portal_a')) {
    if (a.t === 'boulder') a.t = 'road'; else b.t = 'road';
    const pbIdx = rows.findIndex(r => r.t === 'portal_b');
    if (pbIdx !== -1) {
      spawnParticles(pbIdx, '#b84dff', 30); addShockwave(pbIdx, '#b84dff'); Sound.portal();
      for (const ti of [pbIdx + 1, pbIdx - 1]) {
        if (rows[ti] && rows[ti].t === 'spikes') { rows[ti].t = 'covered_spikes'; spawnParticles(ti, '#00ff9d', 24); return 'Portal Drop onto Spikes! 🌀🪨'; }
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
  updateHUD();
  setLevelNoteVisible(false);
  Sound.playPool('hint');
  if (historyStack.length >= L.hint.length) {
    loadLevel(currentLevelIdx, false);
    usedHint = true;
    setLevelNoteVisible(false);
  }
  const h = L.hint[historyStack.length] || L.hint[0];
  if (h) hintRange = [h[0], h[1]];
}

function startWalk() {
  if (mode !== 'idle') return;
  setLevelNoteVisible(false);
  mode = 'walking'; heroY = 0; walkTargetIdx = 1; walkKeys = 0; walkCompanion = false; bonusCoinsRun = 0;
  syncLevel1TutorialUI();
  Sound.playPool('go');
}

const SAFE_TYPES = new Set(['start','home','road','stones','bridge','bear_happy','puddle','covered_spikes','switch_on','fence_off','laser_blocked','honey','boulder','shield','switch','portal_b']);
const FAIL_MESSAGES = {
  rhino: 'Rhino knocked you back! Fold it under the paper! 🦏😂',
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
  const speed = 4.1;
  heroY += speed * dt;
  if (Math.floor(heroY * 4) !== Math.floor((heroY - speed * dt) * 4)) {
    Sound.step();
    const skinObj = SKINS.find(x => x.id === progress.activeSkin) || SKINS[0];
    const g = getBoardGeometry();
    particles.push({
      x: g.w / 2 + (Math.random() - 0.5) * 14,
      y: rowIndexToCenterY(heroY, g) + 14,
      vx: (Math.random() - 0.5) * 1.4, vy: 0.6 + Math.random(),
      r: 2.5 + Math.random() * 2.5,
      color: skinObj.aura || '#00f0ff', life: 0.7, rect: false
    });
  }
  if (heroY >= walkTargetIdx) {
    heroY = walkTargetIdx;
    const cell = rows[walkTargetIdx];
    if (!cell) { finishWin(); return; }
    if (cell.t === 'coin') {
      bonusCoinsRun += 50; cell.t = 'road'; Sound.coin();
      spawnParticles(walkTargetIdx, '#ffd700', 26);
      addShockwave(walkTargetIdx, '#ffd700');
      addFloatText(walkTargetIdx, '+50 🪙 BONUS!', '#ffe866');
    } else if (cell.t === 'key') {
      walkKeys++; cell.t = 'road'; Sound.pickup();
      spawnParticles(walkTargetIdx, '#ffd700', 22);
      addShockwave(walkTargetIdx, '#ffd700');
      addFloatText(walkTargetIdx, '+KEY 🔑', '#ffe866');
    } else if (cell.t === 'companion' || cell.t === 'stbot') {
      walkCompanion = true; cell.t = 'road'; Sound.pickup();
      spawnParticles(walkTargetIdx, '#00f0ff', 24);
      addShockwave(walkTargetIdx, '#00f0ff');
      addFloatText(walkTargetIdx, 'RESCUED! 🤖', '#00f0ff');
    } else if (cell.t === 'gate') {
      if (walkKeys > 0) { walkKeys--; cell.t = 'road'; Sound.pickup(); spawnParticles(walkTargetIdx, '#00ff9d', 24); addShockwave(walkTargetIdx, '#00ff9d'); }
      else { finishFail(FAIL_MESSAGES.gate); return; }
    } else if (cell.t === 'portal_a') {
      const pb = rows.findIndex(r => r.t === 'portal_b');
      if (pb !== -1) {
        Sound.portal(); spawnParticles(walkTargetIdx, '#b84dff', 26); addShockwave(walkTargetIdx, '#b84dff');
        heroY = pb; walkTargetIdx = pb + 1;
        spawnParticles(pb, '#00f0ff', 26); addShockwave(pb, '#00f0ff'); return;
      }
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
  screenFlash = 0.65;
  addShockwave(rows.length - 1, '#ffd700');
  spawnParticles(rows.length - 1, '#ffd700', 40);
  spawnParticles(rows.length - 1, '#00f0ff', 34);
  spawnParticles(rows.length - 1, '#ff2e93', 28);
  spawnParticles(rows.length - 1, '#00ff9d', 26);

  let stars = 3;
  if (foldedCount > L.parFold + 1) stars = 1;
  else if (foldedCount > L.parFold || usedHint) stars = 2;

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
    const sbF = document.getElementById('sb-folds');
    const sbR = document.getElementById('sb-rows');
    const sbH = document.getElementById('sb-hint');
    sbF.textContent = `${foldsUsed}/${MAX_FOLDS}`; sbF.className = 'sb-val ok';
    sbR.textContent = `${foldedCount}/${L.parFold}`; sbR.className = 'sb-val ' + (foldedCount <= L.parFold ? 'ok' : 'warn');
    sbH.textContent = usedHint ? 'YES (−1★)' : 'NO ✓'; sbH.className = 'sb-val ' + (usedHint ? 'warn' : 'ok');
    const bonusTxt = bonusCoinsRun > 0 ? ` (+${bonusCoinsRun} Bonus)` : '';
    const streakTxt = mult > 1 ? ` • 🔥 ${progress.streak} Streak (${mult}x!)` : ` • 🔥 ${progress.streak} Streak`;
    document.getElementById('res-detail').textContent = `Paper Folds: ${foldsUsed}/${MAX_FOLDS} • +${totalReward} 🪙${bonusTxt}${streakTxt}`;
    document.getElementById('res-quote').textContent = stars === 3
      ? '"Yesesadu! Baaga Yesesadu! 3-Star Paper Mastery! 🏆"'
      : (usedHint ? '"Hint used (Max 2★)! Replay without Hint for 3★! 💡"' : '"Devudu Unnadra! Fewer rows = 3 Stars! 🙌"');
    document.getElementById('res-next').textContent = L.id < LEVELS.length ? `LEVEL ${L.id + 1} ▶` : '🗺️ WORLDS';
    document.getElementById('modal-result').classList.add('open');
  }, 540);
}

function finishFail(reason) {
  mode = 'failed'; failShake = 18;
  progress.streak = 0; saveProgress(); syncTopBadges();
  Sound.fail(); Sound.playPool('fail', reason);
  addShockwave(Math.round(heroY), '#ff3b6b');
  spawnParticles(Math.round(heroY), '#ff3b6b', 28);
  setTimeout(() => { if (mode === 'failed') { mode = 'idle'; heroY = 0; } }, 1150);
}

/* =========================================================================
   6. HIGH-QUALITY 3D PAPER-FOLD + GLOWING VFX RENDERER
   ========================================================================= */
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(300, Math.floor(window.innerWidth * dpr));
  canvas.height = Math.max(300, Math.floor(window.innerHeight * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function getBoardGeometry() {
  const w = window.innerWidth || 360, h = window.innerHeight || 640;
  const topSafe = 96, botSafe = 82;
  const n = Math.max(1, rows.length);
  const availH = Math.max(220, h - topSafe - botSafe);
  const rowH = availH / n;
  const roadW = Math.max(96, Math.min(172, w * 0.3));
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
  const bob = Math.sin(t * 4.6) * bobAmp;
  c.fillStyle = 'rgba(0,0,0,0.44)';
  c.beginPath(); c.ellipse(cx, cy + size * 0.4, size * 0.36, size * 0.13, 0, 0, Math.PI * 2); c.fill();
  if (auraColor) {
    c.save();
    c.strokeStyle = auraColor; c.lineWidth = 3.2;
    c.shadowColor = auraColor; c.shadowBlur = 14;
    c.beginPath(); c.ellipse(cx, cy + size * 0.36, size * 0.45, size * 0.17, 0, 0, Math.PI * 2); c.stroke();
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
      c.fillStyle = 'rgba(0,0,0,0.34)'; rr(c, bx + 5, by + 5, bw, bh, 6); c.fill();
      const gr = c.createLinearGradient(bx, by, bx + bw, by + bh);
      gr.addColorStop(0, '#38bdf8'); gr.addColorStop(0.5, '#1e3a8a'); gr.addColorStop(1, '#0f172a');
      c.fillStyle = gr; rr(c, bx, by, bw, bh, 6); c.fill();
      c.fillStyle = 'rgba(186,230,253,0.78)';
      for (let wy = by + 6; wy < by + bh - 8; wy += 9) for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) c.fillRect(wx, wy, 7, 5);
      c.fillStyle = rowIdx % 2 ? '#00f0ff' : '#ffd700'; c.fillRect(bx, by, bw, 3);
    };
    if (leftSpace > 44) tower(leftSpace * 0.45);
    if (rightSpace > 44) tower(rightX + rightSpace * 0.55);
  } else if (place === 'market') {
    const stall = (cxPos, c1, c2) => {
      const sw = Math.min(70, leftSpace * 0.66), sh = rowH * 0.68, sx = cxPos - sw / 2, sy = cy - sh / 2;
      c.fillStyle = 'rgba(0,0,0,0.34)'; rr(c, sx + 4, sy + 5, sw, sh, 6); c.fill();
      for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? c2 : c1; c.fillRect(sx + i * (sw / 5), sy, sw / 5 + 0.5, sh * 0.72); }
      c.fillStyle = '#78350f'; c.fillRect(sx, sy + sh * 0.72, sw, sh * 0.28);
      ['#ff2e93','#ffd700','#00ff9d'].forEach((fc, i) => { c.fillStyle = fc; c.beginPath(); c.arc(sx + 12 + i * 16, sy + sh * 0.85, 4.5 * s, 0, Math.PI * 2); c.fill(); });
    };
    if (leftSpace > 44) stall(leftSpace * 0.48, rowIdx % 2 ? '#ff2e93' : '#00c8ff', '#fef3c7');
    if (rightSpace > 44) stall(rightX + rightSpace * 0.52, rowIdx % 2 ? '#ff9900' : '#00e68a', '#fffbeb');
    if (leftSpace > 44 && rightSpace > 44 && rowIdx % 2 === 1) {
      c.strokeStyle = 'rgba(255,215,0,0.45)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(leftSpace * 0.48, cy - rowH * 0.34); c.quadraticCurveTo(g.w / 2, cy - rowH * 0.16, rightX + rightSpace * 0.52, cy - rowH * 0.34); c.stroke();
    }
  } else if (place === 'forest') {
    const tree = (tx, ty, rad) => {
      c.fillStyle = 'rgba(0,0,0,0.34)'; c.beginPath(); c.ellipse(tx + 5, ty + 7, rad, rad * 0.7, 0, 0, Math.PI * 2); c.fill();
      const gr = c.createRadialGradient(tx - rad * 0.3, ty - rad * 0.3, 2, tx, ty, rad);
      gr.addColorStop(0, '#6effb8'); gr.addColorStop(0.55, '#16a34a'); gr.addColorStop(1, '#14532d');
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
      c.fillStyle = '#ffe866'; c.fillRect(hx + hw * 0.35, hy + hh * 0.72, hw * 0.3, hh * 0.22);
    };
    if (leftSpace > 44 && rowIdx % 2 === 0) cot(leftSpace * 0.46, '#f97316');
    if (rightSpace > 44 && rowIdx % 2 === 1) cot(rightX + rightSpace * 0.54, '#e11d48');
  } else if (place === 'canyon') {
    const rock = cxPos => {
      const r = Math.min(22, rowH * 0.36);
      c.fillStyle = '#292524'; c.beginPath(); c.ellipse(cxPos, cy, r * 1.1, r * 0.8, 0.2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = rowIdx % 2 ? '#ff6a00' : '#00f0ff'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(cxPos - 6, cy - 2); c.lineTo(cxPos + 2, cy + 3); c.lineTo(cxPos + 7, cy - 1); c.stroke();
    };
    if (leftSpace > 36) rock(leftSpace * 0.45);
    if (rightSpace > 36) rock(rightX + rightSpace * 0.55);
  } else if (place === 'neon') {
    const cyb = (cxPos, col) => {
      const bw = Math.min(62, leftSpace * 0.6), bh = rowH * 0.72, bx = cxPos - bw / 2, by = cy - bh / 2;
      c.save(); c.fillStyle = '#0f172a'; c.shadowColor = col; c.shadowBlur = 12;
      rr(c, bx, by, bw, bh, 6); c.fill();
      c.strokeStyle = col; c.lineWidth = 2.2; c.stroke(); c.restore();
    };
    if (leftSpace > 44) cyb(leftSpace * 0.46, rowIdx % 2 ? '#00f0ff' : '#b84dff');
    if (rightSpace > 44) cyb(rightX + rightSpace * 0.54, rowIdx % 2 ? '#ff2e93' : '#00f0ff');
  }
}

function drawTag(c, text, x, y, color, maxW) {
  c.save(); c.font = '800 10px Inter, sans-serif';
  const tw = c.measureText(text).width + 13;
  const bx = Math.max(8, Math.min(x - tw / 2, maxW - tw - 8));
  c.fillStyle = 'rgba(5, 11, 24, 0.88)'; rr(c, bx, y - 9, tw, 18, 6); c.fill();
  c.strokeStyle = color + '66'; c.lineWidth = 1; c.stroke();
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, bx + tw / 2, y + 0.5); c.restore();
}

function drawEntity3D(c, type, g, cy, t) {
  const cx = g.w / 2;
  const s = Math.max(0.72, Math.min(1.16, g.rowH / 52));
  const mSize = Math.min(g.rowH * 1.12, 68);
  const tagX = g.roadX + g.roadW + 54;

  if (type === 'coin') {
    const pulse = 1 + Math.sin(t * 6.5) * 0.1;
    const rad = 14.5 * s * pulse;
    c.save(); c.shadowColor = '#ffd700'; c.shadowBlur = 16;
    c.fillStyle = 'rgba(255,215,0,0.32)'; c.beginPath(); c.arc(cx, cy, rad + 6, 0, Math.PI * 2); c.fill();
    const cg = c.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, rad);
    cg.addColorStop(0, '#fff7b0'); cg.addColorStop(0.55, '#ffd700'); cg.addColorStop(1, '#b45309');
    c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke(); c.restore();
    c.fillStyle = '#78350f'; c.font = `900 ${Math.round(11 * s)}px Outfit, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ST', cx, cy + 0.5);
    drawTag(c, '+50 COIN', tagX, cy, '#ffe866', g.w); return;
  }
  if (type === 'river') {
    const wg = c.createLinearGradient(0, cy - g.rowH / 2, 0, cy + g.rowH / 2);
    wg.addColorStop(0, '#0284c7'); wg.addColorStop(0.5, '#00c8ff'); wg.addColorStop(1, '#0369a1');
    c.fillStyle = wg; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    c.strokeStyle = 'rgba(224,242,254,0.72)'; c.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      const wy = cy - g.rowH * 0.25 + i * g.rowH * 0.25;
      c.beginPath();
      for (let x = 0; x <= g.w; x += 18) { const dy = Math.sin(x * 0.05 + t * 4 + i) * 3.2; if (x === 0) c.moveTo(x, wy + dy); else c.lineTo(x, wy + dy); }
      c.stroke();
    }
    drawTag(c, 'RIVER', tagX, cy, '#7dd3fc', g.w); return;
  }
  if (type === 'fire') {
    const fg = c.createLinearGradient(0, cy - g.rowH / 2, 0, cy + g.rowH / 2);
    fg.addColorStop(0, '#9a3412'); fg.addColorStop(0.5, '#ef4444'); fg.addColorStop(1, '#7c2d12');
    c.fillStyle = fg; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    const cnt = Math.max(7, Math.floor(g.w / 44));
    for (let i = 0; i < cnt; i++) {
      const fx = (i + 0.5) * (g.w / cnt), fh = (15 + Math.sin(t * 10 + i * 1.7) * 5.5) * s;
      c.fillStyle = '#ff6a00'; c.beginPath(); c.moveTo(fx - 12 * s, cy + 12 * s); c.quadraticCurveTo(fx, cy - fh, fx + 12 * s, cy + 12 * s); c.fill();
      c.fillStyle = '#fff3a1'; c.beginPath(); c.moveTo(fx - 6 * s, cy + 11 * s); c.quadraticCurveTo(fx, cy - fh * 0.58, fx + 6 * s, cy + 11 * s); c.fill();
    }
    drawTag(c, 'FIRE', tagX, cy, '#fdba74', g.w); return;
  }
  if (type === 'stones') {
    c.fillStyle = '#1e3a5f'; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    for (let i = -2; i <= 2; i++) {
      const sx = cx + i * 20 * s, sy = cy + (i % 2) * 3;
      c.fillStyle = '#e2e8f0'; c.beginPath(); c.ellipse(sx, sy, 11 * s, 7 * s, 0, 0, Math.PI * 2); c.fill();
    }
    drawTag(c, 'STONES ✓', tagX, cy, '#00ff9d', g.w); return;
  }
  if (type === 'pit') {
    c.fillStyle = '#07060a'; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    drawTag(c, 'DEEP PIT', tagX, cy, '#ff6b9d', g.w); return;
  }
  if (type === 'bridge') {
    c.fillStyle = '#07060a'; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    c.fillStyle = '#cbd5e1'; c.fillRect(g.roadX - 6, cy - g.rowH / 2, g.roadW + 12, g.rowH);
    drawTag(c, 'BRIDGE ✓', tagX, cy, '#00ff9d', g.w); return;
  }
  if (type === 'ice' || type === 'ice_deep') {
    c.fillStyle = type === 'ice_deep' ? '#0284c7' : '#38f2ff'; c.fillRect(0, cy - g.rowH / 2, g.w, g.rowH);
    c.fillStyle = 'rgba(255,255,255,0.38)';
    for (let x = 20; x < g.w; x += 68) { c.beginPath(); c.moveTo(x, cy - g.rowH / 2); c.lineTo(x + 22, cy - g.rowH / 2); c.lineTo(x + 4, cy + g.rowH / 2); c.lineTo(x - 18, cy + g.rowH / 2); c.fill(); }
    drawTag(c, type === 'ice_deep' ? 'DEEP ICE' : 'ICE WALL', tagX, cy, '#e0f2fe', g.w); return;
  }
  if (type === 'puddle') {
    c.fillStyle = 'rgba(0,240,255,0.52)'; c.beginPath(); c.ellipse(cx, cy, g.roadW * 0.56, g.rowH * 0.34, 0, 0, Math.PI * 2); c.fill();
    drawTag(c, 'MELTED ✓', tagX, cy, '#7dd3fc', g.w); return;
  }
  if (type === 'spikes') {
    c.fillStyle = '#334155'; rr(c, g.roadX - 6, cy - g.rowH * 0.28, g.roadW + 12, g.rowH * 0.56, 5); c.fill();
    c.fillStyle = '#f8fafc';
    for (let i = 0; i < 6; i++) { const sx = g.roadX + 6 + i * ((g.roadW - 12) / 5); c.beginPath(); c.moveTo(sx - 6, cy + 10 * s); c.lineTo(sx, cy - 12 * s); c.lineTo(sx + 6, cy + 10 * s); c.fill(); }
    drawTag(c, 'SPIKES', tagX, cy, '#ff6b9d', g.w); return;
  }
  if (type === 'covered_spikes') {
    c.fillStyle = '#94a3b8'; rr(c, g.roadX - 4, cy - g.rowH * 0.3, g.roadW + 8, g.rowH * 0.6, 8); c.fill();
    drawTag(c, 'COVERED ✓', tagX, cy, '#00ff9d', g.w); return;
  }
  if (type === 'fence') {
    c.save(); c.shadowColor = '#ffd700'; c.shadowBlur = 12;
    c.strokeStyle = '#ffe866'; c.lineWidth = 3.6; c.beginPath();
    for (let x = 0; x <= g.w; x += 14) { const dy = (Math.floor(x / 14) % 2 ? -6 : 6) + Math.sin(t * 20 + x) * 2; if (x === 0) c.moveTo(x, cy + dy); else c.lineTo(x, cy + dy); }
    c.stroke(); c.restore(); drawTag(c, 'FENCE ON', tagX, cy, '#ffe866', g.w); return;
  }
  if (type === 'fence_off') {
    c.strokeStyle = 'rgba(148,163,184,0.38)'; c.setLineDash([6, 6]); c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, cy); c.lineTo(g.w, cy); c.stroke(); c.setLineDash([]);
    drawTag(c, 'POWER OFF ✓', tagX, cy, '#00ff9d', g.w); return;
  }
  if (type === 'laser') {
    c.save(); c.shadowColor = '#ff2e93'; c.shadowBlur = 16;
    c.strokeStyle = 'rgba(255,46,147,0.45)'; c.lineWidth = 12; c.beginPath(); c.moveTo(20, cy); c.lineTo(g.w - 20, cy); c.stroke();
    c.strokeStyle = '#ff6b9d'; c.lineWidth = 3.8; c.beginPath(); c.moveTo(20, cy); c.lineTo(g.w - 20, cy); c.stroke(); c.restore();
    drawTag(c, 'LASER', tagX, cy, '#ff6b9d', g.w); return;
  }
  if (type === 'laser_blocked') {
    c.strokeStyle = '#ff6b9d'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(20, cy); c.lineTo(cx - 12, cy); c.stroke();
    c.fillStyle = '#00f0ff'; rr(c, cx - 12, cy - 14 * s, 14, 28 * s, 6); c.fill();
    drawTag(c, 'BLOCKED ✓', tagX, cy, '#00ff9d', g.w); return;
  }
  if (type === 'gate') {
    c.fillStyle = '#78350f'; rr(c, g.roadX - 6, cy - 11 * s, g.roadW + 12, 22 * s, 4); c.fill();
    c.fillStyle = '#ffd700'; rr(c, cx - 9 * s, cy - 8 * s, 18 * s, 16 * s, 4); c.fill();
    drawTag(c, 'LOCKED', tagX, cy, '#ffd700', g.w); return;
  }
  if (type === 'switch' || type === 'switch_on') {
    c.fillStyle = '#334155'; rr(c, cx - 18 * s, cy - 10 * s, 36 * s, 20 * s, 6); c.fill();
    c.fillStyle = type === 'switch_on' ? '#00ff9d' : '#ff3b6b'; c.beginPath(); c.ellipse(cx, cy, 12 * s, 7 * s, 0, 0, Math.PI * 2); c.fill();
    drawTag(c, type === 'switch_on' ? 'ON ✓' : 'SWITCH', tagX, cy, type === 'switch_on' ? '#00ff9d' : '#ffe866', g.w); return;
  }
  if (type === 'boulder') {
    const gr = c.createRadialGradient(cx - 6 * s, cy - 6 * s, 2, cx, cy, 20 * s);
    gr.addColorStop(0, '#f8fafc'); gr.addColorStop(0.55, '#94a3b8'); gr.addColorStop(1, '#334155');
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 17 * s, 0, Math.PI * 2); c.fill();
    drawTag(c, 'BOULDER', tagX, cy, '#cbd5e1', g.w); return;
  }
  if (type === 'honey') {
    const gr = c.createRadialGradient(cx - 3, cy - 4, 2, cx, cy, 14 * s);
    gr.addColorStop(0, '#fff3a1'); gr.addColorStop(1, '#d97706');
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy + 2, 12 * s, 0, Math.PI * 2); c.fill();
    drawTag(c, 'HONEY', tagX, cy, '#ffe866', g.w); return;
  }
  if (type === 'key') {
    c.save(); c.shadowColor = '#ffd700'; c.shadowBlur = 12;
    c.strokeStyle = '#ffd700'; c.lineWidth = 4 * s; c.beginPath(); c.arc(cx - 8 * s, cy, 7 * s, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#fff3a1'; rr(c, cx - 1 * s, cy - 2.5 * s, 18 * s, 5 * s, 2); c.fill(); c.restore();
    drawTag(c, 'KEY', tagX, cy, '#ffe866', g.w); return;
  }
  if (type === 'shield') {
    c.save(); c.shadowColor = '#00f0ff'; c.shadowBlur = 12;
    c.fillStyle = '#0ea5e9'; c.beginPath(); c.arc(cx, cy, 14 * s, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#e0f2fe'; c.lineWidth = 2.5; c.stroke(); c.restore();
    drawTag(c, 'SHIELD', tagX, cy, '#67f3ff', g.w); return;
  }
  if (type === 'portal_a' || type === 'portal_b') {
    const col = type === 'portal_a' ? '#b84dff' : '#00f0ff';
    c.save(); c.translate(cx, cy); c.rotate(t * (type === 'portal_a' ? 3.5 : -3.5));
    c.shadowColor = col; c.shadowBlur = 16;
    c.strokeStyle = col; c.lineWidth = 4.2; c.beginPath(); c.arc(0, 0, 17 * s, 0, Math.PI * 1.5); c.stroke();
    c.fillStyle = col + '48'; c.beginPath(); c.arc(0, 0, 12 * s, 0, Math.PI * 2); c.fill(); c.restore();
    drawTag(c, type === 'portal_a' ? 'PORTAL A' : 'PORTAL B', tagX, cy, col, g.w); return;
  }

  switch (type) {
    case 'start': drawTag(c, 'START', g.roadX - 36, cy, '#00f0ff', g.w); break;
    case 'home': drawModelSprite(c, 'home', cx, cy, mSize * 1.16, t, 1.4, L.id === 30 ? '#ffd700' : '#00ff9d'); drawTag(c, L.id === 30 ? 'ST TROPHY' : 'HOME', tagX, cy, '#00ff9d', g.w); break;
    case 'rhino': drawModelSprite(c, 'rhino', cx + Math.sin(t * 5) * 3, cy, mSize, t, 2); drawTag(c, 'RHINO', tagX, cy, '#ff85a2', g.w); break;
    case 'boar': drawModelSprite(c, 'boar', cx + Math.sin(t * 6) * 3, cy, mSize, t, 2); drawTag(c, 'BOAR', tagX, cy, '#ff85a2', g.w); break;
    case 'panther': drawModelSprite(c, 'panther', cx + Math.sin(t * 5) * 4, cy, mSize, t, 2); drawTag(c, 'PANTHER', tagX, cy, '#ff85a2', g.w); break;
    case 'lion': drawModelSprite(c, 'lion', cx, cy, mSize, t, 2); drawTag(c, 'LION', tagX, cy, '#ffe866', g.w); break;
    case 'tiger': drawModelSprite(c, 'tiger', cx, cy, mSize, t, 2); drawTag(c, 'TIGER', tagX, cy, '#ff9f43', g.w); break;
    case 'bear': drawModelSprite(c, 'bear', cx, cy, mSize, t, 1.5); drawTag(c, 'BEAR', tagX, cy, '#fdba74', g.w); break;
    case 'bear_happy': drawModelSprite(c, 'bear', cx - g.roadW * 0.65, cy, mSize * 0.85, t, 1.5); drawTag(c, 'HAPPY ✓', tagX, cy, '#00ff9d', g.w); break;
    case 'companion': drawModelSprite(c, 'stbot', cx, cy, mSize * 0.9, t, 3, '#ff2e93'); drawTag(c, 'BUDDY', tagX, cy, '#ff85c0', g.w); break;
    case 'stbot': drawModelSprite(c, 'stbot', cx, cy, mSize * 0.95, t, 3, '#00f0ff'); drawTag(c, 'ST-BOT', tagX, cy, '#00f0ff', g.w); break;
  }
}

function renderFrame(dt) {
  animTime += dt;
  if (!screens.game.classList.contains('active') || !L) return;
  stepWalkLogic(dt);
  if (failShake > 0) failShake = Math.max(0, failShake - dt * 36);
  if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - dt * 1.8);
  if (foldAnim) { foldAnim.t -= dt * 3.4; if (foldAnim.t <= 0) foldAnim = null; }

  const g = getBoardGeometry();
  const biome = BIOMES[L.place];
  const shakeX = failShake > 0 ? Math.sin(animTime * 55) * failShake * 0.5 : 0;

  ctx.save();
  ctx.translate(shakeX, 0);

  // World paper background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, g.h);
  bg.addColorStop(0, biome.groundA); bg.addColorStop(1, biome.groundB);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, g.w, g.h);

  // Subtle vertical paper-sheet edge glow strips (highlights it's one foldable paper sheet)
  const edgeGlow = ctx.createLinearGradient(0, 0, 14, 0);
  edgeGlow.addColorStop(0, 'rgba(255,255,255,0.22)'); edgeGlow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = edgeGlow; ctx.fillRect(0, 0, 14, g.h);
  const edgeGlowR = ctx.createLinearGradient(g.w - 14, 0, g.w, 0);
  edgeGlowR.addColorStop(0, 'rgba(255,255,255,0)'); edgeGlowR.addColorStop(1, 'rgba(255,255,255,0.22)');
  ctx.fillStyle = edgeGlowR; ctx.fillRect(g.w - 14, 0, 14, g.h);

  // Glowing road & curbs
  ctx.fillStyle = biome.sidewalk; ctx.fillRect(g.roadX - 10, 0, g.roadW + 20, g.h);
  ctx.fillStyle = biome.road; ctx.fillRect(g.roadX, 0, g.roadW, g.h);
  ctx.save(); ctx.shadowColor = biome.roadEdge; ctx.shadowBlur = 10;
  ctx.fillStyle = biome.roadEdge; ctx.fillRect(g.roadX, 0, 4, g.h); ctx.fillRect(g.roadX + g.roadW - 4, 0, 4, g.h);
  ctx.restore();

  ctx.strokeStyle = biome.line; ctx.setLineDash([10, 12]); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(g.w / 2, 0); ctx.lineTo(g.w / 2, g.h); ctx.stroke(); ctx.setLineDash([]);

  // Ambient floating glowing world particles
  ambientDots.forEach(d => {
    d.y -= d.sp * dt;
    if (d.y < 0) { d.y = 1; d.x = Math.random(); }
    const ax = d.x * g.w + Math.sin(animTime * 1.8 + d.ph) * 14;
    const ay = d.y * g.h;
    ctx.globalAlpha = 0.25 + 0.28 * Math.sin(animTime * 3 + d.ph);
    ctx.fillStyle = biome.ambient;
    ctx.beginPath(); ctx.arc(ax, ay, d.r, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;

  // Paper rows, subtle fold-perforation lines & entities
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], topY = rowIndexToTopY(i, g), cy = topY + g.rowH / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, topY); ctx.lineTo(g.w, topY); ctx.stroke(); ctx.setLineDash([]);
    // Crisp fold-crease notches on left & right paper margins for instant visual clarity
    ctx.fillStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.beginPath(); ctx.moveTo(0, topY - 4); ctx.lineTo(6, topY); ctx.lineTo(0, topY + 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(g.w, topY - 4); ctx.lineTo(g.w - 6, topY); ctx.lineTo(g.w, topY + 4); ctx.fill();
    if (!['river','fire','pit','ice','ice_deep','stones'].includes(r.t)) drawBiomeScenery(ctx, L.place, i, topY, g.rowH, g);
    drawEntity3D(ctx, r.t, g, cy, animTime);
    if (r.s) {
      [10, g.w - 26].forEach(sx => {
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, sx + 2, cy - 8, 16, 18, 4); ctx.fill();
        const sg = ctx.createLinearGradient(sx, cy - 9, sx + 16, cy + 9);
        sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.5, '#94a3b8'); sg.addColorStop(1, '#334155');
        ctx.fillStyle = sg; rr(ctx, sx, cy - 9, 16, 18, 4); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.fillRect(sx + 5, cy - 4, 6, 8);
      });
    }
  }

  // Glowing 3D Paper Crease Seams
  creases.forEach(cIdx => {
    if (cIdx >= 0 && cIdx < rows.length - 1) {
      const y = rowIndexToTopY(cIdx, g);
      const cg = ctx.createLinearGradient(0, y - 6, 0, y + 7);
      cg.addColorStop(0, 'rgba(0,240,255,0)');
      cg.addColorStop(0.42, 'rgba(255,255,255,0.96)');
      cg.addColorStop(0.56, 'rgba(10,20,42,0.9)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg; ctx.fillRect(0, y - 6, g.w, 13);
    }
  });

  // Animated 3D Paper Fold Closing Snap Flap
  if (foldAnim && foldAnim.creaseIdx >= 0 && foldAnim.creaseIdx < rows.length) {
    const y = rowIndexToTopY(foldAnim.creaseIdx, g);
    const flapH = foldAnim.t * g.rowH * 1.15;
    const fg = ctx.createLinearGradient(0, y - flapH, 0, y + flapH);
    fg.addColorStop(0, 'rgba(0, 240, 255, 0)');
    fg.addColorStop(0.45, `rgba(255, 255, 255, ${0.75 * foldAnim.t})`);
    fg.addColorStop(0.55, `rgba(0, 240, 255, ${0.65 * foldAnim.t})`);
    fg.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = fg; ctx.fillRect(0, y - flapH, g.w, flapH * 2);
  }

  // LEVEL 1 INTERACTIVE HAND INDICATOR & FOLD PREVIEW
  if (L && L.id === 1 && mode === 'idle' && !isDragging) {
    const rhinoIdx = rows.findIndex(r => r.t === 'rhino');
    if (rhinoIdx > 0 && rhinoIdx < rows.length - 1) {
      const yTop = rowIndexToTopY(rhinoIdx, g);
      const yMid = yTop + g.rowH / 2;
      const pulse = 0.5 + 0.5 * Math.sin(animTime * 6);

      // Glowing pulsing fold-target band on the Rhino row
      ctx.save();
      ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 18;
      ctx.fillStyle = `rgba(0, 240, 255, ${0.14 + pulse * 0.14})`;
      ctx.fillRect(0, yTop, g.w, g.rowH);
      ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2.8;
      ctx.setLineDash([10, 6]);
      ctx.strokeRect(4, yTop + 2, g.w - 8, g.rowH - 4);
      ctx.setLineDash([]);
      ctx.restore();

      // Animated pinch/tap ripple rings on the paper row
      const tapCycle = (animTime * 1.4) % 1;
      const handX = g.w / 2 + 26 - Math.sin(tapCycle * Math.PI) * 10;
      const handY = yMid + 14 - Math.sin(tapCycle * Math.PI) * 18;

      ctx.save();
      ctx.strokeStyle = `rgba(255, 215, 0, ${1 - tapCycle})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(g.w / 2, yMid, 12 + tapCycle * 28, 0, Math.PI * 2);
      ctx.stroke();

      // Animated Hand Indicator emoji with crisp drop shadow
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 10;
      ctx.fillText('👆', handX, handY);
      ctx.restore();

      // Crisp low-text preview pill: TAP OR DRAG TO FOLD PAPER
      drawTag(ctx, '📄 TAP / DRAG HERE TO FOLD', g.w / 2, yTop - 12, '#ffe866', g.w);
    }
  }

  // Glowing Hint Band
  if (hintRange && mode === 'idle') {
    const lo = Math.min(hintRange[0], hintRange[1]), hi = Math.max(hintRange[0], hintRange[1]);
    if (hi < rows.length) {
      const yTop = rowIndexToTopY(hi, g), hBox = (hi - lo + 1) * g.rowH;
      ctx.save(); ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 18;
      ctx.fillStyle = `rgba(0, 240, 255, ${0.24 + Math.sin(animTime * 7) * 0.12})`; ctx.fillRect(0, yTop, g.w, hBox);
      ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 3.2; ctx.setLineDash([10, 6]); ctx.strokeRect(3, yTop + 2, g.w - 6, hBox - 4); ctx.setLineDash([]);
      ctx.restore();
      drawTag(ctx, '📄 FOLD THIS BAND 💡', g.w / 2, yTop + hBox / 2, '#00f0ff', g.w);
    }
  }

  // Glowing Interactive Drag Paper-Fold Preview
  if (isDragging && dragStartRow !== -1 && dragEndRow !== -1 && mode === 'idle') {
    const check = canFoldRange(dragStartRow, dragEndRow);
    const lo = Math.min(dragStartRow, dragEndRow), hi = Math.max(dragStartRow, dragEndRow);
    const yTop = rowIndexToTopY(hi, g), hBox = (hi - lo + 1) * g.rowH;
    const col = check.ok ? '#ffd700' : '#ff3b6b';
    ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 18;
    ctx.fillStyle = check.ok ? 'rgba(255, 215, 0, 0.32)' : 'rgba(255, 59, 107, 0.36)'; ctx.fillRect(0, yTop, g.w, hBox);
    ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.setLineDash([12, 6]); ctx.strokeRect(2, yTop + 2, g.w - 4, hBox - 4); ctx.setLineDash([]);
    ctx.restore();
    drawTag(ctx, check.ok ? `📄 ▲ RELEASE TO FOLD (${foldsUsed + 1}/${MAX_FOLDS}) ▼` : check.reason, g.w / 2, yTop + hBox / 2, check.ok ? '#fff3a1' : '#fecdd3', g.w);
  }

  // Real 3D Hero Model with Active Skin Glow & Hop
  const hy = rowIndexToCenterY(heroY, g);
  const hSize = Math.min(g.rowH * 1.18, 72);
  const skinObj = SKINS.find(x => x.id === progress.activeSkin) || SKINS[0];
  drawModelSprite(ctx, 'hero', g.w / 2, hy, hSize, animTime, mode === 'walking' ? 7 : 2.2, skinObj.ring);
  if (walkCompanion) drawModelSprite(ctx, 'stbot', g.w / 2 - 36, hy + 4, hSize * 0.66, animTime, 3.4, '#00f0ff');
  if (walkKeys > 0) {
    drawTag(ctx, `🔑 x${walkKeys}`, g.w / 2 + 38, hy - 14 + Math.sin(animTime * 6) * 3, '#ffe866', g.w);
  }

  // Expanding Neon Shockwave Rings
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.r += dt * 340; sw.life -= dt * 2.2;
    if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = Math.max(0, sw.life);
    ctx.strokeStyle = sw.color; ctx.lineWidth = 4 * sw.life;
    ctx.shadowColor = sw.color; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }

  // High-Energy Confetti & Sparkle Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.09; p.life -= dt * 1.45;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
    ctx.shadowColor = p.color; ctx.shadowBlur = 8;
    if (p.rect) { ctx.translate(p.x, p.y); ctx.rotate(animTime * 8 + i); ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  // Floating 3D Score / Combo Popups
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const ft = floatTexts[i]; ft.y -= dt * 44; ft.life -= dt * 1.05;
    if (ft.life <= 0) { floatTexts.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = Math.max(0, ft.life);
    ctx.font = '900 19px Outfit, sans-serif'; ctx.textAlign = 'center';
    ctx.shadowColor = ft.color; ctx.shadowBlur = 12;
    ctx.strokeStyle = '#04101f'; ctx.lineWidth = 4; ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore();
  }

  // Subtle luminous flash on combos/wins
  if (screenFlash > 0) {
    ctx.fillStyle = `rgba(0, 240, 255, ${screenFlash * 0.22})`;
    ctx.fillRect(0, 0, g.w, g.h);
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
  Sound.init();
  setLevelNoteVisible(false); // Auto-minimize note when player starts folding!
  isDragging = true;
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

document.getElementById('screen-loading').addEventListener('click', () => finishLoading());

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

// Gameplay Buttons + Per-Level Paper Note Toggle
document.getElementById('btn-game-map').addEventListener('click', () => { Sound.click(); showScreen('map'); });
document.getElementById('btn-game-note').addEventListener('click', () => {
  Sound.click();
  const wrap = document.getElementById('level-note-wrap');
  setLevelNoteVisible(wrap.classList.contains('hidden'));
});
document.getElementById('btn-close-note').addEventListener('click', () => { Sound.click(); setLevelNoteVisible(false); });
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
  progress = { unlocked: 1, stars: {}, coins: 100, streak: 0, skins: ['classic'], activeSkin: 'classic', lastGiftDay: '', freePlay: false, seenWelcomeNotice: false };
  saveProgress(); syncTopBadges(); renderMap(); document.getElementById('modal-settings').classList.remove('open');
});

// Explicit Modal Close Buttons (marks welcome notice as seen!)
function dismissNoticeModal() {
  progress.seenWelcomeNotice = true; saveProgress();
  document.getElementById('modal-notice').classList.remove('open');
}
document.getElementById('close-notice').addEventListener('click', dismissNoticeModal);
document.getElementById('btn-notice-ok').addEventListener('click', () => { Sound.init(); Sound.click(); dismissNoticeModal(); });
document.getElementById('close-skins').addEventListener('click', () => document.getElementById('modal-skins').classList.remove('open'));
document.getElementById('close-settings').addEventListener('click', () => document.getElementById('modal-settings').classList.remove('open'));
document.getElementById('close-gift').addEventListener('click', () => document.getElementById('modal-gift').classList.remove('open'));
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
  if (e.key === 'n' || e.key === 'N') {
    const wrap = document.getElementById('level-note-wrap');
    setLevelNoteVisible(wrap.classList.contains('hidden'));
  }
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
