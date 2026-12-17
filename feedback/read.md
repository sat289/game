# Feedback Folder Setup (`sat289/game/feedback/`)

## Files Inside `feedback/`
- `fb.js` — Firebase config (already set with `stgames-289`)
- `pop.js` — 2-min timer, game-exit popup, 1-week cooldown, localStorage lock, main page widget
- `index.html` — Public feedback page (`https://stgames.online/feedback/`)
- `admin.html` — Admin moderation + Save to GitHub (`https://stgames.online/feedback/admin.html`)
- `reviews.json` — Permanent archived reviews on GitHub
- `rules.json` — Realtime Database rules snippet (paste into Firebase Console)
- `code.html` — Copy-paste snippets for `index.html`, `/game/...` pages, and `sw.js`

## Quick Steps
1. Extract this ZIP into the root of `sat289/game` so the `feedback/` folder sits next to `index.html`.
2. In Firebase Console -> **Realtime Database -> Rules**, add the `"feedbacks"` block from `feedback/rules.json` and replace `YOUR_ADMIN_UID` with your Firebase Auth Admin UID.
3. Copy the snippets from `feedback/code.html` into your root `index.html` and game pages, then push to `main`.
4. Open `https://stgames.online/feedback/admin.html`, log in with your Firebase admin email/password, enter a Fine-Grained GitHub Token (Contents: Read & Write on `sat289/game`), and tap **Save Settings on This Device**.
