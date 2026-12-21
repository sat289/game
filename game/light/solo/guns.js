/* Light Wars AR — Expanded 7-Weapon Arsenal, Custom PNGs, Skins & Shared Profile (guns.js) */
window.LWAR_GUNS = (function () {
  'use strict';

  const STORAGE_KEY = 'light_wars_ar_v5_profile';

  const WEAPONS = [
    {
      id: 'striker',
      name: 'STRIKER MK-IV',
      category: 'ASSAULT RIFLE',
      rarity: 'RARE',
      mag: 30,
      reloadMs: 1450,
      desc: 'Light Wars AR tactical pulse rifle with holographic red-dot sight & balanced recoil.',
      price: 0,
      baseDmg: 32,
      fireRateMs: 115,
      spreadPx: 10,
      pellets: 1,
      burstCount: 1,
      empStun: 0,
      tracerColor: '#38bdf8',
      muzzleColor: '#7dd3fc',
      casingColor: '#facc15',
      reloadStyle: 'rifle',
      imgSide: './striker_rifle.png',
      imgFP: './gun_fp_striker.png',
      tintFilter: 'none'
    },
    {
      id: 'viper',
      name: 'VIPER 2011',
      category: 'SIDEARM',
      rarity: 'UNCOMMON',
      mag: 17,
      reloadMs: 1150,
      desc: 'Tactical 2011 sidearm with gold match barrel & crisp iron sights.',
      price: 0,
      baseDmg: 36,
      fireRateMs: 155,
      spreadPx: 7,
      pellets: 1,
      burstCount: 1,
      empStun: 0,
      tracerColor: '#fbbf24',
      muzzleColor: '#fde047',
      casingColor: '#fbbf24',
      reloadStyle: 'pistol',
      imgSide: './viper_pistol.png',
      imgFP: './gun_fp_viper.png',
      tintFilter: 'none'
    },
    {
      id: 'smg',
      name: 'VECTOR PULSE',
      category: 'PLASMA SMG',
      rarity: 'RARE',
      mag: 36,
      reloadMs: 1300,
      desc: 'Ultra-fast RPM plasma SMG built to shred agile Scout & Recon drones.',
      price: 0,
      baseDmg: 22,
      fireRateMs: 78,
      spreadPx: 15,
      pellets: 1,
      burstCount: 1,
      empStun: 0,
      tracerColor: '#22d3ee',
      muzzleColor: '#67e8f9',
      casingColor: '#38bdf8',
      reloadStyle: 'smg',
      imgSide: './vector_smg.png',
      imgFP: './gun_fp_smg.png',
      tintFilter: 'none'
    },
    {
      id: 'scatter',
      name: 'NOVA BREACHER',
      category: 'ARC SHOTGUN',
      rarity: 'EPIC',
      mag: 8,
      reloadMs: 1600,
      desc: 'Twin-barrel 5-pellet thermal scattergun that obliterates close-range Assault Drones.',
      price: 300,
      baseDmg: 26,
      fireRateMs: 440,
      spreadPx: 38,
      pellets: 5,
      burstCount: 1,
      empStun: 0,
      tracerColor: '#f97316',
      muzzleColor: '#fb923c',
      casingColor: '#ef4444',
      reloadStyle: 'shotgun',
      imgSide: './nova_shotgun.png',
      imgFP: './gun_fp_scatter.png',
      tintFilter: 'none'
    },
    {
      id: 'emp',
      name: 'PHANTOM ARC-X',
      category: 'EMP CARBINE',
      rarity: 'EPIC',
      mag: 24,
      reloadMs: 1500,
      desc: 'High-tech EMP carbine that disrupts drone shields and briefly stuns targets.',
      price: 450,
      baseDmg: 30,
      fireRateMs: 195,
      spreadPx: 8,
      pellets: 1,
      burstCount: 1,
      empStun: 1.35,
      tracerColor: '#10b981',
      muzzleColor: '#34d399',
      casingColor: '#34d399',
      reloadStyle: 'emp',
      imgSide: './phantom_arc.png',
      imgFP: './gun_fp_emp.png',
      tintFilter: 'none'
    },
    {
      id: 'rail',
      name: 'HYPERION RAIL',
      category: 'RAIL SNIPER',
      rarity: 'LEGENDARY',
      mag: 6,
      reloadMs: 1750,
      desc: 'Pinpoint electromagnetic rail beam engineered for long-range snipers & Titan Bosses.',
      price: 600,
      baseDmg: 125,
      fireRateMs: 540,
      spreadPx: 2,
      pellets: 1,
      burstCount: 1,
      empStun: 0.4,
      tracerColor: '#f43f5e',
      muzzleColor: '#fda4af',
      casingColor: '#f43f5e',
      reloadStyle: 'rail',
      imgSide: './hyperion_rail.png',
      imgFP: './gun_fp_rail.png',
      tintFilter: 'none'
    },
    {
      id: 'minigun',
      name: 'TITAN VULCAN',
      category: 'ROTARY MINIGUN',
      rarity: 'LEGENDARY',
      mag: 60,
      reloadMs: 2100,
      desc: '6-barrel rotary plasma chain gun delivering relentless heavy suppressive fire.',
      price: 850,
      baseDmg: 24,
      fireRateMs: 65,
      spreadPx: 20,
      pellets: 1,
      burstCount: 1,
      empStun: 0,
      tracerColor: '#facc15',
      muzzleColor: '#fef08a',
      casingColor: '#f59e0b',
      reloadStyle: 'minigun',
      imgSide: './titan_minigun.png',
      imgFP: './gun_fp_minigun.png',
      tintFilter: 'none'
    }
  ];

  const SKINS = [
    { id: 'FACTORY', price: 0, rarity: 'UNCOMMON', filter: 'none', desc: 'Standard tactical gunmetal & energy finish.' },
    { id: 'GOLD RUSH', price: 180, rarity: 'EPIC', filter: 'brightness(1.18) saturate(1.65) sepia(0.25)', desc: 'Polished metallic gold competition finish.' },
    { id: 'CYBER NEON', price: 140, rarity: 'RARE', filter: 'hue-rotate(150deg) saturate(1.65)', desc: 'Electric cyber-neon tactical trim.' },
    { id: 'CRIMSON OPS', price: 240, rarity: 'EPIC', filter: 'hue-rotate(310deg) saturate(1.55) contrast(1.08)', desc: 'Black-ops crimson thermal finish.' }
  ];

  const DEFAULT_PROFILE = {
    coins: 1500,
    xp: 0,
    bestWave: 0,
    bestScore: 0,
    crates: 2,
    dailyClaimed: false,
    equipped: 'striker',
    skin: 'FACTORY',
    ownedSkins: ['FACTORY'],
    owned: ['striker', 'viper', 'smg', 'scatter', 'emp', 'rail', 'minigun'],
    levels: { striker: 1, viper: 1, smg: 1, scatter: 1, emp: 1, rail: 1, minigun: 1 },
    preferAR: true
  };

  let profile = JSON.parse(JSON.stringify(DEFAULT_PROFILE));

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        profile = Object.assign({}, DEFAULT_PROFILE, p);
        profile.levels = Object.assign({}, DEFAULT_PROFILE.levels, p.levels || {});
        if (!Array.isArray(profile.owned) || profile.owned.length === 0) {
          profile.owned = DEFAULT_PROFILE.owned.slice();
        }
      }
    } catch (e) {}
    return profile;
  }

  function saveProfile() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch (e) {}
  }

  function getProfile() { return profile; }
  function getWeapon(id) { return WEAPONS.find(w => w.id === (id || profile.equipped)) || WEAPONS[0]; }
  function getSkin(id) { return SKINS.find(s => s.id === (id || profile.skin)) || SKINS[0]; }
  function getWeaponDamage(w) {
    const lvl = (profile.levels && profile.levels[w.id]) || 1;
    return Math.round(w.baseDmg * (1 + (lvl - 1) * 0.2));
  }
  function getCombinedFilter(w) {
    const sk = getSkin(profile.skin);
    if (sk.id !== 'FACTORY') return sk.filter;
    return (w && w.tintFilter) || 'none';
  }
  function cycleOwnedWeapon(dir) {
    const owned = (profile.owned && profile.owned.length) ? profile.owned : ['striker'];
    const idx = owned.indexOf(profile.equipped);
    const nextIdx = (idx + (dir || 1) + owned.length) % owned.length;
    profile.equipped = owned[nextIdx];
    saveProfile();
    return getWeapon(profile.equipped);
  }

  return {
    WEAPONS,
    SKINS,
    loadProfile,
    saveProfile,
    getProfile,
    getWeapon,
    getSkin,
    getWeaponDamage,
    getCombinedFilter,
    cycleOwnedWeapon
  };
})();
