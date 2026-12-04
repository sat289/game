// 12 Unlockable & Selectable Vehicles for ST Games Sand Balls
window.VEHICLES = [
  { id: 'red_pickup',      name: 'Classic Red Pickup',  cost: 0,   bed: { x: 0.09, y: 0.27, w: 0.46, h: 0.34 } },
  { id: 'monster_truck',   name: 'Monster Truck',       cost: 12,  bed: { x: 0.10, y: 0.20, w: 0.44, h: 0.32 } },
  { id: 'dump_truck',      name: 'Yellow Dump Truck',   cost: 24,  bed: { x: 0.08, y: 0.26, w: 0.49, h: 0.36 } },
  { id: 'police_truck',    name: 'Police Interceptor',  cost: 36,  bed: { x: 0.09, y: 0.28, w: 0.46, h: 0.33 } },
  { id: 'cyber_truck',     name: 'Cyber Hauler',        cost: 50,  bed: { x: 0.10, y: 0.28, w: 0.43, h: 0.30 } },
  { id: 'sports_car',      name: 'Orange Supercar',     cost: 65,  bed: { x: 0.12, y: 0.34, w: 0.45, h: 0.26 } },
  { id: 'ice_cream_truck', name: 'Ice Cream Van',       cost: 80,  bed: { x: 0.09, y: 0.26, w: 0.47, h: 0.34 } },
  { id: 'fire_truck',      name: 'Fire Rescue Truck',   cost: 95,  bed: { x: 0.09, y: 0.27, w: 0.48, h: 0.34 } },
  { id: 'school_bus',      name: 'School Bus Hauler',   cost: 110, bed: { x: 0.08, y: 0.27, w: 0.52, h: 0.34 } },
  { id: 'formula_racer',   name: 'Emerald F1 Hauler',   cost: 130, bed: { x: 0.14, y: 0.34, w: 0.45, h: 0.26 } },
  { id: 'st_express',      name: 'ST Games Express',    cost: 150, bed: { x: 0.09, y: 0.26, w: 0.48, h: 0.34 } },
  { id: 'golden_vip',      name: 'Golden VIP King',     cost: 180, bed: { x: 0.08, y: 0.25, w: 0.48, h: 0.35 } }
];

window.VEHICLE_IMAGES = {};
window.VEHICLES.forEach(v => {
  const img = new Image();
  img.src = `assets/cars/${v.id}.png`;
  const sil = new Image();
  sil.src = `assets/cars/${v.id}_sil.png`;
  window.VEHICLE_IMAGES[v.id] = { img, sil };
});

