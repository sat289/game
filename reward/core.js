/* ST Rewards Hub — Shared Core Engine (Firebase, Auth, State, Modals, SFX, Helpers) */
(function (global) {
  "use strict";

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

  const BITCOTASKS_API_KEY = "uf729ewcfz15k3j6g57rr316wg86uy";
  const GIFT_COOLDOWN_MS = 6 * 60 * 60 * 1000;
  const DAILY_GAME_COIN_LIMIT = 200;
  const GAME_PLAY_SECONDS = 120;
  const GAME_REWARD_COINS = 10;

  const SFX_FILES = {
    tap: "./sfx_tap.mp3",
    coin: "./sfx_coin.mp3",
    gift_shake: "./sfx_gift_shake.mp3",
    gift_open: "./sfx_gift_open.mp3",
    success: "./sfx_success.mp3"
  };

  const SURVEYS = [
    { id: "cpx1", coins: 35,  mins: "2 Mins", stars: 5 },
    { id: "cpx2", coins: 60,  mins: "4 Mins", stars: 4 },
    { id: "cpx3", coins: 20,  mins: "1 Min",  stars: 4 },
    { id: "cpx4", coins: 85,  mins: "5 Mins", stars: 5 },
    { id: "cpx5", coins: 150, mins: "8 Mins", stars: 5 },
    { id: "cpx6", coins: 45,  mins: "3 Mins", stars: 4 }
  ];

  const OFFERS = [
    {
      id: "daily", name: "Daily Check-In", coins: 10, bg: "linear-gradient(135deg,#0d9488,#14b8a6)", type: "daily",
      svg: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M9 16l2 2 4-4"/></svg>'
    },
    {
      id: "cpxpro", name: "CPX Profile", coins: 25, bg: "linear-gradient(135deg,#4f46e5,#0ea5e9)", type: "cpx",
      svg: '<svg width="26" height="26" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="12" stroke="#fff" stroke-width="2.6"/><path d="M12 16.5l3 3 6-7" stroke="#32ffdc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    {
      id: "quiz", name: "Quick Survey", coins: 30, bg: "linear-gradient(135deg,#059669,#10b981)", type: "cpx",
      svg: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>'
    },
    {
      id: "speed", name: "Flash Poll", coins: 15, bg: "linear-gradient(135deg,#0891b2,#06b6d4)", type: "cpx",
      svg: '<svg width="24" height="24" viewBox="0 0 24 24" fill="#fde047"><path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"/></svg>'
    },
    {
      id: "mega", name: "BitcoTasks Wall", coins: 100, bg: "#090b10", type: "bitcotasks",
      img: "./bitcotasks-logo.png", imgFit: "contain"
    },
    {
      id: "portal", name: "ST Games Hub", coins: 8, bg: "#07222d", type: "portal",
      img: "https://stgames.online/logo/logo.jpg"
    }
  ];

  const PAYOUTS = [
    { id: "upi10",  brand: "paytm", amount: "₹10",  amountNum: 10,  label: "₹10 UPI / Paytm Cash",  coins: 1000 },
    { id: "gp10",   brand: "gplay", amount: "₹10",  amountNum: 10,  label: "₹10 Google Play Code",  coins: 1000 },
    { id: "upi20",  brand: "paytm", amount: "₹20",  amountNum: 20,  label: "₹20 UPI / Paytm Cash",  coins: 2000 },
    { id: "upi50",  brand: "paytm", amount: "₹50",  amountNum: 50,  label: "₹50 UPI / Paytm Cash",  coins: 5000 },
    { id: "gp100",  brand: "gplay", amount: "₹100", amountNum: 100, label: "₹100 Google Play Code", coins: 10000 },
    { id: "upi500", brand: "paytm", amount: "₹500", amountNum: 500, label: "₹500 UPI / Paytm Cash", coins: 50000 }
  ];

  const GPLAY_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><polygon points="3,2 14,12 3,22" fill="#22c55e"/><polygon points="3,2 18,9 14,12" fill="#38bdf8"/><polygon points="3,22 18,15 14,12" fill="#ef4444"/><polygon points="18,9 22,12 18,15 14,12" fill="#fbbf24"/></svg>';
  const PAYTM_BADGE = '<span style="font-weight:900;font-size:0.78rem;letter-spacing:-0.2px;padding:2px 7px;border-radius:7px;background:rgba(13,148,136,0.14);color:#0d9488;">UPI / Paytm</span>';

  const FALLBACK_ST_GAMES = [
    { id: "game-mxzdqqxl", title: "Cat Football", url: "game/football", logo: "logo/game-1797984818984-7937.png" },
    { id: "game-mxzdbmu0", title: "Cat Jump", url: "game/pawsling/index.html", logo: "logo/game-1797986771446-7945.png" },
    { id: "game-mxzbjfoq", title: "Infinity Castel", url: "game/infinite", logo: "logo/game-1797985974543-7941.png" },
    { id: "game-mxyucf3y", title: "Sky tower", url: "game/skytower", logo: "logo/game-1797986535354-7943.png" },
    { id: "game-mxy6cfp4", title: "ST Fold Home 3D", url: "game/paper/index.html", logo: "logo/game-1797911890375-18393.png" },
    { id: "game-mxxyezhj", title: "Fruit slice", url: "game/fruitslice", logo: "logo/game-1797898606275-7803.png" },
    { id: "game-mxxwfkti", title: "Quest task", url: "game/quest", logo: "logo/game-1797895270737-7776.png" },
    { id: "game-mxxvwhpf", title: "Bubble shoot", url: "game/bubble", logo: "logo/game-1797986180836-7940.png" },
    { id: "game-mx952ih5", title: "ST CARROM", url: "game/carrom/index.html", logo: "logo/game-1796398130342-13136.png" },
    { id: "game-mx8n5py9", title: "SAND BALLS", url: "game/sand/index.html", logo: "logo/game-1796368046646-13066.png" },
    { id: "game-mx3hk8rj", title: "GALAXY ATTACK", url: "game/galaxy/index.html", logo: "logo/game-1796056314789-11908.png" },
    { id: "game-mwxawqij", title: "ST Cricket 🏏", url: "game/cricket/index.html", logo: "logo/game-1795682343244-10172.png" }
  ];

  function getDeviceFingerprint() {
    let saved = "";
    try { saved = localStorage.getItem("st_device_fp") || ""; } catch (e) {}
    const raw = [
      navigator.userAgent || "",
      navigator.language || "",
      screen.width + "x" + screen.height + "x" + (screen.colorDepth || 24),
      (Intl.DateTimeFormat().resolvedOptions().timeZone || ""),
      navigator.hardwareConcurrency || 0
    ].join("|");
    let hash = 2166136261;
    for (let i = 0; i < raw.length; i++) {
      hash ^= raw.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const fp = "DEV_" + (hash >>> 0).toString(36).toUpperCase();
    if (!saved) {
      try { localStorage.setItem("st_device_fp", fp); } catch (e) {}
      return fp;
    }
    return saved;
  }

  const DEVICE_FP = getDeviceFingerprint();

  const state = {
    uid: null,
    user: null,
    isRealLogin: false,
    firebaseOnline: false,
    darkMode: false,
    sfxEnabled: true,
    coins: 25,
    referralCode: "STG2890",
    referredBy: "",
    createdAt: Date.now(),
    cpxAppId: "38532",
    lastGiftAt: 0,
    lastDailyClaim: "",
    feedbackClaimed: false,
    gameClaims: {},
    dailyGameCoins: {},
    giftTaps: 0,
    giftOpenedThisModal: false,
    tokenHistory: [],
    referHistory: [],
    transactions: [],
    selectedPayout: null,
    activeCongratsCode: ""
  };

  let auth = null, db = null, fbAuthMod = null, fbDbMod = null;
  let audioCtx = null;
  const audioPool = {};
  let confettiPieces = [], confettiRaf = null;

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.style.display = "none"; }, 3000);
  }

  function playSynthFallback(name) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (name === "tap") {
        osc.frequency.setValueAtTime(680, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.07);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now); osc.stop(now + 0.08);
      } else if (name === "coin") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(988, now);
        osc.frequency.setValueAtTime(1319, now + 0.08);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.start(now); osc.stop(now + 0.34);
      } else if (name === "gift_shake") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.linearRampToValueAtTime(520, now + 0.08);
        osc.frequency.linearRampToValueAtTime(340, now + 0.16);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now); osc.stop(now + 0.23);
      } else {
        osc.type = "triangle";
        [523, 659, 784, 1046].forEach(function (f, i) { osc.frequency.setValueAtTime(f, now + i * 0.08); });
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now); osc.stop(now + 0.56);
      }
    } catch (e) {}
  }

  function playSfx(name) {
    if (!state.sfxEnabled) return;
    try {
      if (!audioPool[name]) audioPool[name] = new Audio(SFX_FILES[name]);
      const a = audioPool[name];
      a.currentTime = 0;
      const p = a.play();
      if (p && p.catch) p.catch(function () { playSynthFallback(name); });
    } catch (e) { playSynthFallback(name); }
  }

  function fireConfetti(count) {
    const n = count || 75;
    const canvas = document.getElementById("confettiCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#32ffdc", "#fbbf24", "#17c3b2", "#38bdf8", "#a855f7", "#fde047"];
    for (let i = 0; i < n; i++) {
      confettiPieces.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 120,
        y: canvas.height * 0.42,
        vx: (Math.random() - 0.5) * 14,
        vy: -(Math.random() * 11 + 5),
        size: Math.random() * 7 + 4,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.3,
        life: 1
      });
    }
    if (confettiRaf) cancelAnimationFrame(confettiRaf);
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confettiPieces = confettiPieces.filter(function (p) { return p.life > 0.02; });
      for (let i = 0; i < confettiPieces.length; i++) {
        const p = confettiPieces[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.rot += p.vrot; p.life -= 0.012;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
      if (confettiPieces.length) confettiRaf = requestAnimationFrame(tick);
    }
    tick();
  }

  function fallbackCopy(text, msg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast(msg); } catch (e) {}
    document.body.removeChild(ta);
  }

  function copyText(text, msg) {
    const m = msg || "Copied!";
    playSfx("tap");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(m); }).catch(function () { fallbackCopy(text, m); });
    } else {
      fallbackCopy(text, m);
    }
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("open");
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove("open");
  }

  function getTodayKey() {
    const now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  }

  function resolveSiteUrl(path, isPage) {
    if (!path) return "";
    const raw = String(path).trim();
    if (/^https?:\/\//i.test(raw)) return raw;
    const clean = raw.replace(/^\/+/, "");
    const encoded = clean.split("/").map(function (seg) { return encodeURIComponent(seg); }).join("/");
    const base = (location.protocol === "http:" || location.protocol === "https:") ? "/" : "https://stgames.online/";
    let finalUrl = base + encoded;
    if (isPage && !/\.[a-z0-9]+($|\?)/i.test(finalUrl) && !finalUrl.endsWith("/")) {
      finalUrl += "/";
    }
    return finalUrl;
  }

  function saveLocalState() {
    try {
      localStorage.setItem("st_rewards_cyan_v2", JSON.stringify({
        coins: state.coins,
        referralCode: state.referralCode,
        referredBy: state.referredBy,
        createdAt: state.createdAt,
        cpxAppId: state.cpxAppId || "38532",
        lastGiftAt: state.lastGiftAt,
        lastDailyClaim: state.lastDailyClaim,
        feedbackClaimed: state.feedbackClaimed,
        gameClaims: state.gameClaims,
        dailyGameCoins: state.dailyGameCoins,
        sfxEnabled: state.sfxEnabled,
        darkMode: state.darkMode,
        tokenHistory: state.tokenHistory,
        referHistory: state.referHistory,
        transactions: state.transactions
      }));
    } catch (e) {}
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem("st_rewards_cyan_v2");
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.coins === "number") state.coins = d.coins;
      if (d.referralCode) state.referralCode = d.referralCode;
      if (d.referredBy) state.referredBy = d.referredBy;
      if (d.cpxAppId) state.cpxAppId = String(d.cpxAppId);
      if (typeof d.lastGiftAt === "number") state.lastGiftAt = Math.max(state.lastGiftAt || 0, d.lastGiftAt);
      if (d.lastDailyClaim) state.lastDailyClaim = d.lastDailyClaim;
      if (d.feedbackClaimed) state.feedbackClaimed = true;
      if (d.gameClaims && typeof d.gameClaims === "object") state.gameClaims = d.gameClaims;
      if (d.dailyGameCoins && typeof d.dailyGameCoins === "object") state.dailyGameCoins = d.dailyGameCoins;
      if (typeof d.createdAt === "number") state.createdAt = d.createdAt;
      if (typeof d.sfxEnabled === "boolean") state.sfxEnabled = d.sfxEnabled;
      if (typeof d.darkMode === "boolean") state.darkMode = d.darkMode;
      if (Array.isArray(d.tokenHistory)) state.tokenHistory = d.tokenHistory;
      if (Array.isArray(d.referHistory)) state.referHistory = d.referHistory;
      if (Array.isArray(d.transactions)) state.transactions = d.transactions;
    } catch (e) {}
  }

  function getSavedSession() {
    try {
      const raw = localStorage.getItem("st_rw_session_v3");
      if (!raw) return null;
      const s = JSON.parse(raw);
      return (s && s.uid) ? s : null;
    } catch (e) {
      return null;
    }
  }

  function saveSession(obj) {
    try { localStorage.setItem("st_rw_session_v3", JSON.stringify(obj)); } catch (e) {}
  }

  function clearSession() {
    try { localStorage.removeItem("st_rw_session_v3"); } catch (e) {}
  }

  function applyTheme() {
    document.body.classList.toggle("dark-theme", state.darkMode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", state.darkMode ? "#061820" : "#0d9488");
  }

  function isAllowedUserAccount(user) {
    if (!user || user.isAnonymous) return false;
    const providers = (user.providerData || []).map(function (p) { return p.providerId; });
    return providers.includes("google.com") || providers.includes("password");
  }

  function updateSharedHeader() {
    const coinsEl = document.getElementById("headerCoins");
    if (coinsEl) coinsEl.textContent = Number(state.coins || 0).toLocaleString("en-IN");
    const sfxBtn = document.getElementById("sfxToggleBtn");
    if (sfxBtn) sfxBtn.textContent = state.sfxEnabled ? "🔊" : "🔇";
    const accName = document.getElementById("accName");
    const accEmail = document.getElementById("accEmail");
    const accUid = document.getElementById("accUid");
    if (state.user) {
      if (accName) accName.textContent = state.user.displayName || "ST Player";
      if (accEmail) accEmail.textContent = state.user.email || "";
    }
    if (accUid && state.uid) accUid.textContent = state.uid;
  }

  async function creditCoins(amount, title, extraUserFields) {
    const dateStr = new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });
    state.coins = Math.max(0, state.coins + amount);
    state.tokenHistory.unshift({ title: title, coins: amount, date: dateStr });
    updateSharedHeader();
    saveLocalState();
    if (state.firebaseOnline && state.uid && fbDbMod && db) {
      try {
        const patch = Object.assign({ coins: state.coins }, extraUserFields || {});
        await fbDbMod.update(fbDbMod.ref(db, "earn_app/users/" + state.uid), patch);
        await fbDbMod.push(fbDbMod.ref(db, "earn_app/token_history/" + state.uid), {
          title: title,
          coins: amount,
          date: dateStr,
          ts: Date.now()
        });
      } catch (e) {}
    }
  }

  async function validateAndApplySignupReferralFirebase(uid, displayName, genCode, rawCode) {
    const code = (rawCode || "").trim().toUpperCase();
    if (!code || code.length < 4 || code === genCode) return { applied: false, reason: "" };

    let localDeviceClaimed = "";
    try { localDeviceClaimed = localStorage.getItem("st_ref_device_claimed") || ""; } catch (e) {}
    if (localDeviceClaimed) {
      return { applied: false, reason: "Referral skipped: This device already claimed a referral." };
    }

    try {
      const devSnap = await fbDbMod.get(fbDbMod.ref(db, "earn_app/claimed_devices/" + DEVICE_FP));
      if (devSnap.exists()) {
        return { applied: false, reason: "Referral skipped: Device already used a referral code." };
      }

      const codeSnap = await fbDbMod.get(fbDbMod.ref(db, "earn_app/referral_codes/" + code));
      if (!codeSnap.exists()) {
        return { applied: false, reason: "Referral code not found — account created without referral." };
      }

      const owner = codeSnap.val();
      if (owner.uid === uid || owner.deviceFp === DEVICE_FP) {
        return { applied: false, reason: "Referral skipped: Same-device referral is not allowed." };
      }

      const dateStr = new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });
      await fbDbMod.set(fbDbMod.ref(db, "earn_app/claimed_devices/" + DEVICE_FP), {
        uid: uid,
        usedCode: code,
        ts: Date.now()
      });
      await fbDbMod.push(fbDbMod.ref(db, "earn_app/refer_history/" + uid), {
        friendName: "Joined with " + code,
        coins: 25,
        date: dateStr,
        ts: Date.now()
      });

      const ownerBalSnap = await fbDbMod.get(fbDbMod.ref(db, "earn_app/users/" + owner.uid + "/coins"));
      const ownerCoins = Number(ownerBalSnap.val() || 0) + 50;
      await fbDbMod.update(fbDbMod.ref(db, "earn_app/users/" + owner.uid), { coins: ownerCoins });
      await fbDbMod.push(fbDbMod.ref(db, "earn_app/refer_history/" + owner.uid), {
        friendName: "New Friend (" + (displayName || "Player") + ")",
        coins: 50,
        date: dateStr,
        ts: Date.now()
      });

      try { localStorage.setItem("st_ref_device_claimed", code); } catch (e) {}
      return { applied: true, code: code };
    } catch (err) {
      return { applied: false, reason: "" };
    }
  }

  async function openAdminPanel() {
    playSfx("tap");
    const cpxInput = document.getElementById("adminCpxId");
    if (cpxInput) cpxInput.value = state.cpxAppId || "";
    openModal("adminModal");
    const listEl = document.getElementById("adminReqList");
    if (!listEl) return;
    if (!state.firebaseOnline || !fbDbMod || !db) {
      listEl.innerHTML = "<p>Host on stgames.online to manage live Firebase withdrawal requests.</p>";
      return;
    }
    try {
      const snap = await fbDbMod.get(fbDbMod.ref(db, "earn_app/withdrawals"));
      const data = snap.val();
      if (!data) { listEl.innerHTML = "<p>No withdrawal requests yet.</p>"; return; }
      listEl.innerHTML = Object.entries(data).reverse().slice(0, 15).map(function (entry) {
        const reqId = entry[0], r = entry[1];
        return '<div class="admin-req">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:4px;">' +
            '<strong>' + esc(r.label) + ' (' + r.coins + ' Coins)</strong>' +
            '<span style="color:' + (r.status === "approved" ? "#10b981" : "#f59e0b") + ';font-weight:800;">' + esc(r.status) + '</span>' +
          '</div>' +
          '<div style="color:var(--text-muted);margin-bottom:7px;">To: ' + esc(r.destination) + '</div>' +
          (r.status !== "approved"
            ? '<div style="display:flex;gap:6px;">' +
                '<input class="st-input" style="padding:6px 9px;font-size:0.76rem;" data-code-input="' + reqId + '" placeholder="Paste Redeem Code / UTR" />' +
                '<button class="st-btn-primary" style="padding:6px 10px;font-size:0.74rem;" data-approve-id="' + reqId + '" data-approve-uid="' + esc(r.uid) + '" data-approve-tx="' + esc(r.txKey || "") + '">Approve</button>' +
              '</div>'
            : '<div style="color:#10b981;font-family:monospace;font-weight:800;">Code: ' + esc(r.code) + '</div>') +
        '</div>';
      }).join("");
    } catch (err) {
      listEl.innerHTML = "<p>Could not load requests. Check Firebase rules.</p>";
    }
  }

  function wireSharedChrome() {
    const themeBtn = document.getElementById("themeToggleBtn");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        playSfx("tap");
        state.darkMode = !state.darkMode;
        applyTheme();
        saveLocalState();
      });
    }
    const gateThemeBtn = document.getElementById("gateThemeToggleBtn");
    if (gateThemeBtn) {
      gateThemeBtn.addEventListener("click", function () {
        playSfx("tap");
        state.darkMode = !state.darkMode;
        applyTheme();
        saveLocalState();
      });
    }
    const sfxBtn = document.getElementById("sfxToggleBtn");
    if (sfxBtn) {
      sfxBtn.addEventListener("click", function () {
        state.sfxEnabled = !state.sfxEnabled;
        updateSharedHeader();
        saveLocalState();
        if (state.sfxEnabled) playSfx("tap");
        showToast(state.sfxEnabled ? "SFX ON 🔊" : "SFX OFF 🔇");
      });
    }
    const rulesBtn = document.getElementById("rulesOpenBtn");
    if (rulesBtn) rulesBtn.addEventListener("click", function () { playSfx("tap"); openModal("rulesModal"); });

    const accBtn = document.getElementById("accountOpenBtn");
    if (accBtn) accBtn.addEventListener("click", function () { playSfx("tap"); openModal("accountModal"); });

    const adminBtn = document.getElementById("adminOpenBtn");
    if (adminBtn) adminBtn.addEventListener("click", openAdminPanel);

    const coinPill = document.getElementById("coinPillBtn");
    if (coinPill) {
      coinPill.addEventListener("click", function () {
        playSfx("tap");
        if (!location.pathname.endsWith("payment.html")) {
          location.href = "./payment.html";
        }
      });
    }

    document.querySelectorAll("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", function () { playSfx("tap"); closeModal(btn.dataset.close); });
    });
    document.querySelectorAll(".modal-backdrop").forEach(function (bd) {
      bd.addEventListener("click", function (e) { if (e.target === bd) bd.classList.remove("open"); });
    });

    const saveCpxBtn = document.getElementById("saveCpxBtn");
    if (saveCpxBtn) {
      saveCpxBtn.addEventListener("click", async function () {
        playSfx("tap");
        const val = (document.getElementById("adminCpxId").value || "").trim();
        state.cpxAppId = val;
        saveLocalState();
        if (state.firebaseOnline && fbDbMod && db) {
          try { await fbDbMod.set(fbDbMod.ref(db, "earn_app/cpx_config/appId"), val); } catch (e) {}
        }
        showToast(val ? "CPX App ID (" + val + ") saved!" : "CPX App ID cleared.");
      });
    }

    const adminReqList = document.getElementById("adminReqList");
    if (adminReqList) {
      adminReqList.addEventListener("click", async function (e) {
        const btn = e.target.closest("[data-approve-id]");
        if (!btn || !fbDbMod || !db) return;
        const reqId = btn.dataset.approveId;
        const targetUid = btn.dataset.approveUid;
        const txKey = btn.dataset.approveTx;
        const input = document.querySelector('[data-code-input="' + reqId + '"]');
        const code = (input ? input.value.trim() : "") || "STG-APPROVED-CODE";
        try {
          await fbDbMod.update(fbDbMod.ref(db, "earn_app/withdrawals/" + reqId), { status: "approved", code: code });
          if (targetUid && txKey) {
            await fbDbMod.update(fbDbMod.ref(db, "earn_app/transactions/" + targetUid + "/" + txKey), { status: "approved", code: code });
          }
          playSfx("success");
          showToast("Approved & code sent!");
          openAdminPanel();
        } catch (err) {
          showToast("Approval failed. Check Firebase rules.");
        }
      });
    }

    const signOutBtn = document.getElementById("signOutBtn");
    if (signOutBtn) {
      signOutBtn.addEventListener("click", async function () {
        playSfx("tap");
        try { if (fbAuthMod && auth) await fbAuthMod.signOut(auth); } catch (e) {}
        state.uid = null;
        state.user = null;
        state.isRealLogin = false;
        clearSession();
        closeModal("accountModal");
        location.replace("./login.html");
      });
    }
  }

  function hydrateSavedSession() {
    loadLocalState();
    applyTheme();
    const s = getSavedSession();
    if (s) {
      state.uid = s.uid;
      state.isRealLogin = true;
      state.user = { displayName: s.name || "", email: s.email || "" };
      const st = document.getElementById("syncText");
      if (st && (s.name || s.email)) st.textContent = "Synced: " + (s.name || s.email);
      const sd = document.getElementById("syncDot");
      if (sd) sd.style.background = "#32ffdc";
      const ab = document.getElementById("accountOpenBtn");
      if (ab) ab.textContent = "Account";
    }
    updateSharedHeader();
    return Boolean(s);
  }

  async function completeNewGoogleRegistration(params) {
    const user = params && params.user;
    const username = String((params && params.username) || "").trim();
    const password = String((params && params.password) || "");
    const rawRefCode = String((params && params.rawRefCode) || "").trim().toUpperCase();

    if (!user || !fbAuthMod || !fbDbMod || !db) {
      throw new Error("Firebase is not connected yet. Please try again.");
    }
    if (!username || username.length < 2) {
      throw new Error("Please enter your name / username (at least 2 characters).");
    }
    if (!password || password.length < 6) {
      throw new Error("Please enter a password (at least 6 characters).");
    }

    // Link Email & Password credential to the Google account so user can login with either Google or Email+Password
    if (user.email && fbAuthMod.EmailAuthProvider && fbAuthMod.linkWithCredential) {
      try {
        const cred = fbAuthMod.EmailAuthProvider.credential(user.email, password);
        await fbAuthMod.linkWithCredential(user, cred);
      } catch (linkErr) {
        const code = linkErr && linkErr.code ? String(linkErr.code) : "";
        if (code !== "auth/provider-already-linked" && code !== "auth/credential-already-in-use") {
          if (code === "auth/weak-password") {
            throw new Error("Password is too weak. Use at least 6 characters.");
          }
          if (code === "auth/requires-recent-login") {
            throw new Error("Session expired. Please click Google Sign-Up again.");
          }
        }
      }
    }

    // Update Firebase Auth profile displayName
    if (fbAuthMod.updateProfile) {
      try { await fbAuthMod.updateProfile(user, { displayName: username }); } catch (e) {}
    }

    const userRef = fbDbMod.ref(db, "earn_app/users/" + user.uid);
    const existingSnap = await fbDbMod.get(userRef);
    const genCode = "STG" + user.uid.slice(0, 5).toUpperCase();
    const nowTs = Date.now();
    const dateStr = new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });

    if (!existingSnap.exists()) {
      let refResult = { applied: false, reason: "" };
      if (rawRefCode) {
        refResult = await validateAndApplySignupReferralFirebase(user.uid, username, genCode, rawRefCode);
      }
      const startCoins = refResult.applied ? 50 : 25;
      const finalReferredBy = refResult.applied ? refResult.code : "NONE";

      await fbDbMod.set(userRef, {
        name: username,
        email: user.email || "",
        coins: startCoins,
        referralCode: genCode,
        referredBy: finalReferredBy,
        deviceFp: DEVICE_FP,
        lastGiftAt: 0,
        createdAt: nowTs
      });
      await fbDbMod.set(fbDbMod.ref(db, "earn_app/referral_codes/" + genCode), {
        uid: user.uid,
        deviceFp: DEVICE_FP
      });
      await fbDbMod.push(fbDbMod.ref(db, "earn_app/token_history/" + user.uid), {
        title: "Welcome Bonus",
        coins: 25,
        date: dateStr,
        ts: nowTs
      });
      if (refResult.applied) {
        await fbDbMod.push(fbDbMod.ref(db, "earn_app/token_history/" + user.uid), {
          title: "Sign-Up Referral (" + refResult.code + ")",
          coins: 25,
          date: dateStr,
          ts: nowTs + 1
        });
        try { sessionStorage.setItem("st_flash_toast", "Welcome " + username + "! +50 Coins (25 Welcome + 25 Referral)!"); } catch (e) {}
      } else if (refResult.reason) {
        try { sessionStorage.setItem("st_flash_toast", refResult.reason); } catch (e) {}
      } else {
        try { sessionStorage.setItem("st_flash_toast", "Welcome " + username + "! +25 Welcome ST Coins added!"); } catch (e) {}
      }
    }

    try {
      sessionStorage.removeItem("st_pending_signup_mode");
      sessionStorage.removeItem("st_pending_signup_ref");
    } catch (e) {}

    saveSession({ uid: user.uid, name: username, email: user.email || "" });
    location.replace("./index.html");
  }

  async function claimPromoCode(rawCode) {
    const code = String(rawCode || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!code || code.length < 3) {
      return { ok: false, message: "Please enter a valid promo code." };
    }
    if (!state.firebaseOnline || !state.uid || !fbDbMod || !db) {
      return { ok: false, message: "Connecting to Firebase... please wait a second and try again." };
    }

    try {
      const promoRef = fbDbMod.ref(db, "earn_app/promo_codes/" + code);
      const promoSnap = await fbDbMod.get(promoRef);
      if (!promoSnap.exists()) {
        return { ok: false, message: "Invalid promo code. Check the spelling and try again." };
      }

      const promo = promoSnap.val() || {};
      const now = Date.now();

      if (promo.active === false) {
        return { ok: false, message: "This promo code is currently paused by Admin." };
      }
      if (promo.startsAt && now < Number(promo.startsAt)) {
        const startText = new Date(Number(promo.startsAt)).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
        return { ok: false, message: "This promo code unlocks on " + startText + "!" };
      }
      if (promo.expiresAt && now > Number(promo.expiresAt)) {
        return { ok: false, message: "This promo code has expired!" };
      }

      const maxUses = Number(promo.maxUses || 0);
      const claimedCount = Number(promo.claimedCount || 0);
      if (maxUses > 0 && claimedCount >= maxUses) {
        return { ok: false, message: "Promo code limit reached! All claims have been used." };
      }

      const userClaimRef = fbDbMod.ref(db, "earn_app/promo_claims/" + code + "/" + state.uid);
      const claimSnap = await fbDbMod.get(userClaimRef);
      if (claimSnap.exists()) {
        return { ok: false, message: "You already claimed promo code " + code + "!" };
      }

      const rewardCoins = Math.max(1, Number(promo.coins || 0));

      // Record claim first (protected by !data.exists() rule)
      await fbDbMod.set(userClaimRef, {
        uid: state.uid,
        name: (state.user && (state.user.displayName || state.user.email)) || "ST Player",
        coins: rewardCoins,
        ts: now
      });

      // Safely increment claimedCount
      try {
        if (fbDbMod.runTransaction) {
          await fbDbMod.runTransaction(fbDbMod.ref(db, "earn_app/promo_codes/" + code + "/claimedCount"), function (cur) {
            return Number(cur || 0) + 1;
          });
        } else {
          await fbDbMod.update(promoRef, { claimedCount: claimedCount + 1 });
        }
      } catch (e) {}

      await creditCoins(rewardCoins, "Promo Code: " + code);
      return { ok: true, coins: rewardCoins, code: code, message: "+" + rewardCoins + " ST Coins claimed from " + code + "!" };
    } catch (err) {
      return { ok: false, message: "Could not verify promo code right now. Please try again." };
    }
  }

  async function initFirebase(opts) {
    const options = opts || {};
    const requireAuth = options.requireAuth !== false;
    const redirectIfLoggedIn = Boolean(options.redirectIfLoggedIn);
    const holdNewGoogleSignup = Boolean(options.holdNewGoogleSignup);
    const onNeedGoogleProfile = typeof options.onNeedGoogleProfile === "function" ? options.onNeedGoogleProfile : null;
    const loadHistory = Boolean(options.loadHistory);
    const onUserUpdate = typeof options.onUserUpdate === "function" ? options.onUserUpdate : null;
    const onHistoryUpdate = typeof options.onHistoryUpdate === "function" ? options.onHistoryUpdate : null;
    const onFirebaseReady = typeof options.onFirebaseReady === "function" ? options.onFirebaseReady : null;

    // If someone lands on index.html?ref=CODE while signed out, send straight to register.html?ref=CODE
    try {
      const refParam = new URLSearchParams(window.location.search).get("ref");
      if (requireAuth && !getSavedSession() && refParam && refParam.trim().length >= 4) {
        location.replace("./register.html?ref=" + encodeURIComponent(refParam.trim().toUpperCase()));
        return;
      }
    } catch (e) {}

    // Instant guard before Firebase SDK loads
    if (requireAuth && !getSavedSession()) {
      location.replace("./login.html");
      return;
    }

    try {
      const mods = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js"),
        import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js")
      ]);
      const appMod = mods[0], analyticsMod = mods[1], authMod = mods[2], dbMod = mods[3];
      fbAuthMod = authMod;
      fbDbMod = dbMod;
      const app = appMod.initializeApp(firebaseConfig);
      try { analyticsMod.getAnalytics(app); } catch (e) {}
      auth = authMod.getAuth(app);
      try { await authMod.setPersistence(auth, authMod.browserLocalPersistence); } catch (e) {}
      db = dbMod.getDatabase(app);

      if (onFirebaseReady) onFirebaseReady({ auth: auth, db: db, fbAuthMod: fbAuthMod, fbDbMod: fbDbMod });

      const gateMsg = document.getElementById("gateStatusMsg");
      if (gateMsg) gateMsg.textContent = "Firebase Auth Ready — Google & Email Login Only";

      dbMod.onValue(dbMod.ref(db, "earn_app/cpx_config/appId"), function (snap) {
        if (snap.val()) {
          state.cpxAppId = String(snap.val());
          saveLocalState();
        }
      }, function () {});

      authMod.onAuthStateChanged(auth, async function (user) {
        if (!user || !isAllowedUserAccount(user)) {
          if (user) {
            try { await authMod.signOut(auth); } catch (e) {}
            showToast("Guest or unsupported accounts are not allowed.");
          }
          const saved = getSavedSession();
          if (saved && String(saved.uid).startsWith("local_") && location.protocol === "file:") {
            return;
          }
          state.uid = null;
          state.user = null;
          state.isRealLogin = false;
          clearSession();
          if (requireAuth) {
            location.replace("./login.html");
          }
          return;
        }

        const userRef = dbMod.ref(db, "earn_app/users/" + user.uid);
        let existingSnap = null;
        try { existingSnap = await dbMod.get(userRef); } catch (e) {}

        const providers = (user.providerData || []).map(function (p) { return p.providerId; });
        const isGoogleOnlyNewUser = (!existingSnap || !existingSnap.exists()) && providers.includes("google.com") && !providers.includes("password");

        // On register.html: hold brand-new Google users so they can enter required Username, Password & optional Referral Code with auto-filled Gmail
        if (holdNewGoogleSignup && isGoogleOnlyNewUser && onNeedGoogleProfile) {
          state.uid = user.uid;
          state.user = user;
          state.firebaseOnline = true;
          onNeedGoogleProfile(user);
          return;
        }

        // If a brand-new Google user somehow lands on a protected page without finishing setup, send to register.html
        if (requireAuth && isGoogleOnlyNewUser) {
          clearSession();
          location.replace("./register.html");
          return;
        }

        state.uid = user.uid;
        state.user = user;
        state.isRealLogin = true;
        state.firebaseOnline = true;
        saveSession({ uid: user.uid, name: user.displayName || "", email: user.email || "" });

        let pendingMode = false;
        let pendingRef = "";
        let pendingName = "";
        try {
          pendingMode = sessionStorage.getItem("st_pending_signup_mode") === "1";
          pendingRef = (sessionStorage.getItem("st_pending_signup_ref") || "").trim().toUpperCase();
          pendingName = (sessionStorage.getItem("st_pending_signup_name") || "").trim();
        } catch (e) {}

        try {
          if (!existingSnap || !existingSnap.exists()) {
            const genCode = "STG" + user.uid.slice(0, 5).toUpperCase();
            const nowTs = Date.now();
            const dateStr = new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });
            const finalName = pendingName || user.displayName || user.email || "ST Player";

            let refResult = { applied: false, reason: "" };
            if (pendingMode && pendingRef) {
              refResult = await validateAndApplySignupReferralFirebase(user.uid, finalName, genCode, pendingRef);
            }

            const startCoins = refResult.applied ? 50 : 25;
            const finalReferredBy = refResult.applied ? refResult.code : "NONE";

            await dbMod.set(userRef, {
              name: finalName,
              email: user.email || "",
              coins: startCoins,
              referralCode: genCode,
              referredBy: finalReferredBy,
              deviceFp: DEVICE_FP,
              lastGiftAt: 0,
              createdAt: nowTs
            });
            await dbMod.set(dbMod.ref(db, "earn_app/referral_codes/" + genCode), {
              uid: user.uid,
              deviceFp: DEVICE_FP
            });
            await dbMod.push(dbMod.ref(db, "earn_app/token_history/" + user.uid), {
              title: "Welcome Bonus",
              coins: 25,
              date: dateStr,
              ts: nowTs
            });
            if (refResult.applied) {
              await dbMod.push(dbMod.ref(db, "earn_app/token_history/" + user.uid), {
                title: "Sign-Up Referral (" + refResult.code + ")",
                coins: 25,
                date: dateStr,
                ts: nowTs + 1
              });
              try { sessionStorage.setItem("st_flash_toast", "Welcome! +50 Coins (25 Welcome + 25 Referral ST Coins)!"); } catch (e) {}
            } else if (refResult.reason) {
              try { sessionStorage.setItem("st_flash_toast", refResult.reason); } catch (e) {}
            }
          } else if (pendingMode && pendingRef) {
            try { sessionStorage.setItem("st_flash_toast", "Existing account detected — referrals are not accepted after sign-up."); } catch (e) {}
          }
        } catch (e) {}

        try {
          sessionStorage.removeItem("st_pending_signup_mode");
          sessionStorage.removeItem("st_pending_signup_ref");
          sessionStorage.removeItem("st_pending_signup_name");
        } catch (e) {}

        if (redirectIfLoggedIn) {
          location.replace("./index.html");
          return;
        }

        const syncText = document.getElementById("syncText");
        if (syncText) syncText.textContent = "Synced: " + (user.displayName || user.email);
        const syncDot = document.getElementById("syncDot");
        if (syncDot) syncDot.style.background = "#32ffdc";
        const accBtn = document.getElementById("accountOpenBtn");
        if (accBtn) accBtn.textContent = "Account";
        updateSharedHeader();

        try {
          const flash = sessionStorage.getItem("st_flash_toast");
          if (flash) {
            sessionStorage.removeItem("st_flash_toast");
            showToast(flash);
            if (flash.indexOf("+50") !== -1) { playSfx("coin"); fireConfetti(60); }
          }
        } catch (e) {}

        dbMod.onValue(userRef, function (snap) {
          const d = snap.val();
          if (!d) return;
          state.coins = Number(d.coins || 0);
          if (d.referralCode) state.referralCode = d.referralCode;
          state.referredBy = d.referredBy || "NONE";
          if (typeof d.createdAt === "number") state.createdAt = d.createdAt;
          if (typeof d.lastGiftAt === "number") state.lastGiftAt = Math.max(state.lastGiftAt || 0, d.lastGiftAt);
          if (d.lastDailyClaim && d.lastDailyClaim > (state.lastDailyClaim || "")) state.lastDailyClaim = d.lastDailyClaim;
          if (d.feedbackClaimed) state.feedbackClaimed = true;
          if (d.gameClaims && typeof d.gameClaims === "object") {
            const mergedClaims = Object.assign({}, state.gameClaims || {});
            Object.keys(d.gameClaims).forEach(function (dayKey) {
              mergedClaims[dayKey] = Object.assign({}, mergedClaims[dayKey] || {}, d.gameClaims[dayKey] || {});
            });
            state.gameClaims = mergedClaims;
          }
          if (d.dailyGameCoins && typeof d.dailyGameCoins === "object") {
            const mergedDaily = Object.assign({}, state.dailyGameCoins || {});
            Object.keys(d.dailyGameCoins).forEach(function (dayKey) {
              mergedDaily[dayKey] = Math.max(Number(mergedDaily[dayKey] || 0), Number(d.dailyGameCoins[dayKey] || 0));
            });
            state.dailyGameCoins = mergedDaily;
          }
          updateSharedHeader();
          saveLocalState();
          if (onUserUpdate) onUserUpdate(state);
        });

        if (loadHistory) {
          dbMod.onValue(dbMod.ref(db, "earn_app/token_history/" + user.uid), function (snap) {
            const v = snap.val();
            state.tokenHistory = v ? Object.values(v).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }) : [];
            saveLocalState();
            if (onHistoryUpdate) onHistoryUpdate("tokens");
          });

          dbMod.onValue(dbMod.ref(db, "earn_app/refer_history/" + user.uid), function (snap) {
            const v = snap.val();
            state.referHistory = v ? Object.values(v).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }) : [];
            saveLocalState();
            if (onHistoryUpdate) onHistoryUpdate("refers");
          });

          dbMod.onValue(dbMod.ref(db, "earn_app/transactions/" + user.uid), function (snap) {
            const v = snap.val();
            state.transactions = v ? Object.values(v).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }) : [];
            saveLocalState();
            if (onHistoryUpdate) onHistoryUpdate("tx");
          });
        }
      });
    } catch (err) {
      const gateMsg = document.getElementById("gateStatusMsg");
      if (gateMsg) gateMsg.textContent = "Preview Mode — Sign in with Email to test (Firebase syncs live when hosted)";
    }
  }

  function openOfflineEmailSession(email, name, isSignup, rawRefCode) {
    const cleanEmail = email.toLowerCase();
    const dateStr = new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });
    state.uid = "local_" + cleanEmail.replace(/[^a-z0-9]/g, "").slice(0, 12);
    state.user = { displayName: name || cleanEmail.split("@")[0], email: cleanEmail };
    state.isRealLogin = true;
    state.firebaseOnline = false;
    state.referralCode = "STG" + state.uid.slice(-5).toUpperCase();

    if (isSignup) {
      state.coins = 25;
      state.createdAt = Date.now();
      state.tokenHistory = [{ title: "Welcome Bonus", coins: 25, date: dateStr }];
      state.referHistory = [];
      state.transactions = [];
      const code = (rawRefCode || "").trim().toUpperCase();
      let devClaimed = "";
      try { devClaimed = localStorage.getItem("st_ref_device_claimed") || ""; } catch (e) {}
      if (code && code.length >= 4 && code !== state.referralCode && !devClaimed) {
        state.referredBy = code;
        state.coins += 25;
        state.tokenHistory.unshift({ title: "Sign-Up Referral (" + code + ")", coins: 25, date: dateStr });
        state.referHistory.unshift({ friendName: "Joined with " + code, coins: 25, date: dateStr });
        try { localStorage.setItem("st_ref_device_claimed", code); } catch (e) {}
        try { sessionStorage.setItem("st_flash_toast", "Account created! +50 Coins (25 Welcome + 25 Referral ST Coins)"); } catch (e) {}
      } else {
        state.referredBy = "NONE";
        try { sessionStorage.setItem("st_flash_toast", code && devClaimed ? "Account created! Referral skipped (device already claimed)." : "New account created! +25 Welcome ST Coins."); } catch (e) {}
      }
    } else {
      if (!state.referredBy) state.referredBy = "NONE";
      try { sessionStorage.setItem("st_flash_toast", "Signed in!"); } catch (e) {}
    }

    saveSession({ uid: state.uid, name: state.user.displayName, email: state.user.email });
    saveLocalState();
    location.replace("./index.html");
  }

  global.STReward = {
    firebaseConfig: firebaseConfig,
    BITCOTASKS_API_KEY: BITCOTASKS_API_KEY,
    GIFT_COOLDOWN_MS: GIFT_COOLDOWN_MS,
    DAILY_GAME_COIN_LIMIT: DAILY_GAME_COIN_LIMIT,
    GAME_PLAY_SECONDS: GAME_PLAY_SECONDS,
    GAME_REWARD_COINS: GAME_REWARD_COINS,
    DEVICE_FP: DEVICE_FP,
    SURVEYS: SURVEYS,
    OFFERS: OFFERS,
    PAYOUTS: PAYOUTS,
    GPLAY_SVG: GPLAY_SVG,
    PAYTM_BADGE: PAYTM_BADGE,
    FALLBACK_ST_GAMES: FALLBACK_ST_GAMES,
    state: state,
    getFirebase: function () { return { auth: auth, db: db, fbAuthMod: fbAuthMod, fbDbMod: fbDbMod }; },
    esc: esc,
    showToast: showToast,
    playSfx: playSfx,
    fireConfetti: fireConfetti,
    copyText: copyText,
    openModal: openModal,
    closeModal: closeModal,
    getTodayKey: getTodayKey,
    resolveSiteUrl: resolveSiteUrl,
    saveLocalState: saveLocalState,
    loadLocalState: loadLocalState,
    getSavedSession: getSavedSession,
    saveSession: saveSession,
    clearSession: clearSession,
    applyTheme: applyTheme,
    updateSharedHeader: updateSharedHeader,
    creditCoins: creditCoins,
    openAdminPanel: openAdminPanel,
    wireSharedChrome: wireSharedChrome,
    hydrateSavedSession: hydrateSavedSession,
    initFirebase: initFirebase,
    completeNewGoogleRegistration: completeNewGoogleRegistration,
    claimPromoCode: claimPromoCode,
    openOfflineEmailSession: openOfflineEmailSession
  };
})(window);
