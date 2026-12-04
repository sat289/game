// 15 Unlockable Vehicles with Progressive Difficulty Tiers & Perks
window.VEHICLES = [
  { id: 'red_pickup',      name: 'Classic Red Pickup', tier: 'STARTER',   cost: 0,   step: 18, bedW: 72, grip: 0.85, perk: 'Balanced Starter Bed' },
  { id: 'monster_truck',   name: 'Monster Truck',      tier: 'COMMON',    cost: 35,  step: 16, bedW: 74, grip: 0.88, perk: 'High Suspension Catch' },
  { id: 'dump_truck',      name: 'Yellow Dump Truck',  tier: 'COMMON',    cost: 70,  step: 15, bedW: 80, grip: 0.88, perk: '+10% Wider Cargo Bed' },
  { id: 'police_truck',    name: 'Police Interceptor', tier: 'COMMON',    cost: 110, step: 14, bedW: 76, grip: 0.90, perk: 'Low-Bounce Bed Grip' },
  { id: 'ice_cream_truck', name: 'Ice Cream Van',      tier: 'RARE',      cost: 155, step: 12, bedW: 78, grip: 0.90, perk: 'Deep Scoop Wall' },
  { id: 'fire_truck',      name: 'Fire Rescue Truck',  tier: 'RARE',      cost: 205, step: 12, bedW: 82, grip: 0.91, perk: '+14% Wider Rescue Bed' },
  { id: 'school_bus',      name: 'School Bus Hauler',  tier: 'RARE',      cost: 260, step: 11, bedW: 86, grip: 0.90, perk: 'Extra-Long Ball Tray' },
  { id: 'cyber_truck',     name: 'Cyber Hauler',       tier: 'EPIC',      cost: 325, step: 10, bedW: 78, grip: 0.93, perk: 'Anti-Spill Shield Rim' },
  { id: 'sports_car',      name: 'Orange Supercar',    tier: 'EPIC',      cost: 395, step: 10, bedW: 78, grip: 0.93, perk: 'Aero Intake Funnel' },
  { id: 'neon_drift',      name: 'Neon Drift Truck',   tier: 'EPIC',      cost: 470, step: 9,  bedW: 82, grip: 0.94, perk: 'Neon Grip + Soft Bed' },
  { id: 'formula_racer',   name: 'Emerald F1 Hauler',  tier: 'EPIC',      cost: 550, step: 9,  bedW: 82, grip: 0.95, perk: 'Pro Zero-Bounce Bed' },
  { id: 'st_express',      name: 'ST Games Express',   tier: 'LEGENDARY', cost: 640, step: 8,  bedW: 88, grip: 0.95, perk: '+1 Bonus Star / Win' },
  { id: 'armored_tank',    name: 'Armored Tank Bed',   tier: 'LEGENDARY', cost: 740, step: 7,  bedW: 90, grip: 0.96, perk: 'Heavy Armored Hopper' },
  { id: 'space_rover',     name: 'Lunar Space Rover',  tier: 'LEGENDARY', cost: 850, step: 7,  bedW: 92, grip: 0.96, perk: 'Low-G Magnetic Catch' },
  { id: 'golden_vip',      name: 'Golden VIP King',    tier: 'LEGENDARY', cost: 999, step: 6,  bedW: 94, grip: 0.97, perk: 'Max Bed + VIP Bonus' }
];

window.VEHICLE_IMAGES = {};
window.VEHICLES.forEach(v => {
  const img = new Image();
  img.src = `assets/cars/${v.id}.png`;
  const sil = new Image();
  sil.src = `assets/cars/${v.id}_sil.png`;
  window.VEHICLE_IMAGES[v.id] = { img, sil };
});
