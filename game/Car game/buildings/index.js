// buildings/index.js
// Master Registry for ST GAMES Real-World Skin Low-RAM Modular Buildings
window.ApexBuildings = window.ApexBuildings || {};
window.ApexBuildings.CATALOG = [
  { id: 'dmart',            name: 'D-Mart Supermarket', tag: 'D', color: '#146c43' },
  { id: 'hospital',         name: 'City Hospital',      tag: 'H', color: '#dc2626' },
  { id: 'mega_mall',        name: 'Mega Mall',          tag: 'M', color: '#7c3aed' },
  { id: 'police_hq',        name: 'City Police HQ',     tag: 'P', color: '#1e3a8a' },
  { id: 'casino',           name: 'Grand Casino Hotel', tag: 'C', color: '#d97706' },
  { id: 'cyber_apartments', name: 'Skyline Apartments', tag: 'A', color: '#0284c7' }
];

window.ApexBuildings.create = function (id) {
  const fn = window.ApexBuildings[id];
  if (typeof fn !== 'function') {
    throw new Error('Unknown building id: ' + id);
  }
  return fn();
};
