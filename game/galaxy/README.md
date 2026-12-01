# Space Shooter: Galaxy Attack Pro HD (v6)

## Key Upgrades in v6
1. **Clean Professional Space Backgrounds (`js/themes.js`)**: Seamless vertically scrolling deep-space nebulae with subtle distant micro-stars — zero missile-like falling streaks or bright weather particles interfering with enemy projectiles.
2. **Monetag Ad Integration (`js/ads.js`)**:
   - **In-Page Push (Zone `12261580`)** loads once after the intro on the Lobby/Map screens.
   - **Vignette Banner (Zone `12261606`)** triggers at natural non-intrusive transitions (between levels, returning to Map, voluntary `+500 Free Coins`, `Free Revive`, and `2x Victory Coins`) with a 45-second cooldown and zero interruption during active combat.
3. **8 Playable Rockets with Real Powers (`js/ships.js`)**:
   - `Cobra MK-V` (Emerald Wing Orbs + Multi-Plasma)
   - `Emerald Laser` (Stacked Neon-Green Laser Bars up to 6x)
   - `Flame Cruiser` (Shoulder Flame Aura + Fiery 3D Rocket Warheads)
   - `Thunderbolt X` (Live Auto-Lock Chain Lightning Arcs!)
   - `Cryo Pulse` (Sapphire Plasma Teardrops + AoE Frost Splash Rings!)
   - `Seraphim Prime` (Radiant Golden Solar Beams)
   - `Azure Striker` (Piercing Supersonic Cyan Railguns)
   - `Nova Phantom` (True Auto-Homing Violet Seeker Missiles!)
   - Plus **Hyper Overdrive** (`⚡` bottom-right skill button).
4. **High-Detail Enemy & Missile PNGs (`assets/`)**: 36 crisp 3D-shaded PNG sprites including 5 anatomical enemy types, 3 Sector Bosses, real 3D downward Enemy Warhead Missiles (`enemy_missile.png`), Bullseye Enemy Orbs (`enemy_orb.png`), Barbed Plasma Spikes (`enemy_plasma_needle.png`), and Golden Chevron Upgrades (`pickup_upgrade.png`).
5. **RED ALERT Left/Right Flanks & Orbit-the-Screen Waves (`js/levels.js`, `js/game.js`)**: Flashing crimson side-edge Red Alert warnings + klaxon siren before enemies enter from the Left, Right, or Both Sides and circle around the screen (`orbit_screen`, `perimeter_loop`, `figure8_roam`, `flank_cross`).
