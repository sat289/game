const WORLDS = [
  { id: 'earth', name: 'EARTH', planetSprite: 'planet_earth', mapBg: ['#061538', '#141145', '#06285a'], accent: '#38bdf8', bossSprite: 'boss_cryo' },
  { id: 'mars', name: 'MARS', planetSprite: 'planet_mars', mapBg: ['#23080d', '#3e1214', '#1c070a'], accent: '#fb923c', bossSprite: 'boss_inferno' },
  { id: 'mercury', name: 'MERCURY', planetSprite: 'planet_mercury', mapBg: ['#261205', '#422008', '#180d06'], accent: '#facc15', bossSprite: 'boss_inferno' },
  { id: 'venus', name: 'VENUS', planetSprite: 'planet_venus', mapBg: ['#110524', '#260b4a', '#090318'], accent: '#c084fc', bossSprite: 'boss_overlord' }
];

const MAP_PATH_COORDS = [
  { x: 68, y: 80 }, { x: 38, y: 69 }, { x: 24, y: 56 },
  { x: 62, y: 44 }, { x: 34, y: 31 }, { x: 52, y: 17 }
];

const LEVELS = [
  // -------- WORLD 1: EARTH (1-1 to 1-6) --------
  { id: '1-1', world: 'earth', name: 'Earth Orbit', subtitle: 'Left/Right Red Alerts • Orbiting Swarm', theme: 'earth_orbit', rewardCoins: 400, rewardGems: 12,
    waves: [
      { type: 'wasp', formation: 'v_shape', count: 9 },
      { type: 'swooper', formation: 'orbit_screen', count: 6, alertSide: 'left' },
      { type: 'beetle', formation: 'grid', count: 10 },
      { type: 'cyberfly', formation: 'flank_cross', count: 8, alertSide: 'both' },
      { type: 'turret', formation: 'arc', count: 6 },
      { type: 'wasp', formation: 'perimeter_loop', count: 10, alertSide: 'right' }
    ]
  },
  { id: '1-2', world: 'earth', name: 'Lunar Gate', subtitle: 'Dual Flank Raids • Missile Gunships', theme: 'earth_orbit', rewardCoins: 500, rewardGems: 15,
    waves: [
      { type: 'wasp', formation: 'split_cols', count: 12 },
      { type: 'cyberfly', formation: 'orbit_screen', count: 9, alertSide: 'right' },
      { type: 'swooper', formation: 'figure8_roam', count: 6, alertSide: 'left' },
      { type: 'turret', formation: 'grid', count: 8 },
      { type: 'beetle', formation: 'flank_cross', count: 10, alertSide: 'both' },
      { type: 'wasp', formation: 'perimeter_loop', count: 12, alertSide: 'both' }
    ]
  },
  { id: '1-3', world: 'earth', name: 'Stratosphere Storm', subtitle: '8-Wave Armada • Figure-8 Ambush', theme: 'earth_aurora', rewardCoins: 620, rewardGems: 18,
    waves: [
      { type: 'wasp', formation: 'split_cols', count: 14 },
      { type: 'swooper', formation: 'flank_cross', count: 6, alertSide: 'both' },
      { type: 'beetle', formation: 'v_shape', count: 11 },
      { type: 'cyberfly', formation: 'orbit_screen', count: 10, alertSide: 'left' },
      { type: 'turret', formation: 'arc', count: 7 },
      { type: 'swooper', formation: 'perimeter_loop', count: 8, alertSide: 'right' },
      { type: 'wasp', formation: 'figure8_roam', count: 12, alertSide: 'both' },
      { type: 'beetle', formation: 'split_cols', count: 12 }
    ]
  },
  { id: '1-4', world: 'earth', name: 'Aurora Shield', subtitle: 'Perimeter Patrols • Cyber-Flies', theme: 'earth_aurora', rewardCoins: 680, rewardGems: 20,
    waves: [
      { type: 'cyberfly', formation: 'orbit_screen', count: 12, alertSide: 'left' },
      { type: 'turret', formation: 'grid', count: 10 },
      { type: 'swooper', formation: 'figure8_roam', count: 7, alertSide: 'right' },
      { type: 'beetle', formation: 'flank_cross', count: 12, alertSide: 'both' },
      { type: 'wasp', formation: 'perimeter_loop', count: 14, alertSide: 'both' }
    ]
  },
  { id: '1-5', world: 'earth', name: 'Cryo Vanguard', subtitle: 'Heavy Missile Escort • Red Alerts', theme: 'earth_aurora', rewardCoins: 760, rewardGems: 22,
    waves: [
      { type: 'beetle', formation: 'split_cols', count: 12 },
      { type: 'cyberfly', formation: 'perimeter_loop', count: 12, alertSide: 'left' },
      { type: 'swooper', formation: 'flank_cross', count: 8, alertSide: 'both' },
      { type: 'turret', formation: 'arc', count: 8 },
      { type: 'wasp', formation: 'orbit_screen', count: 14, alertSide: 'right' }
    ]
  },
  { id: '1-6', world: 'earth', name: 'Frost Sentinel', subtitle: 'EARTH SECTOR BOSS', theme: 'earth_aurora', isBoss: true, rewardCoins: 1200, rewardGems: 40,
    waves: [
      { type: 'cyberfly', formation: 'orbit_screen', count: 10, alertSide: 'both' },
      { type: 'swooper', formation: 'figure8_roam', count: 6, alertSide: 'left' },
      { type: 'turret', formation: 'grid', count: 10 },
      { type: 'boss_cryo', formation: 'boss', count: 1 }
    ]
  },

  // -------- WORLD 2: MARS (2-1 to 2-6) --------
  { id: '2-1', world: 'mars', name: 'Red Dust Rim', subtitle: 'Martian Flank Raiders', theme: 'mars_canyon', rewardCoins: 800, rewardGems: 22,
    waves: [
      { type: 'wasp', formation: 'v_shape', count: 13 },
      { type: 'swooper', formation: 'orbit_screen', count: 8, alertSide: 'left' },
      { type: 'turret', formation: 'grid', count: 10 },
      { type: 'cyberfly', formation: 'perimeter_loop', count: 12, alertSide: 'right' },
      { type: 'beetle', formation: 'flank_cross', count: 12, alertSide: 'both' }
    ]
  },
  { id: '2-2', world: 'mars', name: 'Crimson Asteroid Belt', subtitle: '3D Asteroids + Orbiting Swarm', theme: 'asteroid_belt', hasAsteroids: true, rewardCoins: 880, rewardGems: 25,
    waves: [
      { type: 'wasp', formation: 'grid', count: 12 },
      { type: 'swooper', formation: 'figure8_roam', count: 7, alertSide: 'both' },
      { type: 'beetle', formation: 'orbit_screen', count: 10, alertSide: 'left' },
      { type: 'turret', formation: 'arc', count: 8 },
      { type: 'cyberfly', formation: 'perimeter_loop', count: 12, alertSide: 'right' }
    ]
  },
  { id: '2-3', world: 'mars', name: 'Phobos Ambush', subtitle: 'Non-Stop Red Alert Ambushes', theme: 'mars_canyon', rewardCoins: 940, rewardGems: 26,
    waves: [
      { type: 'swooper', formation: 'flank_cross', count: 8, alertSide: 'both' },
      { type: 'wasp', formation: 'perimeter_loop', count: 14, alertSide: 'left' },
      { type: 'turret', formation: 'split_cols', count: 10 },
      { type: 'cyberfly', formation: 'orbit_screen', count: 12, alertSide: 'right' },
      { type: 'swooper', formation: 'figure8_roam', count: 9, alertSide: 'both' }
    ]
  },
  { id: '2-4', world: 'mars', name: 'Meteor Crossfire', subtitle: 'Asteroid Field + Missile Cruisers', theme: 'asteroid_belt', hasAsteroids: true, rewardCoins: 1000, rewardGems: 28,
    waves: [
      { type: 'beetle', formation: 'grid', count: 14 },
      { type: 'cyberfly', formation: 'flank_cross', count: 12, alertSide: 'both' },
      { type: 'swooper', formation: 'orbit_screen', count: 9, alertSide: 'left' },
      { type: 'turret', formation: 'grid', count: 10 },
      { type: 'wasp', formation: 'perimeter_loop', count: 14, alertSide: 'right' }
    ]
  },
  { id: '2-5', world: 'mars', name: 'Olympus Citadel', subtitle: 'Heavy Escort Armada', theme: 'mars_canyon', rewardCoins: 1100, rewardGems: 30,
    waves: [
      { type: 'wasp', formation: 'split_cols', count: 16 },
      { type: 'turret', formation: 'arc', count: 9 },
      { type: 'swooper', formation: 'figure8_roam', count: 9, alertSide: 'both' },
      { type: 'cyberfly', formation: 'orbit_screen', count: 14, alertSide: 'left' },
      { type: 'beetle', formation: 'perimeter_loop', count: 14, alertSide: 'right' }
    ]
  },
  { id: '2-6', world: 'mars', name: 'Solar Titan', subtitle: 'MARS SECTOR BOSS', theme: 'asteroid_belt', hasAsteroids: true, isBoss: true, rewardCoins: 1600, rewardGems: 50,
    waves: [
      { type: 'wasp', formation: 'orbit_screen', count: 12, alertSide: 'both' },
      { type: 'swooper', formation: 'flank_cross', count: 8, alertSide: 'left' },
      { type: 'turret', formation: 'grid', count: 10 },
      { type: 'boss_inferno', formation: 'boss', count: 1 }
    ]
  },

  // -------- WORLD 3: MERCURY (3-1 to 3-6) --------
  { id: '3-1', world: 'mercury', name: 'Solar Corona', subtitle: 'Blazing Corona • Orbit Strikes', theme: 'mercury_solar', rewardCoins: 1150, rewardGems: 32,
    waves: [
      { type: 'cyberfly', formation: 'orbit_screen', count: 12, alertSide: 'right' },
      { type: 'swooper', formation: 'figure8_roam', count: 8, alertSide: 'left' },
      { type: 'turret', formation: 'split_cols', count: 10 },
      { type: 'wasp', formation: 'perimeter_loop', count: 14, alertSide: 'both' },
      { type: 'beetle', formation: 'flank_cross', count: 12, alertSide: 'both' }
    ]
  },
  { id: '3-2', world: 'mercury', name: 'Sunspot Trench', subtitle: 'Asteroids + Perimeter Swarm', theme: 'mercury_solar', hasAsteroids: true, rewardCoins: 1220, rewardGems: 34,
    waves: [
      { type: 'wasp', formation: 'grid', count: 15 },
      { type: 'beetle', formation: 'orbit_screen', count: 12, alertSide: 'left' },
      { type: 'swooper', formation: 'flank_cross', count: 9, alertSide: 'both' },
      { type: 'turret', formation: 'arc', count: 9 },
      { type: 'cyberfly', formation: 'perimeter_loop', count: 14, alertSide: 'right' }
    ]
  },
  { id: '3-3', world: 'mercury', name: 'Plasma Forge', subtitle: 'Crimson Interceptors • Twin Flanks', theme: 'mercury_solar', rewardCoins: 1300, rewardGems: 36,
    waves: [
      { type: 'swooper', formation: 'figure8_roam', count: 10, alertSide: 'both' },
      { type: 'turret', formation: 'grid', count: 12 },
      { type: 'cyberfly', formation: 'orbit_screen', count: 14, alertSide: 'left' },
      { type: 'wasp', formation: 'perimeter_loop', count: 16, alertSide: 'right' },
      { type: 'swooper', formation: 'flank_cross', count: 10, alertSide: 'both' }
    ]
  },
  { id: '3-4', world: 'mercury', name: 'Flare Gauntlet', subtitle: 'High-Speed Missile Barrages', theme: 'mercury_solar', rewardCoins: 1380, rewardGems: 38,
    waves: [
      { type: 'cyberfly', formation: 'orbit_screen', count: 14, alertSide: 'right' },
      { type: 'wasp', formation: 'split_cols', count: 18 },
      { type: 'swooper', formation: 'figure8_roam', count: 10, alertSide: 'left' },
      { type: 'turret', formation: 'grid', count: 12 },
      { type: 'beetle', formation: 'flank_cross', count: 14, alertSide: 'both' }
    ]
  },
  { id: '3-5', world: 'mercury', name: 'Helios Gate', subtitle: 'Royal Guard Fleet', theme: 'mercury_solar', hasAsteroids: true, rewardCoins: 1480, rewardGems: 42,
    waves: [
      { type: 'beetle', formation: 'split_cols', count: 16 },
      { type: 'swooper', formation: 'flank_cross', count: 10, alertSide: 'both' },
      { type: 'turret', formation: 'arc', count: 10 },
      { type: 'cyberfly', formation: 'perimeter_loop', count: 15, alertSide: 'left' },
      { type: 'wasp', formation: 'orbit_screen', count: 16, alertSide: 'right' }
    ]
  },
  { id: '3-6', world: 'mercury', name: 'Inferno Overlord', subtitle: 'MERCURY SECTOR BOSS', theme: 'mercury_solar', isBoss: true, rewardCoins: 2000, rewardGems: 65,
    waves: [
      { type: 'cyberfly', formation: 'orbit_screen', count: 14, alertSide: 'both' },
      { type: 'swooper', formation: 'figure8_roam', count: 9, alertSide: 'left' },
      { type: 'turret', formation: 'grid', count: 12 },
      { type: 'boss_inferno', formation: 'boss', count: 1 }
    ]
  },

  // -------- WORLD 4: VENUS / VOID (4-1 to 4-6) --------
  { id: '4-1', world: 'venus', name: 'Toxic Bio-Hive', subtitle: 'Swarming Orbit & Perimeter Waves', theme: 'venus_hive', rewardCoins: 1550, rewardGems: 44,
    waves: [
      { type: 'wasp', formation: 'orbit_screen', count: 16, alertSide: 'left' },
      { type: 'beetle', formation: 'grid', count: 16 },
      { type: 'swooper', formation: 'flank_cross', count: 10, alertSide: 'both' },
      { type: 'turret', formation: 'arc', count: 10 },
      { type: 'cyberfly', formation: 'perimeter_loop', count: 16, alertSide: 'right' }
    ]
  },
  { id: '4-2', world: 'venus', name: 'Acid Canopy', subtitle: 'Relentless Red Alert Raids', theme: 'venus_hive', rewardCoins: 1650, rewardGems: 48,
    waves: [
      { type: 'cyberfly', formation: 'flank_cross', count: 14, alertSide: 'both' },
      { type: 'swooper', formation: 'figure8_roam', count: 11, alertSide: 'left' },
      { type: 'turret', formation: 'grid', count: 12 },
      { type: 'beetle', formation: 'orbit_screen', count: 14, alertSide: 'right' },
      { type: 'swooper', formation: 'perimeter_loop', count: 11, alertSide: 'both' }
    ]
  },
  { id: '4-3', world: 'venus', name: 'Void Rift', subtitle: 'Singularity Ambush', theme: 'void_storm', rewardCoins: 1750, rewardGems: 52,
    waves: [
      { type: 'swooper', formation: 'orbit_screen', count: 12, alertSide: 'both' },
      { type: 'turret', formation: 'split_cols', count: 12 },
      { type: 'cyberfly', formation: 'figure8_roam', count: 14, alertSide: 'left' },
      { type: 'wasp', formation: 'perimeter_loop', count: 18, alertSide: 'right' },
      { type: 'beetle', formation: 'flank_cross', count: 14, alertSide: 'both' }
    ]
  },
  { id: '4-4', world: 'venus', name: 'Event Horizon', subtitle: 'Asteroids + Twin Flanks', theme: 'void_storm', hasAsteroids: true, rewardCoins: 1880, rewardGems: 56,
    waves: [
      { type: 'wasp', formation: 'orbit_screen', count: 16, alertSide: 'left' },
      { type: 'swooper', formation: 'flank_cross', count: 12, alertSide: 'both' },
      { type: 'turret', formation: 'grid', count: 14 },
      { type: 'beetle', formation: 'perimeter_loop', count: 16, alertSide: 'right' },
      { type: 'swooper', formation: 'figure8_roam', count: 12, alertSide: 'both' }
    ]
  },
  { id: '4-5', world: 'venus', name: 'Dreadnought Core', subtitle: 'Final Alien Armada', theme: 'void_storm', rewardCoins: 2050, rewardGems: 62,
    waves: [
      { type: 'beetle', formation: 'grid', count: 16 },
      { type: 'swooper', formation: 'orbit_screen', count: 12, alertSide: 'both' },
      { type: 'turret', formation: 'split_cols', count: 14 },
      { type: 'wasp', formation: 'perimeter_loop', count: 18, alertSide: 'left' },
      { type: 'cyberfly', formation: 'flank_cross', count: 16, alertSide: 'both' }
    ]
  },
  { id: '4-6', world: 'venus', name: 'Bio-Mech Overlord', subtitle: 'FINAL GALAXY BOSS', theme: 'void_storm', isBoss: true, rewardCoins: 3000, rewardGems: 120,
    waves: [
      { type: 'cyberfly', formation: 'orbit_screen', count: 14, alertSide: 'both' },
      { type: 'swooper', formation: 'figure8_roam', count: 10, alertSide: 'left' },
      { type: 'turret', formation: 'grid', count: 12 },
      { type: 'boss_overlord', formation: 'boss', count: 1 }
    ]
  }
];
