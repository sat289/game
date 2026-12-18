# ST games on — BRICK BREAKER

A self-contained, responsive HTML5 Canvas arcade game featuring:
- **ST games on** cosmic aurora loading screen (tap anywhere to skip)
- **2-Option Main Menu**: `Play Present Level` (synced with `localStorage`) and `Levels` (`20 LEVELS`)
- **20 Handcrafted Levels across 4 Planet Worlds**: Earth (1–5), Mars (6–10), Jupiter (11–15), and Saturn (16–20)
- **One Uniform Brick Shape**: 3D beveled rounded-chamfer rectangles (`54×26`) matching physics hitboxes 1:1, with 4 types (1-HP, 2-HP Armored, 3-HP Pulsing Energy Core, and Blast/Nova Core)
- **Upgraded Space Rockets**: Flying bonus sensor rocket, twin paddle rocket launchers power-up, and the bottom-right `🚀` Rocket Salvo booster
- **Anti-Stuck Physics Engine**: Sub-stepped Circle-vs-AABB collision, minimum-axis pushout, angle/speed guards, stuck-ball watchdog, non-recursive BFS blasts, and auto-pause on tab hide

## Folder Contents
- `index.html` — Complete game (HTML, CSS, Canvas JS, Web Audio API SFX)
- `manifest.json` — Web App / PWA manifest
- `assets/logo.svg` — Scalable vector emblem logo (`ST GAMES ON — BRICK BREAKER`)
- `assets/logo.png` — Transparent 512×512 PNG emblem logo
- `assets/icon-512.png` — Rounded cosmic app icon (512×512)
- `assets/icon-192.png` — Rounded cosmic app icon (192×192)
- `assets/favicon.png` — Browser favicon (64×64)

## How to Play / Deploy
1. Unzip the archive.
2. Double-click `index.html` to play locally in any modern browser, or upload the folder contents directly to your web host (e.g., `stgames.online`).
3. **Controls**: Drag / touch to aim & release to launch, slide left/right to move the paddle (or use `←` / `→`, `A` / `D`, `Space` to launch, `P` / `Esc` to pause, `M` to mute).
4. **Customizing the Logo**: You can swap `assets/logo.png` with any custom 512×512 or 1024×1024 PNG keeping the same filename.
