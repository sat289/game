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

// 1. Sheru Bhai City / ST World Live Database (friendsgame-872f5)
const cityFirebaseConfig = {
  apiKey: "AIzaSyBzLchy5M2fLne4c7Ghw1KNN8wVrlZdd8M",
  authDomain: "friendsgame-872f5.firebaseapp.com",
  databaseURL: "https://friendsgame-872f5-default-rtdb.firebaseio.com",
  projectId: "friendsgame-872f5",
  storageBucket: "friendsgame-872f5.firebasestorage.app",
  messagingSenderId: "522534013233",
  appId: "1:522534013233:web:f5faa6e6795023d0420810",
  measurementId: "G-PW5H3G97QR"
};

// 2. Main ST GAMES Admin Studio Auth Project (stgames-289) — Exact same password as main admin.html!
const stAdminFirebaseConfig = {
  apiKey: "AIzaSyDOFx0_vpPDRDCkUW-deQjMNK5msOsGSnI",
  authDomain: "stgames-289.firebaseapp.com",
  databaseURL: "https://stgames-289-default-rtdb.firebaseio.com",
  projectId: "stgames-289",
  storageBucket: "stgames-289.firebasestorage.app",
  messagingSenderId: "916146081741",
  appId: "1:916146081741:web:eb343c4dc0c6648388fe84",
  measurementId: "G-P8RQ074PWX"
};

const app = initializeApp(cityFirebaseConfig);
const stAdminApp = initializeApp(stAdminFirebaseConfig, "stGamesAdminAuth");

try {
  getAnalytics(app);
} catch (e) {
  console.warn("Analytics skipped:", e.message);
}

export const db = getDatabase(app);
// Export `auth` linked directly to stgames-289 so your main ST GAMES admin password & Gmail reset link work!
export const auth = getAuth(stAdminApp);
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
