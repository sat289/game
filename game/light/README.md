# LIGHT WARS AR — ST GAMES

## Launch
Host the extracted project on HTTPS (GitHub Pages is suitable). Open the root `index.html`, choose **START GAME**, accept the safety notice, choose **SOLO**, then allow camera/AR access when Android Chrome requests it.

## AR renderer
`solo/xr-ar.js` is a Three.js WebGL renderer using the browser's **WebXR `immersive-ar` session**. On supported Android devices this uses the platform AR runtime (commonly ARCore) for camera passthrough, motion tracking and world-locked reference-space rendering.

- Requests `hit-test` for real-surface placement.
- Requests `anchors` and `depth-sensing` as optional features when available.
- Provides a tap-to-place arena anchor and animated portal entrance.
- Uses a low-resolution CPU depth mesh when `XRDepthInformation.getDepthInMeters()` is exposed, allowing nearby detected surfaces to write depth and occlude virtual drones. Quality and availability vary by device/runtime.
- Uses procedural 3D drone models and an in-game first-person Viper image with the hand already included in the original asset.
- The WebXR camera permission is requested by the browser when the player presses the Solo start action. If immersive WebXR is unavailable or denied, the app falls back to `getUserMedia()` camera mode and the existing 2D game renderer.

**Compatibility:** Use a current Android version, Google Chrome, Google Play Services for AR / ARCore support, and a device that supports WebXR immersive AR. WebXR is not available in every browser or on every phone. The app cannot force ARCore installation or grant camera permission on the user's behalf.

## Display
The game presentation uses a centered 16:9 landscape stage. On screens with a different aspect ratio it letterboxes to preserve the full game composition instead of stretching it. Enter fullscreen from the in-game fullscreen control; the browser may ask for a separate fullscreen gesture. Android system navigation/status bars remain controlled by Android and the browser/PWA container.

## First-person prop
The existing `gun_fp_viper.png` includes a gloved hand and is shown at the lower center of the game view as a fictional sci-fi game prop. It is a visual overlay, not a real weapon simulation.

## Existing project preservation
The existing Solo lobby, weapon selection, drone sprites, sound/effect modules, policies, wave logic and other assets remain in `solo/`. Multiplayer remains a Coming Soon placeholder in `multiple/`.

## Offline
The service worker precaches local game files, including the WebXR module. The first visit should be online so the app can cache its files. The Three.js module is loaded from jsDelivr, so the first AR launch needs internet unless the browser has cached that module. Basic Solo fallback files remain available offline after caching. Camera access still requires HTTPS or localhost, and WebXR AR availability depends on the device/runtime.

## Privacy and safe play
Camera access is user-controlled. This project does not upload or record camera video. Play stationary in a clear, well-lit area; do not play while walking, driving, using stairs, or pointing the camera at people. Drones and the first-person prop are fictional game visuals.

## Testing checklist
1. Deploy to HTTPS and open in Android Chrome.
2. Tap through the Solo launch flow and accept the browser camera/AR prompt.
3. Scan a visible floor or stable surface until the cyan hit-test reticle appears.
4. Tap to place the arena; the portal and drone wave should appear anchored in the tracked space.
5. Test the FIRE control and verify that the XR scene remains world-locked while moving the phone gently in place.
6. On unsupported devices, verify that the app requests ordinary camera permission and enters the fallback renderer.


## Real AR Studio (safe standalone experience)
Open `ar-studio.html` from the HTTPS site or select **START REAL AR** on the homepage. This is a separate, non-combat WebXR experience with live camera passthrough, real-world hit-testing, optional anchors, a portal and floating light sculptures. Tap the screen to place objects; switch between Portal and Light modes; Clear Objects removes the placements.

### Android Chrome requirements and limitations
- Use HTTPS (GitHub Pages is suitable), current Android Chrome, an ARCore-compatible phone, and updated Google Play Services for AR. Availability varies by exact phone, Android version, Chrome version and regional/device configuration.
- The app checks `navigator.xr.isSessionSupported('immersive-ar')` before enabling Start. It requests `hit-test` as required and anchors/light-estimation as optional features so missing optional support does not prevent startup.
- Chrome handles the camera and 3D-mapping permission prompt. The page does not call `getUserMedia`, upload camera frames, or record video.
- Hit-testing detects surfaces; anchors keep placed objects aligned during the current AR session when supported. These anchors are not saved as permanent room coordinates after the session ends.
- This browser implementation does not promise a full room mesh or universal per-pixel occlusion on every Android phone. Depth sensing and plane/mesh APIs vary by device/runtime.
- If unsupported, the page explains that immersive AR is unavailable; it does not pretend a normal video overlay is world tracking.

### Safe testing
Use a clear, stationary place with good lighting. Keep the phone in your hands while standing still; do not use AR near roads, stairs, balconies, or while walking. Do not point the camera at people without their permission.
