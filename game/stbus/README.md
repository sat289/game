# ST INDIAN BUS SIMULATOR — ULTIMATE EDITION
**Developer:** ST GAMES | **Tagline:** Skill | Strategy | Victory

A complete, modular 3D Indian Bus Simulator built with HTML5, CSS3, ES Modules, Three.js, real binary `.glb` models, `.mp3` audio assets, and responsive 16:9 mobile touchscreen controls.

## Quick Start (Local Server)
Because browsers require HTTP to load ES Modules and `.glb` models:
```bash
# Option 1 (Python 3)
python3 -m http.server 8080

# Option 2 (Node.js)
npx serve .
```
Open `http://localhost:8080` in Chrome, Edge, or Android Chrome.

## Running on Android Phones
1. Deploy the folder to **GitHub Pages**, **Netlify**, or **Cloudflare Pages** (HTTPS required for PWA fullscreen & orientation lock).
2. Open the URL in Android Chrome → tap **Add to Home Screen** (uses `manifest.json` with 512×512 icon and automatic landscape fullscreen).
3. Select **Low** or **Medium** graphics in Settings for smooth gameplay on 2GB RAM Android phones.

## Deploying on GitHub Pages
1. Push the contents of `ST-Indian-Bus-Simulator/` to a GitHub repository.
2. Go to **Settings → Pages → Deploy from branch (`main` / root)**.
3. Your live game URL is ready in ~60 seconds.

## Controls
- **Touch (Android/Mobile):** Steering Wheel / Arrows, Gas, Brake, Reverse, Gear D/N/R/P, Door, Horn, Air Horn, Indicators, Hazard, Headlights, Interior Light, Wipers, Engine Start, Handbrake, 10 Camera Modes, Free-Look drag.
- **Keyboard (Desktop):** `W/S` Gas/Brake, `A/D` Steer, `G` Gear, `P` Handbrake, `O` Door, `H` Horn, `T` Air Horn, `Q/E` Indicators, `X` Hazard, `L` Headlights, `I` Interior Light, `V` Wipers, `K` Engine Start/Stop, `C` Cycle Camera, `M` Map, `Esc` Pause.
