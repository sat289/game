const LEVELS = [
  {
    id: '1-1',
    name: 'Earth Orbit',
    subtitle: 'Blue Stratosphere • Orbital Defense',
    theme: 'earth',
    isBoss: false,
    rewardCoins: 200,
    rewardGems: 10,
    tasks: [
      { label: 'Destroy 50% of enemy forces!', pct: 0.5 },
      { label: 'Destroy 80% of enemy forces!', pct: 0.8 },
      { label: 'Destroy 95% of enemy forces!', pct: 0.95 }
    ],
    waves: [
      { type: 'wasp', formation: 'v_shape', count: 9 },
      { type: 'beetle', formation: 'grid', count: 10 },
      { type: 'wasp', formation: 'circle', count: 12 },
      { type: 'cyberfly', formation: 'v_shape', count: 9 },
      { type: 'beetle', formation: 'grid', count: 12 }
    ]
  },
  {
    id: '1-2',
    name: 'Crimson Asteroid Belt',
    subtitle: 'Fiery Nebula • Live Rocky Meteors',
    theme: 'asteroid',
    isBoss: false,
    hasAsteroids: true,
    rewardCoins: 300,
    rewardGems: 15,
    tasks: [
      { label: 'Destroy 50% of enemy forces!', pct: 0.5 },
      { label: 'Destroy 80% of enemy forces!', pct: 0.8 },
      { label: 'Survive the Asteroid Belt!', pct: 0.9 }
    ],
    waves: [
      { type: 'wasp', formation: 'grid', count: 12 },
      { type: 'cyberfly', formation: 'circle', count: 10 },
      { type: 'beetle', formation: 'v_shape', count: 11 },
      { type: 'interceptor', formation: 'grid', count: 10 },
      { type: 'cyberfly', formation: 'circle', count: 14 }
    ]
  },
  {
    id: '1-3',
    name: 'Cryo Nebula',
    subtitle: 'Frozen Aurora • Frost Sentinel Boss',
    theme: 'cryo',
    isBoss: true,
    rewardCoins: 450,
    rewardGems: 25,
    tasks: [
      { label: 'Destroy 60% of enemy forces!', pct: 0.6 },
      { label: 'Destroy 85% of enemy forces!', pct: 0.85 },
      { label: 'Defeat the Frost Sentinel!', pct: 0.95 }
    ],
    waves: [
      { type: 'cyberfly', formation: 'circle', count: 12 },
      { type: 'interceptor', formation: 'v_shape', count: 11 },
      { type: 'beetle', formation: 'grid', count: 12 },
      { type: 'boss_cryo', formation: 'boss', count: 1 }
    ]
  },
  {
    id: '1-4',
    name: 'Solar Corona',
    subtitle: 'Blazing Sunstorm • Heavy Squadrons',
    theme: 'solar',
    isBoss: false,
    rewardCoins: 520,
    rewardGems: 20,
    tasks: [
      { label: 'Destroy 55% of enemy forces!', pct: 0.55 },
      { label: 'Destroy 80% of enemy forces!', pct: 0.8 },
      { label: 'Destroy 95% of enemy forces!', pct: 0.95 }
    ],
    waves: [
      { type: 'interceptor', formation: 'v_shape', count: 11 },
      { type: 'beetle', formation: 'circle', count: 14 },
      { type: 'wasp', formation: 'grid', count: 15 },
      { type: 'interceptor', formation: 'grid', count: 15 },
      { type: 'cyberfly', formation: 'v_shape', count: 13 }
    ]
  },
  {
    id: '1-5',
    name: 'Toxic Bio-Hive',
    subtitle: 'Bioluminescent Swarm • Dense Waves',
    theme: 'biohive',
    isBoss: false,
    rewardCoins: 650,
    rewardGems: 25,
    tasks: [
      { label: 'Destroy 60% of enemy forces!', pct: 0.6 },
      { label: 'Destroy 85% of enemy forces!', pct: 0.85 },
      { label: 'Purge 95% of the Hive!', pct: 0.95 }
    ],
    waves: [
      { type: 'wasp', formation: 'circle', count: 14 },
      { type: 'beetle', formation: 'grid', count: 15 },
      { type: 'cyberfly', formation: 'v_shape', count: 13 },
      { type: 'interceptor', formation: 'circle', count: 12 },
      { type: 'beetle', formation: 'grid', count: 15 }
    ]
  },
  {
    id: '1-6',
    name: 'Void Dreadnought',
    subtitle: 'Singularity Storm • Bio-Mech Overlord',
    theme: 'void',
    isBoss: true,
    rewardCoins: 950,
    rewardGems: 50,
    tasks: [
      { label: 'Destroy 60% of enemy forces!', pct: 0.6 },
      { label: 'Destroy 85% of enemy forces!', pct: 0.85 },
      { label: 'Defeat the Bio-Mech Overlord!', pct: 0.95 }
    ],
    waves: [
      { type: 'cyberfly', formation: 'circle', count: 12 },
      { type: 'interceptor', formation: 'v_shape', count: 11 },
      { type: 'beetle', formation: 'grid', count: 14 },
      { type: 'boss_overlord', formation: 'boss', count: 1 }
    ]
  }
];
