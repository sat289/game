// Firebase Analytics & Global Leaderboard for stgames.online (Modular SDK v10)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics, logEvent } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";
import { getDatabase, ref, set, get, query, orderByChild, limitToLast } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBzLchy5M2fLne4c7Ghw1KNN8wVrlZdd8M",
  authDomain: "friendsgame-872f5.firebaseapp.com",
  databaseURL: "https://friendsgame-872f5-default-rtdb.firebaseio.com",
  projectId: "friendsgame-872f5",
  storageBucket: "friendsgame-872f5.firebasestorage.app",
  messagingSenderId: "522534013233",
  appId: "1:522534013233:web:f5faa6e6795023d0420810",
  measurementId: "G-PW5H3G97QR"
};

let app = null, analytics = null, db = null;
try {
  app = initializeApp(firebaseConfig);
  db = getDatabase(app);
  try { analytics = getAnalytics(app); } catch (_) {}
} catch (err) {
  console.warn("Firebase init offline fallback:", err);
}

function getOrCreatePlayerId() {
  let pid = localStorage.getItem('st_sb_uid');
  if (!pid) {
    pid = 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    try { localStorage.setItem('st_sb_uid', pid); } catch (_) {}
  }
  return pid;
}

window.STFirebase = {
  playerId: getOrCreatePlayerId(),

  logLevelComplete(level, stars, mode = 'normal') {
    if (!analytics) return;
    try { logEvent(analytics, 'level_complete', { level, stars, mode }); } catch (_) {}
  },

  async syncScore(name, highestLevel, totalStars) {
    if (!db) return false;
    const cleanName = (name || 'Player').trim().slice(0, 16) || 'Player';
    const score = highestLevel * 1000 + totalStars;
    try {
      await set(ref(db, `sandballs_leaderboard/${this.playerId}`), {
        uid: this.playerId,
        name: cleanName,
        highestLevel,
        totalStars,
        score,
        updatedAt: Date.now()
      });
      return true;
    } catch (e) {
      console.warn("Firebase sync skipped:", e.message);
      return false;
    }
  },

  async fetchTop(limit = 20) {
    if (!db) return [];
    try {
      const q = query(ref(db, 'sandballs_leaderboard'), orderByChild('score'), limitToLast(limit));
      const snap = await get(q);
      if (!snap.exists()) return [];
      const rows = [];
      snap.forEach(child => rows.push(child.val()));
      rows.sort((a, b) => (b.score || 0) - (a.score || 0));
      return rows;
    } catch (e) {
      console.warn("Firebase fetch skipped:", e.message);
      return [];
    }
  }
};
