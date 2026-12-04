// 15 Unlockable Vehicles with Custom Horn Pitches & Unique Exhaust VFX
window.VEHICLES = [
  { id: 'red_pickup',      name: 'Classic Red Pickup', tier: 'STARTER',   cost: 0,   step: 16, horn: 420, exhaust: 'smoke',   exhaustName: 'Classic Smoke' },
  { id: 'monster_truck',   name: 'Monster Truck',      tier: 'COMMON',    cost: 30,  step: 16, horn: 260, exhaust: 'green',   exhaustName: 'Neon Green Blast' },
  { id: 'dump_truck',      name: 'Yellow Dump Truck',  tier: 'COMMON',    cost: 60,  step: 14, horn: 220, exhaust: 'smoke',   exhaustName: 'Heavy Diesel' },
  { id: 'police_truck',    name: 'Police Interceptor', tier: 'COMMON',    cost: 95,  step: 14, horn: 640, exhaust: 'police',  exhaustName: 'Red/Blue Flash' },
  { id: 'ice_cream_truck', name: 'Ice Cream Van',      tier: 'RARE',      cost: 135, step: 12, horn: 780, exhaust: 'rainbow', exhaustName: 'Rainbow Bubbles' },
  { id: 'fire_truck',      name: 'Fire Rescue Truck',  tier: 'RARE',      cost: 180, step: 12, horn: 520, exhaust: 'fire',    exhaustName: 'Flame Sparks' },
  { id: 'school_bus',      name: 'School Bus Hauler',  tier: 'RARE',      cost: 230, step: 11, horn: 310, exhaust: 'smoke',   exhaustName: 'Cloud Puffs' },
  { id: 'cyber_truck',     name: 'Cyber Hauler',       tier: 'EPIC',      cost: 290, step: 10, horn: 560, exhaust: 'cyber',   exhaustName: 'Cyan Sparks' },
  { id: 'sports_car',      name: 'Orange Supercar',    tier: 'EPIC',      cost: 350, step: 10, horn: 490, exhaust: 'fire',    exhaustName: 'Turbo Nitro Flame' },
  { id: 'neon_drift',      name: 'Neon Drift Truck',   tier: 'EPIC',      cost: 420, step: 9,  horn: 610, exhaust: 'neon',    exhaustName: 'Magenta Plasma' },
  { id: 'formula_racer',   name: 'Emerald F1 Hauler',  tier: 'EPIC',      cost: 495, step: 9,  horn: 680, exhaust: 'fire',    exhaustName: 'F1 Afterburner' },
  { id: 'st_express',      name: 'ST Games Express',   tier: 'LEGENDARY', cost: 580, step: 8,  horn: 540, exhaust: 'cyber',   exhaustName: 'ST Electric Trail' },
  { id: 'armored_tank',    name: 'Armored Tank Bed',   tier: 'LEGENDARY', cost: 680, step: 7,  horn: 190, exhaust: 'green',   exhaustName: 'Tactical Smoke' },
  { id: 'space_rover',     name: 'Lunar Space Rover',  tier: 'LEGENDARY', cost: 790, step: 7,  horn: 720, exhaust: 'snow',    exhaustName: 'Starlight Thruster' },
  { id: 'golden_vip',      name: 'Golden VIP King',    tier: 'LEGENDARY', cost: 950, step: 6,  horn: 460, exhaust: 'gold',    exhaustName: 'Gold Coin Spray' }
];

window.VEHICLE_IMAGES = {};
window.VEHICLES.forEach(v => {
  const img = new Image(); img.src = `assets/cars/${v.id}.png`;
  const sil = new Image(); sil.src = `assets/cars/${v.id}_sil.png`;
  window.VEHICLE_IMAGES[v.id] = { img, sil };
});
