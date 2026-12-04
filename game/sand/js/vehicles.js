// 15 Unlockable Vehicles (Progressive Tiers)
window.VEHICLES = [
  { id: 'red_pickup',      name: 'Classic Red Pickup', tier: 'STARTER',   cost: 0,   step: 16 },
  { id: 'monster_truck',   name: 'Monster Truck',      tier: 'COMMON',    cost: 30,  step: 16 },
  { id: 'dump_truck',      name: 'Yellow Dump Truck',  tier: 'COMMON',    cost: 60,  step: 14 },
  { id: 'police_truck',    name: 'Police Interceptor', tier: 'COMMON',    cost: 95,  step: 14 },
  { id: 'ice_cream_truck', name: 'Ice Cream Van',      tier: 'RARE',      cost: 135, step: 12 },
  { id: 'fire_truck',      name: 'Fire Rescue Truck',  tier: 'RARE',      cost: 180, step: 12 },
  { id: 'school_bus',      name: 'School Bus Hauler',  tier: 'RARE',      cost: 230, step: 11 },
  { id: 'cyber_truck',     name: 'Cyber Hauler',       tier: 'EPIC',      cost: 290, step: 10 },
  { id: 'sports_car',      name: 'Orange Supercar',    tier: 'EPIC',      cost: 350, step: 10 },
  { id: 'neon_drift',      name: 'Neon Drift Truck',   tier: 'EPIC',      cost: 420, step: 9  },
  { id: 'formula_racer',   name: 'Emerald F1 Hauler',  tier: 'EPIC',      cost: 495, step: 9  },
  { id: 'st_express',      name: 'ST Games Express',   tier: 'LEGENDARY', cost: 580, step: 8  },
  { id: 'armored_tank',    name: 'Armored Tank Bed',   tier: 'LEGENDARY', cost: 680, step: 7  },
  { id: 'space_rover',     name: 'Lunar Space Rover',  tier: 'LEGENDARY', cost: 790, step: 7  },
  { id: 'golden_vip',      name: 'Golden VIP King',    tier: 'LEGENDARY', cost: 950, step: 6  }
];

window.VEHICLE_IMAGES = {};
window.VEHICLES.forEach(v => {
  const img = new Image(); img.src = `assets/cars/${v.id}.png`;
  const sil = new Image(); sil.src = `assets/cars/${v.id}_sil.png`;
  window.VEHICLE_IMAGES[v.id] = { img, sil };
});
