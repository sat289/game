/* Light Wars AR — Guns Catalog, Skins, Upgrades & Shared Profile (guns.js) */
/* Pure grounded blasters only — no powers or special abilities */
window.LWAR_GUNS = (function () {
  'use strict';

  const STORAGE_KEY = 'light_wars_ar_v4_profile';

  const WEAPONS = [
    {
      id: 'viper',
      name: 'VIPER',
      rarity: 'UNCOMMON',
      mag: 17,
      reloadMs: 1150,
      desc: 'Tactical 2011 sidearm with gold match barrel & crisp iron sights.',
      price: 0,
      baseDmg: 34,
      fireRateMs: 165,
      spreadPx: 8,
      pellets: 1,
      tracerColor: '#fbbf24',
      imgSide: './viper_pistol.png',
      imgFP: './gun_fp_viper.png',
      tintFilter: 'none'
    },
    {
      id: 'smg',
      name: 'VECTOR PULSE',
      rarity: 'RARE',
      mag: 28,
      reloadMs: 1300,
      desc: 'High-RPM tactical laser SMG engineered to track moving Scout Drones.',
      price: 220,
      baseDmg: 22,
      fireRateMs: 85,
      spreadPx: 16,
      pellets: 1,
      tracerColor: '#38bdf8',
      imgSide: './viper_pistol.png',
      imgFP: './gun_fp_viper.png',
      tintFilter: 'hue-rotate(170deg) saturate(1.4)'
    },
    {
      id: 'scatter',
      name: 'NOVA BREACHER',
      rarity: 'EPIC',
      mag: 8,
      reloadMs: 1450,
      desc: '5-beam plasma scatter burst effective against close-range Assault Drones.',
      price: 420,
      baseDmg: 22,
      fireRateMs: 460,
      spreadPx: 36,
      pellets: 5,
      tracerColor: '#f97316',
      imgSide: './viper_pistol.png',
      imgFP: './gun_fp_viper.png',
      tintFilter: 'hue-rotate(-25deg) saturate(1.6) contrast(1.08)'
    },
    {
      id: 'rail',
      name: 'HYPERION RAIL',
      rarity: 'LEGENDARY',
      mag: 6,
      reloadMs: 1600,
      desc: 'Pinpoint high-voltage beam for long-distance far-away drones & Bosses.',
      price: 680,
      baseDmg: 105,
      fireRateMs: 560,
      spreadPx: 2,
      pellets: 1,
      tracerColor: '#f43f5e',
      imgSide: './viper_pistol.png',
      imgFP: './gun_fp_viper.png',
      tintFilter: 'hue-rotate(290deg) saturate(1.5)'
    }
  ];

  const SKINS = [
    { id: 'FACTORY', price: 0, rarity: 'UNCOMMON', filter: 'none', desc: 'Standard matte-black & gold factory finish.' },
    { id: 'GOLD RUSH', price: 180, rarity: 'EPIC', filter: 'brightness(1.2) saturate(1.7)', desc: 'Polished metallic gold competition finish.' },
    { id: 'CYBER NEON', price: 140, rarity: 'RARE', filter: 'hue-rotate(175deg) saturate(1.6)', desc: 'Electric cyan tactical energy trim.' }
  ];

  const DEFAULT_PROFILE = {
    coins: 250,
    xp: 0,
    bestWave: 0,
    bestScore: 0,
    crates: 1,
    dailyClaimed: false,
    equipped: 'viper',
    skin: 'FACTORY',
    ownedSkins: ['FACTORY'],
    owned: ['viper'],
    levels: { viper: 1, smg: 1, scatter: 1, rail: 1 },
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
    const lvl = profile.levels[w.id] || 1;
    return Math.round(w.baseDmg * (1 + (lvl - 1) * 0.2));
  }
  function getCombinedFilter(w) {
    const sk = getSkin(profile.skin);
    if (sk.id !== 'FACTORY') return sk.filter;
    return w.tintFilter || 'none';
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
    getCombinedFilter
  };
})();
