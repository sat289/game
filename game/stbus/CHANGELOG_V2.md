# ST INDIAN BUS SIMULATOR — PRO V2 CHANGELOG

## Root Causes Diagnosed from Screen Recording (`20800.mp4`)
1. **Browser Address Bar Eating Gameplay Screen**: Pressing PLAY previously started the game without calling `requestFullscreen()` / `screen.orientation.lock('landscape')` inside the same user click gesture.
2. **Diagonal / Obstructed Bus Camera**: Touch drags rotated `orbitYaw` even during `CHASE` mode, angling the bus diagonally across the screen, and roadside trees (`|x| = 16`) clipped directly in front of the camera at `00:09–00:10`.
3. **Cluttered HUD & Text Abbreviations**: Center utility buttons (`ENG`, `HEAD`, `CABIN`, `WIPER`, `DOOR`, `HORN`, `AIR`) sat directly over the bus roof, and pedals/icons contained tiny text labels.
4. **Performance & Environment Polish**: Repeated GLB loads for traffic/trees increased draw calls, and fixed-timestep physics + automatic low-end device detection were missing.

## What Was Fixed & Upgraded in PRO V2
- **One-Press Fullscreen Landscape (`js/game.js`, `css/main.css`, `js/renderer.js`)**: Pressing **PLAY FULLSCREEN** synchronously triggers `requestFullscreen()` + `screen.orientation.lock('landscape')`, locks `body.gameplay-active` to `100vw x 100dvh` with `touch-action: none` and `env(safe-area-inset-*)`, listens to `fullscreenchange` / `resize` / `visualViewport`, and provides a clean return-to-fullscreen icon if exited.
- **Icon-Only Vector SVG HUD (`index.html`, `css/gameplay.css`, `css/controls.css`, `assets/icons/svg/`)**: Removed all visible text abbreviations from gameplay controls; replaced with 19 crisp vector SVG icons; moved the utility bar cleanly to the top-center so 100% of the bus and highway remain unobstructed; primary touch controls sized `clamp(72px–144px)` and secondary controls `clamp(40px–52px)`.
- **Redesigned Pro Speedometer (`index.html`, `css/controls.css`, `js/ui.js`)**: Circular SVG progress arc + smooth needle + large tabular speed number, KM/H, Gear badge, RPM, Engine Temp, plus tap-to-toggle Compact Dashboard mode.
- **Fixed Bus Model & Centered Chase Camera (`js/camera.js`, `js/vehicle.js`, `models/buses/*.glb`)**: Rebuilt all 10 bus `.glb` files with flush ground clearance (`y = 0`), brighter PBR materials, rear brake/reverse/indicator clusters, and bounding-box normalization. Locked default `CHASE` camera cleanly behind the bus (`[0, 4.7, -13.2]` looking at `[0, 2.2, 16.0]`), restricted touch free-look to `FREE` camera only, and enforced ground clearance (`y >= 1.5`).
- **Fixed-Timestep 60Hz Heavy Bus Physics (`js/physics.js`)**: Added clamped-delta 60Hz accumulator with render interpolation, progressive heavy-bus torque curve, speed-dependent steering with auto-return-to-center, zero lateral boat sliding, manual (`1–5/N/R/P`) & automatic (`D/N/R/P`) transmission, and working High Beam + Brake + Reverse lights.
- **Android 2GB RAM Optimization & 3D World Upgrade (`js/settings.js`, `js/scene.js`, `js/traffic.js`)**: Added automatic device quality detection (`auto`), GLB asset caching (`Map`), `THREE.InstancedMesh` for roadside trees (pushed out to `|x| >= 22` so they never clip the camera), concrete highway dividers, streetlight poles, distant hill horizon ring, highway flyover overpass, and 15Hz DOM HUD throttling.

## Pro V2.1 — Automatic Landscape (Zero Rotate Nag) & Instant-Play Menu
- **Removed Rotate Prompt Completely**: Deleted `#rotate-overlay` from `index.html` and `css/responsive.css` so the game never asks the player to rotate their phone.
- **Two-Layer Automatic Landscape**:
  1. **Native Hardware Lock**: Automatically triggers `requestFullscreen({ navigationUI: 'hide' })` followed sequentially by `screen.orientation.lock('landscape')` on the first tap and on `PLAY`.
  2. **Automatic CSS 90° Landscape Fallback**: If the device/browser remains in portrait (`window.innerHeight > window.innerWidth`), `#app-stage` automatically rotates 90° into full 16:9 landscape, `renderer.js` swaps the WebGL viewport dimensions to crisp landscape aspect, and steering wheel / free-look touch drags automatically remap to the rotated axis.
- **No-Scroll Landscape Menu**: Compacted `css/menu.css` so the mode selector, options, and **PLAY & START ENGINE** button fit cleanly on mobile landscape screens without scrolling.
- **Cache-Busting (`?v=2.1`)**: Added `?v=2.1` query strings to CSS stylesheets and `js/main.js` so live hosts (`stgames.online/game/stbus/`) immediately serve the new build instead of cached V1 files.
