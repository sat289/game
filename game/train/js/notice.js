window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Notice = (function() {
  const TELUGU_ANNOUNCEMENTS = [
    "🔔 Yatrikulaku Mukhya Gamanika: Train No. 20833 Vande Bharat Express (VSKP - SC) Platform 1 pai siddhamga undi!",
    "📢 South Central Railway Swagatam! Train No. 12727 Godavari Express Vijayawada Junction nundi bayaluderutundi.",
    "🔔 Kripaya Dhyan De: Clean Station, Green Andhra & Telangana! Use Smart Ticket Kiosks for fast boarding.",
    "🚆 Train No. 12797 Venkatadri Express (Tirupati) — Boarding Passengers please proceed via Foot Overbridge.",
    "☕ Hot Irani Chai & Andhra Tiffins available inside Station Dining Hall! Happy Journey!"
  ];

  const ENGLISH_ANNOUNCEMENTS = [
    "🔔 May I have your attention please: Train No. 20833 Vande Bharat Express is ready on Platform 1!",
    "📢 Welcome to South Central Railway Junction — Connecting Vijayawada, Secunderabad, Vizag & Tirupati.",
    "🚆 Train No. 12727 Godavari Superfast Express — Passengers please board carefully.",
    "🎫 Smart Ticketing & Security Checkpoints open 24/7. Check the Schedule Board for departures!"
  ];

  let customNotice = "";
  let customUntil = 0;
  let rotateIdx = 0;
  let lastRotate = 0;

  function setLiveAnnouncement(msg, playChime = false) {
    customNotice = msg;
    customUntil = Date.now() + 14000;
    const el = document.getElementById("ledNoticeText");
    if (el) el.textContent = msg;
    if (playChime && window.RailTycoon.Audio) {
      window.RailTycoon.Audio.play("chime");
    }
  }

  function triggerSCRAnnouncement() {
    const state = window.RailTycoon.State;
    const list = state.settings.language === "tenglish" ? TELUGU_ANNOUNCEMENTS : ENGLISH_ANNOUNCEMENTS;
    rotateIdx = (rotateIdx + 1) % list.length;
    setLiveAnnouncement(list[rotateIdx], true);
    toast("📢 SCR Station Announcement Playing!", "train");
  }

  function toast(msg, type = "cash") {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    const div = document.createElement("div");
    div.className = "toast-item " + type;
    div.textContent = msg;
    stack.appendChild(div);
    setTimeout(() => {
      div.style.opacity = "0";
      div.style.transition = "opacity 0.35s";
      setTimeout(() => div.remove(), 360);
    }, 3200);
    while (stack.children.length > 4) stack.firstChild.remove();
  }

  function showPrereq(roomName, levelReq, targetRoomId) {
    const banner = document.getElementById("prereqBanner");
    const txt = document.getElementById("prereqText");
    const btn = document.getElementById("btnPrereqGo");
    if (!banner || !txt || !btn) return;
    txt.textContent = `⚠️ REQUIRE: ${roomName.toUpperCase()} LV.${levelReq}`;
    banner.classList.remove("hidden");
    btn.onclick = () => {
      banner.classList.add("hidden");
      if (window.RailTycoon.Main) window.RailTycoon.Main.focusRoom(targetRoomId);
      if (window.RailTycoon.Upgrades) window.RailTycoon.Upgrades.openRoomModal(targetRoomId);
    };
    clearTimeout(banner._t);
    banner._t = setTimeout(() => banner.classList.add("hidden"), 5000);
  }

  function update(state) {
    const now = Date.now();
    if (now < customUntil) return;
    if (now - lastRotate > 16000) {
      lastRotate = now;
      // Show upcoming scheduled train if available
      const upcoming = window.RailTycoon.Schedule ? window.RailTycoon.Schedule.getNextTrainSummary(state) : null;
      const el = document.getElementById("ledNoticeText");
      if (!el) return;
      if (upcoming) {
        el.textContent = upcoming;
      } else {
        const list = state.settings.language === "tenglish" ? TELUGU_ANNOUNCEMENTS : ENGLISH_ANNOUNCEMENTS;
        rotateIdx = (rotateIdx + 1) % list.length;
        el.textContent = list[rotateIdx];
      }
    }
  }

  function showTaskComplete(subText) {
    const el = document.getElementById("taskCompleteBanner");
    const sub = document.getElementById("tcSub");
    if (!el || !sub) return;
    sub.textContent = subText;
    el.classList.remove("hidden");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add("hidden"), 3400);
  }

  return { setLiveAnnouncement, triggerSCRAnnouncement, toast, showPrereq, showTaskComplete, update };
})();
