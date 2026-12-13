// =========================================================================
// ST SCHOOL DEMO STORAGE ENGINE — 100% BROWSER LOCALSTORAGE (V4)
// Includes ALL Classes (Nursery, LKG, UKG, Class 1–10), Timetable Images +
// Excel Sheets (All Classes or Specific Class), Teacher Photos & Principal Sign.
// =========================================================================
import { escapeHTML, sanitizeUrl, sha256, safeKey, checkRateLimit, failRateLimit, clearRateLimit } from "./security.js";
import { showDemoSmsModal, getActiveTemplateId, getTemplateById } from "./demo-engine.js";

export { escapeHTML, sanitizeUrl, sha256, safeKey, checkRateLimit, failRateLimit, clearRateLimit };

export const DEMO_DB_KEY = "stschool_remake_db_v4";

export const ALL_STANDARD_CLASSES = [
  "Nursery", "LKG", "UKG",
  "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"
];

export function sortSchoolClasses(list = []) {
  const order = new Map(ALL_STANDARD_CLASSES.map((c, idx) => [c.toLowerCase(), idx]));
  const uniq = [...new Set(list.map(x => String(x || "").trim()).filter(Boolean))];
  return uniq.sort((a, b) => {
    const oa = order.has(a.toLowerCase()) ? order.get(a.toLowerCase()) : 100;
    const ob = order.has(b.toLowerCase()) ? order.get(b.toLowerCase()) : 100;
    if (oa !== ob) return oa - ob;
    const na = Number(a), nb = Number(b);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    return a.localeCompare(b);
  });
}

export function formatClassName(cls) {
  const s = String(cls || "").trim();
  if (!s) return "";
  if (s.toLowerCase() === "all") return "All Classes";
  if (/^(nursery|lkg|ukg|pp1|pp2|pre-kg|kg)$/i.test(s)) return s;
  if (/^class\s+/i.test(s)) return s;
  return `Class ${s}`;
}

export const DEFAULT_CONFIG = {
  schoolName: "ST SCHOOL",
  affiliation: "Smart Digital Campus • Interactive Demo Mode",
  academicYear: "2026-2027",
  idCardMotto: "ENLIGHTENING YOUNG MINDS",
  principalSignatureUrl: "",
  address: "Digital Campus Road, Kakinada - 533005",
  phone: "9281267188",
  email: "satishkommana630@gmail.com",
  marqueeText: "*** Welcome to ST SCHOOL Demo Mode! Check Excel & Image Timetable, Daily Attendance, FA1–SA2 Marks & Digital ID Cards • Connect STGames Team (stgames.online | +91 9281267188) to build your own School Website with Auto SMS Attendance Notifications! ***",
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

export function getSectionsForClass(classSectionsObj, className) {
  if (!classSectionsObj || typeof classSectionsObj !== "object") return [];
  const arr = classSectionsObj[String(className)];
  return Array.isArray(arr) ? arr.filter(Boolean) : [];
}

export function hasAnyConfiguredSections(classSectionsObj) {
  if (!classSectionsObj || typeof classSectionsObj !== "object") return false;
  return Object.values(classSectionsObj).some(arr => Array.isArray(arr) && arr.filter(Boolean).length > 0);
}

export function formatStudentClassLabel(student, classSectionsObj) {
  const cls = String(student?.className || "");
  const baseLabel = formatClassName(cls);
  const configured = getSectionsForClass(classSectionsObj, cls);
  const sec = String(student?.section || "").trim();
  if (configured.length > 0 && sec) return `${baseLabel} • Section ${sec}`;
  return baseLabel;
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

  // Seed ALL school classes (Nursery, LKG, UKG, Class 1 through Class 10)
  const classes = {};
  const classSections = {};
  for (const c of ALL_STANDARD_CLASSES) {
    classes[c] = { name: c, label: formatClassName(c) };
    classSections[c] = c === "10" ? ["A"] : [];
  }

  const students = {
    "10_A_1": { className: "10", section: "A", roll: "1", name: "Aarav Sharma", parentName: "Ramesh Sharma", phone: "919281267188", photo: "", remarks: "Top ranker in Maths & Science" },
    "10_A_2": { className: "10", section: "A", roll: "2", name: "Ananya Reddy", parentName: "Suresh Reddy", phone: "919876543211", photo: "", remarks: "Active in Science club" },
    "10_A_3": { className: "10", section: "A", roll: "3", name: "Karthik Rao", parentName: "Venkatesh Rao", phone: "919876543212", photo: "", remarks: "Consistent attendance" },
    "10_A_4": { className: "10", section: "A", roll: "4", name: "Meghana Devi", parentName: "Prasad Kumar", phone: "919876543213", photo: "", remarks: "" },
    "9_1":    { className: "9",  section: "",  roll: "1", name: "Vikram Sai", parentName: "Nageswara Rao", phone: "919876543214", photo: "", remarks: "Strong in English" },
    "9_2":    { className: "9",  section: "",  roll: "2", name: "Divya Sri", parentName: "Srinivas", phone: "919876543215", photo: "", remarks: "" },
    "5_1":    { className: "5",  section: "",  roll: "1", name: "Sai Charan", parentName: "Prakash", phone: "919876543216", photo: "", remarks: "" },
    "1_1":    { className: "1",  section: "",  roll: "1", name: "Hasini Priya", parentName: "Madhav", phone: "919876543217", photo: "", remarks: "" }
  };

  const attendance = {};
  const statusMap = {
    "10_A_1": ["Present", "Present", "Present", "Present", "Present"],
    "10_A_2": ["Present", "Absent",  "Present", "Present", "Present"],
    "10_A_3": ["Present", "Present", "Leave",   "Present", "Present"],
    "10_A_4": ["Present", "Present", "Present", "Absent",  "Present"],
    "9_1":    ["Present", "Present", "Present", "Present", "Present"],
    "9_2":    ["Present", "Present", "Absent",  "Present", "Present"],
    "5_1":    ["Present", "Present", "Present", "Present", "Present"],
    "1_1":    ["Present", "Present", "Present", "Present", "Present"]
  };
  const dates = [d1, d2, d3, d4, today];
  for (const [sKey, st] of Object.entries(students)) {
    dates.forEach((dt, idx) => {
      const k = `${dt}_${sKey}`;
      attendance[k] = {
        date: dt, className: st.className, section: st.section || "",
        roll: st.roll, studentKey: sKey, name: st.name,
        status: statusMap[sKey][idx], updatedBy: "satish"
      };
    });
  }

  const defaultSlots = [
    { id: "p1", label: "09:00 - 09:45", isBreak: false },
    { id: "p2", label: "09:45 - 10:30", isBreak: false },
    { id: "p3", label: "10:45 - 11:30", isBreak: false },
    { id: "p4", label: "11:30 - 12:15", isBreak: false },
    { id: "brk", label: "12:15 - 01:00", isBreak: true, breakTitle: "LUNCH BREAK" },
    { id: "p5", label: "01:00 - 01:45", isBreak: false },
    { id: "p6", label: "01:45 - 02:30", isBreak: false }
  ];

  const timetableSheets = {
    "10": {
      className: "10",
      timeSlots: defaultSlots.map(s => ({ ...s })),
      grid: {
        Monday:    { p1: { subject: "Mathematics", teacher: "satish" }, p2: { subject: "Science", teacher: "satish" }, p3: { subject: "Telugu", teacher: "Ravi Kumar" }, p4: { subject: "English", teacher: "satish" }, p5: { subject: "Social", teacher: "Ravi Kumar" }, p6: { subject: "Computer Lab", teacher: "satish" } },
        Tuesday:   { p1: { subject: "Science", teacher: "satish" }, p2: { subject: "Mathematics", teacher: "satish" }, p3: { subject: "English", teacher: "satish" }, p4: { subject: "Telugu", teacher: "Ravi Kumar" }, p5: { subject: "Social", teacher: "Ravi Kumar" }, p6: { subject: "Sports / PT", teacher: "Ravi Kumar" } },
        Wednesday: { p1: { subject: "Mathematics", teacher: "satish" }, p2: { subject: "English", teacher: "satish" }, p3: { subject: "Science", teacher: "satish" }, p4: { subject: "Social", teacher: "Ravi Kumar" }, p5: { subject: "Telugu", teacher: "Ravi Kumar" }, p6: { subject: "Physics Lab", teacher: "satish" } },
        Thursday:  { p1: { subject: "Telugu", teacher: "Ravi Kumar" }, p2: { subject: "Mathematics", teacher: "satish" }, p3: { subject: "Social", teacher: "Ravi Kumar" }, p4: { subject: "Science", teacher: "satish" }, p5: { subject: "English", teacher: "satish" }, p6: { subject: "Library", teacher: "Ravi Kumar" } },
        Friday:    { p1: { subject: "English", teacher: "satish" }, p2: { subject: "Science", teacher: "satish" }, p3: { subject: "Mathematics", teacher: "satish" }, p4: { subject: "Telugu", teacher: "Ravi Kumar" }, p5: { subject: "Social", teacher: "Ravi Kumar" }, p6: { subject: "Quiz / Coding", teacher: "satish" } },
        Saturday:  { p1: { subject: "Mathematics", teacher: "satish" }, p2: { subject: "Science", teacher: "satish" }, p3: { subject: "Weekly Test", teacher: "satish" }, p4: { subject: "Activities", teacher: "Ravi Kumar" }, p5: { subject: "Half Day", teacher: "" }, p6: { subject: "—", teacher: "" } }
      }
    },
    "9": {
      className: "9",
      timeSlots: defaultSlots.map(s => ({ ...s })),
      grid: {
        Monday:    { p1: { subject: "English", teacher: "satish" }, p2: { subject: "Telugu", teacher: "Ravi Kumar" }, p3: { subject: "Mathematics", teacher: "satish" }, p4: { subject: "Science", teacher: "satish" }, p5: { subject: "Social", teacher: "Ravi Kumar" }, p6: { subject: "PT", teacher: "Ravi Kumar" } },
        Tuesday:   { p1: { subject: "Mathematics", teacher: "satish" }, p2: { subject: "English", teacher: "satish" }, p3: { subject: "Social", teacher: "Ravi Kumar" }, p4: { subject: "Telugu", teacher: "Ravi Kumar" }, p5: { subject: "Science", teacher: "satish" }, p6: { subject: "Drawing", teacher: "Ravi Kumar" } },
        Wednesday: { p1: { subject: "Science", teacher: "satish" }, p2: { subject: "Mathematics", teacher: "satish" }, p3: { subject: "Telugu", teacher: "Ravi Kumar" }, p4: { subject: "English", teacher: "satish" }, p5: { subject: "Social", teacher: "Ravi Kumar" }, p6: { subject: "Lab", teacher: "satish" } },
        Thursday:  { p1: { subject: "Social", teacher: "Ravi Kumar" }, p2: { subject: "Science", teacher: "satish" }, p3: { subject: "English", teacher: "satish" }, p4: { subject: "Mathematics", teacher: "satish" }, p5: { subject: "Telugu", teacher: "Ravi Kumar" }, p6: { subject: "Sports", teacher: "Ravi Kumar" } },
        Friday:    { p1: { subject: "Telugu", teacher: "Ravi Kumar" }, p2: { subject: "Mathematics", teacher: "satish" }, p3: { subject: "Science", teacher: "satish" }, p4: { subject: "Social", teacher: "Ravi Kumar" }, p5: { subject: "English", teacher: "satish" }, p6: { subject: "Club", teacher: "satish" } },
        Saturday:  { p1: { subject: "Revision", teacher: "satish" }, p2: { subject: "Weekly Test", teacher: "Ravi Kumar" }, p3: { subject: "Activities", teacher: "satish" }, p4: { subject: "Half Day", teacher: "" }, p5: { subject: "—", teacher: "" }, p6: { subject: "—", teacher: "" } }
      }
    }
  };

  return {
    publicConfig: { ...DEFAULT_CONFIG },
    classes,
    classSections,
    teachers: {
      t_satish: { id: "t_satish", name: "satish", designation: "Senior Faculty", phone: "9281267188", photo: "", assignedClasses: [...ALL_STANDARD_CLASSES], assignedSubjects: ["Maths", "Science", "English"], active: true, createdAt: d1 },
      t_ravi:   { id: "t_ravi",   name: "Ravi Kumar", designation: "Class Teacher", phone: "9876543210", photo: "", assignedClasses: [...ALL_STANDARD_CLASSES], assignedSubjects: ["Telugu", "Social"], active: true, createdAt: d1 }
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
    timetableSheets,
    timetableImages: {},
    notices: {
      nt_1: { title: "Parent-Teacher Meeting (PTM) This Saturday", className: "All", body: "Parents are requested to attend the PTM between 10:00 AM and 1:00 PM to review FA1 & SA1 progress cards.", postedBy: "satish", date: today },
      nt_2: { title: "Science Exhibition Registration Open", className: "10", body: "Class 10 students interested in presenting working STEM models can submit their team names by Friday.", postedBy: "satish", date: d4 }
    },
    smsLogs: {
      demo_1: { time: new Date().toLocaleString(), phone: "+919281267188", type: "Demo Info", message: "Live Auto SMS Notifications are unlocked in custom STGames School Portals.", status: "Demo Mode (Connect STGames Team)" }
    },
    auditLogs: {
      al_1: { time: new Date().toLocaleString(), ts: Date.now(), actor: "ST SCHOOL Demo", role: "system", action: "Initialized localStorage demo with Nursery–Class 10, Image/Excel Timetable & Digital ID Cards" }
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
    ...s, className, section, roll,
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
  const banner = (cfg.bannerUrl && cfg.bannerUrl.startsWith("data:image/")) ? cfg.bannerUrl : activeTpl.banner;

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

export async function uploadImageToCloud(file, _cfg, maxWidth = 900) {
  return await compressImage(file, maxWidth, 0.80);
}

export async function sendCloudSMS(phone, _message, type = "Auto SMS Notification") {
  showDemoSmsModal(type);
  return { ok: false, demoBlocked: true, status: "Not available in Demo Mode — Connect STGames Team", to: formatIndianPhone(phone) };
}

export function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

export async function logActivity(actor, role, action) {
  try {
    await cloudPush("auditLogs", { time: new Date().toLocaleString(), ts: Date.now(), actor, role, action });
  } catch {}
}
