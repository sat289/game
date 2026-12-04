// 20 Handcrafted Levels (All New Obstacles + Selective End V-Shape + 5 Biomes) + Daily Challenge + Time Rush + Bonus + Endless 21+
window.LEVELS = (() => {
  const emptyExtras = () => ({
    pockets: [], ramps: [], seesaws: [], cubes: [], pegs: [], bombs: [], keys: [],
    spikes: [], gates: [], bumpers: [], switches: [], preCarved: [],
    portals: [], fans: [], crates: [], heavyBalls: [], sprayers: [], colorGates: [],
    clayZones: [], iceZones: [], hasEndV: false
  });

  const rawPresets = [
    // LEVEL 1: Classic Intro Drop (NO end V-shape obstacle)
    {
      name: 'LEVEL 1', height: 520, target: 12, startBalls: 20, tutorial: true, hasEndV: false
    },
    // LEVEL 2: White Pockets + Ramp + Golden Key (NO end V-shape)
    {
      name: 'LEVEL 2', height: 800, target: 22, startBalls: 16, tutorial: true, hasEndV: false,
      pockets: [{ x: 108, y: 300, r: 44, count: 16 }, { x: 252, y: 510, r: 46, count: 18 }],
      ramps: [{ x1: 332, y1: 225, x2: 238, y2: 288, t: 16 }],
      keys: [{ x: 185, y: 675 }]
    },
    // LEVEL 3: Ball-Driven Rotating Seesaw + 3D Cubes (End V-shape ON)
    {
      name: 'LEVEL 3', height: 980, target: 28, startBalls: 22, hasEndV: true,
      pockets: [{ x: 180, y: 580, r: 46, count: 22 }, { x: 112, y: 800, r: 42, count: 16 }],
      ramps: [{ x1: 325, y1: 180, x2: 205, y2: 255, t: 15 }],
      seesaws: [{ x: 180, y: 400, r: 104, blades: 2 }],
      cubes: [{ x: 110, y: 170, s: 24 }, { x: 155, y: 140, s: 24 }],
      keys: [{ x: 265, y: 760 }],
      preCarved: [{ type: 'circle', x: 180, y: 400, r: 112 }]
    },
    // LEVEL 4: V-Funnel Blue Bomb Gate + Plinko Pegs (End V-shape ON)
    {
      name: 'LEVEL 4', height: 1380, target: 40, startBalls: 24, hasEndV: true,
      pockets: [
        { x: 105, y: 245, r: 38, count: 14 }, { x: 255, y: 275, r: 38, count: 14 },
        { x: 180, y: 580, r: 44, count: 22 }, { x: 112, y: 1020, r: 40, count: 16 }, { x: 252, y: 1100, r: 40, count: 16 }
      ],
      ramps: [
        { x1: 48, y1: 395, x2: 165, y2: 495, t: 16, destructible: true },
        { x1: 312, y1: 395, x2: 195, y2: 495, t: 16, destructible: true },
        { x1: 40, y1: 685, x2: 195, y2: 745, t: 14 }
      ],
      pegs: [
        { x: 110, y: 830, r: 12 }, { x: 180, y: 820, r: 12 }, { x: 250, y: 830, r: 12 },
        { x: 85, y: 885, r: 12 }, { x: 145, y: 885, r: 12 }, { x: 215, y: 885, r: 12 }, { x: 275, y: 885, r: 12 },
        { x: 115, y: 940, r: 12 }, { x: 180, y: 940, r: 12 }, { x: 245, y: 940, r: 12 }
      ],
      bombs: [{ x: 180, y: 458, r: 24, blastR: 94 }],
      keys: [{ x: 268, y: 685 }],
      preCarved: [{ type: 'rect', x: 52, y: 785, w: 256, h: 190 }, { type: 'circle', x: 180, y: 450, r: 58 }]
    },
    // LEVEL 5: TELEPORT PORTALS INTRO! (Solid barrier wall — drop into Blue Portal -> exit Orange Portal!)
    {
      name: 'LEVEL 5', height: 1160, target: 34, startBalls: 24, hasEndV: false,
      pockets: [{ x: 102, y: 240, r: 40, count: 16 }, { x: 258, y: 690, r: 46, count: 22 }, { x: 125, y: 940, r: 42, count: 16 }],
      ramps: [
        // Complete wall sealing the upper half! Must use Blue Portal!
        { x1: 24, y1: 470, x2: 336, y2: 470, t: 18 }
      ],
      portals: [{ bx: 106, by: 400, ox: 255, oy: 555, r: 26 }],
      keys: [{ x: 265, y: 310 }],
      preCarved: [{ type: 'circle', x: 106, y: 400, r: 40 }, { type: 'circle', x: 255, y: 555, r: 40 }]
    },
    // LEVEL 6 (Candy Land Biome): WIND FAN / BLOWER INTRO!
    {
      name: 'LEVEL 6', height: 1180, target: 36, startBalls: 24, hasEndV: true,
      pockets: [{ x: 96, y: 230, r: 38, count: 14 }, { x: 268, y: 460, r: 44, count: 22 }, { x: 106, y: 860, r: 44, count: 20 }],
      ramps: [{ x1: 325, y1: 585, x2: 175, y2: 660, t: 15 }],
      fans: [
        { x: 52, y: 420, dir: 1, range: 260, power: 480 },
        { x: 308, y: 780, dir: -1, range: 260, power: 480 }
      ],
      keys: [{ x: 270, y: 360 }],
      preCarved: [{ type: 'rect', x: 42, y: 375, w: 276, h: 110 }, { type: 'rect', x: 42, y: 735, w: 276, h: 110 }]
    },
    // LEVEL 7: BREAKABLE WOODEN CRATES & GIANT HEAVY BALL!
    {
      name: 'LEVEL 7', height: 1200, target: 36, startBalls: 24, hasEndV: false,
      pockets: [{ x: 180, y: 520, r: 44, count: 20 }, { x: 110, y: 920, r: 44, count: 20 }, { x: 255, y: 920, r: 40, count: 16 }],
      ramps: [
        { x1: 30, y1: 350, x2: 148, y2: 350, t: 16 }, { x1: 212, y1: 350, x2: 330, y2: 350, t: 16 },
        { x1: 30, y1: 710, x2: 148, y2: 710, t: 16 }, { x1: 212, y1: 710, x2: 330, y2: 710, t: 16 }
      ],
      crates: [
        { x: 180, y: 350, s: 56, hp: 5 },
        { x: 180, y: 710, s: 56, hp: 5 }
      ],
      heavyBalls: [{ x: 180, y: 105 }],
      keys: [{ x: 265, y: 520 }],
      preCarved: [{ type: 'circle', x: 180, y: 350, r: 44 }, { type: 'circle', x: 180, y: 710, r: 44 }]
    },
    // LEVEL 8: SWITCH BUTTON & LOCKED GATE (Fixed & Super Responsive!)
    {
      name: 'LEVEL 8', height: 1280, target: 40, startBalls: 26, hasEndV: true,
      pockets: [{ x: 100, y: 245, r: 40, count: 16 }, { x: 255, y: 690, r: 46, count: 22 }, { x: 118, y: 1010, r: 42, count: 18 }],
      ramps: [{ x1: 32, y1: 520, x2: 142, y2: 520, t: 16 }, { x1: 218, y1: 520, x2: 328, y2: 520, t: 16 }],
      pegs: [{ x: 130, y: 840, r: 12 }, { x: 230, y: 840, r: 12 }],
      keys: [{ x: 268, y: 420 }],
      switches: [{ bx: 262, by: 340, br: 22, gx1: 140, gy1: 520, gx2: 220, gy2: 520, open: false }],
      preCarved: [{ type: 'circle', x: 262, y: 340, r: 40 }, { type: 'circle', x: 180, y: 520, r: 46 }]
    },
    // LEVEL 9: PAINT SPRAYER & COLOR GATE INTRO!
    {
      name: 'LEVEL 9', height: 1260, target: 40, startBalls: 26, hasEndV: false,
      pockets: [{ x: 102, y: 250, r: 40, count: 16 }, { x: 180, y: 760, r: 46, count: 24 }, { x: 258, y: 1020, r: 42, count: 16 }],
      ramps: [{ x1: 32, y1: 540, x2: 138, y2: 540, t: 16 }, { x1: 222, y1: 540, x2: 328, y2: 540, t: 16 }],
      sprayers: [{ x: 262, y: 355, color: '#22c55e', radius: 48 }],
      colorGates: [{ x1: 136, y1: 540, x2: 224, y2: 540, color: '#22c55e', open: false }],
      keys: [{ x: 96, y: 675 }],
      preCarved: [{ type: 'circle', x: 262, y: 355, r: 44 }, { type: 'circle', x: 180, y: 540, r: 44 }]
    },
    // LEVEL 10: MULTI-LAYER HARD CLAY (2 Swipes!) + SLIPPERY ICE!
    {
      name: 'LEVEL 10', height: 1320, target: 42, startBalls: 26, hasEndV: true,
      pockets: [{ x: 105, y: 260, r: 40, count: 16 }, { x: 255, y: 680, r: 46, count: 22 }, { x: 180, y: 1080, r: 46, count: 22 }],
      ramps: [{ x1: 36, y1: 500, x2: 225, y2: 565, t: 15 }, { x1: 324, y1: 840, x2: 140, y2: 910, t: 15 }],
      clayZones: [
        { x: 24, y: 360, w: 312, h: 95 },
        { x: 24, y: 745, w: 312, h: 80 }
      ],
      iceZones: [
        { x: 32, y: 485, w: 296, h: 110 },
        { x: 32, y: 830, w: 296, h: 105 }
      ],
      keys: [{ x: 265, y: 260 }],
      preCarved: [{ type: 'rect', x: 40, y: 490, w: 280, h: 95 }]
    },
    // LEVEL 11 (Arctic Ice Biome): Ice Slide + Seesaw + Portals
    {
      name: 'LEVEL 11', height: 1400, target: 46, startBalls: 28, hasEndV: false,
      pockets: [{ x: 100, y: 240, r: 40, count: 16 }, { x: 260, y: 690, r: 44, count: 22 }, { x: 112, y: 1140, r: 44, count: 20 }],
      ramps: [{ x1: 24, y1: 530, x2: 336, y2: 530, t: 18 }],
      portals: [{ bx: 262, by: 460, ox: 104, oy: 615, r: 26 }],
      seesaws: [{ x: 180, y: 920, r: 98, blades: 4 }],
      iceZones: [{ x: 30, y: 180, w: 300, h: 140 }],
      keys: [{ x: 100, y: 420 }],
      preCarved: [{ type: 'circle', x: 262, y: 460, r: 40 }, { type: 'circle', x: 104, y: 615, r: 40 }, { type: 'circle', x: 180, y: 920, r: 106 }]
    },
    // LEVEL 12: Wind Fan + Heavy Crate Smash + Spikes
    {
      name: 'LEVEL 12', height: 1420, target: 46, startBalls: 28, hasEndV: true,
      pockets: [{ x: 256, y: 310, r: 42, count: 18 }, { x: 105, y: 740, r: 44, count: 20 }, { x: 255, y: 1120, r: 44, count: 20 }],
      ramps: [{ x1: 30, y1: 560, x2: 146, y2: 560, t: 16 }, { x1: 214, y1: 560, x2: 330, y2: 560, t: 16 }],
      fans: [{ x: 52, y: 360, dir: 1, range: 250, power: 470 }],
      crates: [{ x: 180, y: 560, s: 56, hp: 5 }],
      heavyBalls: [{ x: 120, y: 110 }],
      spikes: [{ x: 265, y: 880, w: 64, h: 18 }],
      keys: [{ x: 96, y: 1060 }],
      preCarved: [{ type: 'rect', x: 42, y: 315, w: 276, h: 100 }, { type: 'circle', x: 180, y: 560, r: 44 }]
    },
    // LEVEL 13: Cube Grid + Bumpers + Bonus Gate
    {
      name: 'LEVEL 13', height: 1440, target: 48, startBalls: 26, hasEndV: false,
      pockets: [{ x: 180, y: 130, r: 38, count: 16 }, { x: 265, y: 580, r: 42, count: 18 }, { x: 100, y: 820, r: 42, count: 18 }, { x: 180, y: 1200, r: 46, count: 22 }],
      cubes: [
        { x: 155, y: 265, s: 22 }, { x: 205, y: 265, s: 22 }, { x: 255, y: 265, s: 22 },
        { x: 130, y: 315, s: 22 }, { x: 180, y: 315, s: 22 }, { x: 230, y: 315, s: 22 },
        { x: 105, y: 365, s: 22 }, { x: 155, y: 365, s: 22 }, { x: 205, y: 365, s: 22 }
      ],
      bumpers: [{ x: 110, y: 1010, r: 22 }, { x: 250, y: 1010, r: 22 }],
      gates: [{ x: 180, y: 1010, w: 72, bonus: 10 }],
      keys: [{ x: 125, y: 560 }],
      preCarved: [{ type: 'rect', x: 56, y: 960, w: 248, h: 110 }]
    },
    // LEVEL 14: Dual Paint Gates + Clay Layer
    {
      name: 'LEVEL 14', height: 1460, target: 50, startBalls: 28, hasEndV: true,
      pockets: [{ x: 100, y: 250, r: 40, count: 16 }, { x: 258, y: 690, r: 44, count: 22 }, { x: 180, y: 1180, r: 46, count: 24 }],
      ramps: [
        { x1: 30, y1: 500, x2: 138, y2: 500, t: 16 }, { x1: 222, y1: 500, x2: 330, y2: 500, t: 16 },
        { x1: 30, y1: 980, x2: 138, y2: 980, t: 16 }, { x1: 222, y1: 980, x2: 330, y2: 980, t: 16 }
      ],
      sprayers: [
        { x: 262, y: 335, color: '#22c55e', radius: 48 },
        { x: 96, y: 815, color: '#ec4899', radius: 48 }
      ],
      colorGates: [
        { x1: 136, y1: 500, x2: 224, y2: 500, color: '#22c55e', open: false },
        { x1: 136, y1: 980, x2: 224, y2: 980, color: '#ec4899', open: false }
      ],
      clayZones: [{ x: 24, y: 575, w: 312, h: 75 }],
      keys: [{ x: 180, y: 740 }],
      preCarved: [
        { type: 'circle', x: 262, y: 335, r: 42 }, { type: 'circle', x: 180, y: 500, r: 42 },
        { type: 'circle', x: 96, y: 815, r: 42 }, { type: 'circle', x: 180, y: 980, r: 42 }
      ]
    },
    // LEVEL 15: Bomb + Portal + Seesaw Finale (Arctic Boss)
    {
      name: 'LEVEL 15', height: 1520, target: 54, startBalls: 30, hasEndV: false,
      pockets: [
        { x: 100, y: 240, r: 40, count: 16 }, { x: 260, y: 240, r: 40, count: 16 },
        { x: 180, y: 620, r: 46, count: 24 }, { x: 180, y: 1260, r: 48, count: 24 }
      ],
      ramps: [
        { x1: 46, y1: 390, x2: 168, y2: 465, t: 16, destructible: true },
        { x1: 314, y1: 390, x2: 192, y2: 465, t: 16, destructible: true },
        { x1: 24, y1: 810, x2: 336, y2: 810, t: 18 }
      ],
      bombs: [{ x: 180, y: 428, r: 24, blastR: 96 }],
      portals: [{ bx: 102, by: 745, ox: 255, oy: 890, r: 26 }],
      seesaws: [{ x: 180, y: 1070, r: 100, blades: 2 }],
      keys: [{ x: 265, y: 730 }],
      preCarved: [
        { type: 'circle', x: 180, y: 425, r: 54 },
        { type: 'circle', x: 102, y: 745, r: 40 },
        { type: 'circle', x: 255, y: 890, r: 40 },
        { type: 'circle', x: 180, y: 1070, r: 108 }
      ]
    },
    // LEVEL 16 (Volcano Biome): Hard Clay Canyon + Fans
    {
      name: 'LEVEL 16', height: 1500, target: 52, startBalls: 28, hasEndV: true,
      pockets: [{ x: 100, y: 250, r: 40, count: 16 }, { x: 262, y: 610, r: 44, count: 22 }, { x: 105, y: 1060, r: 44, count: 22 }, { x: 255, y: 1290, r: 42, count: 18 }],
      fans: [{ x: 52, y: 480, dir: 1, range: 260, power: 500 }, { x: 308, y: 920, dir: -1, range: 260, power: 500 }],
      clayZones: [{ x: 24, y: 315, w: 312, h: 80 }, { x: 24, y: 735, w: 312, h: 85 }],
      spikes: [{ x: 180, y: 1210, w: 66, h: 18 }],
      keys: [{ x: 268, y: 460 }],
      preCarved: [{ type: 'rect', x: 42, y: 435, w: 276, h: 100 }, { type: 'rect', x: 42, y: 875, w: 276, h: 100 }]
    },
    // LEVEL 17: Heavy Ball Double Crate Tower
    {
      name: 'LEVEL 17', height: 1500, target: 54, startBalls: 28, hasEndV: false,
      pockets: [{ x: 100, y: 260, r: 40, count: 16 }, { x: 260, y: 260, r: 40, count: 16 }, { x: 180, y: 740, r: 46, count: 24 }, { x: 180, y: 1220, r: 48, count: 24 }],
      ramps: [
        { x1: 30, y1: 500, x2: 146, y2: 500, t: 16 }, { x1: 214, y1: 500, x2: 330, y2: 500, t: 16 },
        { x1: 30, y1: 990, x2: 146, y2: 990, t: 16 }, { x1: 214, y1: 990, x2: 330, y2: 990, t: 16 }
      ],
      crates: [{ x: 180, y: 500, s: 58, hp: 6 }, { x: 180, y: 990, s: 58, hp: 6 }],
      heavyBalls: [{ x: 180, y: 110 }],
      bumpers: [{ x: 105, y: 870, r: 22 }, { x: 255, y: 870, r: 22 }],
      keys: [{ x: 180, y: 620 }],
      preCarved: [{ type: 'circle', x: 180, y: 500, r: 44 }, { type: 'circle', x: 180, y: 990, r: 44 }]
    },
    // LEVEL 18: Switch + Portal + Ice Gauntlet
    {
      name: 'LEVEL 18', height: 1540, target: 56, startBalls: 30, hasEndV: true,
      pockets: [{ x: 100, y: 240, r: 40, count: 16 }, { x: 260, y: 690, r: 44, count: 22 }, { x: 180, y: 1260, r: 48, count: 24 }],
      ramps: [
        { x1: 32, y1: 500, x2: 140, y2: 500, t: 16 }, { x1: 220, y1: 500, x2: 328, y2: 500, t: 16 },
        { x1: 24, y1: 920, x2: 336, y2: 920, t: 18 }
      ],
      switches: [{ bx: 262, by: 340, br: 22, gx1: 138, gy1: 500, gx2: 222, gy2: 500, open: false }],
      portals: [{ bx: 100, by: 855, ox: 260, oy: 1005, r: 26 }],
      iceZones: [{ x: 30, y: 560, w: 300, h: 140 }],
      keys: [{ x: 262, y: 840 }],
      preCarved: [
        { type: 'circle', x: 262, y: 340, r: 40 }, { type: 'circle', x: 180, y: 500, r: 44 },
        { type: 'circle', x: 100, y: 855, r: 40 }, { type: 'circle', x: 260, y: 1005, r: 40 }
      ]
    },
    // LEVEL 19: Paint + Bomb + Plinko Madness
    {
      name: 'LEVEL 19', height: 1580, target: 58, startBalls: 30, hasEndV: false,
      pockets: [{ x: 100, y: 240, r: 40, count: 16 }, { x: 260, y: 240, r: 40, count: 16 }, { x: 180, y: 840, r: 46, count: 24 }, { x: 180, y: 1340, r: 48, count: 26 }],
      ramps: [
        { x1: 46, y1: 380, x2: 166, y2: 455, t: 16, destructible: true },
        { x1: 314, y1: 380, x2: 194, y2: 455, t: 16, destructible: true },
        { x1: 30, y1: 1050, x2: 138, y2: 1050, t: 16 }, { x1: 222, y1: 1050, x2: 330, y2: 1050, t: 16 }
      ],
      bombs: [{ x: 180, y: 420, r: 24, blastR: 96 }],
      pegs: [
        { x: 105, y: 600, r: 12 }, { x: 180, y: 590, r: 12 }, { x: 255, y: 600, r: 12 },
        { x: 140, y: 660, r: 12 }, { x: 220, y: 660, r: 12 }
      ],
      sprayers: [{ x: 262, y: 915, color: '#22c55e', radius: 48 }],
      colorGates: [{ x1: 136, y1: 1050, x2: 224, y2: 1050, color: '#22c55e', open: false }],
      keys: [{ x: 96, y: 915 }],
      preCarved: [
        { type: 'circle', x: 180, y: 418, r: 54 }, { type: 'rect', x: 58, y: 555, w: 244, h: 150 },
        { type: 'circle', x: 262, y: 915, r: 44 }, { type: 'circle', x: 180, y: 1050, r: 44 }
      ]
    },
    // LEVEL 20: ULTIMATE BOSS (All Mechanics Combined!)
    {
      name: 'LEVEL 20', height: 1700, target: 66, startBalls: 32, hasEndV: true,
      pockets: [
        { x: 100, y: 240, r: 40, count: 18 }, { x: 260, y: 240, r: 40, count: 18 },
        { x: 180, y: 650, r: 46, count: 24 }, { x: 256, y: 1120, r: 44, count: 20 }, { x: 180, y: 1480, r: 48, count: 26 }
      ],
      ramps: [
        { x1: 46, y1: 385, x2: 168, y2: 460, t: 16, destructible: true },
        { x1: 314, y1: 385, x2: 192, y2: 460, t: 16, destructible: true },
        { x1: 24, y1: 920, x2: 336, y2: 920, t: 18 }
      ],
      bombs: [{ x: 180, y: 425, r: 24, blastR: 98 }],
      portals: [{ bx: 100, by: 855, ox: 256, oy: 1000, r: 26 }],
      seesaws: [{ x: 180, y: 1290, r: 100, blades: 4 }],
      fans: [{ x: 52, y: 740, dir: 1, range: 240, power: 460 }],
      clayZones: [{ x: 24, y: 515, w: 312, h: 75 }],
      gates: [{ x: 180, y: 1580, w: 74, bonus: 12 }],
      keys: [{ x: 180, y: 240 }],
      preCarved: [
        { type: 'circle', x: 180, y: 420, r: 54 }, { type: 'circle', x: 100, y: 855, r: 40 },
        { type: 'circle', x: 256, y: 1000, r: 40 }, { type: 'circle', x: 180, y: 1290, r: 108 }
      ]
    }
  ];

  function hydrate(obj) {
    return Object.assign(emptyExtras(), JSON.parse(JSON.stringify(obj)));
  }

  function buildSeededLevel(seedNum, label, sectionsCount = 4, extras = {}) {
    let seed = seedNum * 9301 + 49297;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const lvl = emptyExtras();
    lvl.name = label;
    lvl.height = 520 + sectionsCount * 305;
    lvl.startBalls = 26;
    lvl.hasEndV = (seedNum % 2 === 0);
    let totalWhite = 0;

    for (let s = 0; s < sectionsCount; s++) {
      const y = 250 + s * 300;
      const mode = Math.floor(rand() * 7);
      if (mode === 0) {
        const left = rand() > 0.5;
        lvl.pockets.push({ x: left ? 104 : 256, y, r: 42, count: 18 }); totalWhite += 18;
        lvl.ramps.push({ x1: left ? 320 : 40, y1: y + 55, x2: left ? 160 : 200, y2: y + 140, t: 15 });
        lvl.cubes.push({ x: left ? 250 : 110, y: y + 165, s: 22 });
      } else if (mode === 1) {
        lvl.pockets.push({ x: 104, y: y - 35, r: 36, count: 14 }, { x: 256, y: y - 35, r: 36, count: 14 }); totalWhite += 28;
        lvl.ramps.push({ x1: 46, y1: y + 55, x2: 168, y2: y + 130, t: 16, destructible: true }, { x1: 314, y1: y + 55, x2: 192, y2: y + 130, t: 16, destructible: true });
        lvl.bombs.push({ x: 180, y: y + 96, r: 23, blastR: 94 });
        lvl.preCarved.push({ type: 'circle', x: 180, y: y + 92, r: 52 });
      } else if (mode === 2) {
        lvl.pockets.push({ x: 180, y: y - 45, r: 42, count: 18 }); totalWhite += 18;
        lvl.seesaws.push({ x: 180, y: y + 100, r: 96, blades: rand() > 0.5 ? 4 : 2 });
        lvl.preCarved.push({ type: 'circle', x: 180, y: y + 100, r: 104 });
      } else if (mode === 3) {
        lvl.pockets.push({ x: 105, y: y - 30, r: 40, count: 18 }); totalWhite += 18;
        lvl.ramps.push({ x1: 24, y1: y + 125, x2: 336, y2: y + 125, t: 18 });
        lvl.portals.push({ bx: 102, by: y + 60, ox: 258, oy: y + 195, r: 26 });
        lvl.preCarved.push({ type: 'circle', x: 102, y: y + 60, r: 40 }, { type: 'circle', x: 258, y: y + 195, r: 40 });
      } else if (mode === 4) {
        const dir = rand() > 0.5 ? 1 : -1;
        lvl.pockets.push({ x: dir === 1 ? 260 : 100, y: y + 70, r: 42, count: 20 }); totalWhite += 20;
        lvl.fans.push({ x: dir === 1 ? 52 : 308, y: y + 60, dir, range: 250, power: 480 });
        lvl.preCarved.push({ type: 'rect', x: 42, y: y + 15, w: 276, h: 100 });
      } else if (mode === 5) {
        lvl.pockets.push({ x: 180, y: y - 35, r: 42, count: 18 }); totalWhite += 18;
        lvl.ramps.push({ x1: 30, y1: y + 105, x2: 146, y2: y + 105, t: 16 }, { x1: 214, y1: y + 105, x2: 330, y2: y + 105, t: 16 });
        lvl.crates.push({ x: 180, y: y + 105, s: 56, hp: 5 });
        lvl.preCarved.push({ type: 'circle', x: 180, y: y + 105, r: 44 });
      } else {
        lvl.pockets.push({ x: 100, y: y - 30, r: 40, count: 18 }); totalWhite += 18;
        lvl.ramps.push({ x1: 32, y1: y + 115, x2: 140, y2: y + 115, t: 16 }, { x1: 220, y1: y + 115, x2: 328, y2: y + 115, t: 16 });
        lvl.switches.push({ bx: 262, by: y + 15, br: 22, gx1: 138, gy1: y + 115, gx2: 222, gy2: y + 115, open: false });
        lvl.preCarved.push({ type: 'circle', x: 262, y: y + 15, r: 40 });
      }
      if (s === 1 && rand() > 0.45) lvl.clayZones.push({ x: 24, y: y + 145, w: 312, h: 68 });
      if (s === 2 && rand() > 0.45) lvl.iceZones.push({ x: 30, y: y + 10, w: 300, h: 110 });
    }
    lvl.keys.push({ x: 110 + rand() * 140, y: 340 + rand() * (lvl.height - 540) });
    lvl.target = Math.max(26, Math.floor((lvl.startBalls + totalWhite) * 0.52));
    return Object.assign(lvl, extras);
  }

  return {
    get(levelNum) {
      if (levelNum <= rawPresets.length) return hydrate(rawPresets[levelNum - 1]);
      return buildSeededLevel(levelNum, `LEVEL ${levelNum}`, 4 + (levelNum % 2));
    },
    getDaily() {
      const now = new Date();
      const key = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
      const lvl = buildSeededLevel(key % 99991, 'DAILY CHALLENGE', 3, { isDaily: true, dailyKey: String(key) });
      lvl.keys = [];
      return lvl;
    },
    getTimeRush() {
      const seed = Math.floor(Math.random() * 9000) + 100;
      const lvl = buildSeededLevel(seed, 'TIME RUSH (20s)', 2, { isRush: true, rushLimit: 20, hasEndV: false });
      lvl.keys = [];
      lvl.target = Math.min(26, lvl.target);
      return lvl;
    },
    getBonus() {
      return hydrate({
        name: 'BONUS LEVEL', isBonus: true, height: 1380, target: 18, startBalls: 14, hasEndV: false,
        pockets: [
          { x: 250, y: 250, r: 42, count: 14 }, { x: 110, y: 450, r: 44, count: 16 },
          { x: 245, y: 650, r: 44, count: 16 }, { x: 115, y: 850, r: 44, count: 16 },
          { x: 220, y: 1040, r: 44, count: 16 }, { x: 180, y: 1220, r: 46, count: 18 }
        ]
      });
    }
  };
})();
