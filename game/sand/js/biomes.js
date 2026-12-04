// 5 Biome Themes rotating automatically every 5 levels
window.BIOMES = [
  {
    name: 'GOLDEN DESERT',
    sand: ['#ffe169', '#f9d04e', '#f1bf37'],
    bevel: '#b9831d',
    clay: '#a8552a',
    canyon: ['#87667e', '#97758e'],
    wall: '#2d7a9e', wallStripe: '#3d95bd',
    stage: ['#6c4f82', '#7b5b94', '#9674b0'],
    sky: '#5fc0c4', dot: '#facc15'
  },
  {
    name: 'CANDY LAND',
    sand: ['#fda4af', '#fb7185', '#f43f5e'],
    bevel: '#be123c',
    clay: '#881337',
    canyon: ['#f9a8d4', '#fbcfe8'],
    wall: '#06b6d4', wallStripe: '#67e8f9',
    stage: ['#9333ea', '#a855f7', '#c084fc'],
    sky: '#bae6fd', dot: '#fb7185'
  },
  {
    name: 'ARCTIC ICE',
    sand: ['#e0f2fe', '#bae6fd', '#7dd3fc'],
    bevel: '#0284c7',
    clay: '#1e3a8a',
    canyon: ['#334155', '#475569'],
    wall: '#0f766e', wallStripe: '#2dd4bf',
    stage: ['#1e3a8a', '#1d4ed8', '#3b82f6'],
    sky: '#a5f3fc', dot: '#38bdf8'
  },
  {
    name: 'VOLCANO',
    sand: ['#fdba74', '#fb923c', '#ea580c'],
    bevel: '#9a3412',
    clay: '#451a03',
    canyon: ['#3b1d1d', '#4c2222'],
    wall: '#7f1d1d', wallStripe: '#dc2626',
    stage: ['#292524', '#44403c', '#78716c'],
    sky: '#fca5a5', dot: '#f97316'
  },
  {
    name: 'NEON CYBER',
    sand: ['#a5f3fc', '#22d3ee', '#06b6d4'],
    bevel: '#0e7490',
    clay: '#4c1d95',
    canyon: ['#1e1b4b', '#312e81'],
    wall: '#701a75', wallStripe: '#e879f9',
    stage: ['#0f172a', '#1e293b', '#38bdf8'],
    sky: '#0f172a', dot: '#e879f9'
  }
];

window.getBiomeForLevel = function(lvlNum, isBonus) {
  if (isBonus) {
    return {
      name: 'BONUS COIN VAULT',
      sand: ['#e58ef0', '#d77ce4', '#c96bd8'],
      bevel: '#9e4cb0',
      clay: '#701a75',
      canyon: ['#6aaab2', '#7cc0c8'],
      wall: '#d97736', wallStripe: '#ea8c49',
      stage: ['#cc7c47', '#de8c54', '#f0a46e'],
      sky: '#5fc0c4', dot: '#e879f9'
    };
  }
  const idx = Math.floor((Math.max(1, lvlNum) - 1) / 5) % window.BIOMES.length;
  return window.BIOMES[idx];
};
