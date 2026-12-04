// Firebase Modular Web SDK (CDN - Works directly on GitHub Pages / stgames.online)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-analytics.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

export const firebaseConfig = {
  apiKey: "AIzaSyBzLchy5M2fLne4c7Ghw1KNN8wVrlZdd8M",
  authDomain: "friendsgame-872f5.firebaseapp.com",
  databaseURL: "https://friendsgame-872f5-default-rtdb.firebaseio.com",
  projectId: "friendsgame-872f5",
  storageBucket: "friendsgame-872f5.firebasestorage.app",
  messagingSenderId: "522534013233",
  appId: "1:522534013233:web:f5faa6e6795023d0420810",
  measurementId: "G-PW5H3G97QR"
};

let app = null;
let db = null;
let analytics = null;
let firebaseReady = false;

try {
  app = initializeApp(firebaseConfig);
  db = getDatabase(app);
  try {
    analytics = getAnalytics(app);
  } catch (e) {
    // Analytics may be blocked in offline or local file:// mode
  }
  firebaseReady = true;
} catch (err) {
  console.warn("Firebase offline fallback active:", err);
}

export { app, db, analytics, firebaseReady };
