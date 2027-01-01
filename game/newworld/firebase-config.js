import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";
import {
  getDatabase,
  ref,
  onValue,
  update,
  push,
  set,
  remove,
  runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

export const ADMIN_EMAIL = "satishkommana630@gmail.com";

// Unified ST GAMES Firebase Project (stgames-289) for BOTH Admin Auth & Live City DB
// Fixes cross-project PERMISSION_DENIED when writing to cities, plots, worldSettings & requests!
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

const app = initializeApp(firebaseConfig);
try {
  getAnalytics(app);
} catch (e) {
  console.warn("Analytics skipped:", e.message);
}

export const db = getDatabase(app);
export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch(() => {});

export {
  ref,
  onValue,
  update,
  push,
  set,
  remove,
  runTransaction,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
};