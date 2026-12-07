# STGAMES Bank Tycoon 3D (Flat Single-Folder Edition)

A realistic, mobile-ready **Three.js 3D** Idle Bank Tycoon game with articulated 3D human avatars, custom **STGAMES** branded employee uniforms, animated 3D walls/doors, physical flying-bill animations, customer patience & bank robber challenges, and a flat single-folder layout (zero subfolders).

## Flat Folder Structure (All Files in One Folder)
- `index.html` — Main entry point (loads Three.js r128 with automatic CDN fallback)
- `style.css` — Dark-mode cyan/gold STGAMES responsive HUD & modals
- `audio.js` — Procedural Web Audio API SFX & BGM engine (no external audio files needed)
- `game.js` — Full 60 FPS Three.js 3D engine, PBR procedural textures, human avatar rigs, doors, AI staff, robber events, & localStorage save
- `cash.png`, `gem.png`, `star.png`, `compass.png`, `shop.png`, `settings.png`, `vault.png`, `stgames_logo.png` — Crisp UI icons

## Key Upgrades in v2 (3D Edition)
1. **True 3D World**: Real-time shadows, marble/wood/steel procedural textures, exterior traffic cars & trees, glowing `STGAMES BANK` rooftop sign, and cutaway walls for an unobstructed 3D camera.
2. **Animated 3D Doors**: Automatic sliding glass front doors, swinging glass HR & Wing 2 doors, and a heavy 3D Vault Safe Door with a spinning combination wheel & status LED.
3. **Articulated 3D Human Avatars & STGAMES Uniforms**:
   - **Player**: White/Cyan STGAMES Manager uniform (upgradable to Gold VIP Executive Suit + rideable 3D VIP Scooter)
   - **Cashiers**: Royal Blue STGAMES Teller uniform
   - **HR Staff Runners**: Emerald Green STGAMES Staff vest
   - **HR Manager**: Burgundy STGAMES HR suit
   - **Upgrade Specialist**: Purple/Cyan STGAMES Tech jacket
   - **Security Guard**: Dark Navy STGAMES Security tactical uniform
4. **Realistic Money Animations & Challenge**:
   - Stepped 3D parabolic flying bills with spin & flutter SFX (no instant cash teleports)
   - Spinning 3D Banknote Counter rollers + green laser scanner
   - Customer patience bars (neglected customers storm out angrily!) & high-value VIP customers
   - Bank Robber alert events — catch robbers yourself or hire a STGAMES Security Guard for cash + Gem bounties!
   - Balanced economy with **no free 2x/3x cash handouts or $0 upgrades**.
