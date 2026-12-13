import { initSwipeDrawer } from "./drawer.js";
import { initPWA } from "./pwa.js";
import {
  loadSchoolConfig, applyInstitutionHeader, updateConnectionBadge,
  cloudGet, cloudSet, cloudPush, cloudDelete, toList, normalizeStudent,
  uploadImageToCloud, uploadFileToCloud, escapeHTML, sanitizeUrl,
  showToast, animateCounters, confirmAction, bindPasswordToggles, logActivity, safeKey,
  getSectionsForClass, getEffectiveSection, formatStudentClassLabel
} from "./cloud.js";
import { validateStudentUniqueness, startIdleLogout } from "./security.js";
import { requireRole, logoutSession, changeOwnPassword, setAccountPassword, saveSession } from "./auth.js";
import { renderMarksManager } from "./marks-engine.js";
import { renderAttendanceManager } from "./attendance-engine.js";
import { initDemoShell, showDemoSmsModal } from "./demo-engine.js";

const session = requireRole("teacher");
if (!session) throw new Error("Unauthorized");

const FILE_CATS = ["Notes", "Syllabus", "Worksheet", "Circular", "Question Bank"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const state = {
  cfg: {},
  teacherRec: null,
  classesList: [],
  classSections: {},
  students: [],
  attendance: [],
  examTables: {},
  customExams: [],
  homework: [],
  files: [],
  timetable: [],
  notices: [],
  smsLogs: [],
  page: "hub",
  search: "",
  filterClass: "All",
  fileCat: "All",
  wkClass: ""
};

const MENU = [
  {
    cat: "Academics & Students",
    items: [
      { id: "marks", icon: "📝", label: "Examinations & Marks", desc: "FA1–SA2 & custom exams, dynamic subjects & auto grades" },
      { id: "attendance", icon: "✅", label: "Attendance System", desc: "Present/Absent/Leave, Monthly & Student-wise reports" },
      { id: "students", icon: "👥", label: "Manage Students", desc: "Add/Edit students, Class, Section, Roll & passwords" },
      { id: "sections", icon: "🏫", label: "Classes & Sections", desc: "Set or edit Sections (A, B, C) per class — shown only when set" }
    ]
  },
  {
    cat: "Teaching & Communication",
    items: [
      { id: "homework", icon: "📚", label: "Homework", desc: "Assign subject homework & due dates by class" },
      { id: "files", icon: "📁", label: "Study Materials & Files", desc: "Upload PDFs, notes, syllabus & links" },
      { id: "timetable", icon: "🕒", label: "Class Timetable", desc: "Manage Monday–Saturday periods & teachers" },
      { id: "notices", icon: "📢", label: "Notices & Announcements", desc: "Publish school or class announcements" },
      { id: "weekly", icon: "📨", label: "Weekly SMS Preview", desc: "Preview class-wise weekly summary SMS" }
    ]
  },
  {
    cat: "Portal & Account",
    items: [
      { id: "branding", icon: "🎨", label: "School Name & Branding", desc: "Customize school name, tagline, address & logo in Demo" },
      { id: "profile", icon: "👤", label: "My Profile & Password", desc: "Update your teacher name, phone & password" }
    ]
  }
];

initDemoShell({ showTopBar: true });
initPWA();
startIdleLogout(() => logoutSession("portal.html"), 30);

document.getElementById("welcomeTeacher").textContent = `Welcome, ${session.name}`;
document.getElementById("logoutBtn").onclick = () => logoutSession("portal.html");
const drawer = initSwipeDrawer();
document.getElementById("backHubBtn").onclick = () => openPage("hub");
document.getElementById("closeEditModal").onclick = () => document.getElementById("editModal").classList.add("hidden");
document.getElementById("closeLbBtn").onclick = () => document.getElementById("lightboxModal").classList.add("hidden");
document.getElementById("refreshCloudBtn").onclick = () => syncAll(true);

async function safeGet(path) {
  try { return await cloudGet(path); } catch { return null; }
}

function getAssignedClasses() {
  const assigned = state.teacherRec?.assignedClasses || session.assignedClasses || [];
  const allCls = [
    ...state.classesList.map(c => String(c.name)),
    ...state.students.map(s => String(s.className)),
    ...Object.keys(state.classSections || {})
  ];
  const uniqueAll = [...new Set(allCls.filter(Boolean))].sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
  if (assigned.length > 0) {
    const merged = [...new Set([...assigned.map(String), ...uniqueAll])];
    return merged.sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
  }
  return uniqueAll.length ? uniqueAll : ["10", "9", "8"];
}

async function syncAll(notify = false) {
  state.cfg = await loadSchoolConfig();
  applyInstitutionHeader(state.cfg);

  const [tRec, clsRaw, secRaw, stRaw, attRaw, etRaw, exRaw, hwRaw, flRaw, ttRaw, ntRaw, slRaw] = await Promise.all([
    safeGet(`teachers/${session.teacherId}`),
    safeGet("classes"), safeGet("classSections"), safeGet("students"), safeGet("attendance"),
    safeGet("examTables"), safeGet("exams"), safeGet("homework"),
    safeGet("files"), safeGet("timetable"), safeGet("notices"), safeGet("smsLogs")
  ]);

  state.teacherRec = tRec || { id: session.teacherId, name: session.name, assignedClasses: session.assignedClasses || [], assignedSubjects: session.assignedSubjects || [] };
  document.getElementById("welcomeTeacher").textContent = `Welcome, ${state.teacherRec.name}`;

  state.classesList = toList(clsRaw);
  state.classSections = secRaw && typeof secRaw === "object" ? secRaw : {};
  state.students = toList(stRaw).map(normalizeStudent);
  state.attendance = toList(attRaw);
  state.examTables = etRaw || {};
  state.customExams = toList(exRaw);
  state.homework = toList(hwRaw).reverse();
  state.files = toList(flRaw).reverse();
  state.timetable = toList(ttRaw);
  state.notices = toList(ntRaw).reverse();
  state.smsLogs = toList(slRaw).reverse();

  updateConnectionBadge();
  renderMenu();
  renderPage();
  if (notify) showToast("✅ Refreshed from Local Storage!", "success");
}

function openPage(id) {
  state.page = id;
  drawer.close();
  const isHub = id === "hub";
  document.getElementById("openDrawerBtn").classList.toggle("hidden", isHub);
  document.getElementById("backHubBtn").classList.toggle("hidden", isHub);
  renderMenu();
  renderPage();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderMenu() {
  const wrap = document.getElementById("drawerBody");
  if (!wrap) return;
  wrap.innerHTML = `
    <button class="drawer-item ${state.page === "hub" ? "active" : ""}" data-id="hub"><span>🏠</span><span>All Options (Home)</span></button>
    ${MENU.map(g => `
      <div class="drawer-cat">${g.cat}</div>
      ${g.items.map(i => `<button class="drawer-item ${state.page === i.id ? "active" : ""}" data-id="${i.id}"><span>${i.icon}</span><span>${i.label}</span></button>`).join("")}
    `).join("")}
  `;
  wrap.querySelectorAll(".drawer-item").forEach(b => (b.onclick = () => openPage(b.dataset.id)));
}

function renderHub(el) {
  const today = new Date().toISOString().slice(0, 10);
  const absentToday = state.attendance.filter(a => a.date === today && a.status === "Absent").length;
  const assignedCls = getAssignedClasses();

  el.innerHTML = `
    <div class="hub-intro">
      <h2>Teacher Workspace — ${escapeHTML(state.teacherRec?.name || session.name)}</h2>
      <p>Classes: <strong>${assignedCls.map(c => {
        const secs = getSectionsForClass(state.classSections, c);
        return `Class ${escapeHTML(c)}${secs.length ? ` (Sec ${secs.map(escapeHTML).join(", ")})` : ""}`;
      }).join(" • ")}</strong></p>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-label">Total Students</div><div class="kpi-value" data-count-to="${state.students.length}">0</div></div>
      <div class="kpi-card"><div class="kpi-label">Absent Today</div><div class="kpi-value" data-count-to="${absentToday}">0</div></div>
      <div class="kpi-card"><div class="kpi-label">Exam Tables</div><div class="kpi-value" data-count-to="${Object.keys(state.examTables).length}">0</div></div>
      <div class="kpi-card"><div class="kpi-label">Homework &amp; Files</div><div class="kpi-value" data-count-to="${state.homework.length + state.files.length}">0</div></div>
    </div>

    ${MENU.map(g => `
      <div class="hub-section">
        <div class="hub-section-title">${g.cat}</div>
        <div class="hub-grid">
          ${g.items.map(i => `
            <button class="hub-card" data-id="${i.id}">
              <div class="hub-card-icon">${i.icon}</div>
              <div class="hub-card-title">${i.label}</div>
              <div class="hub-card-desc">${i.desc}</div>
            </button>`).join("")}
        </div>
      </div>
    `).join("")}
  `;
  animateCounters(el);
  el.querySelectorAll(".hub-card").forEach(c => (c.onclick = () => openPage(c.dataset.id)));
}

function renderPage() {
  const el = document.getElementById("workspace");
  const allowedClasses = getAssignedClasses();
  switch (state.page) {
    case "hub": renderHub(el); break;
    case "sections": renderClassesAndSections(el, allowedClasses); break;
    case "students": renderStudents(el, allowedClasses); break;
    case "attendance":
      renderAttendanceManager(el, {
        state, allowedClasses,
        actorName: state.teacherRec?.name || session.name,
        actorRole: "teacher",
        onUpdated: () => syncAll()
      });
      break;
    case "marks":
      renderMarksManager(el, {
        state, allowedClasses,
        actorName: state.teacherRec?.name || session.name,
        actorRole: "teacher",
        onSaved: () => syncAll()
      });
      break;
    case "homework": renderHomework(el, allowedClasses); break;
    case "files": renderFiles(el, allowedClasses); break;
    case "timetable": renderTimetable(el, allowedClasses); break;
    case "notices": renderNotices(el, allowedClasses); break;
    case "weekly": renderWeekly(el, allowedClasses); break;
    case "branding": renderSchoolBranding(el); break;
    case "profile": renderProfile(el); break;
    default: renderHub(el);
  }
}

// =========================================================================
// CLASSES & SECTIONS MANAGER (Editable by Teacher — Shown Only When Set!)
// =========================================================================
function renderClassesAndSections(el, classes) {
  el.innerHTML = `
    <div class="card">
      <div class="card-header"><div class="card-title">🏫 Add New Class</div></div>
      <form id="addClassForm" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;">
        <div style="flex:1;min-width:160px;">
          <label style="font-size:0.8rem;font-weight:700;">Class Number / Name</label>
          <input id="newClsName" placeholder="e.g. 7 or 11" required />
        </div>
        <div style="flex:2;min-width:210px;">
          <label style="font-size:0.8rem;font-weight:700;">Optional Sections (comma-separated, or leave blank)</label>
          <input id="newClsSecs" placeholder="e.g. A, B (leave blank for no sections)" />
        </div>
        <button type="submit" class="btn btn-primary" style="height:42px;">➕ Add Class</button>
      </form>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">📋 Configure Sections per Class</div>
          <div style="font-size:0.80rem;color:var(--muted);margin-top:3px;">
            Section badges &amp; selectors appear <strong>only</strong> for classes where you set sections below. Student Login always stays clean (Class + Roll + Password only).
          </div>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead><tr><th>Class</th><th>Configured Sections</th><th>Students</th><th>Edit Sections</th></tr></thead>
          <tbody>
            ${classes.map(cls => {
              const secs = getSectionsForClass(state.classSections, cls);
              const stCount = state.students.filter(s => String(s.className) === String(cls)).length;
              return `
                <tr>
                  <td><strong>Class ${escapeHTML(cls)}</strong></td>
                  <td>
                    ${secs.length === 0
                      ? `<span style="color:var(--muted);font-size:0.82rem;">No sections set (Section hidden)</span>`
                      : secs.map(sec => `
                          <span class="badge badge-cat" style="margin-right:4px;">
                            Section ${escapeHTML(sec)}
                            <button type="button" class="rem-sec-btn" data-cls="${escapeHTML(cls)}" data-sec="${escapeHTML(sec)}" style="background:none;border:none;color:inherit;font-weight:900;cursor:pointer;margin-left:4px;" title="Remove Section ${escapeHTML(sec)}">✕</button>
                          </span>
                        `).join("")}
                  </td>
                  <td>${stCount}</td>
                  <td style="white-space:nowrap;">
                    <button type="button" class="btn btn-primary btn-sm add-sec-btn" data-cls="${escapeHTML(cls)}">➕ Add Section</button>
                    ${secs.length > 0 ? `<button type="button" class="btn btn-ghost btn-sm clear-sec-btn" data-cls="${escapeHTML(cls)}">Hide Sections</button>` : ""}
                  </td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("addClassForm").onsubmit = async e => {
    e.preventDefault();
    const cls = document.getElementById("newClsName").value.trim();
    const secs = document.getElementById("newClsSecs").value
      .split(",")
      .map(s => s.trim().toUpperCase())
      .filter(Boolean);
    if (!cls) return;
    await cloudSet(`classes/${safeKey(cls)}`, { name: cls, label: `Class ${cls}` });
    await cloudSet(`classSections/${safeKey(cls)}`, [...new Set(secs)]);
    await logActivity(state.teacherRec.name, "teacher", `Added Class ${cls}${secs.length ? " with sections " + secs.join(", ") : ""}`);
    showToast(`✅ Class ${cls} saved!`, "success");
    await syncAll();
  };

  el.querySelectorAll(".add-sec-btn").forEach(btn => {
    btn.onclick = async () => {
      const cls = btn.dataset.cls;
      const existing = getSectionsForClass(state.classSections, cls);
      const nextDefault = existing.length === 0 ? "A" : String.fromCharCode(65 + existing.length);
      const input = prompt(`Add Section for Class ${cls} (e.g. A, B, C):`, nextDefault);
      if (!input || !input.trim()) return;
      const newSecs = input.split(",").map(s => s.trim().toUpperCase()).filter(Boolean);
      const merged = [...new Set([...existing, ...newSecs])];
      await cloudSet(`classSections/${safeKey(cls)}`, merged);

      // Assign first section to any students in this class who don't have one yet
      for (const st of state.students.filter(s => String(s.className) === String(cls) && !s.section)) {
        const { _key, ...rest } = st;
        await cloudSet(`students/${_key}`, { ...rest, section: merged[0] });
      }

      await logActivity(state.teacherRec.name, "teacher", `Set sections [${merged.join(", ")}] for Class ${cls}`);
      showToast(`✅ Updated Class ${cls} sections: ${merged.join(", ")}`, "success");
      await syncAll();
    };
  });

  el.querySelectorAll(".rem-sec-btn").forEach(btn => {
    btn.onclick = async () => {
      const cls = btn.dataset.cls;
      const sec = btn.dataset.sec;
      const remaining = getSectionsForClass(state.classSections, cls).filter(s => s !== sec);
      await cloudSet(`classSections/${safeKey(cls)}`, remaining);
      showToast(`Removed Section ${sec} from Class ${cls}.`, "info");
      await syncAll();
    };
  });

  el.querySelectorAll(".clear-sec-btn").forEach(btn => {
    btn.onclick = async () => {
      const cls = btn.dataset.cls;
      if (!(await confirmAction("Hide Sections?", `Remove all sections for Class ${cls}? Section badges will stay hidden until you add sections again.`))) return;
      await cloudSet(`classSections/${safeKey(cls)}`, []);
      showToast(`Sections hidden for Class ${cls}.`, "info");
      await syncAll();
    };
  });
}

// =========================================================================
// STUDENTS MANAGEMENT (Section Shown & Editable ONLY If Teacher Set Sections)
// =========================================================================
function renderStudents(el, classes) {
  const filtered = state.students.filter(s => {
    const cOk = state.filterClass === "All" || String(s.className) === state.filterClass;
    const q = state.search.toLowerCase();
    const qOk = !q ||
      String(s.name).toLowerCase().includes(q) ||
      String(s.section || "").toLowerCase().includes(q) ||
      String(s.roll).toLowerCase().includes(q) ||
      String(s.phone).includes(q);
    return cOk && qOk;
  }).sort((a, b) => String(a.className).localeCompare(String(b.className)) || String(a.section || "").localeCompare(String(b.section || "")) || Number(a.roll) - Number(b.roll));

  const initCls = classes[0] || "10";
  const initSecs = getSectionsForClass(state.classSections, initCls);

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="card-title">➕ Add New Student</div>
        <button type="button" id="goManageSecsBtn" class="btn btn-ghost btn-sm">🏫 Manage Class Sections</button>
      </div>
      <form id="addStudentForm">
        <div class="form-grid">
          <div class="form-group">
            <label>Class</label>
            <select id="stClass" required>${classes.map(c => `<option value="${escapeHTML(c)}">Class ${escapeHTML(c)}</option>`).join("")}</select>
          </div>
          <div class="form-group ${initSecs.length === 0 ? "hidden" : ""}" id="stSectionWrap">
            <label>Section (Configured by Teacher)</label>
            <select id="stSection">
              ${initSecs.map(sec => `<option value="${escapeHTML(sec)}">Section ${escapeHTML(sec)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group"><label>Roll Number</label><input id="stRoll" placeholder="e.g. 1" required /></div>
          <div class="form-group"><label>Student Name</label><input id="stName" placeholder="Full Name" required /></div>
          <div class="form-group"><label>Parent Name</label><input id="stParent" placeholder="Parent / Guardian Name" /></div>
          <div class="form-group"><label>Parent Mobile (with 91)</label><input id="stPhone" type="tel" placeholder="919281267188" required /></div>
          <div class="form-group">
            <label>Student Password (default: webcap)</label>
            <div class="pass-wrap"><input id="stPass" type="password" value="webcap" required /><button type="button" class="pass-toggle" data-target="stPass">🫥</button></div>
          </div>
          <div class="form-group"><label>Student Photo</label><input id="stPhoto" type="file" accept="image/*" /></div>
        </div>
        <button type="submit" id="addStBtn" class="btn btn-primary">💾 Add Student</button>
      </form>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">Students (${filtered.length})</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="stSearch" placeholder="Search name, roll, section..." value="${escapeHTML(state.search)}" style="width:210px;" />
          <select id="stClassFilter" style="width:130px;"><option value="All">All Classes</option>${classes.map(c => `<option value="${escapeHTML(c)}" ${c === state.filterClass ? "selected" : ""}>Class ${escapeHTML(c)}</option>`).join("")}</select>
        </div>
      </div>
      ${filtered.length === 0 ? `<div class="empty-state"><div class="empty-state-icon">👥</div><strong>No Students Found</strong></div>` : `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Photo</th><th>Class &amp; Roll</th><th>Name</th><th>Parent &amp; Phone</th><th>Actions</th></tr></thead>
            <tbody>
              ${filtered.map(s => {
                const clsLabel = formatStudentClassLabel(s, state.classSections);
                return `
                  <tr>
                    <td>${sanitizeUrl(s.photo) ? `<img src="${sanitizeUrl(s.photo)}" class="avatar" alt="">` : `<span class="avatar">${escapeHTML((s.name || "S")[0]).toUpperCase()}</span>`}</td>
                    <td><span class="badge badge-cat">${escapeHTML(clsLabel)}</span> • <strong>Roll ${escapeHTML(s.roll)}</strong></td>
                    <td><strong>${escapeHTML(s.name)}</strong>${s.remarks ? `<div style="font-size:0.75rem;color:var(--muted);">${escapeHTML(s.remarks)}</div>` : ""}</td>
                    <td>${escapeHTML(s.parentName || "—")}<div style="font-size:0.78rem;color:var(--muted);">${escapeHTML(s.phone)}</div></td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-ghost btn-sm edit-st" data-key="${escapeHTML(s._key)}">✏️ Edit</button>
                      <button class="btn btn-ghost btn-sm reset-st-pw" data-key="${escapeHTML(s._key)}" data-name="${escapeHTML(s.name)}">🔑 Pass</button>
                      <button class="btn btn-danger btn-sm del-st" data-key="${escapeHTML(s._key)}" data-name="${escapeHTML(s.name)}">🗑️</button>
                    </td>
                  </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;

  bindPasswordToggles(el);
  document.getElementById("goManageSecsBtn").onclick = () => openPage("sections");

  // Dynamically show/hide Section dropdown based on whether Teacher set sections for the selected Class
  const stClassEl = document.getElementById("stClass");
  const stSecWrap = document.getElementById("stSectionWrap");
  const stSecSel = document.getElementById("stSection");
  stClassEl.onchange = () => {
    const secs = getSectionsForClass(state.classSections, stClassEl.value);
    if (secs.length > 0) {
      stSecWrap.classList.remove("hidden");
      stSecSel.innerHTML = secs.map(sec => `<option value="${escapeHTML(sec)}">Section ${escapeHTML(sec)}</option>`).join("");
    } else {
      stSecWrap.classList.add("hidden");
      stSecSel.innerHTML = "";
    }
  };

  document.getElementById("stSearch").oninput = e => { state.search = e.target.value; renderStudents(el, classes); };
  document.getElementById("stClassFilter").onchange = e => { state.filterClass = e.target.value; renderStudents(el, classes); };

  document.getElementById("addStudentForm").onsubmit = async e => {
    e.preventDefault();
    const className = stClassEl.value.trim();
    const configuredSecs = getSectionsForClass(state.classSections, className);
    const section = configuredSecs.length > 0 ? (stSecSel.value || configuredSecs[0]) : "";
    const roll = document.getElementById("stRoll").value.trim();

    const dupErr = validateStudentUniqueness(state.students, { className, section, roll });
    if (dupErr) return showToast("❌ " + dupErr, "error");

    const btn = document.getElementById("addStBtn");
    btn.disabled = true; btn.textContent = "⏳ Saving...";
    try {
      const name = document.getElementById("stName").value.trim();
      const parentName = document.getElementById("stParent").value.trim();
      const phone = document.getElementById("stPhone").value.trim();
      const initPass = document.getElementById("stPass").value.trim() || "webcap";
      const file = document.getElementById("stPhoto").files[0];
      const key = section ? `${safeKey(className)}_${safeKey(section)}_${safeKey(roll)}` : `${safeKey(className)}_${safeKey(roll)}`;
      const photo = file ? await uploadImageToCloud(file, state.cfg, 320) : "";

      await cloudSet(`students/${key}`, { className, section, roll, name, parentName, phone, remarks: "", photo });
      await setAccountPassword({ targetRole: "student", targetId: key, newPassword: initPass });
      if (phone) {
        await cloudSet(`parents/p_${key}`, { id: `p_${key}`, name: parentName || `${name}'s Parent`, phone, linkedStudentKey: key, linkedStudentName: name, active: true });
      }
      await logActivity(state.teacherRec.name, "teacher", `Added student ${name} (Class ${className}${section ? " Sec " + section : ""} Roll ${roll})`);
      showToast(`✅ Added ${name}!`, "success");
      await syncAll();
    } catch (err) { showToast("❌ Error: " + err.message, "error"); }
    finally { btn.disabled = false; btn.textContent = "💾 Add Student"; }
  };

  // Edit Student (with editable Section when Teacher set sections for that class)
  el.querySelectorAll(".edit-st").forEach(b => {
    b.onclick = () => {
      const s = state.students.find(x => x._key === b.dataset.key);
      if (!s) return;
      document.getElementById("edKey").value = s._key;
      document.getElementById("edClass").value = s.className;
      document.getElementById("edRoll").value = s.roll;
      document.getElementById("edName").value = s.name;
      document.getElementById("edParent").value = s.parentName || "";
      document.getElementById("edPhone").value = s.phone || "";
      document.getElementById("edRemarks").value = s.remarks || "";
      document.getElementById("edPhoto").value = "";

      const updateEditSecField = (clsVal, selectedSec) => {
        const secs = getSectionsForClass(state.classSections, clsVal);
        const grp = document.getElementById("edSectionGroup");
        const sel = document.getElementById("edSection");
        if (secs.length > 0) {
          grp.classList.remove("hidden");
          const opts = [...new Set([...secs, ...(selectedSec ? [selectedSec] : [])])];
          sel.innerHTML = opts.map(sec => `<option value="${escapeHTML(sec)}" ${sec === selectedSec ? "selected" : ""}>Section ${escapeHTML(sec)}</option>`).join("");
        } else {
          grp.classList.add("hidden");
          sel.innerHTML = "";
        }
      };

      updateEditSecField(s.className, s.section);
      document.getElementById("edClass").oninput = e => updateEditSecField(e.target.value.trim(), s.section);
      document.getElementById("editModal").classList.remove("hidden");
    };
  });

  el.querySelectorAll(".reset-st-pw").forEach(b => {
    b.onclick = async () => {
      const np = prompt(`Set new password for ${b.dataset.name}:`, "webcap");
      if (!np) return;
      try {
        await setAccountPassword({ targetRole: "student", targetId: b.dataset.key, newPassword: np });
        await logActivity(state.teacherRec.name, "teacher", `Updated password for student ${b.dataset.name}`);
        showToast(`✅ Password updated for ${b.dataset.name}!`, "success");
      } catch (err) { showToast("❌ " + err.message, "error"); }
    };
  });

  el.querySelectorAll(".del-st").forEach(b => {
    b.onclick = async () => {
      if (!(await confirmAction("Delete Student?", `Remove ${b.dataset.name}?`))) return;
      await cloudDelete(`students/${b.dataset.key}`);
      await logActivity(state.teacherRec.name, "teacher", `Deleted student ${b.dataset.name}`);
      showToast("Student deleted.", "info");
      await syncAll();
    };
  });
}

document.getElementById("editStudentForm").onsubmit = async e => {
  e.preventDefault();
  const oldKey = document.getElementById("edKey").value;
  const oldObj = state.students.find(x => x._key === oldKey) || {};
  const className = document.getElementById("edClass").value.trim();
  const configuredSecs = getSectionsForClass(state.classSections, className);
  const edSecEl = document.getElementById("edSection");
  const section = configuredSecs.length > 0 ? (edSecEl.value || configuredSecs[0]) : "";
  const roll = document.getElementById("edRoll").value.trim();

  const dupErr = validateStudentUniqueness(state.students, { className, section, roll, ignoreKey: oldKey });
  if (dupErr) return showToast("❌ " + dupErr, "error");

  const btn = document.getElementById("updateStBtn");
  btn.disabled = true; btn.textContent = "⏳ Updating...";
  try {
    const file = document.getElementById("edPhoto").files[0];
    const photo = file ? await uploadImageToCloud(file, state.cfg, 320) : (oldObj.photo || "");
    await cloudSet(`students/${oldKey}`, {
      className, section, roll,
      name: document.getElementById("edName").value.trim(),
      parentName: document.getElementById("edParent").value.trim(),
      phone: document.getElementById("edPhone").value.trim(),
      remarks: document.getElementById("edRemarks").value.trim(),
      photo
    });
    document.getElementById("editModal").classList.add("hidden");
    showToast("✅ Student updated!", "success");
    await syncAll();
  } catch (err) { showToast("❌ Update failed: " + err.message, "error"); }
  finally { btn.disabled = false; btn.textContent = "💾 Save Student Changes"; }
};

// =========================================================================
// HOMEWORK, STUDY MATERIALS, TIMETABLE, NOTICES, WEEKLY SMS, BRANDING & PROFILE
// =========================================================================
function renderHomework(el, classes) {
  el.innerHTML = `
    <div class="card">
      <div class="card-header"><div class="card-title">📚 Assign Homework</div></div>
      <form id="hwForm">
        <div class="form-grid">
          <div class="form-group"><label>Class</label><select id="hwCls"><option value="All">All Classes</option>${classes.map(c => `<option value="${escapeHTML(c)}">Class ${escapeHTML(c)}</option>`).join("")}</select></div>
          <div class="form-group"><label>Subject</label><input id="hwSub" placeholder="e.g. Maths" required /></div>
          <div class="form-group"><label>Due Date</label><input id="hwDue" type="date" value="${new Date().toISOString().slice(0, 10)}" required /></div>
        </div>
        <div class="form-group"><label>Homework Instructions</label><textarea id="hwDesc" rows="3" placeholder="Write homework details..." required></textarea></div>
        <button type="submit" class="btn btn-primary">📤 Publish Homework</button>
      </form>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">Published Homework (${state.homework.length})</div></div>
      ${state.homework.length === 0 ? `<div class="empty-state"><strong>No Homework Posted Yet</strong></div>` :
        state.homework.map(h => `
          <div class="sms-preview-card">
            <div class="sms-preview-head">
              <div><span class="badge badge-cat">${h.className === "All" ? "All Classes" : "Class " + escapeHTML(h.className)}</span> <strong>${escapeHTML(h.subject)}</strong></div>
              <div style="display:flex;gap:8px;align-items:center;"><span style="font-size:0.78rem;color:var(--muted);">Due: ${escapeHTML(h.dueDate)}</span><button class="btn btn-danger btn-sm del-hw" data-key="${escapeHTML(h._key)}">🗑️</button></div>
            </div>
            <div class="sms-preview-text">${escapeHTML(h.description)}</div>
          </div>`).join("")}
    </div>
  `;
  document.getElementById("hwForm").onsubmit = async e => {
    e.preventDefault();
    await cloudPush("homework", {
      className: document.getElementById("hwCls").value,
      subject: document.getElementById("hwSub").value.trim(),
      dueDate: document.getElementById("hwDue").value,
      description: document.getElementById("hwDesc").value.trim(),
      teacher: state.teacherRec.name,
      createdAt: new Date().toISOString().slice(0, 10)
    });
    showToast("✅ Homework published!", "success");
    await syncAll();
  };
  el.querySelectorAll(".del-hw").forEach(b => b.onclick = async () => {
    if (!(await confirmAction("Delete Homework?", "Remove this homework assignment?"))) return;
    await cloudDelete(`homework/${b.dataset.key}`);
    await syncAll();
  });
}

function renderFiles(el, classes) {
  const filtered = state.files.filter(f => state.fileCat === "All" || f.category === state.fileCat);
  el.innerHTML = `
    <div class="card">
      <div class="card-header"><div class="card-title">📁 Upload Study Materials &amp; Files</div></div>
      <form id="flForm">
        <div class="form-grid">
          <div class="form-group"><label>Title</label><input id="flTitle" placeholder="Chapter 2 Notes PDF" required /></div>
          <div class="form-group"><label>Category</label><select id="flCat">${FILE_CATS.map(c => `<option>${c}</option>`).join("")}</select></div>
          <div class="form-group"><label>Target Class</label><select id="flCls"><option value="All">All Classes</option>${classes.map(c => `<option value="${escapeHTML(c)}">Class ${escapeHTML(c)}</option>`).join("")}</select></div>
          <div class="form-group"><label>Upload File (max 1.2MB)</label><input id="flIn" type="file" /></div>
          <div class="form-group"><label>OR External Link</label><input id="flLink" type="url" placeholder="https://drive.google.com/..." /></div>
        </div>
        <button type="submit" id="flBtn" class="btn btn-primary">💾 Publish Material</button>
      </form>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">Uploaded Materials (${filtered.length})</div></div>
      <div class="filter-pills">${["All", ...FILE_CATS].map(c => `<button class="pill-btn ${state.fileCat === c ? "active" : ""}" data-cat="${c}">${c}</button>`).join("")}</div>
      ${filtered.length === 0 ? `<div class="empty-state"><strong>No Study Materials Yet</strong></div>` : `
        <div class="media-grid">
          ${filtered.map(f => `
            <div class="media-card">
              <div class="media-body"><span class="badge badge-cat">${escapeHTML(f.category)}</span><h4 style="margin-top:8px;">📄 ${escapeHTML(f.title)}</h4><p style="font-size:0.78rem;color:var(--muted);">${f.className === "All" ? "All Classes" : "Class " + escapeHTML(f.className)} • ${escapeHTML(f.uploadedAt || "")}</p></div>
              <div class="media-actions"><a class="btn btn-primary btn-sm" href="${sanitizeUrl(f.fileUrl)}" download="${escapeHTML(f.fileName || "file")}" target="_blank" rel="noopener">⬇ Open</a><button class="btn btn-danger btn-sm del-fl" data-key="${escapeHTML(f._key)}">🗑️</button></div>
            </div>`).join("")}
        </div>
      `}
    </div>
  `;
  el.querySelectorAll(".pill-btn").forEach(b => b.onclick = () => { state.fileCat = b.dataset.cat; renderFiles(el, classes); });
  el.querySelectorAll(".del-fl").forEach(b => b.onclick = async () => {
    if (!(await confirmAction("Delete File?", "Remove this study material?"))) return;
    await cloudDelete(`files/${b.dataset.key}`);
    await syncAll();
  });
  document.getElementById("flForm").onsubmit = async e => {
    e.preventDefault();
    const btn = document.getElementById("flBtn");
    btn.disabled = true; btn.textContent = "⏳ Saving...";
    try {
      const file = document.getElementById("flIn").files[0];
      const link = document.getElementById("flLink").value.trim();
      if (!file && !link) throw new Error("Choose a file or paste a link.");
      const fileUrl = file ? await uploadFileToCloud(file) : link;
      await cloudPush("files", {
        title: document.getElementById("flTitle").value.trim(),
        category: document.getElementById("flCat").value,
        className: document.getElementById("flCls").value,
        fileUrl, fileName: file ? file.name : "External Link",
        uploadedBy: state.teacherRec.name,
        uploadedAt: new Date().toISOString().slice(0, 10)
      });
      showToast("✅ Material published!", "success");
      await syncAll();
    } catch (err) { showToast("❌ " + err.message, "error"); }
    finally { btn.disabled = false; btn.textContent = "💾 Publish Material"; }
  };
}

function renderTimetable(el, classes) {
  el.innerHTML = `
    <div class="card">
      <div class="card-header"><div class="card-title">🕒 Add Class Timetable Period</div></div>
      <form id="ttForm">
        <div class="form-grid">
          <div class="form-group"><label>Class</label><select id="ttCls">${classes.map(c => `<option value="${escapeHTML(c)}">Class ${escapeHTML(c)}</option>`).join("")}</select></div>
          <div class="form-group"><label>Day</label><select id="ttDay">${DAYS.map(d => `<option>${d}</option>`).join("")}</select></div>
          <div class="form-group"><label>Time Slot</label><input id="ttTime" placeholder="09:30 AM - 10:15 AM" required /></div>
          <div class="form-group"><label>Subject</label><input id="ttSub" placeholder="Mathematics" required /></div>
          <div class="form-group"><label>Teacher Name</label><input id="ttTch" value="${escapeHTML(state.teacherRec.name)}" required /></div>
        </div>
        <button type="submit" class="btn btn-primary">💾 Add Period</button>
      </form>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">Class Timetable (${state.timetable.length} periods)</div></div>
      ${state.timetable.length === 0 ? `<div class="empty-state"><strong>No Timetable Added Yet</strong></div>` : `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Class</th><th>Day</th><th>Time</th><th>Subject</th><th>Teacher</th><th></th></tr></thead>
            <tbody>${state.timetable.map(t => `<tr><td>Class ${escapeHTML(t.className)}</td><td><strong>${escapeHTML(t.day)}</strong></td><td>${escapeHTML(t.time)}</td><td><strong>${escapeHTML(t.subject)}</strong></td><td>${escapeHTML(t.teacher)}</td><td><button class="btn btn-danger btn-sm del-tt" data-key="${escapeHTML(t._key)}">🗑️</button></td></tr>`).join("")}</tbody>
          </table>
        </div>
      `}
    </div>
  `;
  document.getElementById("ttForm").onsubmit = async e => {
    e.preventDefault();
    await cloudPush("timetable", {
      className: document.getElementById("ttCls").value,
      day: document.getElementById("ttDay").value,
      time: document.getElementById("ttTime").value.trim(),
      subject: document.getElementById("ttSub").value.trim(),
      teacher: document.getElementById("ttTch").value.trim()
    });
    showToast("✅ Timetable slot saved!", "success");
    await syncAll();
  };
  el.querySelectorAll(".del-tt").forEach(b => b.onclick = async () => { await cloudDelete(`timetable/${b.dataset.key}`); await syncAll(); });
}

function renderNotices(el, classes) {
  el.innerHTML = `
    <div class="card">
      <div class="card-header"><div class="card-title">📢 Post Notice / Announcement</div></div>
      <form id="ntForm">
        <div class="form-grid">
          <div class="form-group"><label>Title</label><input id="ntTitle" placeholder="Exam Schedule / PTM / Holiday" required /></div>
          <div class="form-group"><label>Audience</label><select id="ntCls"><option value="All">All Classes</option>${classes.map(c => `<option value="${escapeHTML(c)}">Class ${escapeHTML(c)}</option>`).join("")}</select></div>
        </div>
        <div class="form-group"><label>Details</label><textarea id="ntBody" rows="3" placeholder="Write announcement..." required></textarea></div>
        <button type="submit" class="btn btn-primary">📢 Publish Notice</button>
      </form>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">Published Notices (${state.notices.length})</div></div>
      ${state.notices.length === 0 ? `<div class="empty-state"><strong>No Notices Yet</strong></div>` :
        state.notices.map(n => `
          <div class="sms-preview-card">
            <div class="sms-preview-head"><div><strong>${escapeHTML(n.title)}</strong> <span class="badge badge-cat">${!n.className || n.className === "All" ? "All" : "Class " + escapeHTML(n.className)}</span></div><button class="btn btn-danger btn-sm del-nt" data-key="${escapeHTML(n._key)}">🗑️</button></div>
            <div class="sms-preview-text">${escapeHTML(n.body)}</div>
            <div style="font-size:0.74rem;color:var(--muted);margin-top:4px;">${escapeHTML(n.date || "")} • ${escapeHTML(n.postedBy || "")}</div>
          </div>`).join("")}
    </div>
  `;
  document.getElementById("ntForm").onsubmit = async e => {
    e.preventDefault();
    await cloudPush("notices", {
      title: document.getElementById("ntTitle").value.trim(),
      className: document.getElementById("ntCls").value,
      body: document.getElementById("ntBody").value.trim(),
      postedBy: state.teacherRec.name,
      date: new Date().toISOString().slice(0, 10)
    });
    showToast("✅ Notice published!", "success");
    await syncAll();
  };
  el.querySelectorAll(".del-nt").forEach(b => b.onclick = async () => { await cloudDelete(`notices/${b.dataset.key}`); await syncAll(); });
}

function renderWeekly(el, classes) {
  if (!state.wkClass || !classes.includes(state.wkClass)) state.wkClass = classes[0];
  const list = state.students.filter(s => String(s.className) === String(state.wkClass));
  const rows = list.map(s => {
    const att = state.attendance.filter(a => a.roll !== "HOLIDAY" && String(a.className) === String(s.className) && (a.studentKey === s._key || String(a.roll) === String(s.roll)));
    const p = att.filter(a => a.status === "Present").length;
    const pct = att.length ? Math.round((p / att.length) * 100) : 100;
    const clsLbl = formatStudentClassLabel(s, state.classSections);
    return { s, text: `${state.cfg.schoolName} Weekly Report - ${s.name} (${clsLbl}, Roll ${s.roll}): Attendance ${p}/${att.length} (${pct}%).` };
  });

  el.innerHTML = `
    <div class="card">
      <div class="card-header"><div class="card-title">📨 Class-Wise Weekly SMS Preview</div></div>
      <div class="form-group" style="max-width:240px;"><label>Select Class</label><select id="wkSel">${classes.map(c => `<option value="${escapeHTML(c)}" ${c === state.wkClass ? "selected" : ""}>Class ${escapeHTML(c)}</option>`).join("")}</select></div>
      ${rows.length === 0 ? `<div class="empty-state"><strong>No Students in Class ${escapeHTML(state.wkClass)}</strong></div>` :
        rows.map(r => `<div class="sms-preview-card"><div class="sms-preview-head"><strong>Roll ${escapeHTML(r.s.roll)} • ${escapeHTML(r.s.name)}</strong><span class="badge badge-cat">📞 ${escapeHTML(r.s.phone)}</span></div><div class="sms-preview-text">${escapeHTML(r.text)}</div></div>`).join("")}
      ${rows.length ? `<button id="sendWkBtn" class="btn btn-primary btn-block" style="margin-top:12px;">📨 Send Weekly SMS to Class ${escapeHTML(state.wkClass)}</button>` : ""}
    </div>
  `;
  document.getElementById("wkSel").onchange = e => { state.wkClass = e.target.value; renderWeekly(el, classes); };
  const btn = document.getElementById("sendWkBtn");
  if (btn) btn.onclick = () => showDemoSmsModal("Weekly Attendance SMS Report");
}

function renderSchoolBranding(el) {
  const c = state.cfg;
  el.innerHTML = `
    <div class="card">
      <div class="card-header"><div class="card-title">🎨 Customize School Name &amp; Branding (Demo Remake)</div></div>
      <form id="tBrandForm">
        <div class="form-grid">
          <div class="form-group"><label>School Name</label><input id="tbName" value="${escapeHTML(c.schoolName)}" required /></div>
          <div class="form-group"><label>Subtitle / Tagline</label><input id="tbSub" value="${escapeHTML(c.affiliation)}" required /></div>
          <div class="form-group"><label>Address</label><input id="tbAddr" value="${escapeHTML(c.address)}" required /></div>
          <div class="form-group"><label>Phone</label><input id="tbPhone" value="${escapeHTML(c.phone)}" required /></div>
          <div class="form-group"><label>Upload Custom Logo (Optional)</label><input id="tbLogo" type="file" accept="image/*" /></div>
        </div>
        <div class="form-group"><label>Scrolling Notice Bar</label><input id="tbMarq" value="${escapeHTML(c.marqueeText)}" /></div>
        <button type="submit" class="btn btn-primary">💾 Save School Branding</button>
      </form>
    </div>
  `;
  document.getElementById("tBrandForm").onsubmit = async e => {
    e.preventDefault();
    let logoUrl = c.logoUrl;
    const lf = document.getElementById("tbLogo").files[0];
    if (lf) logoUrl = await uploadImageToCloud(lf, c, 320);
    const nextCfg = {
      ...c,
      schoolName: document.getElementById("tbName").value.trim(),
      affiliation: document.getElementById("tbSub").value.trim(),
      address: document.getElementById("tbAddr").value.trim(),
      phone: document.getElementById("tbPhone").value.trim(),
      marqueeText: document.getElementById("tbMarq").value.trim(),
      logoUrl
    };
    await cloudSet("publicConfig", nextCfg);
    state.cfg = nextCfg;
    applyInstitutionHeader(nextCfg);
    showToast("✅ School branding updated in Demo Mode!", "success");
  };
}

function renderProfile(el) {
  const t = state.teacherRec;
  el.innerHTML = `
    <div class="card">
      <div class="card-header"><div class="card-title">👤 Update My Teacher Profile</div></div>
      <form id="tProfForm">
        <div class="form-grid">
          <div class="form-group"><label>Teacher Name</label><input id="tpName" value="${escapeHTML(t.name)}" required /></div>
          <div class="form-group"><label>Contact Phone</label><input id="tpPhone" value="${escapeHTML(t.phone || "")}" /></div>
        </div>
        <button type="submit" class="btn btn-primary">💾 Update Profile</button>
      </form>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">🔑 Change My Password</div></div>
      <form id="tPwForm">
        <div class="form-grid">
          <div class="form-group"><label>Current Password</label><div class="pass-wrap"><input id="tpCur" type="password" required /><button type="button" class="pass-toggle" data-target="tpCur">🫥</button></div></div>
          <div class="form-group"><label>New Password</label><div class="pass-wrap"><input id="tpNew" type="password" minlength="4" required /><button type="button" class="pass-toggle" data-target="tpNew">🫥</button></div></div>
        </div>
        <button type="submit" class="btn btn-purple">🔐 Update Password</button>
      </form>
    </div>
  `;
  bindPasswordToggles(el);
  document.getElementById("tProfForm").onsubmit = async e => {
    e.preventDefault();
    const newName = document.getElementById("tpName").value.trim();
    await cloudSet(`teachers/${session.teacherId}`, { ...t, name: newName, phone: document.getElementById("tpPhone").value.trim() });
    saveSession({ ...session, name: newName });
    await logActivity(newName, "teacher", "Updated own teacher profile");
    showToast("✅ Profile updated!", "success");
    await syncAll();
  };
  document.getElementById("tPwForm").onsubmit = async e => {
    e.preventDefault();
    try {
      await changeOwnPassword({ role: "teacher", id: session.teacherId, currentPassword: document.getElementById("tpCur").value, newPassword: document.getElementById("tpNew").value });
      document.getElementById("tpCur").value = ""; document.getElementById("tpNew").value = "";
      showToast("✅ Password updated!", "success");
    } catch (err) { showToast("❌ " + err.message, "error"); }
  };
}

syncAll();
