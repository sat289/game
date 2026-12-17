// feedback/fb.js — Dual Firebase Config (stgames-289 + friendsgame-872f5)
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";

// 1. Primary ST Games Project (Ratings, Settings, Feedback, Admin Auth)
const stMainConfig = {
  apiKey: "AIzaSyDOFx0_vpPDRDCkUW-deQjMNK5msOsGSnI",
  authDomain: "stgames-289.firebaseapp.com",
  databaseURL: "https://stgames-289-default-rtdb.firebaseio.com",
  projectId: "stgames-289",
  storageBucket: "stgames-289.firebasestorage.app",
  messagingSenderId: "916146081741",
  appId: "1:916146081741:web:eb343c4dc0c6648388fe84",
  measurementId: "G-P8RQ074PWX"
};

// 2. Telemetry / Secondary Project (friendsgame-872f5)
const telemetryConfig = {
  apiKey: "AIzaSyBzLchy5M2fLne4c7Ghw1KNN8wVrlZdd8M",
  authDomain: "friendsgame-872f5.firebaseapp.com",
  databaseURL: "https://friendsgame-872f5-default-rtdb.firebaseio.com",
  projectId: "friendsgame-872f5",
  storageBucket: "friendsgame-872f5.firebasestorage.app",
  messagingSenderId: "522534013233",
  appId: "1:522534013233:web:f5faa6e6795023d0420810",
  measurementId: "G-PW5H3G97QR"
};

// Reuse existing app if already initialized on index.html or a game page
export const stMainApp =
  getApps().find((a) => a.options?.projectId === "stgames-289") ||
  initializeApp(stMainConfig, "stGamesFeedbackApp");

export const telemetryApp =
  getApps().find((a) => a.options?.projectId === "friendsgame-872f5") ||
  initializeApp(telemetryConfig, "stGamesTelemetryApp");

// Databases & Auth for both projects
export const stMainDb = getDatabase(stMainApp);
export const stMainAuth = getAuth(stMainApp);

export const telemetryDb = getDatabase(telemetryApp);
export const telemetryAuth = getAuth(telemetryApp);

// Safe Analytics init (won't crash if blocked by privacy browsers)
let stMainAnalytics = null;
let telemetryAnalytics = null;
try { stMainAnalytics = getAnalytics(stMainApp); } catch (_) {}
try { telemetryAnalytics = getAnalytics(telemetryApp); } catch (_) {}
export { stMainAnalytics, telemetryAnalytics };

// =========================================================================
// ACTIVE EXPORTS USED BY feedback/pop.js, feedback/index.html & admin.html
// Default: uses stgames-289 for feedbacks & admin login.
// To store feedbacks in friendsgame-872f5 instead, change `stMainDb` -> `telemetryDb`.
// =========================================================================
export const app = stMainApp;
export const db = stMainDb;
export const auth = stMainAuth;
export const analytics = stMainAnalytics;
