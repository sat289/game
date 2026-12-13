// =========================================================================
// ST SCHOOL DEMO STORAGE ENGINE — 100% BROWSER LOCALSTORAGE
// Supports Teacher-Configured Class Sections (shown ONLY when set by Teacher).
// =========================================================================
import { escapeHTML, sanitizeUrl, sha256, safeKey, checkRateLimit, failRateLimit, clearRateLimit } from "./security.js";
import { showDemoSmsModal, getActiveTemplateId, getTemplateById } from "./demo-engine.js";

export { escapeHTML, sanitizeUrl, sha256, safeKey, checkRateLimit, failRateLimit, clearRateLimit };

export const DEMO_DB_KEY = "stschool_remake_db_v1";

export const DEFAULT_CONFIG = {
  schoolName: "ST SCHOOL",
  affiliation: "Smart Digital Campus • Interactive Demo Mode",
  address: "Digital Campus Road, Kakinada - 533005",
  phone: "9281267188",
  email: "satishkommana630@gmail.com",
  marqueeText: "*** Welcome to ST SCHOOL Demo Mode! Sign in as Teacher, Student (Class 10 • Roll 1 • Pass: webcap), or Parent • Connect STGames Team (stgames.online | +91 9281267188) to build your own School Website with Auto SMS Attendance Notifications! ***",
  footerText: "ST SCHOOL Demo Mode • Connect STGames Team (stgames.online | +91 9281267188) to build your own school portal",
  logoUrl: "logos/st-school-logo.png",
  bannerUrl: "logos/st-school-banner.jpg"
};

export function isCloudConfigured() { return true; }
export function getConnectionMode() { return "demo-localstorage"; }

export function formatIndianPhone(phone) {
  const raw = String(phone || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (raw.startsWith("+")) return "+" + digits;
  if (digits.length === 10) return "+91" + digits;
  if (digits.length === 11 && digits.startsWith("0")) return "+91" + digits.slice(1);
  if (digits.length === 12 && digits.startsWith("91")) return "+" + digits;
  return "+" + digits;
}

// Get configured sections array for a class (e.g. ["A"] for Class 10, [] for Class 9)
export function getSectionsForClass(classSectionsObj, className) {
  if (!classSectionsObj || typeof classSectionsObj !== "object") return [];
  const arr = classSectionsObj[String(className)];
  return Array.isArray(arr) ? arr.filter(Boolean) : [];
}

// Format student's Class (+ Section ONLY if teacher configured sections for that class!)
export function formatStudentClassLabel(student, classSectionsObj) {
  const cls = String(student?.className || "");
  const configured = getSectionsForClass(classSectionsObj, cls);
  const sec = String(student?.section || "").trim();
  if (configured.length > 0 && sec) {
    return `Class ${cls} • Section ${sec}`;
  }
  return `Class ${cls}`;
}

export function getEffectiveSection(student, classSectionsObj) {
  const cls = String(student?.className || "");
  const configured = getSectionsForClass(classSectionsObj, cls);
  const sec = String(student?.section || "").trim();
  return configured.length > 0 && sec ? sec : "";
}

function buildPastDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function createRichSeedData() {
  const d1 = buildPastDate(4);
  const d2 = buildPastDate(3);
  const d3 = buildPastDate(2);
  const d4 = buildPastDate(1);
  const today = buildPastDate(0);

  // Class 10 has Section A set by teacher; Class 9 & 8 have NO sections set yet
  const classSections = {
    "10": ["A"],
    "9": [],
    "8": []
  };

  const students = {
    "10_A_1": { className: "10", section: "A", roll: "1", name: "Aarav Sharma", parentName: "Ramesh Sharma", phone: "919281267188", photo: "", remarks: "Top ranker in Maths & Science" },
    "10_A_2": { className: "10", section: "A", roll: "2", name: "Ananya Reddy", parentName: "Suresh Reddy", phone: "919876543211", photo: "", remarks: "Active in Science club" },
    "10_A_3": { className: "10", section: "A", roll: "3", name: "Karthik Rao", parentName: "Venkatesh Rao", phone: "919876543212", photo: "", remarks: "Consistent attendance" },
    "10_A_4": { className: "10", section: "A", roll: "4", name: "Meghana Devi", parentName: "Prasad Kumar", phone: "919876543213", photo: "", remarks: "" },
    "9_1":    { className: "9",  section: "",  roll: "1", name: "Vikram Sai", parentName: "Nageswara Rao", phone: "919876543214", photo: "", remarks: "Strong in English" },
    "9_2":    { className: "9",  section: "",  roll: "2", name: "Divya Sri", parentName: "Srinivas", phone: "919876543215", photo: "", remarks: "" }
  };

  const attendance = {};
  const statusMap = {
    "10_A_1": ["Present", "Present", "Present", "Present", "Present"],
    "10_A_2": ["Present", "Absent",  "Present", "Present", "Present"],
    "10_A_3": ["Present", "Present", "Leave",   "Present", "Present"],
    "10_A_4": ["Present", "Present", "Present", "Absent",  "Present"],
    "9_1":    ["Present", "Present", "Present", "Present", "Present"],
    "9_2":    ["Present", "Present", "Absent",  "Present", "Present"]
  };
  const dates = [d1, d2, d3, d4, today];
  for (const [sKey, st] of Object.entries(students)) {
    dates.forEach((dt, idx) => {
      const k = `${dt}_${sKey}`;
      attendance[k] = {
        date: dt,
        className: st.className,
        section: st.section || "",
        roll: st.roll,
        studentKey: sKey,
        name: st.name,
        status: statusMap[sKey][idx],
        updatedBy: "satish"
      };
    });
  }

  return {
    publicConfig: { ...DEFAULT_CONFIG },
    classes: {
      "10": { name: "10", label: "Class 10" },
      "9":  { name: "9",  label: "Class 9" },
      "8":  { name: "8",  label: "Class 8" }
    },
    classSections,
    teachers: {
      t_satish: { id: "t_satish", name: "satish", phone: "9281267188", assignedClasses: ["10", "9", "8"], assignedSubjects: ["Maths", "Science", "English"], active: true, createdAt: d1 },
      t_ravi:   { id: "t_ravi",   name: "Ravi Kumar", phone: "9876543210", assignedClasses: ["10", "9"], assignedSubjects: ["Telugu", "Social"], active: true, createdAt: d1 }
    },
    students,
    parents: {
      p_10_A_1: { id: "p_10_A_1", name: "Ramesh Sharma", phone: "919281267188", linkedStudentKey: "10_A_1", linkedStudentName: "Aarav Sharma", active: true },
      p_10_A_2: { id: "p_10_A_2", name: "Suresh Reddy", phone: "919876543211", linkedStudentKey: "10_A_2", linkedStudentName: "Ananya Reddy", active: true }
    },
    attendance,
    exams: {},
    examTables: {
      "10_FA1": {
        className: "10", examId: "FA1", examName: "FA1", published: true, updatedBy: "satish", updatedAt: new Date().toISOString(),
        subjects: [
          { id: "sub_telugu", name: "Telugu", maxMarks: 100 },
          { id: "sub_english", name: "English", maxMarks: 100 },
          { id: "sub_maths", name: "Maths", maxMarks: 100 },
          { id: "sub_science", name: "Science", maxMarks: 100 },
          { id: "sub_social", name: "Social", maxMarks: 100 }
        ],
        scores: {
          "10_A_1": { sub_telugu: 90, sub_english: 92, sub_maths: 98, sub_science: 94, sub_social: 88 },
          "10_A_2": { sub_telugu: 85, sub_english: 89, sub_maths: 84, sub_science: 91, sub_social: 86 },
          "10_A_3": { sub_telugu: 78, sub_english: 82, sub_maths: 90, sub_science: 80, sub_social: 79 },
          "10_A_4": { sub_telugu: 72, sub_english: 76, sub_maths: 68, sub_science: 74, sub_social: 81 }
        }
      },
      "10_SA1": {
        className: "10", examId: "SA1", examName: "SA1", published: true, updatedBy: "satish", updatedAt: new Date().toISOString(),
        subjects: [
          { id: "sub_telugu", name: "Telugu", maxMarks: 100 },
          { id: "sub_english", name: "English", maxMarks: 100 },
          { id: "sub_maths", name: "Maths", maxMarks: 100 },
          { id: "sub_science", name: "Science", maxMarks: 100 },
          { id: "sub_social", name: "Social", maxMarks: 100 }
        ],
        scores: {
          "10_A_1": { sub_telugu: 88, sub_english: 94, sub_maths: 96, sub_science: 92, sub_social: 91 },
          "10_A_2": { sub_telugu: 82, sub_english: 86, sub_maths: 88, sub_science: 89, sub_social: 84 },
          "10_A_3": { sub_telugu: 74, sub_english: 79, sub_maths: 85, sub_science: 77, sub_social: 80 },
          "10_A_4": { sub_telugu: 70, sub_english: 75, sub_maths: 72, sub_science: 78, sub_social: 79 }
        }
      },
      "9_FA1": {
        className: "9", examId: "FA1", examName: "FA1", published: true, updatedBy: "Ravi Kumar", updatedAt: new Date().toISOString(),
        subjects: [
          { id: "sub_telugu", name: "Telugu", maxMarks: 50 },
          { id: "sub_english", name: "English", maxMarks: 50 },
          { id: "sub_maths", name: "Maths", maxMarks: 50 },
          { id: "sub_science", name: "Science", maxMarks: 50 }
        ],
        scores: {
          "9_1": { sub_telugu: 44, sub_english: 47, sub_maths: 45, sub_science: 42 },
          "9_2": { sub_telugu: 41, sub_english: 43, sub_maths: 46, sub_science: 44 }
        }
      }
    },
    marks: {},
    homework: {
      hw_1: { className: "10", subject: "Mathematics", dueDate: buildPastDate(-2), description: "Solve Exercise 4.2 (Quadratic Equations) questions 1 to 10 in your homework notebook.", teacher: "satish", createdAt: today },
      hw_2: { className: "10", subject: "Science", dueDate: buildPastDate(-3), description: "Draw neat labeled diagrams of Human Heart & Nephron and write 5 key functions.", teacher: "satish", createdAt: d4 },
      hw_3: { className: "9", subject: "English", dueDate: buildPastDate(-2), description: "Write a 150-word essay on 'Digital Smart Classrooms in Modern Education'.", teacher: "Ravi Kumar", createdAt: today }
    },
    files: {
      fl_1: { title: "Class 10 Maths Formula Handbook", category: "Notes", className: "10", fileUrl: "data:text/plain;charset=utf-8,ST%20SCHOOL%20-%20Class%2010%20Maths%20Formula%20Handbook%0A1.%20(a%2Bb)%5E2%20%3D%20a%5E2%20%2B%202ab%20%2B%20b%5E2%0A2.%20Quadratic%20Formula%3A%20x%20%3D%20(-b%20%2B-%20sqrt(b%5E2-4ac))%20%2F%202a", fileName: "Class10_Maths_Formulas.txt", uploadedBy: "satish", uploadedAt: d3 },
      fl_2: { title: "Annual Academic Syllabus 2026-27", category: "Syllabus", className: "All", fileUrl: "data:text/plain;charset=utf-8,ST%20SCHOOL%20-%20Annual%20Syllabus%202026-27%0AFA1%20-%20July%20%7C%20FA2%20-%20Sep%20%7C%20SA1%20-%20Nov%20%7C%20FA3%20-%20Jan%20%7C%20SA2%20-%20Apr", fileName: "ST_SCHOOL_Syllabus.txt", uploadedBy: "satish", uploadedAt: d4 }
    },
    timetable: {
      tt_1: { className: "10", day: "Monday", time: "09:15 AM - 10:00 AM", subject: "Mathematics", teacher: "satish" },
      tt_2: { className: "10", day: "Monday", time: "10:00 AM - 10:45 AM", subject: "Science", teacher: "satish" },
      tt_3: { className: "10", day: "Monday", time: "11:00 AM - 11:45 AM", subject: "Telugu", teacher: "Ravi Kumar" },
      tt_4: { className: "10", day: "Tuesday", time: "09:15 AM - 10:00 AM", subject: "English", teacher: "satish" },
      tt_5: { className: "9", day: "Monday", time: "09:15 AM - 10:00 AM", subject: "Telugu", teacher: "Ravi Kumar" }
    },
    notices: {
      nt_1: { title: "Parent-Teacher Meeting (PTM) This Saturday", className: "All", body: "Parents are requested to attend the PTM between 10:00 AM and 1:00 PM to review FA1 & SA1 progress cards.", postedBy: "satish", date: today },
      nt_2: { title: "Science Exhibition Registration Open", className: "10", body: "Class 10 students interested in presenting working STEM models can submit their team names by Friday.", postedBy: "satish", date: d4 }
    },
    smsLogs: {
      demo_1: { time: new Date().toLocaleString(), phone: "+919281267188", type: "Demo Info", message: "Live Auto SMS Notifications are unlocked in custom STGames School Portals.", status: "Demo Mode (Connect STGames Team)" }
    },
    auditLogs: {
      al_1: { time: new Date().toLocaleString(), ts: Date.now(), actor: "ST SCHOOL Demo", role: "system", action: "Initialized localStorage demo sandbox with Class 10 Section A & Class 9" }
    }
  };
}

function readDb() {
  try {
    const raw = localStorage.getItem(DEMO_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.students) return parsed;
    }
  } catch {}
  const seeded = createRichSeedData();
  writeDb(seeded);
  return seeded;
}

function writeDb(db) {
  try {
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
  } catch {
    showToast("Browser localStorage is full. Click Reset or use smaller images.", "error");
  }
}

function getAtPath(obj, path) {
  if (!path) return obj;
  return path.split("/").filter(Boolean).reduce((acc, p) => (acc && acc[p] !== undefined ? acc[p] : null), obj);
}

function setAtPath(obj, path, val) {
  const parts = path.split("/").filter(Boolean);
  if (!parts.length) return val;
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== "object") cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  if (val === undefined) delete cur[parts[parts.length - 1]];
  else cur[parts[parts.length - 1]] = val;
  return obj;
}

export async function cloudGet(path) {
  const db = readDb();
  const val = getAtPath(db, path);
  return val === null || val === undefined ? null : JSON.parse(JSON.stringify(val));
}

export async function cloudSet(path, data) {
  const db = readDb();
  setAtPath(db, path, JSON.parse(JSON.stringify(data)));
  writeDb(db);
  return data;
}

export async function cloudPush(path, data) {
  const db = readDb();
  const id = "k_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
  setAtPath(db, `${path}/${id}`, JSON.parse(JSON.stringify(data)));
  writeDb(db);
  return { name: id };
}

export async function cloudDelete(path) {
  const db = readDb();
  setAtPath(db, path, undefined);
  writeDb(db);
}

export function toList(obj) {
  if (!obj || typeof obj !== "object") return [];
  return Object.entries(obj)
    .filter(([, v]) => v && typeof v === "object")
    .map(([k, v]) => ({ _key: k, ...v }));
}

export function normalizeStudent(s) {
  const className = String(s.className ?? s.class ?? "10").trim();
  const roll = String(s.roll ?? s.rollNumber ?? "1").trim();
  const section = String(s.section || "").trim();
  return {
    ...s,
    className,
    section,
    roll,
    name: String(s.name || "Student").trim(),
    phone: String(s.phone || s.number || "").trim(),
    parentName: String(s.parentName || "").trim(),
    photo: s.photo || "",
    remarks: s.remarks || ""
  };
}

export async function loadSchoolConfig() {
  const stored = await cloudGet("publicConfig");
  return { ...DEFAULT_CONFIG, ...(stored || {}) };
}

export function applyInstitutionHeader(cfg) {
  const activeTpl = getTemplateById(getActiveTemplateId());
  const logo = sanitizeUrl(cfg.logoUrl) || "logos/st-school-logo.png";
  const banner = (cfg.bannerUrl && cfg.bannerUrl.startsWith("data:image/"))
    ? cfg.bannerUrl
    : activeTpl.banner;

  document.querySelectorAll("[data-inst-logo]").forEach(el => {
    el.src = logo;
    el.onerror = () => { el.src = "logos/st-school-logo.png"; };
  });
  document.querySelectorAll("[data-inst-banner]").forEach(el => {
    el.src = banner;
    el.onerror = () => { el.src = "logos/st-school-banner.jpg"; };
  });
  document.querySelectorAll("[data-inst-name]").forEach(el => (el.textContent = cfg.schoolName || DEFAULT_CONFIG.schoolName));
  document.querySelectorAll("[data-inst-sub]").forEach(el => (el.textContent = cfg.affiliation || DEFAULT_CONFIG.affiliation));
  document.querySelectorAll("[data-inst-contact]").forEach(el => {
    el.textContent = `${cfg.address || ""} | Email: ${cfg.email || ""} | Ph: ${cfg.phone || ""}`;
  });
  document.querySelectorAll("[data-inst-marquee]").forEach(el => (el.textContent = cfg.marqueeText || DEFAULT_CONFIG.marqueeText));
  document.querySelectorAll("[data-inst-footer]").forEach(el => (el.textContent = cfg.footerText || DEFAULT_CONFIG.footerText));
}

export function updateConnectionBadge(elId = "connStatusBadge") {
  const badge = document.getElementById(elId);
  if (!badge) return;
  badge.className = "conn-badge live";
  badge.innerHTML = `<span class="conn-dot"></span>Demo LocalStorage`;
}

export function showToast(msg, type = "info") {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.className = "toast toast-" + type;
  clearTimeout(window._t);
  window._t = setTimeout(() => el.classList.add("hidden"), 4200);
}

export function bindPasswordToggles(container = document) {
  container.querySelectorAll(".pass-toggle").forEach(btn => {
    btn.onclick = () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.textContent = isHidden ? "🙈" : "🫥";
      btn.title = isHidden ? "Hide" : "Show";
    };
  });
}

export function animateCounters(container = document) {
  container.querySelectorAll("[data-count-to]").forEach(el => {
    const raw = String(el.dataset.countTo || "0");
    const suffix = el.dataset.countSuffix || "";
    const target = parseFloat(raw);
    if (isNaN(target)) { el.textContent = raw + suffix; return; }
    const isFloat = raw.includes(".");
    const duration = 420;
    const start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = target * eased;
      el.textContent = (isFloat ? val.toFixed(1) : Math.round(val)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

export function confirmAction(title, message) {
  const modal = document.getElementById("confirmModal");
  if (!modal) return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  return new Promise(resolve => {
    document.getElementById("confirmTitle").textContent = title;
    document.getElementById("confirmMsg").textContent = message;
    modal.classList.remove("hidden");
    const cleanup = ans => { modal.classList.add("hidden"); resolve(ans); };
    document.getElementById("confirmOkBtn").onclick = () => cleanup(true);
    document.getElementById("confirmCancelBtn").onclick = () => cleanup(false);
  });
}

export function exportCSV(filename, headers, rows) {
  const lines = [headers.map(h => `"${String(h).replace(/"/g, '""')}"`).join(",")];
  for (const r of rows) {
    const vals = Array.isArray(r) ? r : headers.map(h => r[h] ?? "");
    lines.push(vals.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","));
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  showToast("✅ Exported " + filename, "success");
}

export function compressImage(file, maxWidth = 800, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (file.type === "image/svg+xml") {
      const r = new FileReader();
      r.onload = e => resolve(e.target.result);
      r.onerror = reject;
      r.readAsDataURL(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const outMime = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(outMime, quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function uploadImageToCloud(file, _cfg, maxWidth = 720) {
  return await compressImage(file, maxWidth, 0.76);
}

export async function uploadFileToCloud(file) {
  if (file.size > 1.2 * 1024 * 1024) {
    throw new Error("In Demo Mode localStorage, keep uploaded files under 1.2MB (or paste a link).");
  }
  return await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = e => resolve(e.target.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export async function sendCloudSMS(phone, _message, type = "Auto SMS Notification") {
  showDemoSmsModal(type);
  return {
    ok: false,
    demoBlocked: true,
    status: "Not available in Demo Mode — Connect STGames Team",
    to: formatIndianPhone(phone)
  };
}

export function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

export async function logActivity(actor, role, action) {
  try {
    await cloudPush("auditLogs", {
      time: new Date().toLocaleString(),
      ts: Date.now(),
      actor,
      role,
      action
    });
  } catch {}
}
