// =========================================================================
// ST SCHOOL DEMO MODE AUTHENTICATION (100% LocalStorage — Instant Login)
// =========================================================================
import { cloudGet, cloudSet, toList, normalizeStudent, logActivity } from "./cloud.js";
import { sha256 } from "./security.js";

const SESSION_KEY = "stschool_demo_session_v1";

async function defaultCredObject() {
  return {
    adminUser: "satish",
    adminPassHash: await sha256("stgames143"),
    defaultTeacherPassHash: await sha256("teacher143"),
    defaultStudentPassHash: await sha256("webcap"),
    defaultParentPassHash: await sha256("webcap"),
    teacherPasses: {},
    studentPasses: {},
    parentPasses: {}
  };
}

async function getCredStore() {
  const def = await defaultCredObject();
  const saved = await cloudGet("portalAccounts");
  if (saved && typeof saved === "object") {
    return {
      ...def,
      ...saved,
      teacherPasses: { ...(saved.teacherPasses || {}) },
      studentPasses: { ...(saved.studentPasses || {}) },
      parentPasses: { ...(saved.parentPasses || {}) }
    };
  }
  await cloudSet("portalAccounts", def);
  return def;
}

async function saveCredStore(store) {
  await cloudSet("portalAccounts", store);
}

export async function ensureInitialDemoDataIfEmpty() {
  await cloudGet("students");
  await getCredStore();
}

export function getSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); }
  catch { return null; }
}

export function saveSession(sess) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
}

export function logoutSession(redirectTo = "portal.html") {
  sessionStorage.removeItem(SESSION_KEY);
  window.location.href = redirectTo;
}

export function requireRole(expectedRole) {
  const s = getSession();
  if (!s || s.role !== expectedRole) {
    window.location.href = expectedRole === "admin" ? "admin.html" : "portal.html";
    return null;
  }
  return s;
}

export async function loginAdmin(username, password) {
  const u = String(username || "").trim();
  const p = String(password || "");
  const creds = await getCredStore();
  const hash = await sha256(p);
  if (u.toLowerCase() !== String(creds.adminUser || "satish").toLowerCase() || hash !== creds.adminPassHash) {
    throw new Error("Invalid admin username or password. Demo: satish / stgames143");
  }
  const sess = { role: "admin", username: creds.adminUser, at: Date.now() };
  saveSession(sess);
  await logActivity(creds.adminUser, "admin", "Admin signed in (Demo Mode)");
  return sess;
}

export async function loginTeacher(teacherName, password) {
  const name = String(teacherName || "").trim();
  const p = String(password || "");
  const teachers = toList(await cloudGet("teachers"));
  const found = teachers.find(t => String(t.name || "").trim().toLowerCase() === name.toLowerCase());
  if (!found) throw new Error("Teacher not found. Try Demo Teacher: satish / teacher143");
  if (found.active === false) throw new Error("This teacher account is disabled in Demo Admin.");

  const creds = await getCredStore();
  const hash = await sha256(p);
  const expected = (creds.teacherPasses && creds.teacherPasses[found._key]) || creds.defaultTeacherPassHash;
  if (hash !== expected) throw new Error("Invalid teacher password. Default: teacher143");

  const sess = {
    role: "teacher",
    teacherId: found._key,
    name: found.name,
    assignedClasses: found.assignedClasses || [],
    assignedSubjects: found.assignedSubjects || [],
    at: Date.now()
  };
  saveSession(sess);
  await logActivity(found.name, "teacher", "Teacher signed in (Demo Mode)");
  return sess;
}

export async function loginStudent(classIdInput, password) {
  const cid = String(classIdInput || "").trim();
  const p = String(password || "");
  const students = toList(await cloudGet("students")).map(normalizeStudent);
  const found = students.find(
    s =>
      String(s.classId || "").trim().toLowerCase() === cid.toLowerCase() ||
      `${s.className}-${s.roll}`.toLowerCase() === cid.toLowerCase() ||
      `${s.className}_${s.roll}`.toLowerCase() === cid.toLowerCase()
  );
  if (!found) throw new Error("Student Class ID not found. Try Demo ID: CLS10-01");

  const creds = await getCredStore();
  const hash = await sha256(p);
  const expected = (creds.studentPasses && creds.studentPasses[found._key]) || creds.defaultStudentPassHash;
  if (hash !== expected) throw new Error("Invalid student password. Default: webcap");

  const sess = {
    role: "student",
    studentKey: found._key,
    classId: found.classId,
    className: found.className,
    roll: found.roll,
    name: found.name,
    at: Date.now()
  };
  saveSession(sess);
  return sess;
}

export async function loginParent(childClassId, phoneOrId, password) {
  const cid = String(childClassId || "").trim();
  const contact = String(phoneOrId || "").trim();
  const p = String(password || "");
  const [studentsRaw, parentsRaw] = await Promise.all([cloudGet("students"), cloudGet("parents")]);
  const students = toList(studentsRaw).map(normalizeStudent);
  const parents = toList(parentsRaw);

  const student = students.find(
    s =>
      String(s.classId || "").trim().toLowerCase() === cid.toLowerCase() ||
      `${s.className}-${s.roll}`.toLowerCase() === cid.toLowerCase()
  );
  if (!student) throw new Error("Child Class ID not found. Try Demo ID: CLS10-01");

  const digits = contact.replace(/\D/g, "");
  const linkedParent = parents.find(
    pr =>
      pr.active !== false &&
      (pr.linkedStudentKey === student._key || String(pr.linkedClassId || "").toLowerCase() === student.classId.toLowerCase()) &&
      (String(pr.id || "").toLowerCase() === contact.toLowerCase() ||
        (digits.length >= 4 && String(pr.phone || "").replace(/\D/g, "").endsWith(digits)))
  );
  const fallbackMatch = digits.length >= 4 && String(student.phone || "").replace(/\D/g, "").endsWith(digits);
  if (!linkedParent && !fallbackMatch) {
    throw new Error("Parent mobile does not match this student. Demo Mobile: 9281267188");
  }

  const creds = await getCredStore();
  const hash = await sha256(p);
  const pKey = linkedParent ? linkedParent._key : student._key;
  const expected = (creds.parentPasses && creds.parentPasses[pKey]) || creds.defaultParentPassHash;
  if (hash !== expected) throw new Error("Invalid parent password. Default: webcap");

  const sess = {
    role: "parent",
    parentId: linkedParent ? linkedParent._key : "p_" + student._key,
    parentName: linkedParent?.name || student.parentName || "Parent",
    linkedStudentKey: student._key,
    classId: student.classId,
    className: student.className,
    roll: student.roll,
    childName: student.name,
    at: Date.now()
  };
  saveSession(sess);
  return sess;
}

export async function changeOwnPassword({ role, id, currentPassword, newPassword, newUsername }) {
  if (!newPassword || newPassword.length < 4) throw new Error("New password must be at least 4 characters.");
  const creds = await getCredStore();
  const curHash = await sha256(currentPassword);
  const newHash = await sha256(newPassword);

  if (role === "admin") {
    if (curHash !== creds.adminPassHash) throw new Error("Current admin password is incorrect.");
    if (newUsername) creds.adminUser = newUsername.trim();
    creds.adminPassHash = newHash;
  } else if (role === "teacher") {
    const expected = creds.teacherPasses[id] || creds.defaultTeacherPassHash;
    if (curHash !== expected) throw new Error("Current password is incorrect.");
    creds.teacherPasses[id] = newHash;
  } else if (role === "student") {
    const expected = creds.studentPasses[id] || creds.defaultStudentPassHash;
    if (curHash !== expected) throw new Error("Current password is incorrect.");
    creds.studentPasses[id] = newHash;
  }
  await saveCredStore(creds);
  return true;
}

export async function setAccountPassword({ targetRole, targetId, newPassword }) {
  if (!newPassword || newPassword.length < 4) throw new Error("Password must be at least 4 characters.");
  const creds = await getCredStore();
  const hash = await sha256(newPassword);
  if (targetRole === "teacher") creds.teacherPasses[targetId] = hash;
  else if (targetRole === "student") creds.studentPasses[targetId] = hash;
  else if (targetRole === "parent") creds.parentPasses[targetId] = hash;
  await saveCredStore(creds);
  return true;
}

export async function getAdminUsernamePreview() {
  const creds = await getCredStore();
  return creds.adminUser || "satish";
}
