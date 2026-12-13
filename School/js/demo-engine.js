// =========================================================================
// ST SCHOOL DEMO ENGINE — 5 UI Designs, Dark/Normal Mode Toggle & SMS Modal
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
    badge: "Featured UI",
    featured: true,
    desc: "Structured institutional header with centered ST SCHOOL crest, Royal Navy & Gold palette, 3-column role login cards & crisp Bento hub.",
    tags: ["Centered Crest", "Royal Navy & Gold", "Desktop & Mobile"],
    swatch: "#1e3a8a",
    banner: "logos/st-school-banner.jpg",
    videoPalette: { bg: "#0c1b47", panel: "#ffffff", text: "#0f172a", primary: "#1e3a8a", accent: "#f59e0b", soft: "#e0e7ff" }
  },
  {
    id: "cyber",
    name: "Neon Cyber Aqua",
    shortName: "Cyber",
    badge: "STGames + Poki UI",
    featured: false,
    desc: "Poki-inspired glowing aqua & STGames cyber grid with left-aligned monospace header, horizontal tech hub tiles & dark campus banner.",
    tags: ["Cyber Aqua Grid", "Horizontal Tiles", "Neon Accents"],
    swatch: "#06b6d4",
    banner: "logos/st-school-banner-dark.jpg",
    videoPalette: { bg: "#040814", panel: "#0b1328", text: "#f8fafc", primary: "#06b6d4", accent: "#a855f7", soft: "#162040" }
  },
  {
    id: "bento",
    name: "Modern Bento Soft UI",
    shortName: "Bento",
    badge: "Floating Pill UI",
    featured: false,
    desc: "Floating rounded pill header & banner, 26px soft-shadow Bento cards, and full pill buttons for a clean app-like feel.",
    tags: ["Floating Pill Nav", "26px Bento Cards", "Pill Buttons"],
    swatch: "#4f46e5",
    banner: "logos/st-school-banner.jpg",
    videoPalette: { bg: "#312e81", panel: "#ffffff", text: "#111827", primary: "#4f46e5", accent: "#ea580c", soft: "#eef2ff" }
  },
  {
    id: "heritage",
    name: "Royal Heritage Academy",
    shortName: "Heritage",
    badge: "Editorial Serif",
    featured: false,
    desc: "Prestigious academic typography with Georgia serif headings, stacked crest top header, double gold border rules & formal cards.",
    tags: ["Serif Typography", "Stacked Crest", "Maroon & Gold"],
    swatch: "#881337",
    banner: "logos/st-school-banner.jpg",
    videoPalette: { bg: "#4c0519", panel: "#ffffff", text: "#230f13", primary: "#881337", accent: "#b45309", soft: "#f7f0e2" }
  },
  {
    id: "emerald",
    name: "Emerald Split Modern",
    shortName: "Emerald",
    badge: "Split-Row UI",
    featured: false,
    desc: "Deep forest-green full-bleed header with gold trim, mint canvas, and split horizontal hub rows with thick left color borders.",
    tags: ["Forest Header", "Split Hub Rows", "Left-Accent Cards"],
    swatch: "#047857",
    banner: "logos/st-school-banner.jpg",
    videoPalette: { bg: "#064e3b", panel: "#ffffff", text: "#05261a", primary: "#047857", accent: "#d97706", soft: "#d1fae5" }
  }
];

const TPL_STORAGE_KEY = "stschool_remake_template_v1";
const MODE_STORAGE_KEY = "stschool_remake_mode_v1";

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

export function getColorMode() {
  const saved = localStorage.getItem(MODE_STORAGE_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return "dark";
}

export function applyColorMode(mode) {
  const m = mode === "light" ? "light" : "dark";
  localStorage.setItem(MODE_STORAGE_KEY, m);
  document.documentElement.setAttribute("data-mode", m);
  document.body.setAttribute("data-mode", m);

  document.querySelectorAll("[data-mode-toggle]").forEach(btn => {
    btn.textContent = m === "dark" ? "☀️ Normal Mode" : "🌙 Dark Mode";
  });
  return m;
}

export function toggleColorMode() {
  return applyColorMode(getColorMode() === "dark" ? "light" : "dark");
}

export function applyDemoTemplate(tplId) {
  const tpl = getTemplateById(tplId);
  localStorage.setItem(TPL_STORAGE_KEY, tpl.id);
  document.documentElement.setAttribute("data-template", tpl.id);
  document.body.setAttribute("data-template", tpl.id);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", tpl.swatch);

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
  const text = `Hello STGames Team! I tried the ST SCHOOL Demo (${tpl.name} template) and want to build our own School Website with Auto SMS Attendance Notifications and all features. Topic: ${topic}`;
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
          <strong style="color:#fde047;">Connect with the STGames Team</strong> to create your own School Portal with real Auto SMS Attendance Notifications &amp; all features!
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
          Get your own school portal with your school logo, campus banners, <strong style="color:#fde047;">Auto SMS Attendance Notifications</strong>, FA1–SA2 Marks Matrix, Teacher, Student &amp; Parent portals!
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
  const mode = applyColorMode(getColorMode());
  const activeId = getActiveTemplateId();
  applyDemoTemplate(activeId);
  ensureGlobalModals();

  if (showTopBar && !document.getElementById("stDemoTopBar")) {
    const bar = document.createElement("div");
    bar.id = "stDemoTopBar";
    bar.className = "st-demo-bar";
    bar.innerHTML = `
      <div class="st-demo-left">
        <a class="st-demo-pill-link" href="index.html">🎨 Templates</a>
        <a class="st-demo-pill-link" href="${STGAMES_CONTACT.website}" target="_blank" rel="noopener">🌐 STGames.online</a>
        <div class="st-tpl-switcher" title="Switch Template Design Live">
          ${DEMO_TEMPLATES.map(t => `
            <button type="button" class="st-tpl-dot ${t.id === activeId ? "active" : ""}" data-tpl="${t.id}">
              <span class="swatch" style="background:${t.swatch};"></span>${t.shortName}
            </button>
          `).join("")}
        </div>
      </div>
      <div class="st-demo-left">
        <button type="button" class="st-demo-pill-link" data-mode-toggle>${mode === "dark" ? "☀️ Normal Mode" : "🌙 Dark Mode"}</button>
        <button type="button" class="st-demo-pill-link" id="stResetDemoBtn" title="Reset localStorage demo data">🔄 Reset</button>
        <button type="button" class="st-demo-pill-link st-demo-pill-cta" id="stOpenContactBtn">📞 Build Yours</button>
      </div>
    `;
    document.body.prepend(bar);

    bar.querySelectorAll(".st-tpl-dot").forEach(btn => {
      btn.onclick = () => applyDemoTemplate(btn.dataset.tpl);
    });
    bar.querySelector("[data-mode-toggle]").onclick = () => toggleColorMode();
    document.getElementById("stOpenContactBtn").onclick = () => showStGamesContactModal();
    document.getElementById("stResetDemoBtn").onclick = () => {
      if (confirm("Reset ST SCHOOL localStorage demo data back to fresh sample students, sections, marks & attendance?")) {
        localStorage.removeItem("stschool_remake_db_v1");
        sessionStorage.removeItem("stschool_remake_session_v1");
        location.reload();
      }
    };
  }
}

window.showDemoSmsModal = showDemoSmsModal;
window.showStGamesContactModal = showStGamesContactModal;
