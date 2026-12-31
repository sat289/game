# STGAMES Rally — Mobile Edition

## Deploy
Upload the `rally-mobile` folder to the website under `game/rally-mobile/`.

The mobile page includes a mobile-specific copy of the JavaScript engine (with its asset base redirected) and reuses the original game's large assets from `../rally/assets/`. This avoids duplicating the 230MB asset collection.

Do not move or rename the existing `game/rally/` folder. The PC edition remains unchanged.

## Open
`https://stgames.online/game/rally-mobile/`

## Mobile controls
- ◀ / ▶: steering
- GAS / BRAKE: accelerate / brake
- DRIFT: handbrake
- HORN: horn
- PAUSE / CAM / RESET: game actions

The mobile page requests the engine's low quality preset and 30 FPS target to reduce load. The game still requires a browser/device with compatible WebGPU support. Some phones or browsers may not support the graphics features required by this original engine; this mobile wrapper cannot add missing GPU capabilities.
