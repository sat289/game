# LIGHT WARS AR — ST GAMES (upgraded project)

## Run
Serve this folder from HTTPS (GitHub Pages is suitable). Camera access does not work on ordinary insecure HTTP origins. Open `/index.html`, then choose Play Solo.

## What was preserved
The original game has been moved intact into `solo/`, including its existing lobby/game code, drone PNGs, weapons, policies, effects, rules and audio modules. `solo/index.html` remains the original game entry point with the Spatial Director loaded before `main.js`.

## Spatial Director
- Mark a visible doorway and a cover landmark using the buttons at the top of Solo Mode.
- The existing drone AI is extended so wave drones animate into the scene from a marked doorway and marked cover anchors are preferred when the existing AI seeks cover.
- A doorway gate effect is shown during entrance/relocation events.
- Anchors use camera-space angular estimates and estimated distance. They are NOT persistent metric 3D world anchors and do NOT provide true room reconstruction or guaranteed occlusion.
- WebXR immersive-ar support is detected where available, but the existing game renderer is Canvas 2D rather than a WebGL XR renderer. Detection is informational; it does not claim XR world-locked rendering.

## Real device limitations
getUserMedia camera video + gyroscope + image motion are not equivalent to SLAM, depth sensing, semantic room understanding or depth occlusion. The project does not pretend to detect actual doors, trees or furniture automatically. Players mark visible landmarks manually. For true world-locked objects and real occlusion, a future renderer must use a supported WebXR/ARCore pipeline with hit-test, anchors, depth sensing and WebGL rendering, and must be tested on supported Android devices.

## Offline
The service worker precaches local project files for offline Solo Mode. The first visit must be online so files can be cached. Camera permission and some browser/device capabilities still depend on the installed browser and secure origin. External fonts/CDNs may not be available offline; local core game files are cached.

## Safety
This is a fictional camera-assisted game. Play stationary in a clear, well-lit area. Do not play while walking, driving, using stairs, or pointing the camera at people. Camera access is user-controlled and the app does not upload or record camera video by this code.
