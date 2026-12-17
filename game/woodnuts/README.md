# Wood Nuts & Bolts 3D: Pin Puzzle (v2 — Complete Solid Sticks, Zero-Peek Nuts & Studio Backdrop)

## What Was Fixed & Upgraded in v2
1. **Complete Solid 3D Wood Sticks (`getOrCreate3DPlankGeo`)**: Replaced approximate raycasted cell vertices with exact corner-included stadium cell polygons and a single unbroken outer perimeter bevel wall. Eliminates every missing triangular piece/notch in the middle of the wooden sticks.
2. **Full-Hole Covering Nuts (Zero Side Peek)**:
   - Tightened hole socket (`HOLE_RADIUS = 11.5`, rim outer `0.394`) inside chunkier `width = 36` sticks.
   - Each nut now seats flush at the exact height of the highest stick it holds (or directly on the board surface for empty holes) instead of floating high above the board.
   - Paired with a narrow `22 deg` studio camera FOV, wide circular chrome flange washer (`0.515` radius), and chunky 3D hex nut (`0.485` circumradius / `0.420` apothem), seated nuts completely cover the hole and rim from every angle.
3. **Upgraded Studio Background & Pegboard**:
   - Animated WebGL studio backdrop shader with spotlight radial glow, drifting diagonal satin light rays, rising soft bokeh orbs, and subtle outer blueprint grid.
   - Crafted warm ivory-maple rounded pegboard card with delicate grain, inner bevel shading, metallic gold/silver trim ring, and 4 real 3D corner mounting rivets.
   - Enhanced CSS glow backgrounds across Loading, Start Menu, and Levels screens.
4. **Level Layout Fix**: Fixed close-hole overlap in template archetype 3 (Levels 2, 11, 12, 21, 22, 31, 32, 41, 42) so corner bolts share clean aligned holes.
5. **Preserved Everything Else**: Strict step-by-step level progression (`1` → `50`), brushed-tin start interface, left-edge Hard Level badge, strict wood-hole validation, 8-substep zero-vibration hinge physics, upgraded Web Audio sound effects, and 1024×1024 logo.

## How to Run
1. Extract `Wood_Nuts_Bolts_3D_Pin_Puzzle-v2.zip`.
2. Open `index.html` in Google Chrome.
