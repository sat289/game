import {
  DEMO_TEMPLATES, initDemoShell, getActiveTemplateId, getTemplateById,
  toggleColorMode, showStGamesContactModal
} from "./demo-engine.js";
import { openTemplateVideoPreview, closeTemplateVideoPreview } from "./demo-video.js";
import { loadSchoolConfig, cloudSet, DEFAULT_CONFIG, escapeHTML } from "./cloud.js";

initDemoShell({ showTopBar: false });

document.getElementById("themeToggleBtn").onclick = () => toggleColorMode();
document.getElementById("navContactBtn").onclick = showStGamesContactModal;
document.getElementById("vidCloseBtn").onclick = closeTemplateVideoPreview;
document.getElementById("vidPreviewModal").addEventListener("click", e => {
  if (e.target.id === "vidPreviewModal") closeTemplateVideoPreview();
});

let currentSchoolName = DEFAULT_CONFIG.schoolName;

function syncResumeStrip() {
  const active = getTemplateById(getActiveTemplateId());
  document.getElementById("navSchoolTitle").textContent = currentSchoolName;
  document.getElementById("resumeTplTitle").textContent = `${currentSchoolName} — ${active.name}`;
  document.getElementById("resumePlayBtn").onclick = () => {
    window.location.href = `portal.html?tpl=${encodeURIComponent(active.id)}`;
  };
}

function renderDistinctMockup(tpl, schoolName) {
  const safeName = escapeHTML(schoolName);
  if (tpl.id === "classic") {
    return `
      <div class="tpl-mockup" style="background:#f4f6fb;color:#0f172a;">
        <div class="tpl-mock-bar" style="background:#ffffff;color:#1e3a8a;border-bottom:3px solid #1e3a8a;border-radius:10px;box-shadow:0 2px 6px rgba(0,0,0,0.06);">
          <img class="mini-logo" src="logos/st-school-logo.png" alt="${safeName}" />
          <span style="flex:1;text-align:center;font-weight:900;">${safeName}</span>
          <span style="font-size:0.62rem;color:#b45309;">CLASSIC</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;">
          <div style="background:#fff;border-radius:12px;overflow:hidden;border:1px solid #dce3ef;text-align:center;">
            <div style="background:#7c3aed;color:#fff;font-size:0.65rem;padding:5px;font-weight:800;">Teacher Portal</div>
            <div style="padding:14px 4px;font-size:0.70rem;font-weight:700;">📋 Marks &amp; Sections</div>
          </div>
          <div style="background:#fff;border-radius:12px;overflow:hidden;border:1px solid #dce3ef;text-align:center;">
            <div style="background:#ea580c;color:#fff;font-size:0.65rem;padding:5px;font-weight:800;">Student Portal</div>
            <div style="padding:14px 4px;font-size:0.70rem;font-weight:700;">🏆 Class 10 • Sec A</div>
          </div>
          <div style="background:#fff;border-radius:12px;overflow:hidden;border:1px solid #dce3ef;text-align:center;">
            <div style="background:#0284c7;color:#fff;font-size:0.65rem;padding:5px;font-weight:800;">Parent Portal</div>
            <div style="padding:14px 4px;font-size:0.70rem;font-weight:700;">📱 Auto SMS Alerts</div>
          </div>
        </div>
        <div style="font-size:0.70rem;font-weight:700;color:#475569;display:flex;justify-content:space-between;">
          <span>Centered Crest • 3 Role Cards • Clear Desktop &amp; Mobile</span><span style="color:#1e3a8a;">Royal Navy</span>
        </div>
      </div>`;
  }
  if (tpl.id === "cyber") {
    return `
      <div class="tpl-mockup" style="background:#040814;background-image:linear-gradient(rgba(34,211,238,0.09) 1px,transparent 1px),linear-gradient(90deg,rgba(34,211,238,0.09) 1px,transparent 1px);background-size:20px 20px;color:#f8fafc;">
        <div class="tpl-mock-bar" style="background:linear-gradient(90deg,#091126,#2a0d4f);border:1px solid #22d3ee;border-radius:6px;font-family:monospace;">
          <div style="display:flex;align-items:center;gap:6px;"><img class="mini-logo" style="border-color:#22d3ee;" src="logos/st-school-logo.png" alt="" /><span>${safeName}</span></div>
          <span style="color:#22d3ee;font-size:0.60rem;">● CYBER AQUA</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
          <div style="background:#0b1328;border:1px solid rgba(34,211,238,0.35);border-left:4px solid #06b6d4;border-radius:6px;padding:7px 10px;font-size:0.68rem;font-weight:800;display:flex;justify-content:space-between;"><span>⚡ Poki Aqua + STGames Cyber UI</span><span style="color:#22d3ee;">96%</span></div>
          <div style="background:#0b1328;border:1px solid rgba(168,85,247,0.4);border-left:4px solid #a855f7;border-radius:6px;padding:7px 10px;font-size:0.68rem;font-weight:800;display:flex;justify-content:space-between;"><span>📝 FA1–SA2 Matrix &amp; Auto Grades</span><span style="color:#c084fc;">A+</span></div>
        </div>
        <div style="font-size:0.66rem;font-family:monospace;color:#22d3ee;display:flex;justify-content:space-between;">
          <span>DARK &amp; NORMAL AQUA • TECH TILES</span><span>02</span>
        </div>
      </div>`;
  }
  if (tpl.id === "bento") {
    return `
      <div class="tpl-mockup" style="background:#eef2ec;color:#111827;">
        <div class="tpl-mock-bar" style="background:#ffffff;color:#4338ca;border-radius:999px;box-shadow:0 6px 16px rgba(0,0,0,0.07);padding:6px 12px;">
          <div style="display:flex;align-items:center;gap:6px;"><img class="mini-logo" src="logos/st-school-logo.png" alt="" /><span>${safeName}</span></div>
          <span style="background:#4f46e5;color:#fff;padding:2px 8px;border-radius:999px;font-size:0.60rem;">Bento UI</span>
        </div>
        <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:8px;margin-top:8px;">
          <div style="background:#ffffff;border-radius:18px;padding:10px;box-shadow:0 6px 16px rgba(0,0,0,0.06);">
            <div style="font-size:0.62rem;color:#6b7280;font-weight:700;">BENTO HUB</div>
            <div style="font-size:0.82rem;font-weight:900;color:#4338ca;margin-top:2px;">Teacher • Student • Parent</div>
            <div style="margin-top:6px;display:inline-block;background:#e0e7ff;color:#4338ca;font-size:0.60rem;font-weight:800;padding:3px 8px;border-radius:999px;">Pill Buttons</div>
          </div>
          <div style="background:#1e1b4b;color:#fff;border-radius:18px;padding:10px;display:flex;flex-direction:column;justify-content:center;align-items:center;">
            <span style="font-size:1.1rem;">🎓</span>
            <span style="font-size:0.65rem;font-weight:800;margin-top:2px;">26px Soft</span>
          </div>
        </div>
        <div style="font-size:0.66rem;font-weight:700;color:#4b5563;display:flex;justify-content:space-between;">
          <span>Floating Pill Nav • Soft Rounded Cards</span><span style="color:#4338ca;">Modern</span>
        </div>
      </div>`;
  }
  if (tpl.id === "heritage") {
    return `
      <div class="tpl-mockup" style="background:#faf5eb;color:#230f13;font-family:Georgia,serif;">
        <div style="background:#ffffff;border-top:4px solid #881337;border-bottom:3px double #b45309;padding:8px;text-align:center;">
          <img style="width:28px;height:28px;border-radius:50%;border:2px double #b45309;vertical-align:middle;" src="logos/st-school-logo.png" alt="" />
          <div style="font-weight:900;font-size:0.80rem;color:#881337;letter-spacing:0.06em;">${safeName}</div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
          <div style="background:#ffffff;border:1.5px solid #d6c2a1;padding:8px;border-radius:5px;">
            <div style="font-size:0.66rem;font-weight:800;color:#881337;">I. Examinations</div>
            <div style="font-size:0.60rem;color:#6b4c45;margin-top:2px;">FA1–SA2 Report</div>
          </div>
          <div style="background:#ffffff;border:1.5px solid #d6c2a1;padding:8px;border-radius:5px;">
            <div style="font-size:0.66rem;font-weight:800;color:#881337;">II. Attendance</div>
            <div style="font-size:0.60rem;color:#6b4c45;margin-top:2px;">Formal Register</div>
          </div>
        </div>
        <div style="font-size:0.65rem;font-weight:700;color:#881337;display:flex;justify-content:space-between;">
          <span>Editorial Serif • Double Gold Borders</span><span>Heritage</span>
        </div>
      </div>`;
  }
  return `
    <div class="tpl-mockup" style="background:#eaf6ef;color:#05261a;">
      <div class="tpl-mock-bar" style="background:linear-gradient(135deg,#064e3b,#059669);color:#fff;border-bottom:3px solid #f59e0b;border-radius:10px;">
        <div style="display:flex;align-items:center;gap:6px;"><img class="mini-logo" src="logos/st-school-logo.png" alt="" /><span>${safeName}</span></div>
        <span style="color:#fef08a;font-size:0.62rem;">EMERALD</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
        <div style="background:#fff;border-left:5px solid #059669;border-radius:10px;padding:7px 10px;display:flex;align-items:center;gap:8px;box-shadow:0 3px 8px rgba(0,0,0,0.05);">
          <span style="background:#d1fae5;width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:0.75rem;">✅</span>
          <span style="font-size:0.68rem;font-weight:800;">Split-Row Attendance &amp; Reports</span>
        </div>
        <div style="background:#fff;border-left:5px solid #0d9488;border-radius:10px;padding:7px 10px;display:flex;align-items:center;gap:8px;box-shadow:0 3px 8px rgba(0,0,0,0.05);">
          <span style="background:#d1fae5;width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:0.75rem;">📝</span>
          <span style="font-size:0.68rem;font-weight:800;">Marks Matrix &amp; Parent Portal</span>
        </div>
      </div>
      <div style="font-size:0.66rem;font-weight:700;color:#047857;display:flex;justify-content:space-between;">
        <span>Forest Header • Left-Accent Cards</span><span>Emerald</span>
      </div>
    </div>`;
}

function renderGrid() {
  const grid = document.getElementById("templateGrid");
  grid.innerHTML = DEMO_TEMPLATES.map(tpl => `
    <article class="tpl-card ${tpl.featured ? "featured-bento" : ""}" data-tpl="${tpl.id}" tabindex="0" aria-label="${tpl.name} school template">
      <div style="position:relative;">
        ${renderDistinctMockup(tpl, currentSchoolName)}
        <div class="hold-ring-overlay">
          <div class="hold-ring-circle"></div>
          <strong style="color:#fde047;font-size:0.86rem;">Opening Feature Video...</strong>
        </div>
      </div>
      <div class="tpl-info">
        <div class="tpl-title-row">
          <h4>${tpl.name}</h4>
          <span class="tpl-badge">${tpl.badge}</span>
        </div>
        <p class="tpl-desc">${tpl.desc}</p>
        <div class="tpl-tags">${tpl.tags.map(t => `<span>${t}</span>`).join("")}</div>
        <div class="tpl-actions">
          <button type="button" class="btn-launch" data-launch="${tpl.id}">🚀 Open Live Demo</button>
          <button type="button" class="btn-video-tap" data-preview="${tpl.id}" title="Watch feature walkthrough video">🎬 Hold / Video</button>
        </div>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll(".tpl-card").forEach(card => {
    const tplId = card.dataset.tpl;
    let holdTimer = null;
    let holdTriggered = false;

    const startHold = (e) => {
      if (e.target.closest("button")) return;
      holdTriggered = false;
      card.classList.add("holding");
      holdTimer = setTimeout(() => {
        holdTriggered = true;
        card.classList.remove("holding");
        openTemplateVideoPreview(tplId);
      }, 340);
    };
    const cancelHold = () => {
      clearTimeout(holdTimer);
      card.classList.remove("holding");
    };

    card.addEventListener("pointerdown", startHold);
    card.addEventListener("pointerup", cancelHold);
    card.addEventListener("pointerleave", cancelHold);
    card.addEventListener("pointercancel", cancelHold);
    card.addEventListener("contextmenu", e => e.preventDefault());

    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-preview]")) {
        e.stopPropagation();
        openTemplateVideoPreview(tplId);
        return;
      }
      if (e.target.closest("[data-launch]")) {
        e.stopPropagation();
        window.location.href = `portal.html?tpl=${encodeURIComponent(tplId)}`;
        return;
      }
      if (!holdTriggered) {
        window.location.href = `portal.html?tpl=${encodeURIComponent(tplId)}`;
      }
    });
  });
}

(async () => {
  const cfg = await loadSchoolConfig();
  currentSchoolName = cfg.schoolName || DEFAULT_CONFIG.schoolName;
  document.getElementById("remakeSchoolInput").value = currentSchoolName;
  syncResumeStrip();
  renderGrid();

  // Live Remake / Customize School Name bar
  const remakeBar = document.getElementById("remakeBar");
  document.getElementById("toggleRemakeBtn").onclick = () => remakeBar.classList.toggle("hidden");

  document.getElementById("applyRemakeBtn").onclick = async () => {
    const val = document.getElementById("remakeSchoolInput").value.trim();
    if (!val) return;
    currentSchoolName = val;
    const latest = await loadSchoolConfig();
    await cloudSet("publicConfig", { ...latest, schoolName: val });
    syncResumeStrip();
    renderGrid();
  };

  document.getElementById("resetRemakeBtn").onclick = async () => {
    currentSchoolName = DEFAULT_CONFIG.schoolName;
    document.getElementById("remakeSchoolInput").value = currentSchoolName;
    const latest = await loadSchoolConfig();
    await cloudSet("publicConfig", { ...latest, schoolName: currentSchoolName });
    syncResumeStrip();
    renderGrid();
  };
})();
