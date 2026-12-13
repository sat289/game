import { initSwipeDrawer } from "./drawer.js";
import { initPWA } from "./pwa.js";
import {
  loadSchoolConfig, applyInstitutionHeader, updateConnectionBadge,
  cloudGet, cloudSet, cloudPush, cloudDelete, toList, normalizeStudent,
  uploadImageToCloud, escapeHTML, sanitizeUrl,
  showToast, animateCounters, confirmAction, bindPasswordToggles, logActivity, safeKey,
  getSectionsForClass, formatStudentClassLabel
} from "./cloud.js";
import { validateStudentUniqueness, startIdleLogout } from "./security.js";
import { requireRole, logoutSession, changeOwnPassword, setAccountPassword, saveSession } from "./auth.js";
import { renderMarksManager } from "./marks-engine.js";
import { renderAttendanceManager } from "./attendance-engine.js";
import { renderTimetableExcel } from "./timetable-engine.js";
import { renderTeacherIdCardHTML, getPrincipalSignatureSrc } from "./idcard-engine.js";
import { initDemoShell, showDemoSmsModal } from "./demo-engine.js";

const session = requireRole("teacher");
if (!session) throw new Error("Unauthorized");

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
  timetableSheets: {},
  notices: [],
  smsLogs: [],
  page: "hub",
  search: "",
  filterClass: "All",
  wkClass: ""
};

// Study Material removed; single clean "Add Sections" feature; Excel Timetable; Teacher Photo & Principal Signature
const MENU = [
  {
    cat: "Academics & Students",
    items: [
      { id: "marks", icon: "📝", label: "Examinations & Marks", desc: "FA1–SA2 & custom exams, dynamic subjects & auto grades" },
      { id: "attendance", icon: "✅", label: "Attendance System", desc: "Present/Absent/Leave, Monthly & Student-wise reports" },
      { id: "timetable", icon: "📊", label: "Timetable (Excel Sheet)", desc: "Editable Excel-style Days × Time Slots sheet + .xls download" },
      { id: "students", icon: "👥", label: "Manage Students", desc: "Add/Edit students, Class, Section, Roll, Photo & passwords" },
      { id: "sections", icon: "🏫", label: "Add Sections", desc: "Add or hide Sections per class (enables Section input on Student Login)" }
    ]
  },
  {
    cat: "Communication",
    items: [
      { id: "homework", icon: "📚", label: "Homework", desc: "Assign subject homework & due dates by class" },
      { id: "notices", icon: "📢", label: "Notices & Announcements", desc: "Publish school or class announcements" },
      { id: "weekly", icon: "📨", label: "Weekly SMS Preview", desc: "Preview class-wise weekly summary SMS" }
    ]
  },
  {
    cat: "Branding, ID & Profile",
    items: [
      { id: "branding", icon: "✍️", label: "School Branding & Principal Sign", desc: "Set Principal Signature, Academic Year, School Name & Logo" },
      { id: "profile", icon: "👤", label: "My Profile, Photo & ID Card", desc: "Upload teacher photo, view Teacher Digital ID & change password" }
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
    return [...new Set([...assigned.map(String), ...uniqueAll])].sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
  }
  return uniqueAll.length ? uniqueAll : ["10", "9", "8"];
}

async function syncAll(notify = false) {
  state.cfg = await loadSchoolConfig();
  applyInstitutionHeader(state.cfg);

  const [tRec, clsRaw, secRaw, stRaw, attRaw, etRaw, exRaw, hwRaw, ttRaw, ntRaw, slRaw] = await Promise.all([
    safeGet(`teachers/${session.teacherId}`),
    safeGet("classes"), safeGet("classSections"), safeGet("students"), safeGet("attendance"),
    safeGet("examTables"), safeGet("exams"), safeGet("homework"),
    safeGet("timetableSheets"), safeGet("notices"), safeGet("smsLogs")
  ]);

  state.teacherRec = tRec || { id: session.teacherId, name: session.name, designation: "Faculty", photo: "", assignedClasses: session.assignedClasses || [], assignedSubjects: session.assignedSubjects || [] };
  document.getElementById("welcomeTeacher").textContent = `Welcome, ${state.teacherRec.name}`;

  const topPhoto = document.getElementById("teacherTopPhoto");
  if (topPhoto) {
    topPhoto.src = sanitizeUrl(state.teacherRec.photo) || sanitizeUrl(state.cfg.logoUrl) || "logos/st-school-logo.png";
  }

  state.classesList = toList(clsRaw);
  state.classSections = secRaw && typeof secRaw === "object" ? secRaw : {};
  state.students = toList(stRaw).map(normalizeStudent);
  state.attendance = toList(attRaw);
  state.examTables = etRaw || {};
  state.customExams = toList(exRaw);
  state.homework = toList(hwRaw).reverse();
  state.timetableSheets = ttRaw && typeof ttRaw === "object" ? ttRaw : {};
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
  const tPhoto = sanitizeUrl(state.teacherRec?.photo);

  el.innerHTML = `
    <div class="hub-intro" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
      ${tPhoto ? `<img src="${tPhoto}" alt="${escapeHTML(state.teacherRec.name)}" style="width:58px;height:58px;border-radius:50%;object-fit:cover;border:2.5px solid var(--accent);" />` : ""}
      <div>
        <h2>Teacher Workspace — ${escapeHTML(state.teacherRec?.name || session.name)}</h2>
        <p>Classes: <strong>${assignedCls.map(c => {
          const secs = getSectionsForClass(state.classSections, c);
          return `Class ${escapeHTML(c)}${secs.length ? ` (Sec ${secs.map(escapeHTML).join(", ")})` : ""}`;
        }).join(" • ")}</strong></p>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-label">Total Students</div><div class="kpi-value" data-count-to="${state.students.length}">0</div></div>
      <div class="kpi-card"><div class="kpi-label">Absent Today</div><div class="kpi-value" data-count-to="${absentToday}">0</div></div>
      <div class="kpi-card"><div class="kpi-label">Exam Tables</div><div class="kpi-value" data-count-to="${Object.keys(state.examTables).length}">0</div></div>
      <div class="kpi-card"><div class="kpi-label">Homework &amp; Notices</div><div class="kpi-value" data-count-to="${state.homework.length + state.notices.length}">0</div></div>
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
    case "sections": renderAddSections(el, allowedClasses); break;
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
    case "timetable":
      renderTimetableExcel(el, {
        state, allowedClasses,
        editable: true,
        actorName: state.teacherRec?.name || session.name,
        onSaved: () => syncAll()
      });
      break;
    case "homework": renderHomework(el, allowedClasses); break;
    case "notices": renderNotices(el, allowedClasses); break;
    case "weekly": renderWeekly(el, allowedClasses); break;
    case "branding": renderSchoolBranding(el); break;
    case "profile": renderProfile(el); break;
    default: renderHub(el);
  }
}

// =========================================================================
// SINGLE "ADD SECTIONS" FEATURE (Controls Type Section on Student Login!)
// =========================================================================
function renderAddSections(el, classes) {
  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">🏫 Add Sections (Controls Student Login Section Input)</div>
          <div style="font-size:0.82rem;color:var(--muted);margin-top:3px;">
            When you add sections for a class here, the <strong>Type Section</strong> input automatically appears on the <strong>Student Login</strong> screen for that class. If no sections are set, Student Login asks only for Class, Roll Number &amp; Password.
          </div>
        </div>
        <button type="button" id="clearAllSecsBtn" class="btn btn-danger btn-sm">🚫 Remove All Sections</button>
      </div>

      <form id="addClassSecForm" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:18px;padding:12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--border);">
        <div style="flex:1;min-width:140px;">
          <label style="font-size:0.78rem;font-weight:700;">Class</label>
          <input id="secClsInput" list="existingClsDatalist" placeholder="e.g. 10 or 7" required />
          <datalist id="existingClsDatalist">${classes.map(c => `<option value="${escapeHTML(c)}"></option>`).join("")}</datalist>
        </div>
        <div style="flex:2;min-width:190px;">
          <label style="font-size:0.78rem;font-weight:700;">Add Sections (comma-separated, e.g. A, B)</label>
          <input id="secNamesInput" placeholder="e.g. A, B" required />
        </div>
        <button type="submit" class="btn btn-primary" style="height:42px;">➕ Add Sections</button>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>Class</th><th>Active Sections</th><th>Student Login Method</th><th>Actions</th></tr></thead>
          <tbody>
            ${classes.map(cls => {
              const secs = getSectionsForClass(state.classSections, cls);
              return `
                <tr>
                  <td><strong>Class ${escapeHTML(cls)}</strong></td>
                  <td>
                    ${secs.length === 0
                      ? `<span style="color:var(--muted);font-size:0.82rem;">None (Hidden)</span>`
                      : secs.map(sec => `
                          <span class="badge badge-cat" style="margin-right:4px;">
                            Section ${escapeHTML(sec)}
                            <button type="button" class="rem-sec-btn" data-cls="${escapeHTML(cls)}" data-sec="${escapeHTML(sec)}" style="background:none;border:none;color:inherit;font-weight:900;cursor:pointer;margin-left:4px;">✕</button>
                          </span>
                        `).join("")}
                  </td>
                  <td style="font-size:0.80rem;">
                    ${secs.length > 0
                      ? `<span class="badge badge-present">Class + Type Section + Roll + Pass</span>`
                      : `<span class="badge badge-cat">Class + Roll + Pass only</span>`}
                  </td>
                  <td style="white-space:nowrap;">
                    <button type="button" class="btn btn-primary btn-sm quick-add-sec" data-cls="${escapeHTML(cls)}">➕ Add</button>
                    ${secs.length > 0 ? `<button type="button" class="btn btn-ghost btn-sm clear-sec-btn" data-cls="${escapeHTML(cls)}">Clear</button>` : ""}
                  </td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("addClassSecForm").onsubmit = async e => {
    e.preventDefault();
    const cls = document.getElementById("secClsInput").value.trim();
    const secs = document.getElementById("secNamesInput").value.split(",").map(s => s.trim().toUpperCase()).filter(Boolean);
    if (!cls || !secs.length) return;
    await cloudSet(`classes/${safeKey(cls)}`, { name: cls, label: `Class ${cls}` });
    const merged = [...new Set([...getSectionsForClass(state.classSections, cls), ...secs])];
    await cloudSet(`classSections/${safeKey(cls)}`, merged);
    for (const st of state.students.filter(s => String(s.className) === String(cls) && !s.section)) {
      const { _key, ...rest } = st;
      await cloudSet(`students/${_key}`, { ...rest, section: merged[0] });
    }
    showToast(`✅ Sections [${merged.join(", ")}] added for Class ${cls}! Student Login will now show Type Section.`, "success");
    await syncAll();
  };

  document.getElementById("clearAllSecsBtn").onclick = async () => {
    if (!(await confirmAction("Remove All Sections?", "Clear sections across all classes? The Section input will immediately disappear from Student Login."))) return;
    const cleared = {};
    classes.forEach(c => { cleared[c] = []; });
    await cloudSet("classSections", cleared);
    showToast("All sections removed — Student Login now uses Class + Roll + Password only.", "info");
    await syncAll();
  };

  el.querySelectorAll(".quick-add-sec").forEach(btn => {
    btn.onclick = async () => {
      const cls = btn.dataset.cls;
      const existing = getSectionsForClass(state.classSections, cls);
      const nextDef = existing.length === 0 ? "A" : String.fromCharCode(65 + existing.length);
      const val = prompt(`Add Section for Class ${cls}:`, nextDef);
      if (!val || !val.trim()) return;
      const merged = [...new Set([...existing, ...val.split(",").map(x => x.trim().toUpperCase()).filter(Boolean)])];
      await cloudSet(`classSections/${safeKey(cls)}`, merged);
      for (const st of state.students.filter(s => String(s.className) === String(cls) && !s.section)) {
        const { _key, ...rest } = st;
        await cloudSet(`students/${_key}`, { ...rest, section: merged[0] });
      }
      showToast(`✅ Class ${cls} sections: ${merged.join(", ")}`, "success");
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
      await cloudSet(`classSections/${safeKey(cls)}`, []);
      showToast(`Sections cleared for Class ${cls}.`, "info");
      await syncAll();
    };
  });
}

// =========================================================================
// STUDENTS MANAGEMENT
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
        <button type="button" id="goManageSecsBtn" class="btn btn-ghost btn-sm">🏫 Add / Edit Sections</button>
      </div>
      <form id="addStudentForm">
        <div class="form-grid">
          <div class="form-group">
            <label>Class</label>
            <select id="stClass" required>${classes.map(c => `<option value="${escapeHTML(c)}">Class ${escapeHTML(c)}</option>`).join("")}</select>
          </div>
          <div class="form-group ${initSecs.length === 0 ? "hidden" : ""}" id="stSectionWrap">
            <label>Section</label>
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
        showToast(`✅ Password updated for ${b.dataset.name}!`, "success");
      } catch (err) { showToast("❌ " + err.message, "error"); }
    };
  });

  el.querySelectorAll(".del-st").forEach(b => {
    b.onclick = async () => {
      if (!(await confirmAction("Delete Student?", `Remove ${b.dataset.name}?`))) return;
      await cloudDelete(`students/${b.dataset.key}`);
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
// HOMEWORK, NOTICES, WEEKLY SMS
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

// =========================================================================
// SCHOOL BRANDING & PRINCIPAL SIGNATURE (Upload OR Draw on Touch/Mouse Pad)
// =========================================================================
function renderSchoolBranding(el) {
  const c = state.cfg;
  const curSig = getPrincipalSignatureSrc(c);
  el.innerHTML = `
    <div class="card">
      <div class="card-header"><div class="card-title">✍️ Principal Signature for Digital ID Cards &amp; Report Cards</div></div>
      <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start;">
        <div>
          <div style="font-size:0.78rem;font-weight:800;color:var(--muted);margin-bottom:6px;">Current Principal Signature Preview</div>
          <div style="background:#ffffff;border:1.5px solid var(--border-strong);border-radius:10px;padding:10px 18px;text-align:center;min-width:190px;">
            <img id="sigPreviewImg" src="${curSig}" alt="Principal Signature" style="height:48px;max-width:160px;object-fit:contain;display:block;margin:0 auto;" />
            <div style="font-size:0.74rem;font-weight:900;color:#111827;border-top:1px solid #94a3b8;margin-top:4px;padding-top:2px;">Principal</div>
          </div>
          <div class="form-group" style="margin-top:10px;">
            <label>Option A: Upload Signature Image (PNG/JPG)</label>
            <input id="tbSigFile" type="file" accept="image/*" />
          </div>
        </div>

        <div>
          <div style="font-size:0.78rem;font-weight:800;color:var(--muted);margin-bottom:6px;">Option B: Draw Principal Signature Here (Finger / Mouse)</div>
          <div class="sig-pad-wrap">
            <canvas id="sigPadCanvas" class="sig-pad-canvas" width="320" height="110"></canvas>
          </div>
          <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
            <button type="button" id="sigClearBtn" class="btn btn-ghost btn-sm">🧹 Clear Pad</button>
            <button type="button" id="sigSaveDrawnBtn" class="btn btn-primary btn-sm">✅ Save Drawn Signature</button>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><div class="card-title">🎨 School Name, Academic Year &amp; Branding</div></div>
      <form id="tBrandForm">
        <div class="form-grid">
          <div class="form-group"><label>School Name</label><input id="tbName" value="${escapeHTML(c.schoolName)}" required /></div>
          <div class="form-group"><label>Subtitle / Affiliation</label><input id="tbSub" value="${escapeHTML(c.affiliation)}" required /></div>
          <div class="form-group"><label>Academic Year (Shown on ID Card)</label><input id="tbYear" value="${escapeHTML(c.academicYear || "2026-2027")}" placeholder="2026-2027" required /></div>
          <div class="form-group"><label>ID Card Motto</label><input id="tbMotto" value="${escapeHTML(c.idCardMotto || "ENLIGHTENING YOUNG MINDS")}" /></div>
          <div class="form-group"><label>Address</label><input id="tbAddr" value="${escapeHTML(c.address)}" required /></div>
          <div class="form-group"><label>Phone</label><input id="tbPhone" value="${escapeHTML(c.phone)}" required /></div>
          <div class="form-group"><label>Upload School Logo (Optional)</label><input id="tbLogo" type="file" accept="image/*" /></div>
        </div>
        <div class="form-group"><label>Scrolling Notice Bar</label><input id="tbMarq" value="${escapeHTML(c.marqueeText)}" /></div>
        <button type="submit" class="btn btn-primary">💾 Save School Branding &amp; Signature</button>
      </form>
    </div>
  `;

  // Wire touch/mouse signature drawing pad
  const canvas = document.getElementById("sigPadCanvas");
  const ctx2d = canvas.getContext("2d");
  ctx2d.strokeStyle = "#0f172a";
  ctx2d.lineWidth = 2.6;
  ctx2d.lineCap = "round";
  ctx2d.lineJoin = "round";
  let drawing = false;
  let hasStrokes = false;

  const getPos = e => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  canvas.addEventListener("pointerdown", e => {
    drawing = true; hasStrokes = true;
    canvas.setPointerCapture(e.pointerId);
    const p = getPos(e);
    ctx2d.beginPath(); ctx2d.moveTo(p.x, p.y);
  });
  canvas.addEventListener("pointermove", e => {
    if (!drawing) return;
    const p = getPos(e);
    ctx2d.lineTo(p.x, p.y); ctx2d.stroke();
  });
  canvas.addEventListener("pointerup", () => { drawing = false; });
  canvas.addEventListener("pointercancel", () => { drawing = false; });

  document.getElementById("sigClearBtn").onclick = () => {
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    hasStrokes = false;
  };

  document.getElementById("sigSaveDrawnBtn").onclick = async () => {
    if (!hasStrokes) return showToast("Draw a signature on the white pad first.", "info");
    const dataUrl = canvas.toDataURL("image/png");
    const nextCfg = { ...state.cfg, principalSignatureUrl: dataUrl };
    await cloudSet("publicConfig", nextCfg);
    state.cfg = nextCfg;
    document.getElementById("sigPreviewImg").src = dataUrl;
    showToast("✅ Principal Signature saved to all Digital ID Cards & Report Cards!", "success");
  };

  document.getElementById("tbSigFile").onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    const url = await uploadImageToCloud(f, state.cfg, 360);
    const nextCfg = { ...state.cfg, principalSignatureUrl: url };
    await cloudSet("publicConfig", nextCfg);
    state.cfg = nextCfg;
    document.getElementById("sigPreviewImg").src = url;
    showToast("✅ Uploaded Principal Signature saved!", "success");
  };

  document.getElementById("tBrandForm").onsubmit = async e => {
    e.preventDefault();
    let logoUrl = state.cfg.logoUrl;
    const lf = document.getElementById("tbLogo").files[0];
    if (lf) logoUrl = await uploadImageToCloud(lf, state.cfg, 320);
    const nextCfg = {
      ...state.cfg,
      schoolName: document.getElementById("tbName").value.trim(),
      affiliation: document.getElementById("tbSub").value.trim(),
      academicYear: document.getElementById("tbYear").value.trim() || "2026-2027",
      idCardMotto: document.getElementById("tbMotto").value.trim() || "ENLIGHTENING YOUNG MINDS",
      address: document.getElementById("tbAddr").value.trim(),
      phone: document.getElementById("tbPhone").value.trim(),
      marqueeText: document.getElementById("tbMarq").value.trim(),
      logoUrl
    };
    await cloudSet("publicConfig", nextCfg);
    state.cfg = nextCfg;
    applyInstitutionHeader(nextCfg);
    showToast("✅ School branding saved!", "success");
  };
}

// =========================================================================
// TEACHER PROFILE + TEACHER PHOTO UPLOAD + TEACHER DIGITAL ID CARD
// =========================================================================
function renderProfile(el) {
  const t = state.teacherRec;
  const curPhoto = sanitizeUrl(t.photo) || sanitizeUrl(state.cfg.logoUrl) || "logos/st-school-logo.png";

  el.innerHTML = `
    <div class="card no-print">
      <div class="card-header"><div class="card-title">👤 My Teacher Profile &amp; Photo</div></div>
      <form id="tProfForm">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;flex-wrap:wrap;">
          <img id="tpPhotoPreview" src="${curPhoto}" alt="Teacher Photo" style="width:76px;height:88px;object-fit:cover;border-radius:10px;border:2.5px solid var(--accent);background:var(--surface-2);" />
          <div style="flex:1;min-width:200px;">
            <label style="display:block;font-size:0.80rem;font-weight:700;margin-bottom:4px;">Upload / Change Teacher Photo</label>
            <input id="tpPhotoFile" type="file" accept="image/*" />
          </div>
        </div>
        <div class="form-grid">
          <div class="form-group"><label>Teacher Name</label><input id="tpName" value="${escapeHTML(t.name)}" required /></div>
          <div class="form-group"><label>Designation / Role</label><input id="tpDesig" value="${escapeHTML(t.designation || "Senior Faculty")}" placeholder="e.g. Maths Teacher / HOD" /></div>
          <div class="form-group"><label>Contact Phone</label><input id="tpPhone" value="${escapeHTML(t.phone || "")}" /></div>
          <div class="form-group"><label>Subjects (comma-separated)</label><input id="tpSubs" value="${escapeHTML((t.assignedSubjects || []).join(", "))}" placeholder="Maths, Science" /></div>
        </div>
        <button type="submit" class="btn btn-primary">💾 Save Teacher Profile &amp; Photo</button>
      </form>
    </div>

    <div class="card">
      <div class="card-header no-print"><div class="card-title">🪪 My Teacher Digital ID Card (With Principal Signature)</div></div>
      ${renderTeacherIdCardHTML({ teacher: t, cfg: state.cfg, showPrintBtn: true })}
    </div>

    <div class="card no-print">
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

  document.getElementById("tpPhotoFile").onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    const preview = await uploadImageToCloud(f, state.cfg, 360);
    document.getElementById("tpPhotoPreview").src = preview;
  };

  document.getElementById("tProfForm").onsubmit = async e => {
    e.preventDefault();
    const newName = document.getElementById("tpName").value.trim();
    const file = document.getElementById("tpPhotoFile").files[0];
    const photo = file ? await uploadImageToCloud(file, state.cfg, 360) : (t.photo || "");
    const assignedSubjects = document.getElementById("tpSubs").value.split(",").map(s => s.trim()).filter(Boolean);
    const updated = {
      ...t,
      name: newName,
      designation: document.getElementById("tpDesig").value.trim() || "Faculty",
      phone: document.getElementById("tpPhone").value.trim(),
      assignedSubjects,
      photo
    };
    await cloudSet(`teachers/${session.teacherId}`, updated);
    saveSession({ ...session, name: newName });
    await logActivity(newName, "teacher", "Updated teacher profile & photo");
    showToast("✅ Teacher profile & photo saved!", "success");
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
