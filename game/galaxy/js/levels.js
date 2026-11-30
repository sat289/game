const WORLDS = [
  { id: 'earth', name: 'EARTH', planetSprite: 'planet_earth', mapBg: ['#061538', '#141145', '#06285a'], accent: '#38bdf8', bossSprite: 'boss_cryo' },
  { id: 'mars', name: 'MARS', planetSprite: 'planet_mars', mapBg: ['#23080d', '#3e1214', '#1c070a'], accent: '#fb923c', bossSprite: 'boss_inferno' },
  { id: 'mercury', name: 'MERCURY', planetSprite: 'planet_mercury', mapBg: ['#261205', '#422008', '#180d06'], accent: '#facc15', bossSprite: 'boss_inferno' },
  { id: 'venus', name: 'VENUS', planetSprite: 'planet_venus', mapBg: ['#110524', '#260b4a', '#090318'], accent: '#c084fc', bossSprite: 'boss_overlord' }
];

// Winding X/Y coordinates (percentages) for 6 hex nodes per planet map
const MAP_PATH_COORDS = [
  { x: 68, y: 80 },
  { x: 38, y: 69 },
  { x: 24, y: 56 },
  { x: 62, y: 44 },
  { x: 34, y: 31 },
  { x: 52, y: 17 } // Sector Boss!
];

const LEVELS = [
  // -------- WORLD 1: EARTH (1-1 to 1-6) --------
  { id: '1-1', world: 'earth', name: 'Earth Orbit', subtitle: 'Orbital Vanguard • Curved Wasp Waves', theme: 'earth_orbit', rewardCoins: 350, rewardGems: 10,
    waves: [
      { type: 'wasp', formation: 'v_shape', count: 9 },
      { type: 'beetle', formation: 'grid', count: 10 },
      { type: 'wasp', formation: 'ring', count: 10 },
      { type: 'cyberfly', formation: 'arc', count: 8 },
      { type: 'beetle', formation: 'grid', count: 12 }
    ]
  },
  { id: '1-2', world: 'earth', name: 'Lunar Gate', subtitle: 'Twin Formations • Cyber-Fly Sweep', theme: 'earth_orbit', rewardCoins: 450, rewardGems: 12,
    waves: [
      { type: 'wasp', formation: 'split_cols', count: 12 },
      { type: 'cyberfly', formation: 'arc', count: 10 },
      { type: 'swooper', formation: 'swoop', count: 5 },
      { type: 'beetle', formation: 'grid', count: 12 },
      { type: 'wasp', formation: 'ring', count: 12 }
    ]
  },
  { id: '1-3', world: 'earth', name: 'Stratosphere Storm', subtitle: 'Mixed Squadrons • Red Swoopers', theme: 'earth_aurora', rewardCoins: 550, rewardGems: 15,
    waves: [
      { type: 'wasp', formation: 'split_cols', count: 14 },
      { type: 'swooper', formation: 'swoop', count: 6 },
      { type: 'beetle', formation: 'v_shape', count: 11 },
      { type: 'cyberfly', formation: 'arc', count: 10 },
      { type: 'wasp', formation: 'split_cols', count: 15 }
    ]
  },
  { id: '1-4', world: 'earth', name: 'Aurora Shield', subtitle: 'Frozen High Orbit • Dense Formations', theme: 'earth_aurora', rewardCoins: 620, rewardGems: 18,
    waves: [
      { type: 'cyberfly', formation: 'ring', count: 12 },
      { type: 'swooper', formation: 'swoop', count: 7 },
      { type: 'beetle', formation: 'grid', count: 14 },
      { type: 'wasp', formation: 'v_shape', count: 13 },
      { type: 'swooper', formation: 'swoop', count: 7 }
    ]
  },
  { id: '1-5', world: 'earth', name: 'Cryo Vanguard', subtitle: 'Elite Interceptors • Pre-Boss Gauntlet', theme: 'earth_aurora', rewardCoins: 700, rewardGems: 20,
    waves: [
      { type: 'beetle', formation: 'split_cols', count: 12 },
      { type: 'cyberfly', formation: 'ring', count: 14 },
      { type: 'swooper', formation: 'swoop', count: 8 },
      { type: 'wasp', formation: 'grid', count: 15 },
      { type: 'beetle', formation: 'v_shape', count: 13 }
    ]
  },
  { id: '1-6', world: 'earth', name: 'Frost Sentinel', subtitle: 'EARTH SECTOR BOSS', theme: 'earth_aurora', isBoss: true, rewardCoins: 1100, rewardGems: 35,
    waves: [
      { type: 'cyberfly', formation: 'arc', count: 10 },
      { type: 'swooper', formation: 'swoop', count: 6 },
      { type: 'beetle', formation: 'grid', count: 12 },
      { type: 'boss_cryo', formation: 'boss', count: 1 }
    ]
  },

  // -------- WORLD 2: MARS (2-1 to 2-6) --------
  { id: '2-1', world: 'mars', name: 'Red Dust Rim', subtitle: 'Martian Atmosphere • Ember Winds', theme: 'mars_canyon', rewardCoins: 750, rewardGems: 20,
    waves: [
      { type: 'wasp', formation: 'v_shape', count: 13 },
      { type: 'beetle', formation: 'grid', count: 12 },
      { type: 'swooper', formation: 'swoop', count: 7 },
      { type: 'cyberfly', formation: 'ring', count: 12 },
      { type: 'wasp', formation: 'split_cols', count: 15 }
    ]
  },
  { id: '2-2', world: 'mars', name: 'Crimson Asteroid Belt', subtitle: 'Live Destructible 3D Asteroids', theme: 'asteroid_belt', hasAsteroids: true, rewardCoins: 820, rewardGems: 22,
    waves: [
      { type: 'wasp', formation: 'grid', count: 12 },
      { type: 'swooper', formation: 'swoop', count: 7 },
      { type: 'beetle', formation: 'ring', count: 12 },
      { type: 'cyberfly', formation: 'arc', count: 12 },
      { type: 'beetle', formation: 'split_cols', count: 14 }
    ]
  },
  { id: '2-3', world: 'mars', name: 'Phobos Ambush', subtitle: 'Rapid Swooper Strikes', theme: 'mars_canyon', rewardCoins: 880, rewardGems: 24,
    waves: [
      { type: 'swooper', formation: 'swoop', count: 8 },
      { type: 'wasp', formation: 'split_cols', count: 16 },
      { type: 'beetle', formation: 'v_shape', count: 13 },
      { type: 'cyberfly', formation: 'ring', count: 14 },
      { type: 'swooper', formation: 'swoop', count: 8 }
    ]
  },
  { id: '2-4', world: 'mars', name: 'Meteor Crossfire', subtitle: 'Heavy Meteor Shower + Swarm', theme: 'asteroid_belt', hasAsteroids: true, rewardCoins: 940, rewardGems: 25,
    waves: [
      { type: 'beetle', formation: 'grid', count: 15 },
      { type: 'cyberfly', formation: 'arc', count: 12 },
      { type: 'swooper', formation: 'swoop', count: 9 },
      { type: 'wasp', formation: 'ring', count: 14 },
      { type: 'beetle', formation: 'grid', count: 15 }
    ]
  },
  { id: '2-5', world: 'mars', name: 'Olympus Citadel', subtitle: 'Armored Escort Fleet', theme: 'mars_canyon', rewardCoins: 1020, rewardGems: 28,
    waves: [
      { type: 'wasp', formation: 'split_cols', count: 16 },
      { type: 'beetle', formation: 'ring', count: 14 },
      { type: 'swooper', formation: 'swoop', count: 9 },
      { type: 'cyberfly', formation: 'grid', count: 15 },
      { type: 'beetle', formation: 'v_shape', count: 15 }
    ]
  },
  { id: '2-6', world: 'mars', name: 'Solar Titan', subtitle: 'MARS SECTOR BOSS', theme: 'asteroid_belt', hasAsteroids: true, isBoss: true, rewardCoins: 1500, rewardGems: 45,
    waves: [
      { type: 'wasp', formation: 'ring', count: 12 },
      { type: 'swooper', formation: 'swoop', count: 7 },
      { type: 'beetle', formation: 'grid', count: 14 },
      { type: 'boss_inferno', formation: 'boss', count: 1 }
    ]
  },

  // -------- WORLD 3: MERCURY (3-1 to 3-6) --------
  { id: '3-1', world: 'mercury', name: 'Solar Corona', subtitle: 'Blazing Flare Winds', theme: 'mercury_solar', rewardCoins: 1100, rewardGems: 30,
    waves: [
      { type: 'cyberfly', formation: 'arc', count: 12 },
      { type: 'swooper', formation: 'swoop', count: 8 },
      { type: 'beetle', formation: 'split_cols', count: 14 },
      { type: 'wasp', formation: 'ring', count: 15 },
      { type: 'swooper', formation: 'swoop', count: 9 }
    ]
  },
  { id: '3-2', world: 'mercury', name: 'Sunspot Trench', subtitle: 'Asteroid + Solar Surge', theme: 'mercury_solar', hasAsteroids: true, rewardCoins: 1180, rewardGems: 32,
    waves: [
      { type: 'wasp', formation: 'grid', count: 15 },
      { type: 'beetle', formation: 'v_shape', count: 13 },
      { type: 'swooper', formation: 'swoop', count: 9 },
      { type: 'cyberfly', formation: 'ring', count: 14 },
      { type: 'beetle', formation: 'grid', count: 15 }
    ]
  },
  { id: '3-3', world: 'mercury', name: 'Plasma Forge', subtitle: 'Elite Crimson Interceptors', theme: 'mercury_solar', rewardCoins: 1250, rewardGems: 34,
    waves: [
      { type: 'swooper', formation: 'swoop', count: 10 },
      { type: 'beetle', formation: 'grid', count: 15 },
      { type: 'cyberfly', formation: 'split_cols', count: 16 },
      { type: 'wasp', formation: 'ring', count: 16 },
      { type: 'swooper', formation: 'swoop', count: 10 }
    ]
  },
  { id: '3-4', world: 'mercury', name: 'Flare Gauntlet', subtitle: 'High-Speed Enemy Barrages', theme: 'mercury_solar', rewardCoins: 1320, rewardGems: 36,
    waves: [
      { type: 'cyberfly', formation: 'ring', count: 14 },
      { type: 'wasp', formation: 'split_cols', count: 18 },
      { type: 'swooper', formation: 'swoop', count: 10 },
      { type: 'beetle', formation: 'grid', count: 16 },
      { type: 'cyberfly', formation: 'arc', count: 14 }
    ]
  },
  { id: '3-5', world: 'mercury', name: 'Helios Gate', subtitle: 'Royal Guard Fleet', theme: 'mercury_solar', hasAsteroids: true, rewardCoins: 1420, rewardGems: 40,
    waves: [
      { type: 'beetle', formation: 'split_cols', count: 16 },
      { type: 'swooper', formation: 'swoop', count: 10 },
      { type: 'wasp', formation: 'grid', count: 18 },
      { type: 'cyberfly', formation: 'ring', count: 16 },
      { type: 'beetle', formation: 'v_shape', count: 15 }
    ]
  },
  { id: '3-6', world: 'mercury', name: 'Inferno Overlord', subtitle: 'MERCURY SECTOR BOSS', theme: 'mercury_solar', isBoss: true, rewardCoins: 1900, rewardGems: 60,
    waves: [
      { type: 'cyberfly', formation: 'ring', count: 14 },
      { type: 'swooper', formation: 'swoop', count: 9 },
      { type: 'beetle', formation: 'grid', count: 15 },
      { type: 'boss_inferno', formation: 'boss', count: 1 }
    ]
  },

  // -------- WORLD 4: VENUS / VOID (4-1 to 4-6) --------
  { id: '4-1', world: 'venus', name: 'Toxic Bio-Hive', subtitle: 'Bioluminescent Spore Clouds', theme: 'venus_hive', rewardCoins: 1500, rewardGems: 40,
    waves: [
      { type: 'wasp', formation: 'ring', count: 16 },
      { type: 'beetle', formation: 'grid', count: 16 },
      { type: 'swooper', formation: 'swoop', count: 10 },
      { type: 'cyberfly', formation: 'arc', count: 14 },
      { type: 'beetle', formation: 'split_cols', count: 16 }
    ]
  },
  { id: '4-2', world: 'venus', name: 'Acid Canopy', subtitle: 'Relentless Swarm Waves', theme: 'venus_hive', rewardCoins: 1600, rewardGems: 44,
    waves: [
      { type: 'cyberfly', formation: 'split_cols', count: 16 },
      { type: 'swooper', formation: 'swoop', count: 11 },
      { type: 'wasp', formation: 'grid', count: 18 },
      { type: 'beetle', formation: 'ring', count: 16 },
      { type: 'swooper', formation: 'swoop', count: 11 }
    ]
  },
  { id: '4-3', world: 'venus', name: 'Void Rift', subtitle: 'Cosmic Singularity Lightning', theme: 'void_storm', rewardCoins: 1700, rewardGems: 48,
    waves: [
      { type: 'swooper', formation: 'swoop', count: 12 },
      { type: 'beetle', formation: 'grid', count: 16 },
      { type: 'cyberfly', formation: 'ring', count: 16 },
      { type: 'wasp', formation: 'split_cols', count: 18 },
      { type: 'beetle', formation: 'v_shape', count: 15 }
    ]
  },
  { id: '4-4', world: 'venus', name: 'Event Horizon', subtitle: 'Asteroids + Void Lightning', theme: 'void_storm', hasAsteroids: true, rewardCoins: 1800, rewardGems: 52,
    waves: [
      { type: 'wasp', formation: 'ring', count: 16 },
      { type: 'swooper', formation: 'swoop', count: 12 },
      { type: 'cyberfly', formation: 'grid', count: 18 },
      { type: 'beetle', formation: 'split_cols', count: 16 },
      { type: 'swooper', formation: 'swoop', count: 12 }
    ]
  },
  { id: '4-5', world: 'venus', name: 'Dreadnought Core', subtitle: 'Final Alien Armada', theme: 'void_storm', rewardCoins: 1950, rewardGems: 58,
    waves: [
      { type: 'beetle', formation: 'grid', count: 18 },
      { type: 'swooper', formation: 'swoop', count: 12 },
      { type: 'cyberfly', formation: 'ring', count: 16 },
      { type: 'wasp', formation: 'split_cols', count: 18 },
      { type: 'beetle', formation: 'grid', count: 18 }
    ]
  },
  { id: '4-6', world: 'venus', name: 'Bio-Mech Overlord', subtitle: 'FINAL GALAXY BOSS', theme: 'void_storm', isBoss: true, rewardCoins: 2800, rewardGems: 100,
    waves: [
      { type: 'cyberfly', formation: 'ring', count: 14 },
      { type: 'swooper', formation: 'swoop', count: 10 },
      { type: 'beetle', formation: 'grid', count: 16 },
      { type: 'boss_overlord', formation: 'boss', count: 1 }
    ]
  }
];
