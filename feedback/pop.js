// ST Games Feedback Popup + Play Timer + Main Page Reviews Widget
// Stored in: feedback/pop.js (auto-resolves paths from root & nested /game/ folders)

import { db } from "./fb.js";
import { ref, push, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const PLAY_TRIGGER_MS = 2 * 60 * 1000;      // 2 minutes of active play
const EXIT_MIN_PLAY_MS = 45 * 1000;         // 45s play before game exit triggers popup
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;    // 7-day cooldown if dismissed

const KEYS = {
  SUBMITTED: "stgames_fb_submitted",
  SAVED_DATA: "stgames_fb_user_feedback",
  LAST_DISMISSED: "stgames_fb_last_dismissed",
  GAME_PLAY_MS: "stgames_fb_game_play_ms",
  LAST_GAME_NAME: "stgames_fb_last_game_name",
  SESSION_ASKED: "stgames_fb_asked_this_session"
};

const REVIEWS_JSON_URL = new URL("./reviews.json", import.meta.url).href;
const FEEDBACK_PAGE_URL = new URL("./index.html", import.meta.url).href;

export function escapeHtml(str = "") {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));
}

export function canAskFeedback() {
  if (localStorage.getItem(KEYS.SUBMITTED) === "true") return false;
  if (sessionStorage.getItem(KEYS.SESSION_ASKED) === "true") return false;
  const lastDismissed = Number(localStorage.getItem(KEYS.LAST_DISMISSED) || 0);
  if (Date.now() - lastDismissed < WEEK_MS) return false;
  return true;
}

function dismissForOneWeek() {
  localStorage.setItem(KEYS.LAST_DISMISSED, String(Date.now()));
  sessionStorage.setItem(KEYS.SESSION_ASKED, "true");
  document.getElementById("st-fb-overlay")?.remove();
}

export function showFeedbackPopup(gameNameOverride = "") {
  if (!canAskFeedback() || document.getElementById("st-fb-overlay")) return;
  sessionStorage.setItem(KEYS.SESSION_ASKED, "true");

  const detectedGame =
    gameNameOverride ||
    sessionStorage.getItem(KEYS.LAST_GAME_NAME) ||
    document.body?.dataset?.gameName ||
    document.title ||
    "ST Games";

  const overlay = document.createElement("div");
  overlay.id = "st-fb-overlay";
  overlay.innerHTML = `
    <style>
      #st-fb-overlay {
        position: fixed; inset: 0; background: rgba(5, 9, 20, 0.84);
        backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
        display: flex; align-items: center; justify-content: center;
        z-index: 999999; padding: 16px; font-family: system-ui, -apple-system, sans-serif;
        animation: stFbFadeIn 0.2s ease-out;
      }
      @keyframes stFbFadeIn { from { opacity: 0; } to { opacity: 1; } }
      .st-fb-modal {
        width: 100%; max-width: 390px; background: #0b1222; color: #f8fafc;
        border: 1px solid rgba(0, 245, 212, 0.55); border-radius: 18px; padding: 22px;
        box-shadow: 0 12px 40px rgba(0, 245, 212, 0.18); position: relative;
      }
      .st-fb-close {
        position: absolute; top: 12px; right: 14px; background: transparent; border: none;
        color: #94a3b8; font-size: 24px; line-height: 1; cursor: pointer; padding: 4px;
      }
      .st-fb-badge {
        display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 0.4px;
        color: #00f5d4; background: rgba(0, 245, 212, 0.12); padding: 4px 10px;
        border-radius: 99px; margin-bottom: 10px;
      }
      .st-fb-modal h3 { margin: 0 0 6px; font-size: 20px; color: #f8fafc; }
      .st-fb-modal p { margin: 0 0 14px; font-size: 13px; color: #94a3b8; line-height: 1.45; }
      .st-fb-stars { display: flex; gap: 8px; margin-bottom: 14px; user-select: none; }
      .st-fb-stars button {
        background: none; border: none; padding: 0; font-size: 30px; cursor: pointer;
        color: #334155; transition: transform 0.15s, color 0.15s;
      }
      .st-fb-stars button.active { color: #facc15; transform: scale(1.08); }
      .st-fb-input, .st-fb-textarea {
        width: 100%; box-sizing: border-box; background: #162036; color: #f8fafc;
        border: 1px solid #263450; border-radius: 11px; padding: 11px 12px;
        margin-bottom: 10px; font-size: 14px; font-family: inherit; outline: none;
      }
      .st-fb-input:focus, .st-fb-textarea:focus { border-color: #00f5d4; }
      .st-fb-actions { display: flex; gap: 10px; margin-top: 6px; }
      .st-fb-btn {
        flex: 1; padding: 12px; border-radius: 11px; border: none;
        font-weight: 700; cursor: pointer; font-size: 14px;
      }
      .st-fb-btn-primary { background: #00f5d4; color: #04131c; }
      .st-fb-btn-ghost { background: #1e293b; color: #cbd5e1; }
      .st-fb-btn:disabled { opacity: 0.6; cursor: not-allowed; }
      .st-fb-link {
        display: block; text-align: center; margin-top: 14px; font-size: 12px;
        color: #38bdf8; text-decoration: none;
      }
    </style>
    <div class="st-fb-modal" role="dialog" aria-modal="true" aria-label="Game Feedback">
      <button class="st-fb-close" id="st-fb-close-x" aria-label="Close">&times;</button>
      <span class="st-fb-badge">ST GAMES FEEDBACK</span>
      <h3>Enjoying the game?</h3>
      <p>Share a quick rating for <strong>${escapeHtml(detectedGame)}</strong>. We won't ask again once you submit.</p>
      <div class="st-fb-stars" id="st-fb-stars">
        <button type="button" data-v="1" aria-label="1 star">★</button>
        <button type="button" data-v="2" aria-label="2 stars">★</button>
        <button type="button" data-v="3" aria-label="3 stars">★</button>
        <button type="button" data-v="4" aria-label="4 stars">★</button>
        <button type="button" data-v="5" aria-label="5 stars">★</button>
      </div>
      <input id="st-fb-name" class="st-fb-input" placeholder="Your Name" maxlength="40" />
      <textarea id="st-fb-msg" class="st-fb-textarea" rows="3" placeholder="What did you like or want improved?" maxlength="400"></textarea>
      <div id="st-fb-err" style="color:#f87171;font-size:12px;min-height:16px;margin-bottom:6px;"></div>
      <div class="st-fb-actions">
        <button type="button" class="st-fb-btn st-fb-btn-ghost" id="st-fb-later">Not Now</button>
        <button type="button" class="st-fb-btn st-fb-btn-primary" id="st-fb-submit">Submit</button>
      </div>
      <a class="st-fb-link" href="${FEEDBACK_PAGE_URL}">See all player reviews →</a>
    </div>
  `;

  document.body.appendChild(overlay);

  let rating = 0;
  const starBtns = overlay.querySelectorAll("#st-fb-stars button");
  starBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      rating = Number(btn.dataset.v);
      starBtns.forEach((s) => s.classList.toggle("active", Number(s.dataset.v) <= rating));
    });
  });

  overlay.querySelector("#st-fb-close-x").onclick = dismissForOneWeek;
  overlay.querySelector("#st-fb-later").onclick = dismissForOneWeek;

  overlay.querySelector("#st-fb-submit").onclick = async () => {
    const name = overlay.querySelector("#st-fb-name").value.trim() || "Player";
    const message = overlay.querySelector("#st-fb-msg").value.trim();
    const err = overlay.querySelector("#st-fb-err");

    if (!rating) { err.textContent = "Please tap a star rating."; return; }
    if (message.length < 3) { err.textContent = "Please write a short comment (at least 3 characters)."; return; }

    const submitBtn = overlay.querySelector("#st-fb-submit");
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving...";
    err.textContent = "";

    const review = {
      name,
      game: detectedGame,
      rating,
      message,
      hidden: false,
      createdAt: Date.now()
    };

    try {
      await push(ref(db, "feedbacks"), review);
      localStorage.setItem(KEYS.SUBMITTED, "true");
      localStorage.setItem(KEYS.SAVED_DATA, JSON.stringify(review));
      sessionStorage.setItem(KEYS.GAME_PLAY_MS, "0");

      overlay.querySelector(".st-fb-modal").innerHTML = `
        <span class="st-fb-badge">SAVED</span>
        <h3>Thank you, ${escapeHtml(name)}!</h3>
        <p>Your review is saved locally and on ST Games. We won't bother you with this popup again.</p>
        <button type="button" class="st-fb-btn st-fb-btn-primary" style="width:100%;" id="st-fb-done">Back to ST Games</button>
      `;
      overlay.querySelector("#st-fb-done").onclick = () => overlay.remove();
    } catch (e) {
      err.textContent = "Could not save right now. Check connection and try again.";
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit";
    }
  };
}

let timerId = null;

export function startGameTracking(gameName = "") {
  if (gameName) {
    sessionStorage.setItem(KEYS.LAST_GAME_NAME, gameName);
  } else if (document.body?.dataset?.gameName || document.title) {
    sessionStorage.setItem(KEYS.LAST_GAME_NAME, document.body?.dataset?.gameName || document.title);
  }

  if (timerId || !canAskFeedback()) return;
  let elapsed = Number(sessionStorage.getItem(KEYS.GAME_PLAY_MS) || 0);

  timerId = setInterval(() => {
    if (document.visibilityState !== "visible") return;
    elapsed += 1000;
    sessionStorage.setItem(KEYS.GAME_PLAY_MS, String(elapsed));

    if (elapsed >= PLAY_TRIGGER_MS) {
      stopGameTracking();
      showFeedbackPopup();
    }
  }, 1000);
}

export function stopGameTracking() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

export function exitGameTracking() {
  stopGameTracking();
  const played = Number(sessionStorage.getItem(KEYS.GAME_PLAY_MS) || 0);
  if (played >= EXIT_MIN_PLAY_MS && canAskFeedback()) {
    sessionStorage.setItem(KEYS.GAME_PLAY_MS, "0");
    setTimeout(() => showFeedbackPopup(), 1000);
  }
}

// Auto-run based on <body data-page="game"> or <body data-page="main">
const pageType = document.body?.dataset?.page;
if (pageType === "game") {
  startGameTracking();
} else if (pageType === "main") {
  const played = Number(sessionStorage.getItem(KEYS.GAME_PLAY_MS) || 0);
  if (played >= EXIT_MIN_PLAY_MS && canAskFeedback()) {
    sessionStorage.setItem(KEYS.GAME_PLAY_MS, "0");
    setTimeout(() => showFeedbackPopup(), 1400);
  }
}

export async function fetchAllPublicReviews() {
  let archived = [];
  try {
    const res = await fetch(`${REVIEWS_JSON_URL}?v=${Date.now()}`, { cache: "no-store" });
    if (res.ok) {
      const parsed = await res.json();
      if (Array.isArray(parsed)) archived = parsed;
    }
  } catch (_) {}

  let live = [];
  try {
    const snap = await get(ref(db, "feedbacks"));
    if (snap.exists()) {
      const val = snap.val();
      live = Object.entries(val)
        .map(([id, item]) => ({ id, ...item }))
        .filter((item) => item && item.hidden !== true);
    }
  } catch (_) {}

  const map = new Map();
  [...archived, ...live].forEach((r) => {
    if (!r || r.hidden === true) return;
    map.set(r.id || `${r.createdAt}-${r.name}`, r);
  });

  return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function renderReviewsInto(containerId, limit = 6) {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.innerHTML = `<p style="color:#94a3b8;font-size:14px;">Loading player reviews...</p>`;

  const all = await fetchAllPublicReviews();
  const reviews = all.slice(0, limit);

  if (!reviews.length) {
    box.innerHTML = `<p style="color:#94a3b8;font-size:14px;">No reviews yet. Be the first player to review ST Games!</p>`;
    return;
  }

  box.innerHTML = reviews.map((r) => {
    const stars = Math.max(1, Math.min(5, Number(r.rating) || 5));
    const dateStr = r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "";
    return `
      <article style="background:#0f172a;color:#f8fafc;border:1px solid #1e293b;border-radius:14px;padding:14px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <strong style="font-size:15px;">${escapeHtml(r.name || "Player")}</strong>
          <span style="color:#facc15;letter-spacing:1px;font-size:14px;">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</span>
        </div>
        <div style="font-size:11px;color:#00f5d4;margin-bottom:6px;">
          ${r.game ? escapeHtml(r.game) : "ST Games"}${dateStr ? ` • <span style="color:#64748b;">${dateStr}</span>` : ""}
        </div>
        <p style="margin:0;color:#cbd5e1;font-size:14px;line-height:1.5;">${escapeHtml(r.message)}</p>
      </article>
    `;
  }).join("");
}

window.STFeedback = {
  startGame: startGameTracking,
  stopGame: stopGameTracking,
  exitGame: exitGameTracking,
  showPopup: showFeedbackPopup,
  renderReviews: renderReviewsInto
};
