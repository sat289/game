// 50 Levels x 2 Stages (100 Solvable Wooden Stick & Nut Puzzles)
// Centered cleanly within x=[115..285], y=[120..380] with chunky width=36 sticks and ZERO overlapping holes!

const PLANK_COLORS = {
  brown:  { main: '#9C5A2B', light: '#C8844B', dark: '#542A0D', rgb: [0.66, 0.39, 0.18] },
  blue:   { main: '#2563EB', light: '#60A5FA', dark: '#1E40AF', rgb: [0.18, 0.46, 0.95] },
  green:  { main: '#16A34A', light: '#4ADE80', dark: '#14532D', rgb: [0.12, 0.72, 0.35] },
  gold:   { main: '#D97706', light: '#FBBF24', dark: '#92400E', rgb: [0.92, 0.58, 0.08] },
  red:    { main: '#DC2626', light: '#F87171', dark: '#991B1B', rgb: [0.90, 0.24, 0.24] },
  purple: { main: '#9333EA', light: '#C084FC', dark: '#581C87', rgb: [0.62, 0.30, 0.94] },
  cyan:   { main: '#0891B2', light: '#22D3EE', dark: '#155E75', rgb: [0.05, 0.68, 0.82] }
};

const PALETTE_LIST = Object.keys(PLANK_COLORS);

function makePlank(id, color, x1, y1, x2, y2, extraFractions = [], width = 36) {
  const holes = [{ lx: 0, ly: 0 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);

  for (const frac of extraFractions) {
    holes.push({ lx: len * frac, ly: 0 });
  }
  holes.push({ lx: len, ly: 0 });

  return {
    id,
    color,
    x1,
    y1,
    x2,
    y2,
    len,
    angle,
    width,
    holes
  };
}

function getStageTemplate(levelNum, stageNum) {
  // Level 1 Stage 1: Super Clean, Centered & Easy Starter Cross (2 Solid Sticks, 4 Open Holes)
  if (levelNum === 1 && stageNum === 1) {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 135, y: 130, locked: false },
        { x: 200, y: 130, locked: false },
        { x: 265, y: 130, locked: true },
        { x: 135, y: 345, locked: false },
        { x: 265, y: 345, locked: false }
      ],
      planks: [
        makePlank('p1', 'blue',  130, 235, 270, 235),
        makePlank('p2', 'green', 200, 175, 200, 315)
      ]
    };
  }

  // Level 1 Stage 2 (Triangle with Left Side Hard Badge)
  if (levelNum === 1 && stageNum === 2) {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 135, y: 125, locked: false },
        { x: 200, y: 125, locked: false },
        { x: 265, y: 125, locked: true },
        { x: 200, y: 365, locked: false }
      ],
      planks: [
        makePlank('p1', 'brown', 125, 195, 275, 195),
        makePlank('p2', 'green', 125, 195, 200, 315),
        makePlank('p3', 'blue',  275, 195, 200, 315)
      ]
    };
  }

  // Deterministic, centered, topologically solvable templates for Levels 2..50
  const seed = levelNum * 137 + stageNum * 53;
  const archIdx = (levelNum + stageNum) % 10;
  const cA = PALETTE_LIST[(levelNum + stageNum) % PALETTE_LIST.length];
  const cB = PALETTE_LIST[(levelNum + stageNum + 2) % PALETTE_LIST.length];
  const cC = PALETTE_LIST[(levelNum + stageNum + 4) % PALETTE_LIST.length];
  const cD = PALETTE_LIST[(levelNum + stageNum + 5) % PALETTE_LIST.length];

  const jx = ((seed % 5) - 2) * 3;
  const jy = (((seed >> 2) % 5) - 2) * 3;

  if (archIdx === 0) {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 125, y: 120, locked: false },
        { x: 200, y: 120, locked: false },
        { x: 275, y: 120, locked: true },
        { x: 200, y: 365, locked: false },
        { x: 120, y: 365, locked: false }
      ],
      planks: [
        makePlank('p1', cA, 120, 315 + jy, 200, 175 + jy),
        makePlank('p2', cB, 280, 315 + jy, 200, 175 + jy),
        makePlank('p3', cC, 140, 260 + jy, 260, 260 + jy),
        makePlank('p4', cD, 120, 315 + jy, 280, 315 + jy)
      ]
    };
  } else if (archIdx === 1) {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 125, y: 120, locked: false },
        { x: 200, y: 120, locked: false },
        { x: 275, y: 120, locked: true },
        { x: 200, y: 265, locked: false },
        { x: 120, y: 375, locked: false }
      ],
      planks: [
        makePlank('p1', cA, 200, 175, 120, 265),
        makePlank('p2', cB, 200, 175, 280, 265),
        makePlank('p3', cC, 120, 265, 200, 355),
        makePlank('p4', cD, 280, 265, 200, 355)
      ]
    };
  } else if (archIdx === 2) {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 125, y: 120, locked: false },
        { x: 200, y: 120, locked: false },
        { x: 275, y: 120, locked: true },
        { x: 200, y: 195, locked: false },
        { x: 200, y: 335, locked: false }
      ],
      planks: [
        makePlank('p1', cA, 130, 175, 130, 355),
        makePlank('p2', cB, 270, 175, 270, 355),
        makePlank('p3', cC, 130, 265, 270, 265),
        makePlank('p4', cD, 130, 175, 270, 355)
      ]
    };
  } else if (archIdx === 3) {
    // Fixed corner alignment: horizontal & vertical bars share clean corner holes (no 25px close-hole overlap!)
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 125, y: 120, locked: false },
        { x: 200, y: 120, locked: false },
        { x: 275, y: 120, locked: true },
        { x: 200, y: 260, locked: false },
        { x: 275, y: 378, locked: false }
      ],
      planks: [
        makePlank('p1', cA, 125, 190, 275, 190),
        makePlank('p2', cB, 125, 330, 275, 330),
        makePlank('p3', cC, 125, 190, 125, 330),
        makePlank('p4', cD, 275, 190, 275, 330),
        makePlank('p5', cA, 125, 330, 275, 190)
      ]
    };
  } else if (archIdx === 4) {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 125, y: 120, locked: false },
        { x: 200, y: 120, locked: false },
        { x: 275, y: 120, locked: true },
        { x: 115, y: 265, locked: false },
        { x: 285, y: 265, locked: false }
      ],
      planks: [
        makePlank('p1', cA, 125, 180, 275, 345),
        makePlank('p2', cB, 275, 180, 125, 345),
        makePlank('p3', cC, 200, 165, 200, 360),
        makePlank('p4', cD, 125, 180, 275, 180)
      ]
    };
  } else if (archIdx === 5) {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 125, y: 120, locked: false },
        { x: 200, y: 120, locked: false },
        { x: 275, y: 120, locked: true },
        { x: 200, y: 270, locked: false },
        { x: 200, y: 380, locked: false }
      ],
      planks: [
        makePlank('p1', cA, 200, 165, 120, 235),
        makePlank('p2', cB, 200, 165, 280, 235),
        makePlank('p3', cC, 120, 235, 145, 345),
        makePlank('p4', cD, 280, 235, 255, 345),
        makePlank('p5', cA, 145, 345, 255, 345)
      ]
    };
  } else if (archIdx === 6) {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 125, y: 120, locked: false },
        { x: 200, y: 120, locked: false },
        { x: 275, y: 120, locked: true },
        { x: 115, y: 265, locked: false },
        { x: 285, y: 265, locked: false }
      ],
      planks: [
        makePlank('p1', cA, 120, 180, 280, 180),
        makePlank('p2', cB, 120, 350, 280, 350),
        makePlank('p3', cC, 120, 180, 280, 350),
        makePlank('p4', cD, 280, 180, 120, 350)
      ]
    };
  } else if (archIdx === 7) {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 125, y: 120, locked: false },
        { x: 200, y: 120, locked: false },
        { x: 275, y: 120, locked: true },
        { x: 120, y: 265, locked: false },
        { x: 280, y: 265, locked: false }
      ],
      planks: [
        makePlank('p1', cA, 125, 175, 275, 175),
        makePlank('p2', cB, 275, 175, 125, 265),
        makePlank('p3', cC, 125, 265, 275, 355),
        makePlank('p4', cD, 125, 355, 275, 355)
      ]
    };
  } else if (archIdx === 8) {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 125, y: 120, locked: false },
        { x: 200, y: 120, locked: false },
        { x: 275, y: 120, locked: true },
        { x: 200, y: 245, locked: false },
        { x: 120, y: 375, locked: false }
      ],
      planks: [
        makePlank('p1', cA, 125, 180, 275, 180),
        makePlank('p2', cB, 125, 180, 125, 295),
        makePlank('p3', cC, 275, 180, 275, 295),
        makePlank('p4', cD, 125, 295, 200, 360),
        makePlank('p5', cA, 275, 295, 200, 360)
      ]
    };
  } else {
    return {
      timeLimit: 180,
      freeHoles: [
        { x: 125, y: 120, locked: false },
        { x: 200, y: 120, locked: false },
        { x: 275, y: 120, locked: true },
        { x: 200, y: 275, locked: false },
        { x: 200, y: 380, locked: false }
      ],
      planks: [
        makePlank('p1', cA, 125 + jx, 205, 275 + jx, 205),
        makePlank('p2', cB, 125 + jx, 205, 125 + jx, 345),
        makePlank('p3', cC, 275 + jx, 205, 275 + jx, 345),
        makePlank('p4', cD, 125 + jx, 345, 275 + jx, 205),
        makePlank('p5', cA, 275 + jx, 345, 125 + jx, 205)
      ]
    };
  }
}

window.PLANK_COLORS = PLANK_COLORS;
window.getStageTemplate = getStageTemplate;
