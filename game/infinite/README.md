# Castle Cannon Infinity

A bright, responsive HTML5 Canvas 2D arcade game featuring your exact **Castle Cannon Infinity** crest on a clean **0% to 100%** animated loading screen, a minimal 3-button Starting Page (`PLAY`, `LEVELS`, `STORE`), 24 progressive levels that flow continuously into endless play, a 10-ball-color store with live animated previews, smooth single-release aiming with bounce preview, power-ups, bottom-right speed (`1×`, `2×`, `3×`, `5×`) & recall controls, and procedural Web Audio API medieval music and SFX.

## How to Play Locally
1. Extract `castle_cannon_infinity.zip` into a folder.
2. Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari) — no server, build step, or internet connection required.

## Controls & Features
- **Exact Loading Page**: Displays `assets/logo.png` untouched over a pure white background with a smooth animated **0% to 100%** progress bar directly underneath.
- **Starting Page**: Contains only **`PLAY`** (with your current level), **`LEVELS`**, and **`STORE`**.
- **Aim & Fire**: Drag anywhere on the playfield to swivel the cannon and preview the dotted bounce line, then **release to fire immediately**.
- **Endless Progression**: Clear level milestones to earn coin rewards and unlock the next level while continuing seamlessly until a brick crosses the red danger line. Includes an **Adaptive Relief** system and **1 free Emergency Castle Shield** per run.
- **Bottom-Left Power-Ups**: Push Up (`⬆`), Extra Balls (`+5`), Fire Shot 2× (`🔥`), and Bomb Row (`💣`).
- **Bottom-Right Speed Controls**: **Recall (`⬇`)** remaining balls anytime during flight, and tap the glossy lime-green **`»`** button to cycle speed (`1×`, `2×`, `3×`, `5×`).
- **Ball Store**: Unlock and equip **10 animated ball color skins** using earned coins (starts with 300 coins saved automatically in `localStorage`).

## Package Structure
```
castle-cannon-infinity/
├── index.html          # Main game shell & screens
├── css/styles.css      # Responsive styling & animations
├── js/config.js        # 24 levels, 10 ball skins, persistence
├── js/audio.js         # Procedural Web Audio API music & SFX
├── js/game.js          # Canvas 2D rendering, physics & UI logic
├── assets/logo.png     # Original untouched transparent logo
└── README.md
```
