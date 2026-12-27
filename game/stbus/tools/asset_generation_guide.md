# ST GAMES — Asset Generation & Modding Guide

All 39 `.glb` models, 35 `.mp3` audio files, and PNG liveries/textures in this package were generated procedurally with original ST GAMES branding.

## How to Add a New Bus
1. Place your `.glb` file inside `models/buses/your_bus.glb` (use node names `wheel_fl`, `wheel_fr`, `wheel_rl`, `wheel_rr`, and `door_front` for automatic animations).
2. Add a 1024×512 PNG livery to `assets/textures/`.
3. Register the bus entry in `data/buses.json`.

## How to Add a New Map or Mission
1. Add stop coordinates in `data/routes.json`.
2. Add a mission definition in `data/missions.json`.
3. Add region metadata under `maps/<region>/`.

## How to Replace Sound Effects
Replace any `.mp3` file in `assets/sfx/` or `assets/music/` keeping the same filename.
