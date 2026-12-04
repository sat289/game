// 12 Handcrafted Levels (Matching Videos 1-4 + Classic Sand Balls Mechanics) + Endless Procedural Generator
window.LEVELS = (() => {
  const presets = [
    // LEVEL 1: Classic Intro Drop (matches video_1)
    {
      name: 'LEVEL 1',
      height: 540,
      target: 12,
      startBalls: 20,
      tutorial: true,
      pockets: [],
      ramps: [],
      bombs: [],
      pegs: [],
      turbines: [],
      keys: [],
      preCarved: []
    },
    // LEVEL 2: White Ball Pockets + Angled Ramp + Golden Key (matches video_1 Lvl 2)
    {
      name: 'LEVEL 2',
      height: 820,
      target: 20,
      startBalls: 14,
      tutorial: true,
      pockets: [
        { x: 108, y: 310, r: 44, count: 16 },
        { x: 252, y: 520, r: 46, count: 18 }
      ],
      ramps: [
        { x1: 336, y1: 230, x2: 245, y2: 290, t: 16 }
      ],
      bombs: [],
      pegs: [],
      turbines: [],
      keys: [
        { x: 185, y: 690 }
      ],
      preCarved: []
    },
    // LEVEL 3: Dual Ramps + 3 White Pockets + Golden Keys (matches video_1/2/3 Lvl 3)
    {
      name: 'LEVEL 3',
      height: 1020,
      target: 26,
      startBalls: 14,
      tutorial: false,
      pockets: [
        { x: 102, y: 270, r: 42, count: 14 },
        { x: 185, y: 515, r: 44, count: 16 },
        { x: 112, y: 760, r: 44, count: 16 }
      ],
      ramps: [
        { x1: 42,  y1: 350, x2: 205, y2: 435, t: 15 },
        { x1: 330, y1: 560, x2: 170, y2: 655, t: 15 }
      ],
      bombs: [],
      pegs: [],
      turbines: [],
      keys: [
        { x: 275, y: 410 }
      ],
      preCarved: []
    },
    // LEVEL 4: V-Funnel Blue Bomb Gate + Plinko Pegs + Multi-Pockets (Exact homage to video_4!)
    {
      name: 'LEVEL 4',
      height: 1480,
      target: 42,
      startBalls: 24,
      tutorial: false,
      pockets: [
        { x: 105, y: 245, r: 38, count: 14 },
        { x: 255, y: 280, r: 38, count: 14 },
        { x: 180, y: 590, r: 44, count: 22 },
        { x: 108, y: 1030, r: 40, count: 15 },
        { x: 256, y: 1130, r: 40, count: 15 }
      ],
      ramps: [
        // V-Funnel destructible green barrier holding the blue bomb
        { x1: 48,  y1: 400, x2: 165, y2: 500, t: 16, destructible: true },
        { x1: 312, y1: 400, x2: 195, y2: 500, t: 16, destructible: true },
        // Mid chute ramp
        { x1: 40,  y1: 690, x2: 195, y2: 750, t: 14 }
      ],
      bombs: [
        { x: 180, y: 462, r: 24, blastR: 92 }
      ],
      pegs: [
        // Plinko chamber pegs (like video_4!)
        { x: 110, y: 840, r: 12 }, { x: 180, y: 830, r: 12 }, { x: 250, y: 840, r: 12 },
        { x: 85,  y: 895, r: 12 }, { x: 145, y: 895, r: 12 }, { x: 215, y: 895, r: 12 }, { x: 275, y: 895, r: 12 },
        { x: 115, y: 950, r: 12 }, { x: 180, y: 950, r: 12 }, { x: 245, y: 950, r: 12 },
        // Lower peg funnel
        { x: 120, y: 1270, r: 12 }, { x: 180, y: 1255, r: 12 }, { x: 240, y: 1270, r: 12 },
        { x: 150, y: 1320, r: 12 }, { x: 210, y: 1320, r: 12 }
      ],
      turbines: [],
      keys: [
        { x: 268, y: 690 }
      ],
      preCarved: [
        { type: 'rect', x: 52, y: 795, w: 256, h: 190 },
        { type: 'circle', x: 180, y: 455, r: 58 },
        { type: 'rect', x: 64, y: 1220, w: 232, h: 145 }
      ]
    },
    // LEVEL 5: Twin Bombs & Split Chutes
    {
      name: 'LEVEL 5',
      height: 1250,
      target: 36,
      startBalls: 20,
      pockets: [
        { x: 100, y: 290, r: 40, count: 16 },
        { x: 260, y: 290, r: 40, count: 16 },
        { x: 180, y: 740, r: 46, count: 22 },
        { x: 255, y: 980, r: 40, count: 14 }
      ],
      ramps: [
        { x1: 40,  y1: 470, x2: 155, y2: 540, t: 15, destructible: true },
        { x1: 320, y1: 470, x2: 205, y2: 540, t: 15, destructible: true },
        { x1: 55,  y1: 860, x2: 210, y2: 920, t: 15 }
      ],
      bombs: [
        { x: 112, y: 485, r: 22, blastR: 86 },
        { x: 248, y: 485, r: 22, blastR: 86 }
      ],
      pegs: [
        { x: 120, y: 625, r: 11 }, { x: 180, y: 615, r: 11 }, { x: 240, y: 625, r: 11 }
      ],
      turbines: [],
      keys: [{ x: 180, y: 380 }],
      preCarved: [
        { type: 'circle', x: 112, y: 480, r: 42 },
        { type: 'circle', x: 248, y: 480, r: 42 }
      ]
    },
    // LEVEL 6: Rotating Turbine Mill
    {
      name: 'LEVEL 6',
      height: 1260,
      target: 38,
      startBalls: 22,
      pockets: [
        { x: 255, y: 270, r: 42, count: 16 },
        { x: 105, y: 660, r: 42, count: 18 },
        { x: 255, y: 920, r: 44, count: 18 }
      ],
      ramps: [
        { x1: 38,  y1: 320, x2: 175, y2: 390, t: 14 },
        { x1: 322, y1: 720, x2: 185, y2: 790, t: 14 }
      ],
      bombs: [],
      pegs: [],
      turbines: [
        { x: 180, y: 500, r: 54, speed: 2.1 },
        { x: 180, y: 1040, r: 52, speed: -2.4 }
      ],
      keys: [{ x: 96, y: 495 }],
      preCarved: [
        { type: 'circle', x: 180, y: 500, r: 66 },
        { type: 'circle', x: 180, y: 1040, r: 64 }
      ]
    },
    // LEVEL 7: Zig-Zag Canyon & Hidden Vault
    {
      name: 'LEVEL 7',
      height: 1380,
      target: 44,
      startBalls: 22,
      pockets: [
        { x: 96,  y: 260, r: 38, count: 14 },
        { x: 264, y: 460, r: 40, count: 16 },
        { x: 96,  y: 680, r: 40, count: 16 },
        { x: 264, y: 910, r: 42, count: 18 },
        { x: 115, y: 1120, r: 42, count: 16 }
      ],
      ramps: [
        { x1: 42,  y1: 360, x2: 230, y2: 420, t: 15 },
        { x1: 318, y1: 560, x2: 130, y2: 630, t: 15 },
        { x1: 42,  y1: 790, x2: 230, y2: 855, t: 15 },
        { x1: 318, y1: 1010, x2: 145, y2: 1070, t: 15 }
      ],
      bombs: [],
      pegs: [
        { x: 140, y: 1220, r: 11 }, { x: 220, y: 1220, r: 11 }
      ],
      turbines: [],
      keys: [{ x: 265, y: 265 }],
      preCarved: []
    },
    // LEVEL 8: Plinko Tower + Double Bomb Chain
    {
      name: 'LEVEL 8',
      height: 1460,
      target: 48,
      startBalls: 26,
      pockets: [
        { x: 110, y: 250, r: 40, count: 16 },
        { x: 250, y: 250, r: 40, count: 16 },
        { x: 180, y: 840, r: 46, count: 24 },
        { x: 105, y: 1180, r: 40, count: 16 },
        { x: 255, y: 1180, r: 40, count: 16 }
      ],
      ramps: [
        { x1: 50,  y1: 400, x2: 170, y2: 470, t: 15, destructible: true },
        { x1: 310, y1: 400, x2: 190, y2: 470, t: 15, destructible: true },
        { x1: 50,  y1: 960, x2: 170, y2: 1030, t: 15, destructible: true },
        { x1: 310, y1: 960, x2: 190, y2: 1030, t: 15, destructible: true }
      ],
      bombs: [
        { x: 180, y: 440, r: 23, blastR: 92 },
        { x: 180, y: 1000, r: 23, blastR: 92 }
      ],
      pegs: [
        { x: 100, y: 580, r: 12 }, { x: 180, y: 580, r: 12 }, { x: 260, y: 580, r: 12 },
        { x: 140, y: 640, r: 12 }, { x: 220, y: 640, r: 12 },
        { x: 100, y: 700, r: 12 }, { x: 180, y: 700, r: 12 }, { x: 260, y: 700, r: 12 }
      ],
      turbines: [],
      keys: [{ x: 270, y: 840 }],
      preCarved: [
        { type: 'circle', x: 180, y: 435, r: 52 },
        { type: 'rect', x: 56, y: 540, w: 248, h: 205 },
        { type: 'circle', x: 180, y: 995, r: 52 }
      ]
    },
    // LEVEL 9: Twin Spinners & Cross Ramps
    {
      name: 'LEVEL 9',
      height: 1420,
      target: 46,
      startBalls: 24,
      pockets: [
        { x: 100, y: 260, r: 40, count: 16 },
        { x: 260, y: 260, r: 40, count: 16 },
        { x: 180, y: 640, r: 46, count: 22 },
        { x: 105, y: 1040, r: 42, count: 16 },
        { x: 255, y: 1040, r: 42, count: 16 }
      ],
      ramps: [
        { x1: 36, y1: 760, x2: 155, y2: 830, t: 14 },
        { x1: 324, y1: 760, x2: 205, y2: 830, t: 14 }
      ],
      bombs: [],
      pegs: [
        { x: 130, y: 1220, r: 12 }, { x: 180, y: 1260, r: 12 }, { x: 230, y: 1220, r: 12 }
      ],
      turbines: [
        { x: 118, y: 455, r: 48, speed: 2.3 },
        { x: 242, y: 455, r: 48, speed: -2.3 },
        { x: 180, y: 900, r: 54, speed: 2.6 }
      ],
      keys: [{ x: 180, y: 455 }],
      preCarved: [
        { type: 'circle', x: 118, y: 455, r: 58 },
        { type: 'circle', x: 242, y: 455, r: 58 },
        { type: 'circle', x: 180, y: 900, r: 64 }
      ]
    },
    // LEVEL 10: The Grand Sand Fortress
    {
      name: 'LEVEL 10',
      height: 1600,
      target: 56,
      startBalls: 28,
      pockets: [
        { x: 100, y: 260, r: 40, count: 16 },
        { x: 260, y: 260, r: 40, count: 16 },
        { x: 180, y: 580, r: 46, count: 22 },
        { x: 102, y: 940, r: 42, count: 18 },
        { x: 258, y: 940, r: 42, count: 18 },
        { x: 180, y: 1320, r: 48, count: 22 }
      ],
      ramps: [
        { x1: 48,  y1: 390, x2: 168, y2: 460, t: 16, destructible: true },
        { x1: 312, y1: 390, x2: 192, y2: 460, t: 16, destructible: true },
        { x1: 40,  y1: 1080, x2: 162, y2: 1150, t: 16, destructible: true },
        { x1: 320, y1: 1080, x2: 198, y2: 1150, t: 16, destructible: true }
      ],
      bombs: [
        { x: 180, y: 430, r: 23, blastR: 92 },
        { x: 180, y: 1120, r: 23, blastR: 92 }
      ],
      pegs: [
        { x: 110, y: 740, r: 12 }, { x: 180, y: 720, r: 12 }, { x: 250, y: 740, r: 12 },
        { x: 145, y: 795, r: 12 }, { x: 215, y: 795, r: 12 }
      ],
      turbines: [
        { x: 180, y: 940, r: 42, speed: -2.5 }
      ],
      keys: [{ x: 180, y: 260 }],
      preCarved: [
        { type: 'circle', x: 180, y: 425, r: 52 },
        { type: 'rect', x: 64, y: 690, w: 232, h: 140 },
        { type: 'circle', x: 180, y: 1115, r: 52 }
      ]
    },
    // LEVEL 11: Twin Tunnels & Bounce Chasm
    {
      name: 'LEVEL 11',
      height: 1520,
      target: 52,
      startBalls: 26,
      pockets: [
        { x: 96,  y: 300, r: 40, count: 16 },
        { x: 264, y: 300, r: 40, count: 16 },
        { x: 96,  y: 720, r: 42, count: 18 },
        { x: 264, y: 720, r: 42, count: 18 },
        { x: 180, y: 1120, r: 48, count: 24 }
      ],
      ramps: [
        { x1: 180, y1: 220, x2: 180, y2: 520, t: 18 },
        { x1: 42,  y1: 560, x2: 155, y2: 610, t: 14 },
        { x1: 318, y1: 560, x2: 205, y2: 610, t: 14 }
      ],
      bombs: [],
      pegs: [
        { x: 100, y: 900, r: 12 }, { x: 155, y: 880, r: 12 }, { x: 205, y: 880, r: 12 }, { x: 260, y: 900, r: 12 },
        { x: 125, y: 955, r: 12 }, { x: 180, y: 955, r: 12 }, { x: 235, y: 955, r: 12 }
      ],
      turbines: [
        { x: 180, y: 1290, r: 54, speed: 2.8 }
      ],
      keys: [{ x: 180, y: 720 }],
      preCarved: [
        { type: 'rect', x: 60, y: 850, w: 240, h: 145 },
        { type: 'circle', x: 180, y: 1290, r: 66 }
      ]
    },
    // LEVEL 12: ST Games Mega Finale
    {
      name: 'LEVEL 12',
      height: 1680,
      target: 62,
      startBalls: 30,
      pockets: [
        { x: 100, y: 250, r: 40, count: 18 },
        { x: 260, y: 250, r: 40, count: 18 },
        { x: 180, y: 560, r: 46, count: 24 },
        { x: 100, y: 960, r: 42, count: 18 },
        { x: 260, y: 960, r: 42, count: 18 },
        { x: 180, y: 1380, r: 48, count: 26 }
      ],
      ramps: [
        { x1: 46,  y1: 380, x2: 168, y2: 455, t: 16, destructible: true },
        { x1: 314, y1: 380, x2: 192, y2: 455, t: 16, destructible: true },
        { x1: 42,  y1: 1120, x2: 164, y2: 1195, t: 16, destructible: true },
        { x1: 318, y1: 1120, x2: 196, y2: 1195, t: 16, destructible: true }
      ],
      bombs: [
        { x: 180, y: 422, r: 23, blastR: 96 },
        { x: 180, y: 1160, r: 23, blastR: 96 }
      ],
      pegs: [
        { x: 105, y: 720, r: 12 }, { x: 180, y: 710, r: 12 }, { x: 255, y: 720, r: 12 },
        { x: 140, y: 780, r: 12 }, { x: 220, y: 780, r: 12 }
      ],
      turbines: [
        { x: 180, y: 960, r: 46, speed: 2.6 }
      ],
      keys: [{ x: 180, y: 240 }],
      preCarved: [
        { type: 'circle', x: 180, y: 420, r: 54 },
        { type: 'rect', x: 64, y: 675, w: 232, h: 145 },
        { type: 'circle', x: 180, y: 1155, r: 54 }
      ]
    }
  ];

  // Endless procedural level generator for Level 13+
  function generateProcedural(num) {
    let seed = num * 9301 + 49297;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const sections = 3 + (num % 3);
    const height = 560 + sections * 320;
    const pockets = [];
    const ramps = [];
    const bombs = [];
    const pegs = [];
    const turbines = [];
    const preCarved = [];
    const keys = [];
    let totalWhite = 0;

    for (let s = 0; s < sections; s++) {
      const y = 260 + s * 310;
      const mode = Math.floor(rand() * 3);
      if (mode === 0) {
        // Pocket + Ramp
        const left = rand() > 0.5;
        pockets.push({ x: left ? 104 : 256, y, r: 42, count: 16 });
        totalWhite += 16;
        ramps.push({
          x1: left ? 320 : 40, y1: y + 50,
          x2: left ? 160 : 200, y2: y + 135, t: 15
        });
      } else if (mode === 1) {
        // V-Gate + Bomb
        pockets.push({ x: 104, y: y - 40, r: 36, count: 14 });
        pockets.push({ x: 256, y: y - 40, r: 36, count: 14 });
        totalWhite += 28;
        ramps.push({ x1: 46, y1: y + 55, x2: 168, y2: y + 130, t: 16, destructible: true });
        ramps.push({ x1: 314, y1: y + 55, x2: 192, y2: y + 130, t: 16, destructible: true });
        bombs.push({ x: 180, y: y + 96, r: 23, blastR: 94 });
        preCarved.push({ type: 'circle', x: 180, y: y + 92, r: 52 });
      } else {
        // Turbine + Pegs
        pockets.push({ x: 180, y: y - 35, r: 42, count: 18 });
        totalWhite += 18;
        turbines.push({ x: 180, y: y + 95, r: 50, speed: (rand() > 0.5 ? 1 : -1) * 2.4 });
        preCarved.push({ type: 'circle', x: 180, y: y + 95, r: 62 });
        pegs.push({ x: 100, y: y + 185, r: 11 }, { x: 260, y: y + 185, r: 11 });
      }
    }
    keys.push({ x: 110 + rand() * 140, y: 340 + rand() * (height - 540) });
    const startBalls = 24;
    const target = Math.max(24, Math.floor((startBalls + totalWhite) * 0.56));
    return {
      name: `LEVEL ${num}`,
      height,
      target,
      startBalls,
      tutorial: false,
      pockets,
      ramps,
      bombs,
      pegs,
      turbines,
      keys,
      preCarved
    };
  }

  return {
    get(levelNum) {
      if (levelNum <= presets.length) {
        return JSON.parse(JSON.stringify(presets[levelNum - 1]));
      }
      return generateProcedural(levelNum);
    }
  };
})();
