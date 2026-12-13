// =========================================================================
// ST SCHOOL DEMO MODE AUTHENTICATION (Teacher, Student, Parent — No Admin)
// Student logs in with Class + Roll Number + Password (NO Section box on login).
// =========================================================================
import { cloudGet, cloudSet, toList, normalizeStudent, logActivity } from "./cloud.js";
import { sha256 } from "./security.js";

const SESSION_KEY = "stschool_remake_session_v1";

async function defaultCredObject() {
  return {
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
    window.location.href = "portal.html";
    return null;
  }
  return s;
}

export async function loginTeacher(teacherName, password) {
  const name = String(teacherName || "").trim();
  const p = String(password || "");
  const teachers = toList(await cloudGet("teachers"));
  const found = teachers.find(t => String(t.name || "").trim().toLowerCase() === name.toLowerCase());
  if (!found) throw new Error("Teacher not found. Try Demo Teacher: satish / teacher143");
  if (found.active === false) throw new Error("This teacher account is disabled.");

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

// Student Login: Class + Roll Number + Password (NO Section input needed!)
export async function loginStudent(classInput, rollInput, password) {
  const cls = String(classInput || "").trim().toLowerCase();
  const roll = String(rollInput || "").trim().toLowerCase();
  const p = String(password || "");
  const students = toList(await cloudGet("students")).map(normalizeStudent);

  const candidates = students.filter(
    s => String(s.className).trim().toLowerCase() === cls && String(s.roll).trim().toLowerCase() === roll
  );
  if (!candidates.length) {
    throw new Error("Student not found. Check Class and Roll Number (Demo: Class 10, Roll 1).");
  }

  const creds = await getCredStore();
  const hash = await sha256(p);

  // Match exact student whose password matches (handles multiple sections with same roll number cleanly!)
  let matched = null;
  for (const s of candidates) {
    const expected = (creds.studentPasses && creds.studentPasses[s._key]) || creds.defaultStudentPassHash;
    if (hash === expected) {
      matched = s;
      break;
    }
  }
  if (!matched) {
    throw new Error("Invalid student password. Default demo password: webcap");
  }

  const sess = {
    role: "student",
    studentKey: matched._key,
    className: matched.className,
    section: matched.section || "",
    roll: matched.roll,
    name: matched.name,
    at: Date.now()
  };
  saveSession(sess);
  return sess;
}

// Parent Login: Child Class + Child Roll Number + Parent Mobile + Password
export async function loginParent(childClassInput, childRollInput, phoneInput, password) {
  const cls = String(childClassInput || "").trim().toLowerCase();
  const roll = String(childRollInput || "").trim().toLowerCase();
  const contact = String(phoneInput || "").trim();
  const p = String(password || "");

  const [studentsRaw, parentsRaw] = await Promise.all([cloudGet("students"), cloudGet("parents")]);
  const students = toList(studentsRaw).map(normalizeStudent);
  const parents = toList(parentsRaw);

  const candidates = students.filter(
    s => String(s.className).trim().toLowerCase() === cls && String(s.roll).trim().toLowerCase() === roll
  );
  if (!candidates.length) {
    throw new Error("Child record not found. Try Demo: Class 10, Roll 1.");
  }

  const digits = contact.replace(/\D/g, "");
  let matchedStudent = null;
  let matchedParent = null;

  for (const st of candidates) {
    const lp = parents.find(
      pr =>
        pr.active !== false &&
        pr.linkedStudentKey === st._key &&
        digits.length >= 4 &&
        String(pr.phone || "").replace(/\D/g, "").endsWith(digits)
    );
    const stPhoneOk = digits.length >= 4 && String(st.phone || "").replace(/\D/g, "").endsWith(digits);
    if (lp || stPhoneOk) {
      matchedStudent = st;
      matchedParent = lp || null;
      break;
    }
  }

  if (!matchedStudent) {
    throw new Error("Parent mobile does not match this student. Demo Mobile: 9281267188");
  }

  const creds = await getCredStore();
  const hash = await sha256(p);
  const pKey = matchedParent ? matchedParent._key : matchedStudent._key;
  const expected = (creds.parentPasses && creds.parentPasses[pKey]) || creds.defaultParentPassHash;
  if (hash !== expected) {
    throw new Error("Invalid parent password. Default demo password: webcap");
  }

  const sess = {
    role: "parent",
    parentId: matchedParent ? matchedParent._key : "p_" + matchedStudent._key,
    parentName: matchedParent?.name || matchedStudent.parentName || "Parent",
    linkedStudentKey: matchedStudent._key,
    className: matchedStudent.className,
    section: matchedStudent.section || "",
    roll: matchedStudent.roll,
    childName: matchedStudent.name,
    at: Date.now()
  };
  saveSession(sess);
  return sess;
}

export async function changeOwnPassword({ role, id, currentPassword, newPassword }) {
  if (!newPassword || newPassword.length < 4) throw new Error("New password must be at least 4 characters.");
  const creds = await getCredStore();
  const curHash = await sha256(currentPassword);
  const newHash = await sha256(newPassword);

  if (role === "teacher") {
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
