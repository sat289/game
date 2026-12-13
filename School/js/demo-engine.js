// =========================================================================
// ST SCHOOL DEMO ENGINE — 5 Distinct UI Designs, Sticky Switcher & SMS Modal
// =========================================================================

export const STGAMES_CONTACT = {
  brand: "STGames Team",
  founder: "Satish Kommana",
  website: "https://stgames.online",
  websiteDisplay: "stgames.online",
  phone: "+91 9281267188",
  phoneDigits: "919281267188",
  email: "satishkommana630@gmail.com",
  instagram: "@_satish_official_16",
  instagramUrl: "https://instagram.com/_satish_official_16",
  youtube: "@_satish_official_16",
  youtubeUrl: "https://youtube.com/@_satish_official_16"
};

export const DEMO_TEMPLATES = [
  {
    id: "classic",
    name: "Classic Royal Campus",
    shortName: "Classic",
    badge: "Traditional UI",
    desc: "Structured institutional layout with centered ST SCHOOL crest, Royal Navy header, colorful role headers & clean classic cards.",
    tags: ["Centered Header", "Royal Navy & Gold", "Classic Grid"],
    swatch: "#1e3a8a",
    banner: "logos/st-school-banner.jpg",
    videoPalette: { bg: "#0c1b47", panel: "#ffffff", text: "#0f172a", primary: "#1e3a8a", accent: "#f59e0b", soft: "#e0e7ff" }
  },
  {
    id: "cyber",
    name: "Neon Cyber Campus",
    shortName: "Cyber",
    badge: "Dark Futuristic UI",
    desc: "Dark midnight cyber grid with glowing neon cyan borders, left-aligned monospace header, horizontal tech tiles & sharp buttons.",
    tags: ["Dark Mode", "Cyber Grid", "Horizontal Tiles"],
    swatch: "#06b6d4",
    banner: "logos/st-school-banner-dark.jpg",
    videoPalette: { bg: "#040714", panel: "#0b1124", text: "#f8fafc", primary: "#06b6d4", accent: "#a855f7", soft: "#162040" }
  },
  {
    id: "bento",
    name: "Modern Bento Soft UI",
    shortName: "Bento",
    badge: "Soft Rounded UI",
    desc: "Floating pill header & banner, chunky 26px borderless soft-shadow Bento cards, pastel tinted inputs & full pill-shaped buttons.",
    tags: ["Floating Header", "26px Bento Cards", "Pill Buttons"],
    swatch: "#4f46e5",
    banner: "logos/st-school-banner.jpg",
    videoPalette: { bg: "#312e81", panel: "#ffffff", text: "#18181b", primary: "#4f46e5", accent: "#ea580c", soft: "#eef2ff" }
  },
  {
    id: "heritage",
    name: "Royal Heritage Academy",
    shortName: "Heritage",
    badge: "Editorial Serif UI",
    desc: "Prestigious parchment ivory canvas, Georgia serif headings, stacked crest top header, double gold rules & formal sharp-edged boxes.",
    tags: ["Serif Typography", "Stacked Crest", "Maroon & Gold"],
    swatch: "#881337",
    banner: "logos/st-school-banner.jpg",
    videoPalette: { bg: "#4c0519", panel: "#fffdf9", text: "#271115", primary: "#881337", accent: "#b45309", soft: "#f8f2e6" }
  },
  {
    id: "emerald",
    name: "Emerald Split Modern",
    shortName: "Emerald",
    badge: "Split-Row UI",
    desc: "Deep forest-green full-bleed banner header, mint canvas, split horizontal hub rows with thick colored left-accent strips & circular icons.",
    tags: ["Split Hub Rows", "Emerald Header", "Left-Accent Cards"],
    swatch: "#047857",
    banner: "logos/st-school-banner.jpg",
    videoPalette: { bg: "#064e3b", panel: "#ffffff", text: "#06281c", primary: "#047857", accent: "#d97706", soft: "#d1fae5" }
  }
];

const TPL_STORAGE_KEY = "stschool_demo_template_v1";

export function getTemplateById(id) {
  return DEMO_TEMPLATES.find(t => t.id === id) || DEMO_TEMPLATES[0];
}

export function getActiveTemplateId() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("tpl");
  if (q && DEMO_TEMPLATES.some(t => t.id === q)) {
    localStorage.setItem(TPL_STORAGE_KEY, q);
    return q;
  }
  const saved = localStorage.getItem(TPL_STORAGE_KEY);
  return DEMO_TEMPLATES.some(t => t.id === saved) ? saved : "classic";
}

export function applyDemoTemplate(tplId) {
  const tpl = getTemplateById(tplId);
  localStorage.setItem(TPL_STORAGE_KEY, tpl.id);
  document.documentElement.setAttribute("data-template", tpl.id);
  document.body.setAttribute("data-template", tpl.id);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", tpl.swatch);

  // Swap default ST SCHOOL banner cleanly between sunlit & dark cyber campus (unless admin uploaded custom data:image)
  document.querySelectorAll("[data-inst-banner]").forEach(img => {
    const cur = img.getAttribute("src") || "";
    if (!cur.startsWith("data:image/")) {
      img.src = tpl.banner;
    }
  });

  document.querySelectorAll(".st-tpl-dot").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tpl === tpl.id);
  });
  return tpl;
}

function buildWhatsAppUrl(topic = "School Website with Auto SMS Attendance Notifications") {
  const tpl = getTemplateById(getActiveTemplateId());
  const text = `Hello STGames Team! I tried the ST SCHOOL Demo Mode (${tpl.name} template) and want to build our own School Website with Auto SMS Attendance Notifications and all features. Topic: ${topic}`;
  return `https://wa.me/${STGAMES_CONTACT.phoneDigits}?text=${encodeURIComponent(text)}`;
}

function ensureGlobalModals() {
  if (!document.getElementById("stDemoSmsModal")) {
    const div = document.createElement("div");
    div.id = "stDemoSmsModal";
    div.className = "st-modal-backdrop hidden";
    div.innerHTML = `
      <div class="st-modal-card" role="dialog" aria-modal="true" aria-labelledby="stSmsModalTitle">
        <button type="button" class="st-modal-close" id="stSmsModalClose" aria-label="Close">✕</button>
        <div class="st-modal-badge">🔒 DEMO MODE — LIVE SMS DISABLED</div>
        <h3 class="st-modal-title" id="stSmsModalTitle">SMS System is Not Available in Demo Mode</h3>
        <p class="st-modal-desc" id="stSmsModalDesc">
          Automatic Absent SMS, Weekly Attendance Summaries, and Exam Result SMS Alerts are disabled in this public demo.
          <strong style="color:#fde047;">Connect with the STGames Team</strong> to create your own dedicated School Portal with real Auto SMS Attendance Notifications &amp; all features!
        </p>
        <div class="st-contact-box">
          <div class="st-contact-row"><span>🏢 Built By</span><strong>${STGAMES_CONTACT.brand} (${STGAMES_CONTACT.founder})</strong></div>
          <div class="st-contact-row"><span>🌐 Website</span><a href="${STGAMES_CONTACT.website}" target="_blank" rel="noopener">${STGAMES_CONTACT.websiteDisplay}</a></div>
          <div class="st-contact-row"><span>📱 WhatsApp / Call</span><a href="tel:${STGAMES_CONTACT.phone.replace(/\s+/g, "")}">${STGAMES_CONTACT.phone}</a></div>
          <div class="st-contact-row"><span>✉️ Email</span><a href="mailto:${STGAMES_CONTACT.email}">${STGAMES_CONTACT.email}</a></div>
          <div class="st-contact-row"><span>📸 Instagram &amp; YouTube</span><a href="${STGAMES_CONTACT.instagramUrl}" target="_blank" rel="noopener">${STGAMES_CONTACT.instagram}</a></div>
        </div>
        <div class="st-modal-actions">
          <a id="stSmsWaBtn" class="st-btn-wa" href="${buildWhatsAppUrl("Auto SMS School Portal")}" target="_blank" rel="noopener">💬 WhatsApp STGames</a>
          <a class="st-btn-site" href="${STGAMES_CONTACT.website}" target="_blank" rel="noopener">🌐 Visit STGames.online</a>
        </div>
      </div>
    `;
    document.body.appendChild(div);
    div.addEventListener("click", e => { if (e.target === div) div.classList.add("hidden"); });
    document.getElementById("stSmsModalClose").onclick = () => div.classList.add("hidden");
  }

  if (!document.getElementById("stContactModal")) {
    const div = document.createElement("div");
    div.id = "stContactModal";
    div.className = "st-modal-backdrop hidden";
    div.innerHTML = `
      <div class="st-modal-card" role="dialog" aria-modal="true">
        <button type="button" class="st-modal-close" id="stContactClose" aria-label="Close">✕</button>
        <div class="st-modal-badge">🚀 BUILD YOUR OWN SCHOOL WEBSITE</div>
        <h3 class="st-modal-title">Connect with STGames Team</h3>
        <p class="st-modal-desc">
          Get your own dedicated school portal with your school logo, campus banners, <strong style="color:#fde047;">Auto SMS Attendance Notifications</strong>, FA1–SA2 Marks Matrix, Teacher, Student, Parent &amp; Admin dashboards!
        </p>
        <div class="st-contact-box">
          <div class="st-contact-row"><span>🏢 Team</span><strong>${STGAMES_CONTACT.brand} (${STGAMES_CONTACT.founder})</strong></div>
          <div class="st-contact-row"><span>🌐 Website</span><a href="${STGAMES_CONTACT.website}" target="_blank" rel="noopener">${STGAMES_CONTACT.websiteDisplay}</a></div>
          <div class="st-contact-row"><span>📞 Call / WhatsApp</span><a href="tel:${STGAMES_CONTACT.phone.replace(/\s+/g, "")}">${STGAMES_CONTACT.phone}</a></div>
          <div class="st-contact-row"><span>✉️ Email</span><a href="mailto:${STGAMES_CONTACT.email}">${STGAMES_CONTACT.email}</a></div>
          <div class="st-contact-row"><span>📸 Instagram</span><a href="${STGAMES_CONTACT.instagramUrl}" target="_blank" rel="noopener">${STGAMES_CONTACT.instagram}</a></div>
          <div class="st-contact-row"><span>▶️ YouTube</span><a href="${STGAMES_CONTACT.youtubeUrl}" target="_blank" rel="noopener">${STGAMES_CONTACT.youtube}</a></div>
        </div>
        <div class="st-modal-actions">
          <a id="stContactWaBtn" class="st-btn-wa" href="${buildWhatsAppUrl("Create Custom School Portal")}" target="_blank" rel="noopener">💬 Chat on WhatsApp</a>
          <a class="st-btn-site" href="${STGAMES_CONTACT.website}" target="_blank" rel="noopener">🌐 Open STGames.online</a>
        </div>
      </div>
    `;
    document.body.appendChild(div);
    div.addEventListener("click", e => { if (e.target === div) div.classList.add("hidden"); });
    document.getElementById("stContactClose").onclick = () => div.classList.add("hidden");
  }
}

export function showDemoSmsModal(featureLabel = "Auto SMS Notification") {
  ensureGlobalModals();
  const titleEl = document.getElementById("stSmsModalTitle");
  const descEl = document.getElementById("stSmsModalDesc");
  const waBtn = document.getElementById("stSmsWaBtn");
  if (titleEl) titleEl.textContent = `${featureLabel} — Not Available in Demo Mode`;
  if (descEl) {
    descEl.innerHTML = `<strong>${featureLabel}</strong> is disabled in ST SCHOOL Demo Mode. Every other feature works live in local storage! <strong style="color:#fde047;">Connect with the STGames Team</strong> to create your own School Portal with live Auto SMS Attendance Notifications, Result SMS &amp; all features.`;
  }
  if (waBtn) waBtn.href = buildWhatsAppUrl(featureLabel);
  document.getElementById("stDemoSmsModal").classList.remove("hidden");
}

export function showStGamesContactModal() {
  ensureGlobalModals();
  const waBtn = document.getElementById("stContactWaBtn");
  if (waBtn) waBtn.href = buildWhatsAppUrl("Build Custom School Website");
  document.getElementById("stContactModal").classList.remove("hidden");
}

export function initDemoShell({ showTopBar = true } = {}) {
  const activeId = getActiveTemplateId();
  applyDemoTemplate(activeId);
  ensureGlobalModals();

  if (showTopBar && !document.getElementById("stDemoTopBar")) {
    const bar = document.createElement("div");
    bar.id = "stDemoTopBar";
    bar.className = "st-demo-bar";
    bar.innerHTML = `
      <div class="st-demo-left">
        <a class="st-demo-pill-link" href="index.html">🎨 All Templates</a>
        <a class="st-demo-pill-link" href="${STGAMES_CONTACT.website}" target="_blank" rel="noopener">🌐 STGames.online</a>
        <div class="st-tpl-switcher" title="Switch UI Design Live">
          ${DEMO_TEMPLATES.map(t => `
            <button type="button" class="st-tpl-dot ${t.id === activeId ? "active" : ""}" data-tpl="${t.id}">
              <span class="swatch" style="background:${t.swatch};"></span>${t.shortName}
            </button>
          `).join("")}
        </div>
      </div>
      <div class="st-demo-left">
        <button type="button" class="st-demo-pill-link" id="stResetDemoBtn" title="Reset localStorage demo data">🔄 Reset Demo</button>
        <button type="button" class="st-demo-pill-link st-demo-pill-cta" id="stOpenContactBtn">📞 Build Your School Website</button>
      </div>
    `;
    document.body.prepend(bar);

    bar.querySelectorAll(".st-tpl-dot").forEach(btn => {
      btn.onclick = () => applyDemoTemplate(btn.dataset.tpl);
    });
    document.getElementById("stOpenContactBtn").onclick = () => showStGamesContactModal();
    document.getElementById("stResetDemoBtn").onclick = () => {
      if (confirm("Reset ST SCHOOL localStorage demo data back to fresh sample students, marks, attendance & notices?")) {
        localStorage.removeItem("stschool_demo_db_v1");
        sessionStorage.removeItem("stschool_demo_session_v1");
        location.reload();
      }
    };
  }
}

window.showDemoSmsModal = showDemoSmsModal;
window.showStGamesContactModal = showStGamesContactModal;
