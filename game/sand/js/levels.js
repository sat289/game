// 20 Handcrafted Levels (with Ball-Driven Seesaws, 3D Cubes, Ramps, Bombs, Pegs, Keys, Spikes, Switches) + Bonus Coin Mode + Endless 21+
window.LEVELS = (() => {
  const presets = [
    // LEVEL 1: Classic Intro
    {
      name: 'LEVEL 1', height: 540, target: 12, startBalls: 20, tutorial: true,
      pockets: [], ramps: [], seesaws: [], cubes: [], pegs: [], bombs: [], keys: [], spikes: [], gates: [], bumpers: [], switches: [], preCarved: []
    },
    // LEVEL 2: White Pockets + Angled Ramp + Key
    {
      name: 'LEVEL 2', height: 820, target: 22, startBalls: 16, tutorial: true,
      pockets: [{ x: 108, y: 310, r: 44, count: 16 }, { x: 252, y: 520, r: 46, count: 18 }],
      ramps: [{ x1: 332, y1: 230, x2: 240, y2: 292, t: 16 }],
      seesaws: [], cubes: [], pegs: [], bombs: [], keys: [{ x: 185, y: 690 }], spikes: [], gates: [], bumpers: [], switches: [], preCarved: []
    },
    // LEVEL 3: Ball-Driven Rotating Seesaw Intro! (Rotates ONLY when balls fall on it!)
    {
      name: 'LEVEL 3', height: 980, target: 28, startBalls: 22,
      pockets: [{ x: 180, y: 580, r: 46, count: 22 }, { x: 112, y: 800, r: 42, count: 16 }],
      ramps: [{ x1: 325, y1: 180, x2: 205, y2: 255, t: 15 }],
      seesaws: [{ x: 180, y: 400, r: 104, blades: 2 }],
      cubes: [{ x: 110, y: 170, s: 24 }, { x: 155, y: 140, s: 24 }],
      pegs: [], bombs: [], keys: [{ x: 265, y: 760 }], spikes: [], gates: [], bumpers: [], switches: [],
      preCarved: [{ type: 'circle', x: 180, y: 400, r: 112 }]
    },
    // LEVEL 4: V-Funnel Blue Bomb Gate + Plinko Pegs
    {
      name: 'LEVEL 4', height: 1440, target: 42, startBalls: 24,
      pockets: [
        { x: 105, y: 245, r: 38, count: 14 }, { x: 255, y: 280, r: 38, count: 14 },
        { x: 180, y: 590, r: 44, count: 22 }, { x: 108, y: 1030, r: 40, count: 15 }, { x: 256, y: 1130, r: 40, count: 15 }
      ],
      ramps: [
        { x1: 48, y1: 400, x2: 165, y2: 500, t: 16, destructible: true },
        { x1: 312, y1: 400, x2: 195, y2: 500, t: 16, destructible: true },
        { x1: 40, y1: 690, x2: 195, y2: 750, t: 14 }
      ],
      seesaws: [], cubes: [],
      pegs: [
        { x: 110, y: 840, r: 12 }, { x: 180, y: 830, r: 12 }, { x: 250, y: 840, r: 12 },
        { x: 85, y: 895, r: 12 }, { x: 145, y: 895, r: 12 }, { x: 215, y: 895, r: 12 }, { x: 275, y: 895, r: 12 },
        { x: 115, y: 950, r: 12 }, { x: 180, y: 950, r: 12 }, { x: 245, y: 950, r: 12 }
      ],
      bombs: [{ x: 180, y: 462, r: 24, blastR: 94 }],
      keys: [{ x: 268, y: 690 }], spikes: [], gates: [], bumpers: [], switches: [],
      preCarved: [{ type: 'rect', x: 52, y: 795, w: 256, h: 190 }, { type: 'circle', x: 180, y: 455, r: 58 }]
    },
    // LEVEL 5: Exact Video_1 Level 6 Homage! (3D Cubes + Big Ball-Driven Seesaw + Zig-Zag Ramps + Key)
    {
      name: 'LEVEL 5', height: 1380, target: 36, startBalls: 24,
      pockets: [{ x: 180, y: 540, r: 46, count: 24 }],
      ramps: [
        { x1: 325, y1: 145, x2: 190, y2: 220, t: 14 },
        { x1: 38, y1: 690, x2: 230, y2: 760, t: 15 },
        { x1: 322, y1: 860, x2: 135, y2: 935, t: 15 },
        { x1: 38, y1: 1060, x2: 210, y2: 1110, t: 15 }
      ],
      seesaws: [{ x: 180, y: 350, r: 108, blades: 2 }],
      cubes: [{ x: 82, y: 155, s: 22 }, { x: 116, y: 125, s: 22 }, { x: 152, y: 95, s: 22 }],
      pegs: [], bombs: [], keys: [{ x: 180, y: 1220 }], spikes: [], gates: [], bumpers: [], switches: [],
      preCarved: [{ type: 'circle', x: 180, y: 350, r: 116 }]
    },
    // LEVEL 6: Exact Video_2 Level 7 Homage! (3D Blue Square Cube Grid + Key + Angled Ramps + Lower Pegs)
    {
      name: 'LEVEL 6', height: 1460, target: 38, startBalls: 24,
      pockets: [
        { x: 180, y: 125, r: 38, count: 16 },
        { x: 270, y: 575, r: 42, count: 18 },
        { x: 96, y: 785, r: 42, count: 18 },
        { x: 180, y: 1245, r: 48, count: 24 }
      ],
      ramps: [
        { x1: 325, y1: 455, x2: 228, y2: 455, t: 16 },
        { x1: 38, y1: 665, x2: 145, y2: 665, t: 16 },
        { x1: 325, y1: 830, x2: 180, y2: 895, t: 15 },
        { x1: 38, y1: 980, x2: 185, y2: 1045, t: 15 }
      ],
      seesaws: [],
      cubes: [
        { x: 155, y: 265, s: 22 }, { x: 205, y: 265, s: 22 }, { x: 255, y: 265, s: 22 },
        { x: 130, y: 315, s: 22 }, { x: 180, y: 315, s: 22 }, { x: 230, y: 315, s: 22 },
        { x: 105, y: 365, s: 22 }, { x: 155, y: 365, s: 22 }, { x: 205, y: 365, s: 22 }
      ],
      pegs: [{ x: 75, y: 1315, r: 14 }, { x: 285, y: 1315, r: 14 }],
      bombs: [], keys: [{ x: 125, y: 550 }], spikes: [], gates: [], bumpers: [], switches: [],
      preCarved: []
    },
    // LEVEL 7: Twin Ball-Driven Seesaws + Bonus Gate (+8)
    {
      name: 'LEVEL 7', height: 1320, target: 40, startBalls: 24,
      pockets: [{ x: 100, y: 240, r: 40, count: 16 }, { x: 260, y: 690, r: 42, count: 18 }, { x: 180, y: 1120, r: 44, count: 20 }],
      ramps: [],
      seesaws: [{ x: 180, y: 450, r: 96, blades: 4 }, { x: 180, y: 900, r: 96, blades: 2 }],
      cubes: [], pegs: [], bombs: [], keys: [{ x: 265, y: 240 }],
      spikes: [], gates: [{ x: 180, y: 1230, w: 74, bonus: 8 }], bumpers: [], switches: [],
      preCarved: [{ type: 'circle', x: 180, y: 450, r: 104 }, { type: 'circle', x: 180, y: 900, r: 104 }]
    },
    // LEVEL 8: Switch Button & Locked Gate + Spikes
    {
      name: 'LEVEL 8', height: 1320, target: 42, startBalls: 26,
      pockets: [{ x: 100, y: 250, r: 40, count: 16 }, { x: 260, y: 680, r: 44, count: 20 }, { x: 115, y: 1020, r: 42, count: 18 }],
      ramps: [{ x1: 40, y1: 520, x2: 148, y2: 520, t: 16 }, { x1: 212, y1: 520, x2: 320, y2: 520, t: 16 }],
      seesaws: [], cubes: [], pegs: [{ x: 130, y: 840, r: 12 }, { x: 230, y: 840, r: 12 }],
      bombs: [], keys: [{ x: 268, y: 420 }], spikes: [{ x: 258, y: 1090, w: 66, h: 18 }],
      gates: [], bumpers: [],
      switches: [{ bx: 265, by: 360, br: 20, gx1: 142, gy1: 520, gx2: 218, gy2: 520, open: false }],
      preCarved: [{ type: 'circle', x: 265, y: 360, r: 34 }, { type: 'circle', x: 180, y: 520, r: 46 }]
    },
    // LEVEL 9: Bomb V-Gate + Pinball Bumpers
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
      seesaws: [], cubes: [], pegs: [{ x: 110, y: 920, r: 11 }, { x: 250, y: 920, r: 11 }],
      bombs: [{ x: 180, y: 460, r: 23, blastR: 92 }],
      keys: [{ x: 180, y: 600 }], spikes: [], gates: [],
      bumpers: [{ x: 120, y: 880, r: 22 }, { x: 240, y: 880, r: 22 }, { x: 180, y: 965, r: 24 }],
      switches: [],
      preCarved: [{ type: 'circle', x: 180, y: 455, r: 54 }, { type: 'rect', x: 56, y: 830, w: 248, h: 185 }]
    },
    // LEVEL 10: Grand Seesaw & Cube Mill
    {
      name: 'LEVEL 10', height: 1520, target: 50, startBalls: 28,
      pockets: [
        { x: 96, y: 240, r: 40, count: 16 }, { x: 264, y: 240, r: 40, count: 16 },
        { x: 180, y: 740, r: 46, count: 24 }, { x: 180, y: 1260, r: 46, count: 22 }
      ],
      ramps: [{ x1: 40, y1: 880, x2: 195, y2: 950, t: 15 }],
      seesaws: [{ x: 180, y: 480, r: 102, blades: 4 }, { x: 180, y: 1080, r: 96, blades: 2 }],
      cubes: [{ x: 110, y: 630, s: 22 }, { x: 250, y: 630, s: 22 }],
      pegs: [], bombs: [], keys: [{ x: 268, y: 880 }],
      spikes: [{ x: 80, y: 1380, w: 58, h: 18 }, { x: 280, y: 1380, w: 58, h: 18 }],
      gates: [{ x: 180, y: 1380, w: 72, bonus: 10 }], bumpers: [], switches: [],
      preCarved: [{ type: 'circle', x: 180, y: 480, r: 110 }, { type: 'circle', x: 180, y: 1080, r: 104 }]
    }
  ];

  // Procedural generator for Level 11+ (uses all obstacles & ball-driven seesaws!)
  function generateProcedural(num) {
    let seed = num * 9301 + 49297;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const sections = 4 + (num % 3);
    const height = 560 + sections * 310;
    const pockets = [], ramps = [], seesaws = [], cubes = [], pegs = [], bombs = [], keys = [];
    const spikes = [], gates = [], bumpers = [], switches = [], preCarved = [];
    let totalWhite = 0;

    for (let s = 0; s < sections; s++) {
      const y = 260 + s * 305;
      const mode = Math.floor(rand() * 5);
      if (mode === 0) {
        const left = rand() > 0.5;
        pockets.push({ x: left ? 104 : 256, y, r: 42, count: 18 }); totalWhite += 18;
        ramps.push({ x1: left ? 320 : 40, y1: y + 55, x2: left ? 160 : 200, y2: y + 140, t: 15 });
        cubes.push({ x: left ? 250 : 110, y: y + 170, s: 22 });
      } else if (mode === 1) {
        pockets.push({ x: 104, y: y - 40, r: 36, count: 14 }, { x: 256, y: y - 40, r: 36, count: 14 }); totalWhite += 28;
        ramps.push({ x1: 46, y1: y + 55, x2: 168, y2: y + 130, t: 16, destructible: true });
        ramps.push({ x1: 314, y1: y + 55, x2: 192, y2: y + 130, t: 16, destructible: true });
        bombs.push({ x: 180, y: y + 96, r: 23, blastR: 94 });
        preCarved.push({ type: 'circle', x: 180, y: y + 92, r: 52 });
      } else if (mode === 2) {
        pockets.push({ x: 180, y: y - 45, r: 42, count: 18 }); totalWhite += 18;
        seesaws.push({ x: 180, y: y + 100, r: 96, blades: rand() > 0.5 ? 4 : 2 });
        preCarved.push({ type: 'circle', x: 180, y: y + 100, r: 104 });
      } else if (mode === 3) {
        pockets.push({ x: 105, y: y - 35, r: 40, count: 16 }); totalWhite += 16;
        bumpers.push({ x: 110, y: y + 95, r: 20 }, { x: 250, y: y + 95, r: 20 });
        gates.push({ x: 180, y: y + 175, w: 72, bonus: 8 });
      } else {
        pockets.push({ x: 100, y: y - 30, r: 40, count: 18 }); totalWhite += 18;
        ramps.push({ x1: 40, y1: y + 115, x2: 145, y2: y + 115, t: 16 }, { x1: 215, y1: y + 115, x2: 320, y2: y + 115, t: 16 });
        switches.push({ bx: 262, by: y + 15, br: 20, gx1: 140, gy1: y + 115, gx2: 220, gy2: y + 115, open: false });
        preCarved.push({ type: 'circle', x: 262, y: y + 15, r: 34 });
      }
    }
    keys.push({ x: 110 + rand() * 140, y: 340 + rand() * (height - 540) });
    const startBalls = 26;
    const target = Math.max(28, Math.floor((startBalls + totalWhite) * 0.54));
    return {
      name: `LEVEL ${num}`, height, target, startBalls, tutorial: false, isBonus: false,
      pockets, ramps, seesaws, cubes, pegs, bombs, keys, spikes, gates, bumpers, switches, preCarved
    };
  }

  // BONUS COIN LEVEL (Exact match to video_2!)
  function generateBonusLevel() {
    return {
      name: 'BONUS LEVEL',
      isBonus: true,
      height: 1420,
      target: 18,
      startBalls: 14,
      tutorial: false,
      pockets: [
        { x: 250, y: 260, r: 42, count: 14 },
        { x: 110, y: 460, r: 44, count: 16 },
        { x: 245, y: 660, r: 44, count: 16 },
        { x: 115, y: 860, r: 44, count: 16 },
        { x: 220, y: 1050, r: 44, count: 16 },
        { x: 180, y: 1240, r: 46, count: 18 }
      ],
      ramps: [], seesaws: [], cubes: [], pegs: [], bombs: [], keys: [],
      spikes: [], gates: [], bumpers: [], switches: [], preCarved: []
    };
  }

  return {
    get(levelNum) {
      if (levelNum <= presets.length) return JSON.parse(JSON.stringify(presets[levelNum - 1]));
      return generateProcedural(levelNum);
    },
    getBonus: generateBonusLevel
  };
})();
