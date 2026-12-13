// =========================================================================
// EXCEL-SHEET TIMETABLE ENGINE (Days x Time Slots Grid)
// Displays & edits timetable inside a real Excel-style spreadsheet table,
// with .xls Excel download, CSV export & clean print support.
// =========================================================================
import { cloudSet, escapeHTML, showToast, exportCSV, confirmAction, logActivity, safeKey } from "./cloud.js";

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

export function createEmptyTimetableSheet(className) {
  const grid = {};
  for (const d of WEEK_DAYS) grid[d] = {};
  return {
    className: String(className),
    timeSlots: DEFAULT_TIME_SLOTS.map(t => ({ ...t })),
    grid
  };
}

// Download real Excel-compatible .xls spreadsheet file
export function downloadTimetableExcel(sheet, schoolName = "ST SCHOOL") {
  const slots = sheet.timeSlots || [];
  const grid = sheet.grid || {};
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="UTF-8" /></head>
    <body>
      <table border="1" style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11pt;">
        <tr>
          <th colspan="${slots.length + 1}" style="background:#15803d;color:#ffffff;font-size:14pt;padding:8px;">
            ${escapeHTML(schoolName)} — Class ${escapeHTML(sheet.className)} Timetable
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
  a.download = `Class_${sheet.className}_Timetable.xls`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  showToast(`✅ Downloaded Class_${sheet.className}_Timetable.xls`, "success");
}

// =========================================================================
// RENDER EXCEL-SHEET TIMETABLE (Editable for Teacher, Read-Only for Student/Parent)
// =========================================================================
export function renderTimetableExcel(el, ctx) {
  const {
    state,
    allowedClasses = ["10"],
    editable = false,
    actorName = "Teacher",
    onSaved
  } = ctx;

  const classes = allowedClasses.length ? allowedClasses : ["10"];
  if (!state.ttClass || !classes.includes(String(state.ttClass))) {
    state.ttClass = String(classes[0]);
  }
  const cls = String(state.ttClass);

  if (!state.ttWorking || state.ttWorking.className !== cls) {
    const existing = (state.timetableSheets || {})[cls];
    state.ttWorking = existing
      ? JSON.parse(JSON.stringify(existing))
      : createEmptyTimetableSheet(cls);
  }

  const sheet = state.ttWorking;
  const slots = Array.isArray(sheet.timeSlots) ? sheet.timeSlots : [];
  if (!sheet.grid) sheet.grid = {};
  for (const d of WEEK_DAYS) {
    if (!sheet.grid[d]) sheet.grid[d] = {};
  }

  el.innerHTML = `
    <div class="card excel-sheet-card">
      <!-- GREEN EXCEL TITLEBAR -->
      <div class="excel-titlebar">
        <div class="excel-titlebar-left">
          <span>📊</span>
          <span>Class ${escapeHTML(cls)} — Timetable.xlsx</span>
          ${editable ? `<span style="font-size:0.72rem;background:rgba(255,255,255,0.2);padding:2px 8px;border-radius:999px;">Editable Sheet</span>` : ""}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;" class="no-print">
          ${editable ? `
            <button type="button" id="ttAddColBtn" class="topbar-btn">➕ Add Time Slot</button>
            <button type="button" id="ttAddBreakBtn" class="topbar-btn">☕ Add Break</button>
            <button type="button" id="ttSaveBtn" class="topbar-btn" style="background:#facc15;color:#0f172a;border-color:#fde047;">💾 Save Sheet</button>
          ` : ""}
          <button type="button" id="ttDlXlsBtn" class="topbar-btn">⬇️ Excel (.xls)</button>
          <button type="button" id="ttDlCsvBtn" class="topbar-btn">⬇️ CSV</button>
          <button type="button" id="ttPrintBtn" class="topbar-btn">🖨️ Print</button>
        </div>
      </div>

      <!-- EXCEL FORMULA / INFO BAR -->
      <div class="excel-formula-bar no-print">
        <span class="excel-fx">fx</span>
        <span id="ttFormulaText">${editable ? `Click any cell to type Subject & Teacher for Class ${escapeHTML(cls)}, then click Save Sheet.` : `Viewing Class ${escapeHTML(cls)} Weekly Timetable (${slots.length} Time Columns × ${WEEK_DAYS.length} Days)`}</span>
      </div>

      <!-- EXCEL SPREADSHEET GRID -->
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
                  ${editable ? `
                    <div class="excel-th-actions no-print">
                      <button type="button" class="tt-ren-col" data-id="${escapeHTML(slot.id)}" title="Edit time">✏️</button>
                      <button type="button" class="tt-del-col" data-id="${escapeHTML(slot.id)}" title="Remove column">✕</button>
                    </div>
                  ` : ""}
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
                  if (editable) {
                    return `
                      <td class="excel-cell">
                        <input type="text" class="excel-edit-sub"
                          data-day="${day}" data-slot="${escapeHTML(slot.id)}"
                          value="${escapeHTML(cell.subject || "")}"
                          placeholder="Subject..." />
                        <input type="text" class="excel-edit-tch"
                          data-day="${day}" data-slot="${escapeHTML(slot.id)}"
                          value="${escapeHTML(cell.teacher || "")}"
                          placeholder="Teacher..." />
                      </td>`;
                  }
                  return `
                    <td class="excel-cell" style="text-align:center;">
                      <div class="excel-cell-sub">${escapeHTML(cell.subject || "—")}</div>
                      ${cell.teacher ? `<div class="excel-cell-tch">${escapeHTML(cell.teacher)}</div>` : ""}
                    </td>`;
                }).join("")}
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <!-- EXCEL BOTTOM WORKSHEET TABS (CLASS SWITCHER) -->
      <div class="excel-sheet-tabs no-print">
        <span style="font-size:0.74rem;font-weight:800;color:var(--muted);margin-right:4px;">Sheets:</span>
        ${classes.map(c => `
          <button type="button" class="excel-tab-pill ${String(c) === cls ? "active" : ""}" data-cls="${escapeHTML(c)}">
            📄 Class ${escapeHTML(c)}
          </button>
        `).join("")}
      </div>
    </div>
  `;

  // Worksheet class tab switching
  el.querySelectorAll(".excel-tab-pill").forEach(btn => {
    btn.onclick = () => {
      state.ttClass = btn.dataset.cls;
      state.ttWorking = null;
      renderTimetableExcel(el, ctx);
    };
  });

  // Export .xls, .csv & print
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
    exportCSV(`Class_${cls}_Timetable.csv`, headers, rows);
  };
  document.getElementById("ttPrintBtn").onclick = () => window.print();

  if (!editable) return;

  // Live editing handlers
  const fxEl = document.getElementById("ttFormulaText");
  el.querySelectorAll(".excel-edit-sub").forEach(inp => {
    inp.addEventListener("focus", () => {
      if (fxEl) fxEl.textContent = `Editing ${inp.dataset.day} • ${slots.find(s => s.id === inp.dataset.slot)?.label || ""} (Subject)`;
    });
    inp.addEventListener("input", () => {
      const { day, slot } = inp.dataset;
      if (!sheet.grid[day][slot]) sheet.grid[day][slot] = { subject: "", teacher: "" };
      sheet.grid[day][slot].subject = inp.value;
    });
  });

  el.querySelectorAll(".excel-edit-tch").forEach(inp => {
    inp.addEventListener("focus", () => {
      if (fxEl) fxEl.textContent = `Editing ${inp.dataset.day} • ${slots.find(s => s.id === inp.dataset.slot)?.label || ""} (Teacher)`;
    });
    inp.addEventListener("input", () => {
      const { day, slot } = inp.dataset;
      if (!sheet.grid[day][slot]) sheet.grid[day][slot] = { subject: "", teacher: "" };
      sheet.grid[day][slot].teacher = inp.value;
    });
  });

  // Add Time Slot Column
  document.getElementById("ttAddColBtn").onclick = () => {
    const label = prompt("Enter Time Slot (e.g. 02:30 - 03:15):", "02:30 - 03:15");
    if (!label || !label.trim()) return;
    sheet.timeSlots.push({ id: "p_" + Date.now().toString(36), label: label.trim(), isBreak: false });
    renderTimetableExcel(el, ctx);
  };

  // Add Break Column
  document.getElementById("ttAddBreakBtn").onclick = () => {
    const label = prompt("Enter Break Time (e.g. 10:30 - 10:45):", "10:30 - 10:45");
    if (!label || !label.trim()) return;
    const title = prompt("Break Label (e.g. SHORT BREAK or LUNCH BREAK):", "SHORT BREAK");
    sheet.timeSlots.push({ id: "b_" + Date.now().toString(36), label: label.trim(), isBreak: true, breakTitle: (title || "BREAK").trim() });
    renderTimetableExcel(el, ctx);
  };

  // Rename Time Slot Column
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
      renderTimetableExcel(el, ctx);
    };
  });

  // Delete Time Slot Column
  el.querySelectorAll(".tt-del-col").forEach(btn => {
    btn.onclick = async () => {
      const slot = sheet.timeSlots.find(s => s.id === btn.dataset.id);
      if (!slot) return;
      if (!(await confirmAction("Delete Time Column?", `Remove "${slot.label}" column from Class ${cls} timetable?`))) return;
      sheet.timeSlots = sheet.timeSlots.filter(s => s.id !== slot.id);
      renderTimetableExcel(el, ctx);
    };
  });

  // Save Timetable Sheet to LocalStorage
  document.getElementById("ttSaveBtn").onclick = async () => {
    const saveBtn = document.getElementById("ttSaveBtn");
    saveBtn.disabled = true;
    saveBtn.textContent = "⏳ Saving...";
    try {
      await cloudSet(`timetableSheets/${safeKey(cls)}`, sheet);
      if (!state.timetableSheets) state.timetableSheets = {};
      state.timetableSheets[safeKey(cls)] = JSON.parse(JSON.stringify(sheet));
      await logActivity(actorName, "teacher", `Updated Class ${cls} Excel Timetable`);
      showToast(`✅ Class ${cls} Excel Timetable saved!`, "success");
      if (onSaved) await onSaved();
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "💾 Save Sheet";
    }
  };
}
