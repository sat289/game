# ST INDIAN BUS SIMULATOR — PRO V2 TESTING & VERIFICATION REPORT

## Automated Static & Asset Verification (Passed)
- **ES Module Syntax (`node --input-type=module --check`)**: All 25 JavaScript modules in `js/` passed with 0 syntax errors.
- **JSON Integrity**: All 16 JSON files (`manifest.json`, `data/*.json`, `maps/*/*.json`, `assets/dialogue/announcements.json`, `assets/animations/animation_clips.json`, `tools/asset_manifest.json`) validated cleanly.
- **GLB Binary Validation**: All 42 `.glb` models (including all 10 upgraded bus models) verified for valid `glTF` v2 magic headers, valid JSON chunks, and non-zero binary geometry buffers.
- **Referenced Asset Path Audit**: 100% of asset paths referenced across `index.html`, `data/*.json`, and `js/*.js` verified to exist on disk with zero missing or empty files.
- **Control Icon Audit**: All gameplay HUD control buttons in `index.html` use pure vector SVG icons with `title` and `aria-label` attributes and zero text abbreviations inside control symbols.

## Environment & Browser Notes / Limitations
- **Live Video Recording in VM**: This headless sandbox does not include a GPU-accelerated browser video recorder or physical Android device; therefore, a new live MP4 screen recording could not be captured inside the VM. All fixes were engineered directly from frame-by-frame inspection of your uploaded `20800.mp4` recording and verified via full syntax, GLB, JSON, and path integrity checks.
- **Android System Navigation Bar**: Standard mobile web browsers hide the Chrome URL bar inside `requestFullscreen()` on HTTPS (e.g., GitHub Pages or `stgames.online`), while Android OS gesture/system bars remain subject to OS-level browser policy unless installed as a Trusted Web Activity (TWA) or PWA via `manifest.json`.
