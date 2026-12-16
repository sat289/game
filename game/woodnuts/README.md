# Wood Nuts & Bolts 3D: Pin Puzzle (Glitch-Free 50 Levels + Upgraded Audio)

## What Was Fixed & Upgraded
1. **Strict Wood-Hole & Board-Hole Validation**: A nut/bolt can ONLY be inserted into a board hole if EVERY wooden stick overlapping that spot ALSO has a cutout hole aligned directly over it (`<= 7.5px`). Solid wood planks without a hole strictly block nut insertion.
2. **Zero-Glitch Non-Overlapping 3D Sticks**:
   - Full-radius nut collision (`halfW + SCREW_RADIUS * 0.96`) with 8-substep inelastic hinge physics and angular sleep prevents sticks from clipping into nuts or vibrating.
   - Distinct Z-layer separation (`0.38` spacing) and forward `+Z` lift on detached falling sticks ensure wooden sticks never pass inside one another.
3. **Upgraded Tactile Web Audio Sound Effects**: Multi-click metallic ratchet unscrewing, deep hardwood screw-in thuds, hollow wood-block double-knocks (`"tok-tok"`) on blocked holes, reverse undo swish, hammer crackle, and 5-note marimba victory chimes.
4. **Step-by-Step 50-Level Progression**: Levels unlock sequentially (`1` → `2` → `3` → ... → `50`).

## How to Play
1. Extract `Wood_Nuts_Bolts_3D_Pin_Puzzle_Complete.zip`.
2. Open `index.html` in Google Chrome.
