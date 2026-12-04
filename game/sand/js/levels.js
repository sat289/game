// 20 Handcrafted Levels with 10+ Obstacle Types + Endless Procedural Generator (Level 21+)
window.LEVELS = (() => {
  const presets = [
    // LEVEL 1: Classic Intro Drop
    {
      name: 'LEVEL 1', height: 540, target: 12, startBalls: 20, tutorial: true,
      pockets: [], ramps: [], bombs: [], pegs: [], turbines: [], keys: [],
      spikes: [], movers: [], gates: [], bumpers: [], switches: [], preCarved: []
    },
    // LEVEL 2: White Ball Pockets + Ramp + Golden Key
    {
      name: 'LEVEL 2', height: 820, target: 22, startBalls: 16, tutorial: true,
      pockets: [{ x: 108, y: 310, r: 44, count: 16 }, { x: 252, y: 520, r: 46, count: 18 }],
      ramps: [{ x1: 332, y1: 230, x2: 240, y2: 292, t: 16 }],
      bombs: [], pegs: [], turbines: [], keys: [{ x: 185, y: 690 }],
      spikes: [], movers: [], gates: [], bumpers: [], switches: [], preCarved: []
    },
    // LEVEL 3: Dual Ramps + First Multiplier Gate (+6)
    {
      name: 'LEVEL 3', height: 1020, target: 30, startBalls: 16, tutorial: false,
      pockets: [{ x: 102, y: 270, r: 42, count: 14 }, { x: 248, y: 530, r: 44, count: 16 }, { x: 112, y: 760, r: 44, count: 16 }],
      ramps: [{ x1: 42, y1: 350, x2: 205, y2: 435, t: 15 }, { x1: 325, y1: 580, x2: 170, y2: 670, t: 15 }],
      bombs: [], pegs: [], turbines: [], keys: [{ x: 275, y: 405 }],
      spikes: [], movers: [], gates: [{ x: 180, y: 880, w: 72, bonus: 6 }],
      bumpers: [], switches: [], preCarved: [{ type: 'circle', x: 180, y: 880, r: 46 }]
    },
    // LEVEL 4: V-Funnel Blue Bomb Gate + Plinko Pegs (Exact homage to original video!)
    {
      name: 'LEVEL 4', height: 1480, target: 44, startBalls: 24,
      pockets: [
        { x: 105, y: 245, r: 38, count: 14 }, { x: 255, y: 280, r: 38, count: 14 },
        { x: 180, y: 590, r: 44, count: 22 }, { x: 108, y: 1030, r: 40, count: 15 }, { x: 256, y: 1130, r: 40, count: 15 }
      ],
      ramps: [
        { x1: 48, y1: 400, x2: 165, y2: 500, t: 16, destructible: true },
        { x1: 312, y1: 400, x2: 195, y2: 500, t: 16, destructible: true },
        { x1: 40, y1: 690, x2: 195, y2: 750, t: 14 }
      ],
      bombs: [{ x: 180, y: 462, r: 24, blastR: 94 }],
      pegs: [
        { x: 110, y: 840, r: 12 }, { x: 180, y: 830, r: 12 }, { x: 250, y: 840, r: 12 },
        { x: 85, y: 895, r: 12 }, { x: 145, y: 895, r: 12 }, { x: 215, y: 895, r: 12 }, { x: 275, y: 895, r: 12 },
        { x: 115, y: 950, r: 12 }, { x: 180, y: 950, r: 12 }, { x: 245, y: 950, r: 12 },
        { x: 120, y: 1270, r: 12 }, { x: 180, y: 1255, r: 12 }, { x: 240, y: 1270, r: 12 }
      ],
      turbines: [], keys: [{ x: 268, y: 690 }],
      spikes: [], movers: [], gates: [], bumpers: [], switches: [],
      preCarved: [
        { type: 'rect', x: 52, y: 795, w: 256, h: 190 },
        { type: 'circle', x: 180, y: 455, r: 58 },
        { type: 'rect', x: 64, y: 1220, w: 232, h: 120 }
      ]
    },
    // LEVEL 5: Introducing RED DANGER SPIKES! (Dig carefully around them!)
    {
      name: 'LEVEL 5', height: 1180, target: 34, startBalls: 24,
      pockets: [{ x: 96, y: 310, r: 40, count: 16 }, { x: 264, y: 630, r: 42, count: 18 }, { x: 110, y: 940, r: 40, count: 16 }],
      ramps: [{ x1: 318, y1: 420, x2: 190, y2: 490, t: 15 }],
      bombs: [], pegs: [], turbines: [], keys: [{ x: 265, y: 310 }],
      spikes: [
        { x: 180, y: 460, w: 72, h: 18 },
        { x: 105, y: 760, w: 76, h: 18 },
        { x: 255, y: 980, w: 68, h: 18 }
      ],
      movers: [], gates: [], bumpers: [], switches: [],
      preCarved: [{ type: 'circle', x: 180, y: 460, r: 42 }]
    },
    // LEVEL 6: Rotating Turbine Mill + Bumpers
    {
      name: 'LEVEL 6', height: 1260, target: 40, startBalls: 24,
      pockets: [{ x: 255, y: 270, r: 42, count: 16 }, { x: 105, y: 660, r: 42, count: 18 }, { x: 255, y: 920, r: 44, count: 18 }],
      ramps: [{ x1: 38, y1: 320, x2: 175, y2: 390, t: 14 }, { x1: 322, y1: 720, x2: 185, y2: 790, t: 14 }],
      bombs: [], pegs: [],
      turbines: [{ x: 180, y: 500, r: 54, speed: 2.1 }, { x: 180, y: 1040, r: 52, speed: -2.4 }],
      keys: [{ x: 96, y: 495 }],
      spikes: [], movers: [], gates: [],
      bumpers: [{ x: 95, y: 840, r: 20 }, { x: 265, y: 840, r: 20 }],
      switches: [],
      preCarved: [{ type: 'circle', x: 180, y: 500, r: 66 }, { type: 'circle', x: 180, y: 1040, r: 64 }]
    },
    // LEVEL 7: Moving Sliding Platforms! (Time your drop!)
    {
      name: 'LEVEL 7', height: 1280, target: 38, startBalls: 24,
      pockets: [{ x: 105, y: 270, r: 40, count: 16 }, { x: 255, y: 620, r: 42, count: 18 }, { x: 180, y: 980, r: 44, count: 20 }],
      ramps: [], bombs: [], pegs: [], turbines: [], keys: [{ x: 265, y: 270 }],
      spikes: [{ x: 180, y: 780, w: 66, h: 18 }],
      movers: [
        { cx: 180, y: 440, w: 96, h: 14, range: 78, speed: 1.7, phase: 0 },
        { cx: 180, y: 850, w: 96, h: 14, range: 78, speed: 2.0, phase: 2.2 }
      ],
      gates: [{ x: 180, y: 1120, w: 74, bonus: 8 }],
      bumpers: [], switches: [],
      preCarved: [
        { type: 'rect', x: 46, y: 395, w: 268, h: 90 },
        { type: 'rect', x: 46, y: 805, w: 268, h: 90 }
      ]
    },
    // LEVEL 8: Switch Button & Locked Gate!
    {
      name: 'LEVEL 8', height: 1320, target: 42, startBalls: 26,
      pockets: [{ x: 100, y: 250, r: 40, count: 16 }, { x: 260, y: 680, r: 44, count: 20 }, { x: 115, y: 1020, r: 42, count: 18 }],
      ramps: [{ x1: 40, y1: 520, x2: 148, y2: 520, t: 16 }, { x1: 212, y1: 520, x2: 320, y2: 520, t: 16 }],
      bombs: [], pegs: [{ x: 130, y: 840, r: 12 }, { x: 230, y: 840, r: 12 }],
      turbines: [], keys: [{ x: 268, y: 420 }],
      spikes: [{ x: 258, y: 1090, w: 66, h: 18 }],
      movers: [], gates: [], bumpers: [],
      switches: [
        { bx: 265, by: 360, br: 20, gx1: 142, gy1: 520, gx2: 218, gy2: 520, open: false }
      ],
      preCarved: [{ type: 'circle', x: 265, y: 360, r: 34 }, { type: 'circle', x: 180, y: 520, r: 46 }]
    },
    // LEVEL 9: Twin Bombs + Bouncy Pinball Arena
    {
      name: 'LEVEL 9', height: 1420, target: 46, startBalls: 26,
      pockets: [
        { x: 100, y: 260, r: 40, count: 16 }, { x: 260, y: 260, r: 40, count: 16 },
        { x: 180, y: 740, r: 44, count: 22 }, { x: 105, y: 1120, r: 40, count: 16 }, { x: 255, y: 1120, r: 40, count: 16 }
      ],
      ramps: [
        { x1: 46, y1: 420, x2: 165, y2: 495, t: 16, destructible: true },
        { x1: 314, y1: 420, x2: 195, y2: 495, t: 16, destructible: true }
      ],
      bombs: [{ x: 180, y: 460, r: 23, blastR: 92 }],
      pegs: [{ x: 110, y: 920, r: 11 }, { x: 250, y: 920, r: 11 }],
      turbines: [], keys: [{ x: 180, y: 600 }],
      spikes: [{ x: 90, y: 620, w: 58, h: 16 }, { x: 270, y: 620, w: 58, h: 16 }],
      movers: [], gates: [],
      bumpers: [{ x: 120, y: 880, r: 22 }, { x: 240, y: 880, r: 22 }, { x: 180, y: 965, r: 24 }],
      switches: [],
      preCarved: [{ type: 'circle', x: 180, y: 455, r: 54 }, { type: 'rect', x: 56, y: 830, w: 248, h: 185 }]
    },
    // LEVEL 10: Spike Gauntlet & Multiplier Chute
    {
      name: 'LEVEL 10', height: 1460, target: 50, startBalls: 26,
      pockets: [
        { x: 96, y: 280, r: 40, count: 16 }, { x: 264, y: 520, r: 40, count: 18 },
        { x: 96, y: 780, r: 40, count: 18 }, { x: 264, y: 1060, r: 42, count: 20 }
      ],
      ramps: [
        { x1: 42, y1: 390, x2: 215, y2: 455, t: 15 },
        { x1: 318, y1: 640, x2: 145, y2: 705, t: 15 },
        { x1: 42, y1: 910, x2: 215, y2: 975, t: 15 }
      ],
      bombs: [], pegs: [], turbines: [], keys: [{ x: 180, y: 1240 }],
      spikes: [
        { x: 278, y: 360, w: 62, h: 18 },
        { x: 82, y: 610, w: 62, h: 18 },
        { x: 278, y: 880, w: 62, h: 18 }
      ],
      movers: [], gates: [{ x: 180, y: 1250, w: 74, bonus: 10 }],
      bumpers: [], switches: [],
      preCarved: [{ type: 'circle', x: 180, y: 1250, r: 48 }]
    },
    // LEVEL 11: Double Moving Bridges + Turbines
    {
      name: 'LEVEL 11', height: 1500, target: 52, startBalls: 26,
      pockets: [
        { x: 100, y: 260, r: 40, count: 16 }, { x: 260, y: 260, r: 40, count: 16 },
        { x: 180, y: 680, r: 46, count: 24 }, { x: 105, y: 1120, r: 42, count: 18 }, { x: 255, y: 1120, r: 42, count: 18 }
      ],
      ramps: [], bombs: [], pegs: [],
      turbines: [{ x: 115, y: 900, r: 46, speed: 2.4 }, { x: 245, y: 900, r: 46, speed: -2.4 }],
      keys: [{ x: 180, y: 900 }],
      spikes: [{ x: 180, y: 1320, w: 64, h: 18 }],
      movers: [
        { cx: 180, y: 455, w: 102, h: 14, range: 76, speed: 1.9, phase: 0 },
        { cx: 180, y: 545, w: 102, h: 14, range: 76, speed: 1.9, phase: 3.14 }
      ],
      gates: [], bumpers: [], switches: [],
      preCarved: [
        { type: 'rect', x: 46, y: 410, w: 268, h: 180 },
        { type: 'circle', x: 115, y: 900, r: 58 },
        { type: 'circle', x: 245, y: 900, r: 58 }
      ]
    },
    // LEVEL 12: Switch Vault + Bomb Cascade
    {
      name: 'LEVEL 12', height: 1540, target: 54, startBalls: 28,
      pockets: [
        { x: 100, y: 260, r: 40, count: 16 }, { x: 260, y: 260, r: 40, count: 16 },
        { x: 180, y: 650, r: 46, count: 24 }, { x: 105, y: 1160, r: 42, count: 18 }, { x: 255, y: 1160, r: 42, count: 18 }
      ],
      ramps: [
        { x1: 40, y1: 480, x2: 145, y2: 480, t: 16 }, { x1: 215, y1: 480, x2: 320, y2: 480, t: 16 },
        { x1: 48, y1: 880, x2: 168, y2: 960, t: 16, destructible: true },
        { x1: 312, y1: 880, x2: 192, y2: 960, t: 16, destructible: true }
      ],
      bombs: [{ x: 180, y: 920, r: 24, blastR: 96 }],
      pegs: [{ x: 120, y: 1340, r: 12 }, { x: 180, y: 1320, r: 12 }, { x: 240, y: 1340, r: 12 }],
      turbines: [], keys: [{ x: 96, y: 780 }],
      spikes: [{ x: 265, y: 760, w: 60, h: 18 }],
      movers: [], gates: [], bumpers: [],
      switches: [{ bx: 96, by: 380, br: 20, gx1: 140, gy1: 480, gx2: 220, gy2: 480, open: false }],
      preCarved: [{ type: 'circle', x: 96, y: 380, r: 34 }, { type: 'circle', x: 180, y: 915, r: 54 }]
    },
    // LEVEL 13: Plinko Pinball Skyscraper
    {
      name: 'LEVEL 13', height: 1580, target: 56, startBalls: 28,
      pockets: [
        { x: 105, y: 260, r: 40, count: 16 }, { x: 255, y: 260, r: 40, count: 16 },
        { x: 180, y: 840, r: 46, count: 24 }, { x: 180, y: 1360, r: 46, count: 24 }
      ],
      ramps: [], bombs: [],
      pegs: [
        { x: 95, y: 450, r: 12 }, { x: 180, y: 450, r: 12 }, { x: 265, y: 450, r: 12 },
        { x: 135, y: 520, r: 12 }, { x: 225, y: 520, r: 12 },
        { x: 95, y: 590, r: 12 }, { x: 180, y: 590, r: 12 }, { x: 265, y: 590, r: 12 },
        { x: 110, y: 1060, r: 12 }, { x: 180, y: 1060, r: 12 }, { x: 250, y: 1060, r: 12 },
        { x: 145, y: 1130, r: 12 }, { x: 215, y: 1130, r: 12 }
      ],
      turbines: [], keys: [{ x: 180, y: 660 }],
      spikes: [{ x: 80, y: 1220, w: 58, h: 18 }, { x: 280, y: 1220, w: 58, h: 18 }],
      movers: [], gates: [{ x: 180, y: 690, w: 72, bonus: 10 }],
      bumpers: [{ x: 110, y: 740, r: 20 }, { x: 250, y: 740, r: 20 }],
      switches: [],
      preCarved: [{ type: 'rect', x: 54, y: 410, w: 252, h: 320 }, { type: 'rect', x: 58, y: 1015, w: 244, h: 165 }]
    },
    // LEVEL 14: Dual Bombs & Hazard Canyon
    {
      name: 'LEVEL 14', height: 1580, target: 58, startBalls: 28,
      pockets: [
        { x: 100, y: 250, r: 40, count: 16 }, { x: 260, y: 250, r: 40, count: 16 },
        { x: 105, y: 720, r: 42, count: 18 }, { x: 255, y: 720, r: 42, count: 18 },
        { x: 180, y: 1240, r: 48, count: 24 }
      ],
      ramps: [
        { x1: 42, y1: 420, x2: 160, y2: 490, t: 15, destructible: true },
        { x1: 318, y1: 420, x2: 200, y2: 490, t: 15, destructible: true },
        { x1: 42, y1: 960, x2: 160, y2: 1030, t: 15, destructible: true },
        { x1: 318, y1: 960, x2: 200, y2: 1030, t: 15, destructible: true }
      ],
      bombs: [{ x: 180, y: 458, r: 23, blastR: 94 }, { x: 180, y: 998, r: 23, blastR: 94 }],
      pegs: [], turbines: [{ x: 180, y: 720, r: 48, speed: 2.5 }],
      keys: [{ x: 180, y: 580 }],
      spikes: [{ x: 80, y: 1410, w: 58, h: 18 }, { x: 280, y: 1410, w: 58, h: 18 }],
      movers: [], gates: [], bumpers: [], switches: [],
      preCarved: [
        { type: 'circle', x: 180, y: 455, r: 52 },
        { type: 'circle', x: 180, y: 720, r: 58 },
        { type: 'circle', x: 180, y: 995, r: 52 }
      ]
    },
    // LEVEL 15: Moving Spike & Switch Fortress
    {
      name: 'LEVEL 15', height: 1600, target: 60, startBalls: 30,
      pockets: [
        { x: 98, y: 260, r: 40, count: 16 }, { x: 262, y: 260, r: 40, count: 16 },
        { x: 180, y: 680, r: 46, count: 24 }, { x: 98, y: 1120, r: 42, count: 18 }, { x: 262, y: 1120, r: 42, count: 18 }
      ],
      ramps: [{ x1: 40, y1: 500, x2: 145, y2: 500, t: 16 }, { x1: 215, y1: 500, x2: 320, y2: 500, t: 16 }],
      bombs: [], pegs: [], turbines: [], keys: [{ x: 180, y: 1320 }],
      spikes: [{ x: 180, y: 920, w: 72, h: 18 }],
      movers: [{ cx: 180, y: 820, w: 100, h: 14, range: 78, speed: 2.2, phase: 0 }],
      gates: [{ x: 180, y: 1340, w: 76, bonus: 12 }],
      bumpers: [{ x: 100, y: 940, r: 22 }, { x: 260, y: 940, r: 22 }],
      switches: [{ bx: 265, by: 390, br: 20, gx1: 140, gy1: 500, gx2: 220, gy2: 500, open: false }],
      preCarved: [{ type: 'circle', x: 265, y: 390, r: 34 }, { type: 'rect', x: 46, y: 780, w: 268, h: 105 }]
    },
    // LEVEL 16: Triple Turbine Factory
    {
      name: 'LEVEL 16', height: 1620, target: 60, startBalls: 30,
      pockets: [
        { x: 105, y: 260, r: 40, count: 16 }, { x: 255, y: 260, r: 40, count: 16 },
        { x: 105, y: 780, r: 42, count: 18 }, { x: 255, y: 780, r: 42, count: 18 },
        { x: 180, y: 1340, r: 48, count: 24 }
      ],
      ramps: [{ x1: 42, y1: 920, x2: 155, y2: 980, t: 15 }, { x1: 318, y1: 920, x2: 205, y2: 980, t: 15 }],
      bombs: [], pegs: [],
      turbines: [
        { x: 180, y: 470, r: 54, speed: 2.5 },
        { x: 115, y: 1080, r: 46, speed: -2.6 },
        { x: 245, y: 1080, r: 46, speed: 2.6 }
      ],
      keys: [{ x: 180, y: 780 }],
      spikes: [{ x: 82, y: 610, w: 56, h: 18 }, { x: 278, y: 610, w: 56, h: 18 }],
      movers: [], gates: [], bumpers: [], switches: [],
      preCarved: [
        { type: 'circle', x: 180, y: 470, r: 66 },
        { type: 'circle', x: 115, y: 1080, r: 58 },
        { type: 'circle', x: 245, y: 1080, r: 58 }
      ]
    },
    // LEVEL 17: Laser-Precision Aim Challenge
    {
      name: 'LEVEL 17', height: 1620, target: 58, startBalls: 28,
      pockets: [
        { x: 96, y: 280, r: 40, count: 18 }, { x: 264, y: 560, r: 42, count: 18 },
        { x: 96, y: 880, r: 42, count: 18 }, { x: 264, y: 1180, r: 44, count: 20 }
      ],
      ramps: [{ x1: 180, y1: 220, x2: 180, y2: 460, t: 16 }],
      bombs: [], pegs: [{ x: 130, y: 1410, r: 12 }, { x: 230, y: 1410, r: 12 }],
      turbines: [], keys: [{ x: 264, y: 280 }],
      spikes: [
        { x: 180, y: 710, w: 72, h: 18 },
        { x: 180, y: 1030, w: 72, h: 18 },
        { x: 76, y: 1460, w: 56, h: 18 },
        { x: 284, y: 1460, w: 56, h: 18 }
      ],
      movers: [{ cx: 180, y: 1320, w: 94, h: 14, range: 74, speed: 2.3, phase: 1.2 }],
      gates: [{ x: 180, y: 1450, w: 70, bonus: 10 }],
      bumpers: [], switches: [],
      preCarved: [{ type: 'rect', x: 46, y: 1275, w: 268, h: 90 }]
    },
    // LEVEL 18: Bumper Bounce Chaos
    {
      name: 'LEVEL 18', height: 1640, target: 62, startBalls: 30,
      pockets: [
        { x: 100, y: 250, r: 40, count: 18 }, { x: 260, y: 250, r: 40, count: 18 },
        { x: 180, y: 780, r: 48, count: 24 }, { x: 100, y: 1220, r: 42, count: 18 }, { x: 260, y: 1220, r: 42, count: 18 }
      ],
      ramps: [
        { x1: 48, y1: 430, x2: 168, y2: 505, t: 16, destructible: true },
        { x1: 312, y1: 430, x2: 192, y2: 505, t: 16, destructible: true }
      ],
      bombs: [{ x: 180, y: 468, r: 24, blastR: 96 }],
      pegs: [], turbines: [], keys: [{ x: 180, y: 980 }],
      spikes: [{ x: 78, y: 1020, w: 56, h: 18 }, { x: 282, y: 1020, w: 56, h: 18 }],
      movers: [], gates: [{ x: 180, y: 1440, w: 76, bonus: 12 }],
      bumpers: [
        { x: 110, y: 630, r: 22 }, { x: 250, y: 630, r: 22 },
        { x: 180, y: 1010, r: 24 },
        { x: 115, y: 1360, r: 20 }, { x: 245, y: 1360, r: 20 }
      ],
      switches: [],
      preCarved: [{ type: 'circle', x: 180, y: 465, r: 54 }, { type: 'rect', x: 54, y: 585, w: 252, h: 100 }]
    },
    // LEVEL 19: Twin Switches + Mega Plinko
    {
      name: 'LEVEL 19', height: 1680, target: 64, startBalls: 30,
      pockets: [
        { x: 100, y: 250, r: 40, count: 18 }, { x: 260, y: 250, r: 40, count: 18 },
        { x: 180, y: 680, r: 46, count: 24 }, { x: 100, y: 1200, r: 42, count: 18 }, { x: 260, y: 1200, r: 42, count: 18 }
      ],
      ramps: [
        { x1: 40, y1: 480, x2: 145, y2: 480, t: 16 }, { x1: 215, y1: 480, x2: 320, y2: 480, t: 16 },
        { x1: 40, y1: 1020, x2: 145, y2: 1020, t: 16 }, { x1: 215, y1: 1020, x2: 320, y2: 1020, t: 16 }
      ],
      bombs: [],
      pegs: [
        { x: 105, y: 1360, r: 12 }, { x: 180, y: 1350, r: 12 }, { x: 255, y: 1360, r: 12 },
        { x: 142, y: 1425, r: 12 }, { x: 218, y: 1425, r: 12 }
      ],
      turbines: [{ x: 180, y: 840, r: 50, speed: -2.6 }],
      keys: [{ x: 265, y: 840 }],
      spikes: [{ x: 86, y: 840, w: 56, h: 18 }],
      movers: [], gates: [], bumpers: [],
      switches: [
        { bx: 265, by: 370, br: 20, gx1: 140, gy1: 480, gx2: 220, gy2: 480, open: false },
        { bx: 96, by: 910, br: 20, gx1: 140, gy1: 1020, gx2: 220, gy2: 1020, open: false }
      ],
      preCarved: [
        { type: 'circle', x: 265, y: 370, r: 34 },
        { type: 'circle', x: 180, y: 840, r: 62 },
        { type: 'circle', x: 96, y: 910, r: 34 },
        { type: 'rect', x: 58, y: 1315, w: 244, h: 155 }
      ]
    },
    // LEVEL 20: ST GAMES ULTIMATE BOSS FORTRESS
    {
      name: 'LEVEL 20', height: 1760, target: 70, startBalls: 32,
      pockets: [
        { x: 100, y: 250, r: 40, count: 18 }, { x: 260, y: 250, r: 40, count: 18 },
        { x: 180, y: 580, r: 46, count: 24 }, { x: 100, y: 1000, r: 42, count: 18 },
        { x: 260, y: 1000, r: 42, count: 18 }, { x: 180, y: 1420, r: 48, count: 26 }
      ],
      ramps: [
        { x1: 46, y1: 390, x2: 168, y2: 465, t: 16, destructible: true },
        { x1: 314, y1: 390, x2: 192, y2: 465, t: 16, destructible: true },
        { x1: 40, y1: 1180, x2: 145, y2: 1180, t: 16 },
        { x1: 215, y1: 1180, x2: 320, y2: 1180, t: 16 }
      ],
      bombs: [{ x: 180, y: 430, r: 24, blastR: 98 }],
      pegs: [
        { x: 105, y: 740, r: 12 }, { x: 180, y: 730, r: 12 }, { x: 255, y: 740, r: 12 },
        { x: 142, y: 800, r: 12 }, { x: 218, y: 800, r: 12 }
      ],
      turbines: [{ x: 180, y: 1000, r: 48, speed: 2.8 }],
      keys: [{ x: 180, y: 250 }],
      spikes: [{ x: 80, y: 1580, w: 58, h: 18 }, { x: 280, y: 1580, w: 58, h: 18 }],
      movers: [{ cx: 180, y: 1300, w: 96, h: 14, range: 76, speed: 2.4, phase: 0 }],
      gates: [{ x: 180, y: 1590, w: 76, bonus: 14 }],
      bumpers: [{ x: 105, y: 890, r: 20 }, { x: 255, y: 890, r: 20 }],
      switches: [{ bx: 266, by: 1095, br: 20, gx1: 140, gy1: 1180, gx2: 220, gy2: 1180, open: false }],
      preCarved: [
        { type: 'circle', x: 180, y: 425, r: 54 },
        { type: 'rect', x: 60, y: 695, w: 240, h: 150 },
        { type: 'circle', x: 180, y: 1000, r: 58 },
        { type: 'circle', x: 266, y: 1095, r: 34 },
        { type: 'rect', x: 46, y: 1255, w: 268, h: 90 }
      ]
    }
  ];

  // Endless Procedural Generator (Level 21+)
  function generateProcedural(num) {
    let seed = num * 9301 + 49297;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const sections = 4 + (num % 3);
    const height = 560 + sections * 310;
    const pockets = [], ramps = [], bombs = [], pegs = [], turbines = [], preCarved = [], keys = [];
    const spikes = [], movers = [], gates = [], bumpers = [], switches = [];
    let totalWhite = 0;

    for (let s = 0; s < sections; s++) {
      const y = 260 + s * 305;
      const mode = Math.floor(rand() * 5);
      if (mode === 0) {
        const left = rand() > 0.5;
        pockets.push({ x: left ? 104 : 256, y, r: 42, count: 18 });
        totalWhite += 18;
        ramps.push({ x1: left ? 320 : 40, y1: y + 50, x2: left ? 160 : 200, y2: y + 135, t: 15 });
        spikes.push({ x: left ? 270 : 90, y: y + 185, w: 60, h: 18 });
      } else if (mode === 1) {
        pockets.push({ x: 104, y: y - 40, r: 36, count: 14 }, { x: 256, y: y - 40, r: 36, count: 14 });
        totalWhite += 28;
        ramps.push({ x1: 46, y1: y + 55, x2: 168, y2: y + 130, t: 16, destructible: true });
        ramps.push({ x1: 314, y1: y + 55, x2: 192, y2: y + 130, t: 16, destructible: true });
        bombs.push({ x: 180, y: y + 96, r: 23, blastR: 94 });
        preCarved.push({ type: 'circle', x: 180, y: y + 92, r: 52 });
      } else if (mode === 2) {
        pockets.push({ x: 180, y: y - 35, r: 42, count: 18 });
        totalWhite += 18;
        turbines.push({ x: 180, y: y + 95, r: 50, speed: (rand() > 0.5 ? 1 : -1) * 2.6 });
        preCarved.push({ type: 'circle', x: 180, y: y + 95, r: 62 });
        bumpers.push({ x: 98, y: y + 185, r: 20 }, { x: 262, y: y + 185, r: 20 });
      } else if (mode === 3) {
        pockets.push({ x: 105, y: y - 35, r: 40, count: 16 });
        totalWhite += 16;
        movers.push({ cx: 180, y: y + 85, w: 96, h: 14, range: 76, speed: 2.0 + rand() * 0.6, phase: rand() * 6 });
        preCarved.push({ type: 'rect', x: 46, y: y + 40, w: 268, h: 90 });
        gates.push({ x: 180, y: y + 185, w: 72, bonus: 8 });
      } else {
        pockets.push({ x: 100, y: y - 30, r: 40, count: 18 });
        totalWhite += 18;
        ramps.push({ x1: 40, y1: y + 115, x2: 145, y2: y + 115, t: 16 }, { x1: 215, y1: y + 115, x2: 320, y2: y + 115, t: 16 });
        switches.push({ bx: 262, by: y + 15, br: 20, gx1: 140, gy1: y + 115, gx2: 220, gy2: y + 115, open: false });
        preCarved.push({ type: 'circle', x: 262, y: y + 15, r: 34 });
      }
    }
    keys.push({ x: 110 + rand() * 140, y: 340 + rand() * (height - 540) });
    const startBalls = 28;
    const target = Math.max(30, Math.floor((startBalls + totalWhite) * 0.54));
    return {
      name: `LEVEL ${num}`, height, target, startBalls, tutorial: false,
      pockets, ramps, bombs, pegs, turbines, keys, spikes, movers, gates, bumpers, switches, preCarved
    };
  }

  return {
    get(levelNum) {
      if (levelNum <= presets.length) return JSON.parse(JSON.stringify(presets[levelNum - 1]));
      return generateProcedural(levelNum);
    }
  };
})();
