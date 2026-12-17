// ST Games - Firebase Config (stgames-289)
// Uses browser-ready ESM CDN imports for GitHub Pages (no bundler needed)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";

const firebaseConfig = {
  apiKey: "AIzaSyDOFx0_vpPDRDCkUW-deQjMNK5msOsGSnI",
  authDomain: "stgames-289.firebaseapp.com",
  databaseURL: "https://stgames-289-default-rtdb.firebaseio.com",
  projectId: "stgames-289",
  storageBucket: "stgames-289.firebasestorage.app",
  messagingSenderId: "916146081741",
  appId: "1:916146081741:web:eb343c4dc0c6648388fe84",
  measurementId: "G-P8RQ074PWX"
};

export const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);

let analytics = null;
try {
  analytics = getAnalytics(app);
} catch (_) {
  // Ignore if analytics is blocked by browser privacy settings
}
export { analytics };
