# Electron Rush AR — by STGames

A fresh, error-free **16:9 Real-Camera AR Shooter** built with clean HTML5, CSS3, and modular JavaScript.

## What Was Fixed & Built
1. **Loading Screen with Your Logo**: Displays `assets/logo.png` with animated glow and progress bar, and places your logo across the Lobby, Mode Select, Settings, In-Game HUD, and Match Complete screen.
2. **Reference-Style Lobby & Flow**:
   - Top bar (`HOME`, `ARMORY`, `STANDINGS`, `STORE`), credits counter, and settings.
   - Interactive rotatable weapon showcase (`VIPER`, `PULSE-X`, `VOLT-9`), `ELECTRON PASS TIER 1` card, and green `PLAY` button.
   - `CHECK YOUR SURROUNDINGS` safety screen -> `CHOOSE MODE` (`SOLO`, `FREE FOR ALL`, `TEAMS`).
3. **Real Mobile Camera (No Black Screen / No Fake Drones)**:
   - Uses `navigator.mediaDevices.getUserMedia` with `facingMode: "environment"` (rear mobile camera) and `playsinline muted autoplay` so mobile browsers render the live video immediately behind a transparent AR gameplay canvas.
   - Includes a live **Switch Camera** button (`📷`) and a **Load Real Mobile Video** option if you test offline without HTTPS.
4. **Automatic 16:9 Landscape (Never Asks User to Rotate)**:
   - Locks every screen to a strict **16:9** aspect ratio.
   - Automatically rotates the viewport 90° when held vertically and silently calls Fullscreen + `screen.orientation.lock("landscape")` on first tap.

## How to Run with Real Mobile Camera
Mobile browsers (Android Chrome & iOS Safari) require **HTTPS** or **localhost** to open the live camera.

### Option A: Quick Free HTTPS Hosting (Best for Mobile)
Upload this unzipped folder to **Netlify Drop**, **Vercel**, or **GitHub Pages** — open the HTTPS link on your phone and tap **PLAY** -> **I AGREE** -> **TEAMS**.

### Option B: Local Test Server
```bash
npx serve .
```
Open `http://localhost:3000` in your browser.

### Option C: Wrapping as an Android APK (Like Free Fire)
If you wrap this folder with **Capacitor** or **Android WebView**, add this to your `<activity>` in `AndroidManifest.xml` so Android forces landscape from the very first frame:
```xml
android:screenOrientation="sensorLandscape"
```
And include camera permission:
```xml
<uses-permission android:name="android.permission.CAMERA" />
```
