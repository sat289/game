// =========================================================================
// TIMETABLE ENGINE — IMAGE UPLOAD OR EXCEL SHEET + ALL CLASSES / SPECIFIC CLASS
// Teachers can publish either an Excel-style Days x Time Slots spreadsheet OR
// an uploaded Timetable Image, targeted to "All Classes" OR any specific class.
// =========================================================================
import {
  cloudSet, cloudPush, cloudDelete, uploadImageToCloud,
  escapeHTML, sanitizeUrl, showToast, exportCSV, confirmAction,
  logActivity, safeKey, formatClassName
} from "./cloud.js";

export const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const DEFAULT_TIME_SLOTS = [
  { id: "p1", label: "09:00 - 09:45", isBreak: false },
  { id: "p2", label: "09:45 - 10:30", isBreak: false },
  { id: "p3", label: "10:45 - 11:30", isBreak: false },
  { id: "p4", label: "11:30 - 12:15", isBreak: false },
  { id: "brk", label: "12:15 - 01:00", isBreak: true, breakTitle: "LUNCH BREAK" },
  { id: "p5", label: "01:00 - 01:45", isBreak: false },
  { id: "p6", label: "01:45 - 02:30", isBreak: false }
];

function colLetter(index) {
  let s = "";
  let n = index;
  while (n >= 0) {
    s = String.fromCharCode((n % 26) + 65) + s;
    n = Math.floor(n / 26) - 1;
  }
  return s;
}

export function createEmptyTimetableSheet(targetKey) {
  const grid = {};
  for (const d of WEEK_DAYS) grid[d] = {};
  return {
    className: String(targetKey),
    timeSlots: DEFAULT_TIME_SLOTS.map(t => ({ ...t })),
    grid
  };
}

export function downloadTimetableExcel(sheet, schoolName = "ST SCHOOL") {
  const slots = sheet.timeSlots || [];
  const grid = sheet.grid || {};
  const targetLabel = formatClassName(sheet.className);
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="UTF-8" /></head>
    <body>
      <table border="1" style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11pt;">
        <tr>
          <th colspan="${slots.length + 1}" style="background:#15803d;color:#ffffff;font-size:14pt;padding:8px;">
            ${escapeHTML(schoolName)} — ${escapeHTML(targetLabel)} Timetable
          </th>
        </tr>
        <tr>
          <th style="background:#dcfce7;padding:6px;">Day / Time</th>
          ${slots.map(s => `<th style="background:${s.isBreak ? "#fef3c7" : "#dcfce7"};padding:6px;">${escapeHTML(s.label)}</th>`).join("")}
        </tr>
        ${WEEK_DAYS.map(day => `
          <tr>
            <td style="font-weight:bold;background:#f1f5f9;padding:6px;">${day}</td>
            ${slots.map(slot => {
              if (slot.isBreak) {
                return `<td style="background:#fef9c3;text-align:center;font-weight:bold;padding:6px;">${escapeHTML(slot.breakTitle || "BREAK")}</td>`;
              }
              const cell = (grid[day] && grid[day][slot.id]) || {};
              const sub = escapeHTML(cell.subject || "");
              const tch = cell.teacher ? `<br/><span style="color:#475569;font-size:9pt;">(${escapeHTML(cell.teacher)})</span>` : "";
              return `<td style="padding:6px;text-align:center;"><strong>${sub || "—"}</strong>${tch}</td>`;
            }).join("")}
          </tr>
        `).join("")}
      </table>
    </body>
    </html>
  `;
  const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${safeKey(targetLabel)}_Timetable.xls`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  showToast(`✅ Downloaded ${safeKey(targetLabel)}_Timetable.xls`, "success");
}

// =========================================================================
// MAIN TIMETABLE ENTRY POINT (Teacher Mode: Image or Excel | Student/Parent: View Both)
// =========================================================================
export function renderTimetableExcel(el, ctx) {
  const { editable = false } = ctx;
  if (editable) {
    renderTeacherTimetable(el, ctx);
  } else {
    renderViewerTimetable(el, ctx);
  }
}

function renderTeacherTimetable(el, ctx) {
  const { state, allowedClasses = ["10"], actorName = "Teacher", onSaved } = ctx;
  const classes = allowedClasses.length ? allowedClasses : ["10"];
  if (!state.ttMode) state.ttMode = "excel"; // "excel" | "image"
  if (!state.ttScope) state.ttScope = "specific"; // "all" | "specific"
  if (!state.ttSpecificClass || !classes.includes(String(state.ttSpecificClass))) {
    state.ttSpecificClass = classes.includes("10") ? "10" : String(classes[0]);
  }

  const activeTarget = state.ttScope === "all" ? "All" : String(state.ttSpecificClass);
  const targetLabel = formatClassName(activeTarget);

  el.innerHTML = `
    <div class="card no-print">
      <div class="card-header">
        <div class="card-title">📊 Timetable Publisher — Choose Format &amp; Target Class</div>
      </div>

      <!-- STEP 1: ASK FOR EXCEL SHEET OR IMAGE -->
      <div style="margin-bottom:14px;">
        <div style="font-size:0.78rem;font-weight:800;color:var(--muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.05em;">
          1. Select Timetable Type (Excel Sheet or Image)
        </div>
        <div class="subtabs" style="margin-bottom:0;">
          <button type="button" class="subtab-btn ${state.ttMode === "excel" ? "active" : ""}" data-ttmode="excel">📊 Excel Sheet Timetable</button>
          <button type="button" class="subtab-btn ${state.ttMode === "image" ? "active" : ""}" data-ttmode="image">🖼️ Upload Timetable Image</button>
        </div>
      </div>

      <!-- STEP 2: SEND FOR ALL CLASSES OR SPECIFIC CLASS -->
      <div class="form-grid" style="padding:12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--border);">
        <div class="form-group" style="margin-bottom:0;">
          <label>2. Send Timetable To</label>
          <select id="ttScopeSel">
            <option value="all" ${state.ttScope === "all" ? "selected" : ""}>🌐 All Classes (School-Wide)</option>
            <option value="specific" ${state.ttScope === "specific" ? "selected" : ""}>🏫 Specific Class</option>
          </select>
        </div>
        <div class="form-group ${state.ttScope === "all" ? "hidden" : ""}" id="ttSpecificWrap" style="margin-bottom:0;">
          <label>Select Specific Class</label>
          <select id="ttSpecClassSel">
            ${classes.map(c => `<option value="${escapeHTML(c)}" ${String(c) === String(state.ttSpecificClass) ? "selected" : ""}>${escapeHTML(formatClassName(c))}</option>`).join("")}
          </select>
        </div>
      </div>
    </div>

    <div id="ttBodyArea"></div>
  `;

  el.querySelectorAll("[data-ttmode]").forEach(btn => {
    btn.onclick = () => {
      state.ttMode = btn.dataset.ttmode;
      renderTeacherTimetable(el, ctx);
    };
  });

  document.getElementById("ttScopeSel").onchange = e => {
    state.ttScope = e.target.value;
    state.ttWorking = null;
    renderTeacherTimetable(el, ctx);
  };

  const specSel = document.getElementById("ttSpecClassSel");
  if (specSel) {
    specSel.onchange = e => {
      state.ttSpecificClass = e.target.value;
      state.ttWorking = null;
      renderTeacherTimetable(el, ctx);
    };
  }

  const bodyArea = document.getElementById("ttBodyArea");
  if (state.ttMode === "excel") {
    renderExcelEditor(bodyArea, { state, activeTarget, targetLabel, classes, actorName, onSaved, rerender: () => renderTeacherTimetable(el, ctx) });
  } else {
    renderImagePublisher(bodyArea, { state, activeTarget, targetLabel, actorName, onSaved, rerender: () => renderTeacherTimetable(el, ctx) });
  }
}

function renderExcelEditor(el, { state, activeTarget, targetLabel, classes, actorName, onSaved, rerender }) {
  if (!state.ttWorking || state.ttWorking.className !== activeTarget) {
    const existing = (state.timetableSheets || {})[activeTarget];
    state.ttWorking = existing
      ? JSON.parse(JSON.stringify(existing))
      : createEmptyTimetableSheet(activeTarget);
  }

  const sheet = state.ttWorking;
  const slots = Array.isArray(sheet.timeSlots) ? sheet.timeSlots : [];
  if (!sheet.grid) sheet.grid = {};
  for (const d of WEEK_DAYS) {
    if (!sheet.grid[d]) sheet.grid[d] = {};
  }

  const sheetTabs = ["All", ...classes];

  el.innerHTML = `
    <div class="card excel-sheet-card">
      <div class="excel-titlebar">
        <div class="excel-titlebar-left">
          <span>📊</span>
          <span>${escapeHTML(targetLabel)} — Timetable.xlsx</span>
          <span style="font-size:0.72rem;background:rgba(255,255,255,0.2);padding:2px 8px;border-radius:999px;">Editable Sheet</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;" class="no-print">
          <button type="button" id="ttAddColBtn" class="topbar-btn">➕ Add Time Slot</button>
          <button type="button" id="ttAddBreakBtn" class="topbar-btn">☕ Add Break</button>
          <button type="button" id="ttSaveBtn" class="topbar-btn" style="background:#facc15;color:#0f172a;border-color:#fde047;">💾 Save for ${escapeHTML(targetLabel)}</button>
          <button type="button" id="ttDlXlsBtn" class="topbar-btn">⬇️ Excel (.xls)</button>
          <button type="button" id="ttDlCsvBtn" class="topbar-btn">⬇️ CSV</button>
          <button type="button" id="ttPrintBtn" class="topbar-btn">🖨️ Print</button>
        </div>
      </div>

      <div class="excel-formula-bar no-print">
        <span class="excel-fx">fx</span>
        <span id="ttFormulaText">Editing ${escapeHTML(targetLabel)} Excel Timetable — tap any cell to enter Subject &amp; Teacher, then tap Save.</span>
      </div>

      <div class="excel-grid-wrap">
        <table class="excel-table" id="excelTimetableGrid">
          <thead>
            <tr class="excel-col-letters">
              <th></th>
              <th>A</th>
              ${slots.map((_, idx) => `<th>${colLetter(idx + 1)}</th>`).join("")}
            </tr>
            <tr class="excel-time-head">
              <th class="excel-row-num">1</th>
              <th>DAY / TIME</th>
              ${slots.map(slot => `
                <th>
                  <div>${escapeHTML(slot.label)}</div>
                  ${slot.isBreak ? `<div style="font-size:0.65rem;color:var(--brand-gold);">${escapeHTML(slot.breakTitle || "BREAK")}</div>` : ""}
                  <div class="excel-th-actions no-print">
                    <button type="button" class="tt-ren-col" data-id="${escapeHTML(slot.id)}" title="Edit time">✏️</button>
                    <button type="button" class="tt-del-col" data-id="${escapeHTML(slot.id)}" title="Remove column">✕</button>
                  </div>
                </th>
              `).join("")}
            </tr>
          </thead>
          <tbody>
            ${WEEK_DAYS.map((day, dIdx) => `
              <tr>
                <td class="excel-row-num">${dIdx + 2}</td>
                <td class="excel-day-cell">${day}</td>
                ${slots.map(slot => {
                  if (slot.isBreak) {
                    return `<td class="excel-cell is-break">${escapeHTML(slot.breakTitle || "LUNCH / BREAK")}</td>`;
                  }
                  const cell = (sheet.grid[day] && sheet.grid[day][slot.id]) || { subject: "", teacher: "" };
                  return `
                    <td class="excel-cell">
                      <input type="text" class="excel-edit-sub" data-day="${day}" data-slot="${escapeHTML(slot.id)}" value="${escapeHTML(cell.subject || "")}" placeholder="Subject..." />
                      <input type="text" class="excel-edit-tch" data-day="${day}" data-slot="${escapeHTML(slot.id)}" value="${escapeHTML(cell.teacher || "")}" placeholder="Teacher..." />
                    </td>`;
                }).join("")}
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="excel-sheet-tabs no-print">
        <span style="font-size:0.74rem;font-weight:800;color:var(--muted);margin-right:4px;">Sheets:</span>
        ${sheetTabs.map(t => `
          <button type="button" class="excel-tab-pill ${String(t) === activeTarget ? "active" : ""}" data-tabcls="${escapeHTML(t)}">
            ${t === "All" ? "🌐 All Classes" : "📄 " + escapeHTML(formatClassName(t))}
          </button>
        `).join("")}
      </div>
    </div>
  `;

  el.querySelectorAll(".excel-tab-pill").forEach(btn => {
    btn.onclick = () => {
      const val = btn.dataset.tabcls;
      if (val === "All") {
        state.ttScope = "all";
      } else {
        state.ttScope = "specific";
        state.ttSpecificClass = val;
      }
      state.ttWorking = null;
      rerender();
    };
  });

  document.getElementById("ttDlXlsBtn").onclick = () => downloadTimetableExcel(sheet, state.cfg?.schoolName || "ST SCHOOL");
  document.getElementById("ttDlCsvBtn").onclick = () => {
    const headers = ["Day", ...slots.map(s => s.label)];
    const rows = WEEK_DAYS.map(day => [
      day,
      ...slots.map(slot => {
        if (slot.isBreak) return slot.breakTitle || "BREAK";
        const c = (sheet.grid[day] && sheet.grid[day][slot.id]) || {};
        return c.subject ? (c.teacher ? `${c.subject} (${c.teacher})` : c.subject) : "";
      })
    ]);
    exportCSV(`${safeKey(targetLabel)}_Timetable.csv`, headers, rows);
  };
  document.getElementById("ttPrintBtn").onclick = () => window.print();

  const fxEl = document.getElementById("ttFormulaText");
  el.querySelectorAll(".excel-edit-sub").forEach(inp => {
    inp.addEventListener("focus", () => {
      if (fxEl) fxEl.textContent = `Editing ${targetLabel} • ${inp.dataset.day} • ${slots.find(s => s.id === inp.dataset.slot)?.label || ""} (Subject)`;
    });
    inp.addEventListener("input", () => {
      const { day, slot } = inp.dataset;
      if (!sheet.grid[day][slot]) sheet.grid[day][slot] = { subject: "", teacher: "" };
      sheet.grid[day][slot].subject = inp.value;
    });
  });

  el.querySelectorAll(".excel-edit-tch").forEach(inp => {
    inp.addEventListener("focus", () => {
      if (fxEl) fxEl.textContent = `Editing ${targetLabel} • ${inp.dataset.day} • ${slots.find(s => s.id === inp.dataset.slot)?.label || ""} (Teacher)`;
    });
    inp.addEventListener("input", () => {
      const { day, slot } = inp.dataset;
      if (!sheet.grid[day][slot]) sheet.grid[day][slot] = { subject: "", teacher: "" };
      sheet.grid[day][slot].teacher = inp.value;
    });
  });

  document.getElementById("ttAddColBtn").onclick = () => {
    const label = prompt("Enter Time Slot (e.g. 02:30 - 03:15):", "02:30 - 03:15");
    if (!label || !label.trim()) return;
    sheet.timeSlots.push({ id: "p_" + Date.now().toString(36), label: label.trim(), isBreak: false });
    rerender();
  };

  document.getElementById("ttAddBreakBtn").onclick = () => {
    const label = prompt("Enter Break Time (e.g. 10:30 - 10:45):", "10:30 - 10:45");
    if (!label || !label.trim()) return;
    const title = prompt("Break Label (e.g. SHORT BREAK or LUNCH BREAK):", "SHORT BREAK");
    sheet.timeSlots.push({ id: "b_" + Date.now().toString(36), label: label.trim(), isBreak: true, breakTitle: (title || "BREAK").trim() });
    rerender();
  };

  el.querySelectorAll(".tt-ren-col").forEach(btn => {
    btn.onclick = () => {
      const slot = sheet.timeSlots.find(s => s.id === btn.dataset.id);
      if (!slot) return;
      const next = prompt("Edit Time Slot:", slot.label);
      if (!next || !next.trim()) return;
      slot.label = next.trim();
      if (slot.isBreak) {
        const bt = prompt("Edit Break Label:", slot.breakTitle || "BREAK");
        if (bt && bt.trim()) slot.breakTitle = bt.trim();
      }
      rerender();
    };
  });

  el.querySelectorAll(".tt-del-col").forEach(btn => {
    btn.onclick = async () => {
      const slot = sheet.timeSlots.find(s => s.id === btn.dataset.id);
      if (!slot) return;
      if (!(await confirmAction("Delete Time Column?", `Remove "${slot.label}" column from ${targetLabel} timetable?`))) return;
      sheet.timeSlots = sheet.timeSlots.filter(s => s.id !== slot.id);
      rerender();
    };
  });

  document.getElementById("ttSaveBtn").onclick = async () => {
    const saveBtn = document.getElementById("ttSaveBtn");
    saveBtn.disabled = true;
    saveBtn.textContent = "⏳ Saving...";
    try {
      await cloudSet(`timetableSheets/${safeKey(activeTarget)}`, sheet);
      if (!state.timetableSheets) state.timetableSheets = {};
      state.timetableSheets[safeKey(activeTarget)] = JSON.parse(JSON.stringify(sheet));
      await logActivity(actorName, "teacher", `Saved Excel Timetable for ${targetLabel}`);
      showToast(`✅ Excel Timetable published for ${targetLabel}!`, "success");
      if (onSaved) await onSaved();
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = `💾 Save for ${targetLabel}`;
    }
  };
}

function renderImagePublisher(el, { state, activeTarget, targetLabel, actorName, onSaved }) {
  const images = state.timetableImages || [];

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="card-title">🖼️ Upload Timetable Image — Sending To: <span class="badge badge-cat">${escapeHTML(targetLabel)}</span></div>
      </div>
      <form id="ttImgForm">
        <div class="form-grid">
          <div class="form-group">
            <label>Timetable Title</label>
            <input id="ttImgTitle" placeholder="e.g. ${escapeHTML(targetLabel)} Weekly / Exam Timetable" required />
          </div>
          <div class="form-group">
            <label>Select Timetable Image (JPG / PNG)</label>
            <input id="ttImgFile" type="file" accept="image/*" required />
          </div>
        </div>
        <button type="submit" id="ttImgUploadBtn" class="btn btn-primary">📤 Publish Timetable Image to ${escapeHTML(targetLabel)}</button>
      </form>
    </div>

    <div class="card">
      <div class="card-header"><div class="card-title">Published Timetable Images (${images.length})</div></div>
      ${images.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">🖼️</div>
          <strong>No Timetable Images Uploaded Yet</strong>
          <span>Upload a photo or screenshot of your timetable above and send it to All Classes or any Specific Class.</span>
        </div>
      ` : `
        <div class="media-grid">
          ${images.map(img => `
            <div class="media-card">
              <img src="${sanitizeUrl(img.url)}" class="media-thumb tt-zoom-img" data-title="${escapeHTML(img.title)}" alt="${escapeHTML(img.title)}" />
              <div class="media-body">
                <span class="badge badge-cat">${escapeHTML(formatClassName(img.targetClass || "All"))}</span>
                <h4 style="margin-top:6px;">${escapeHTML(img.title)}</h4>
                <p style="font-size:0.76rem;color:var(--muted);">${escapeHTML(img.uploadedAt || "")} • By ${escapeHTML(img.uploadedBy || "Teacher")}</p>
              </div>
              <div class="media-actions">
                <a class="btn btn-primary btn-sm" href="${sanitizeUrl(img.url)}" download="${safeKey(img.title)}.jpg">⬇ Save</a>
                <button type="button" class="btn btn-danger btn-sm tt-del-img" data-key="${escapeHTML(img._key)}">🗑️ Delete</button>
              </div>
            </div>
          `).join("")}
        </div>
      `}
    </div>
  `;

  document.getElementById("ttImgForm").onsubmit = async e => {
    e.preventDefault();
    const file = document.getElementById("ttImgFile").files[0];
    if (!file) return;
    const btn = document.getElementById("ttImgUploadBtn");
    btn.disabled = true; btn.textContent = "⏳ Uploading Image...";
    try {
      const url = await uploadImageToCloud(file, state.cfg, 1100);
      const title = document.getElementById("ttImgTitle").value.trim();
      await cloudPush("timetableImages", {
        title,
        targetClass: activeTarget,
        url,
        uploadedBy: actorName,
        uploadedAt: new Date().toISOString().slice(0, 10)
      });
      await logActivity(actorName, "teacher", `Published Timetable Image (${title}) for ${targetLabel}`);
      showToast(`✅ Timetable image sent to ${targetLabel}!`, "success");
      if (onSaved) await onSaved();
    } catch (err) {
      showToast("❌ Upload failed: " + err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = `📤 Publish Timetable Image to ${targetLabel}`;
    }
  };

  el.querySelectorAll(".tt-zoom-img").forEach(im => {
    im.onclick = () => {
      const lb = document.getElementById("lightboxModal");
      if (!lb) return;
      document.getElementById("lbImg").src = im.src;
      document.getElementById("lbTitle").textContent = im.dataset.title || "Timetable Image";
      lb.classList.remove("hidden");
    };
  });

  el.querySelectorAll(".tt-del-img").forEach(btn => {
    btn.onclick = async () => {
      if (!(await confirmAction("Delete Timetable Image?", "Remove this timetable image?"))) return;
      await cloudDelete(`timetableImages/${btn.dataset.key}`);
      showToast("Timetable image deleted.", "info");
      if (onSaved) await onSaved();
    };
  });
}

// =========================================================================
// STUDENT & PARENT VIEWER (Shows Matching Timetable Images + Excel Sheet)
// =========================================================================
function renderViewerTimetable(el, ctx) {
  const { state, allowedClasses = ["10"] } = ctx;
  const studentClass = String(allowedClasses[0] || "10");

  // Filter timetable images targeted to All Classes OR this student's class
  const matchingImages = (state.timetableImages || []).filter(
    img => !img.targetClass || img.targetClass === "All" || String(img.targetClass) === studentClass
  );

  // Check available Excel sheets (Specific Class and/or All Classes)
  const sheetsMap = state.timetableSheets || {};
  const availableKeys = [];
  if (sheetsMap[studentClass]) availableKeys.push(studentClass);
  if (sheetsMap["All"]) availableKeys.push("All");

  if (!state.ttViewKey || !availableKeys.includes(state.ttViewKey)) {
    state.ttViewKey = availableKeys[0] || "";
  }
  const activeSheet = state.ttViewKey ? sheetsMap[state.ttViewKey] : null;

  if (matchingImages.length === 0 && !activeSheet) {
    el.innerHTML = `
      <div class="card">
        <div class="empty-state">
          <div class="empty-state-icon">📊</div>
          <strong>No Timetable Published Yet for ${escapeHTML(formatClassName(studentClass))}</strong>
          <span>When your teacher publishes an Excel Sheet or Image Timetable, it will appear here.</span>
        </div>
      </div>`;
    return;
  }

  let html = "";

  // 1. Uploaded Timetable Images (if any)
  if (matchingImages.length > 0) {
    html += `
      <div class="card">
        <div class="card-header"><div class="card-title">🖼️ Timetable Images (${matchingImages.length})</div></div>
        <div class="media-grid">
          ${matchingImages.map(img => `
            <div class="media-card">
              <img src="${sanitizeUrl(img.url)}" class="media-thumb tt-zoom-img" data-title="${escapeHTML(img.title)}" alt="${escapeHTML(img.title)}" />
              <div class="media-body">
                <span class="badge badge-cat">${escapeHTML(formatClassName(img.targetClass || "All"))}</span>
                <h4 style="margin-top:6px;">${escapeHTML(img.title)}</h4>
                <p style="font-size:0.76rem;color:var(--muted);">${escapeHTML(img.uploadedAt || "")}</p>
              </div>
              <div class="media-actions">
                <button type="button" class="btn btn-ghost btn-sm tt-open-btn" data-src="${sanitizeUrl(img.url)}" data-title="${escapeHTML(img.title)}">🔍 Zoom</button>
                <a class="btn btn-primary btn-sm" href="${sanitizeUrl(img.url)}" download="${safeKey(img.title)}.jpg">⬇ Download</a>
              </div>
            </div>
          `).join("")}
        </div>
      </div>`;
  }

  // 2. Excel Sheet Timetable (if available)
  if (activeSheet) {
    const slots = Array.isArray(activeSheet.timeSlots) ? activeSheet.timeSlots : [];
    const grid = activeSheet.grid || {};
    const label = formatClassName(activeSheet.className);

    html += `
      <div class="card excel-sheet-card">
        <div class="excel-titlebar">
          <div class="excel-titlebar-left">
            <span>📊</span>
            <span>${escapeHTML(label)} — Timetable.xlsx</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;" class="no-print">
            <button type="button" id="ttDlXlsBtn" class="topbar-btn">⬇️ Excel (.xls)</button>
            <button type="button" id="ttDlCsvBtn" class="topbar-btn">⬇️ CSV</button>
            <button type="button" id="ttPrintBtn" class="topbar-btn">🖨️ Print</button>
          </div>
        </div>
        <div class="excel-grid-wrap">
          <table class="excel-table">
            <thead>
              <tr class="excel-col-letters">
                <th></th><th>A</th>${slots.map((_, idx) => `<th>${colLetter(idx + 1)}</th>`).join("")}
              </tr>
              <tr class="excel-time-head">
                <th class="excel-row-num">1</th><th>DAY / TIME</th>
                ${slots.map(s => `<th><div>${escapeHTML(s.label)}</div>${s.isBreak ? `<div style="font-size:0.65rem;color:var(--brand-gold);">${escapeHTML(s.breakTitle || "BREAK")}</div>` : ""}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${WEEK_DAYS.map((day, dIdx) => `
                <tr>
                  <td class="excel-row-num">${dIdx + 2}</td>
                  <td class="excel-day-cell">${day}</td>
                  ${slots.map(slot => {
                    if (slot.isBreak) return `<td class="excel-cell is-break">${escapeHTML(slot.breakTitle || "BREAK")}</td>`;
                    const cell = (grid[day] && grid[day][slot.id]) || {};
                    return `<td class="excel-cell" style="text-align:center;"><div class="excel-cell-sub">${escapeHTML(cell.subject || "—")}</div>${cell.teacher ? `<div class="excel-cell-tch">${escapeHTML(cell.teacher)}</div>` : ""}</td>`;
                  }).join("")}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        ${availableKeys.length > 1 ? `
          <div class="excel-sheet-tabs no-print">
            <span style="font-size:0.74rem;font-weight:800;color:var(--muted);">Sheets:</span>
            ${availableKeys.map(k => `<button type="button" class="excel-tab-pill ${k === state.ttViewKey ? "active" : ""}" data-vkey="${escapeHTML(k)}">${k === "All" ? "🌐 All Classes" : "📄 " + escapeHTML(formatClassName(k))}</button>`).join("")}
          </div>
        ` : ""}
      </div>`;
  }

  el.innerHTML = html;

  // Bind Lightbox zoom on images
  const openZoom = (src, title) => {
    const lb = document.getElementById("lightboxModal");
    if (!lb) return;
    document.getElementById("lbImg").src = src;
    document.getElementById("lbTitle").textContent = title || "Timetable";
    lb.classList.remove("hidden");
  };
  el.querySelectorAll(".tt-zoom-img").forEach(im => (im.onclick = () => openZoom(im.src, im.dataset.title)));
  el.querySelectorAll(".tt-open-btn").forEach(b => (b.onclick = () => openZoom(b.dataset.src, b.dataset.title)));

  if (activeSheet) {
    const slots = activeSheet.timeSlots || [];
    const grid = activeSheet.grid || {};
    const label = formatClassName(activeSheet.className);
    document.getElementById("ttDlXlsBtn").onclick = () => downloadTimetableExcel(activeSheet, state.cfg?.schoolName || "ST SCHOOL");
    document.getElementById("ttDlCsvBtn").onclick = () => {
      const headers = ["Day", ...slots.map(s => s.label)];
      const rows = WEEK_DAYS.map(day => [
        day,
        ...slots.map(slot => {
          if (slot.isBreak) return slot.breakTitle || "BREAK";
          const c = (grid[day] && grid[day][slot.id]) || {};
          return c.subject ? (c.teacher ? `${c.subject} (${c.teacher})` : c.subject) : "";
        })
      ]);
      exportCSV(`${safeKey(label)}_Timetable.csv`, headers, rows);
    };
    document.getElementById("ttPrintBtn").onclick = () => window.print();
    el.querySelectorAll(".excel-tab-pill[data-vkey]").forEach(btn => {
      btn.onclick = () => { state.ttViewKey = btn.dataset.vkey; renderViewerTimetable(el, ctx); };
    });
  }
}
