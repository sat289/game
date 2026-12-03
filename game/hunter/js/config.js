/**
 * HAUNTED DORM v4 — ST GAMES (stgames.online)
 * Full Balance Tables: 7 3D Door Tiers, 8 3D Gun Tiers, 6 Bed Tiers & 5 Architecture Tabs!
 */
window.HDConfig = {
  SITE_NAME: "ST GAMES",
  SITE_URL: "stgames.online",
  TILE_SIZE: 64,
  COUNTDOWN_SECONDS: 30,
  REPAIR_SKILL_COOLDOWN: 20,
  REPAIR_SKILL_DURATION: 4.0,

  /**
   * PASTE YOUR FIREBASE REALTIME DATABASE CONFIG HERE
   * (Or enter it anytime inside the in-game Settings ⚙️ panel!)
   */
  
FIREBASE_CONFIG: {
  apiKey: "AIzaSyBz5M2fLne4c7Ghw1KNN8wVrlZdd8M",
  authDomain: "friendsgame-872f5.firebaseapp.com",
  databaseURL: "https://friendsgame-872f5-default-rtdb.firebaseio.com",
  projectId: "friendsgame-872f5",
  storageBucket: "friendsgame-872f5.firebasestorage.app",
  messagingSenderId: "522534013233",
  appId: "1:522534013233:web:f5faa6e6795023d0420810",
  measurementId: "G-PW5H3G97QR"
},

  CHARACTERS: [
    { id: 0, name: "Luna",   sprite: "survivor_1", perk: "Balanced Survivor" },
    { id: 1, name: "Aday",   sprite: "survivor_2", perk: "+10 Starting Gold" },
    { id: 2, name: "Randy",  sprite: "survivor_3", perk: "+10% 3D Door HP" },
    { id: 3, name: "Satish", sprite: "survivor_4", perk: "+12% 3D Gun Fire Rate" },
    { id: 4, name: "Jojo",   sprite: "survivor_5", perk: "25% Faster Repair Cooldown" },
    { id: 5, name: "Tarun",  sprite: "survivor_6", perk: "+15% Gold Coin Bonus" }
  ],

  BOT_NAMES: ["Aday Fraser", "Le Randy", "Gaffer Jojo", "Jack Vicky", "Trinesh", "Tarun", "Raja", "Balaji"],
  HUNTER_NAMES: ["Allaire Pete", "Dr. Hollow", "Night Warden", "Shadow Reaper"],

  BEDS: [
    { lv: 1, name: "Shabby Bed",   income: 1,   gold: 0,    power: 0,   reqDoor: 1, img: "bed_lv1" },
    { lv: 2, name: "Wood Bed",     income: 2,   gold: 25,   power: 0,   reqDoor: 1, img: "bed_lv1" },
    { lv: 3, name: "Warm Bed",     income: 4,   gold: 50,   power: 0,   reqDoor: 2, img: "bed_lv2" },
    { lv: 4, name: "Standard Bed", income: 8,   gold: 100,  power: 0,   reqDoor: 3, img: "bed_lv3" },
    { lv: 5, name: "Cozy Bed",     income: 16,  gold: 200,  power: 0,   reqDoor: 4, img: "bed_lv3" },
    { lv: 6, name: "Luxury Bed",   income: 32,  gold: 400,  power: 0,   reqDoor: 5, img: "bed_lv4" },
    { lv: 7, name: "Cyber Bed",    income: 64,  gold: 800,  power: 16,  reqDoor: 6, img: "bed_lv5" },
    { lv: 8, name: "Royal Bed",    income: 128, gold: 1600, power: 32,  reqDoor: 7, img: "bed_lv6" },
    { lv: 9, name: "Quantum Bed",  income: 256, gold: 3200, power: 64,  reqDoor: 8, img: "bed_lv6" }
  ],

  DOORS: [
    { lv: 1, name: "Wood Door",        hp: 85,    gold: 0,    power: 0,   img: "door_lv1" },
    { lv: 2, name: "Iron Door Lv1",    hp: 170,   gold: 16,   power: 0,   img: "door_lv2" },
    { lv: 3, name: "Iron Door Lv3",    hp: 340,   gold: 32,   power: 0,   img: "door_lv3" },
    { lv: 4, name: "Steel Door Lv1",   hp: 680,   gold: 64,   power: 0,   img: "door_lv4" },
    { lv: 5, name: "Steel Door Lv3",   hp: 1360,  gold: 128,  power: 0,   img: "door_lv4" },
    { lv: 6, name: "Steel Door Lv5",   hp: 2720,  gold: 256,  power: 0,   img: "door_lv5" },
    { lv: 7, name: "Fortress Gate",    hp: 5440,  gold: 512,  power: 16,  img: "door_lv6" },
    { lv: 8, name: "Titanium Gate",    hp: 10880, gold: 1024, power: 32,  img: "door_lv6" },
    { lv: 9, name: "Quantum Barrier",  hp: 21760, gold: 2048, power: 64,  img: "door_lv7" }
  ],

  TURRETS: [
    { lv: 1, name: "Broom Turret",     dmg: 7,   range: 275, rate: 1.0,  gold: 8,    power: 0,   img: "gun_lv1", base: "gun_base_1", bullet: "bullet_gold",   sfx: "turret_shoot", tracer: "#ffd166" },
    { lv: 2, name: "Twin Machine Gun", dmg: 15,  range: 295, rate: 1.2,  gold: 16,   power: 0,   img: "gun_lv2", base: "gun_base_1", bullet: "bullet_gold",   sfx: "turret_shoot", tracer: "#ffde7d" },
    { lv: 3, name: "Tri-Gatling Gun",  dmg: 30,  range: 315, rate: 1.35, gold: 32,   power: 0,   img: "gun_lv3", base: "gun_base_2", bullet: "bullet_gold",   sfx: "gun_cannon",   tracer: "#ffaa33" },
    { lv: 4, name: "Gold Autocannon",  dmg: 62,  range: 335, rate: 1.5,  gold: 64,   power: 0,   img: "gun_lv4", base: "gun_base_2", bullet: "bullet_gold",   sfx: "gun_cannon",   tracer: "#ff8822" },
    { lv: 5, name: "Plasma Cannon",    dmg: 125, range: 360, rate: 1.7,  gold: 128,  power: 0,   img: "gun_lv5", base: "gun_base_2", bullet: "bullet_cyan",   sfx: "gun_laser",    tracer: "#2ef2ff" },
    { lv: 6, name: "Laser Railgun",    dmg: 250, range: 390, rate: 1.95, gold: 256,  power: 16,  img: "gun_lv6", base: "gun_base_3", bullet: "bullet_cyan",   sfx: "gun_laser",    tracer: "#00f5ff" },
    { lv: 7, name: "Crimson Hypergun", dmg: 500, range: 420, rate: 2.2,  gold: 512,  power: 32,  img: "gun_lv7", base: "gun_base_3", bullet: "bullet_plasma", sfx: "gun_laser",    tracer: "#ff44cc" },
    { lv: 8, name: "ST Omega Quadgun", dmg: 980, range: 460, rate: 2.5,  gold: 1024, power: 64,  img: "gun_lv8", base: "gun_base_3", bullet: "bullet_plasma", sfx: "gun_laser",    tracer: "#ff3388" }
  ],

  CONSOLES: [
    { lv: 1, name: "Moldy Game Console", powerRate: 1,  gold: 200,  power: 0  },
    { lv: 2, name: "Retro Arcade",       powerRate: 2,  gold: 400,  power: 8  },
    { lv: 3, name: "Pro Gaming Rig",     powerRate: 4,  gold: 800,  power: 16 },
    { lv: 4, name: "Quantum Server",     powerRate: 8,  gold: 1600, power: 32 }
  ],

  // All 5 Architecture Tabs matching the real game!
  BUILDINGS: {
    // 1. Basics
    turret:         { id: "turret",         tab: "basics",   name: "Broom Turret",        img: "assets/guns/gun_lv1.png",             desc: "Attack: 7 | Auto-aiming 3D Gun",        gold: 8,    power: 0,   maxCount: 18 },
    console:        { id: "console",        tab: "basics",   name: "Moldy Game Console",  img: "assets/buildings/console.png",        desc: "Output: +1 Lightning Power/s",          gold: 200,  power: 0,   maxCount: 6 },
    repair_bench:   { id: "repair_bench",   tab: "basics",   name: "Repair Bench",        img: "assets/buildings/repair_bench.png",   desc: "Restores 2.5% Door HP every second",    gold: 64,   power: 0,   maxCount: 4 },
    // 2. Earn Gold Coins
    copper_mine:    { id: "copper_mine",    tab: "coins",    name: "Copper Mine",         img: "assets/buildings/copper_mine.png",    desc: "Generates +8 Gold Coins/s",             gold: 128,  power: 0,   maxCount: 4 },
    silver_mine:    { id: "silver_mine",    tab: "coins",    name: "Silver Mine",         img: "assets/buildings/silver_mine.png",    desc: "Generates +16 Gold Coins/s",            gold: 256,  power: 0,   maxCount: 3 },
    gold_mine:      { id: "gold_mine",      tab: "coins",    name: "Gold Mine",           img: "assets/buildings/gold_mine.png",      desc: "Generates +32 Gold Coins/s",            gold: 512,  power: 16,  maxCount: 3 },
    diamond_mine:   { id: "diamond_mine",   tab: "coins",    name: "Diamond Mine",        img: "assets/buildings/diamond_mine.png",   desc: "Generates +64 Gold Coins/s",            gold: 1024, power: 32,  maxCount: 2 },
    // 3. High Tech
    spell_catapult: { id: "spell_catapult", tab: "hightech", name: "Spell Catapult",      img: "assets/buildings/spell_catapult.png", desc: "Counter-stuns Dream Hunter for 2.8s",   gold: 0,    power: 32,  maxCount: 1 },
    energy_shield:  { id: "energy_shield",  tab: "hightech", name: "Energy Shield",       img: "assets/buildings/energy_shield.png",  desc: "3.8s invincible barrier at <35% HP",    gold: 0,    power: 32,  maxCount: 1 },
    atm:            { id: "atm",            tab: "hightech", name: "ATM",                 img: "assets/buildings/atm.png",            desc: "Guns steal Gold Coins on every hit",    gold: 0,    power: 64,  maxCount: 1 },
    fridge:         { id: "fridge",         tab: "hightech", name: "Refrigerator",        img: "assets/buildings/fridge.png",         desc: "Slows Dream Hunter attack speed -30%",  gold: 0,    power: 64,  maxCount: 1 },
    // 4. Cool Tech
    watchtower:     { id: "watchtower",     tab: "cooltech", name: "Watchtower",          img: "assets/buildings/watchtower.png",     desc: "Boosts all 3D Gun range +30%",          gold: 0,    power: 128, maxCount: 1 },
    accelerator:    { id: "accelerator",    tab: "cooltech", name: "Particle Accelerator",img: "assets/buildings/accelerator.png",    desc: "Boosts all 3D Gun fire speed +35%",     gold: 0,    power: 256, maxCount: 1 },
    thorns:         { id: "thorns",         tab: "cooltech", name: "Thorn Rage Core",     img: "assets/buildings/thorns.png",         desc: "Reflects 25% dmg & boosts close fire",  gold: 0,    power: 128, maxCount: 1 },
    // 5. Workshop (NEW!)
    ghost_trap:     { id: "ghost_trap",     tab: "workshop", name: "Cryo Ghost Trap",     img: "assets/buildings/ghost_trap.png",     desc: "Freezes Hunter in ice for 2.5s",        gold: 160,  power: 24,  maxCount: 1 },
    emp_coil:       { id: "emp_coil",       tab: "workshop", name: "EMP Disruptor",       img: "assets/buildings/emp_coil.png",       desc: "Cancels Hunter Berserk & slows 35%",    gold: 240,  power: 48,  maxCount: 1 },
    overclock_core: { id: "overclock_core", tab: "workshop", name: "Overclock Core",      img: "assets/buildings/overclock_core.png", desc: "Boosts all Power output by +50%",       gold: 300,  power: 32,  maxCount: 1 }
  },

  STORE_ITEMS: [
    { id: "perk_gold",   name: "Golden Pillow",     desc: "Start every match with +40 Gold",   cost: 40, img: "assets/ui/coin_icon.png" },
    { id: "perk_power",  name: "Pocket Generator",  desc: "Start every match with +16 Power",  cost: 50, img: "assets/ui/power_icon.png" },
    { id: "perk_door",   name: "Reinforced Hinges", desc: "All your 3D doors gain +25% HP",    cost: 60, img: "assets/doors/door_lv4.png" },
    { id: "perk_turret", name: "Turbo Barrels",     desc: "All your 3D guns deal +20% damage", cost: 80, img: "assets/guns/gun_lv4.png" }
  ],

  MISSIONS: [
    { id: 1, text: "1. Enter an empty room and go to bed" },
    { id: 2, text: '2. Upgrade "Wood Door"' },
    { id: 3, text: '3. Upgrade "Shabby Bed"' },
    { id: 4, text: '4. Build 2 "Broom Turret"' },
    { id: 5, text: '5. Upgrade "Standard Bed"' },
    { id: 6, text: '6. Build "Moldy Game Console"' },
    { id: 7, text: '7. Build "Repair Bench"' },
    { id: 8, text: "8. Defeat the Dream Hunter!" }
  ]
};
