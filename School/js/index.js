import {
  loadSchoolConfig, applyInstitutionHeader, bindPasswordToggles, cloudGet,
  checkRateLimit, failRateLimit, clearRateLimit, showToast,
  getSectionsForClass, hasAnyConfiguredSections
} from "./cloud.js";
import { loginTeacher, loginStudent, loginParent, ensureInitialDemoDataIfEmpty } from "./auth.js";
import { initPWA } from "./pwa.js";
import { initDemoShell } from "./demo-engine.js";

let classSections = {};

function setFieldError(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!msg) { el.textContent = ""; el.classList.add("hidden"); }
  else { el.textContent = msg; el.classList.remove("hidden"); }
}

async function typeIntoInput(inputId, value, revealPass = false) {
  const el = document.getElementById(inputId);
  if (!el) return;
  if (revealPass && el.type === "password") el.type = "text";
  el.focus();
  el.value = "";
  for (let i = 0; i < value.length; i++) {
    el.value += value[i];
    el.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise(r => setTimeout(r, 34));
  }
}

function runTyperPreview(elId, lines) {
  const el = document.getElementById(elId);
  if (!el) return;
  const fullHtml = lines.join("<br />");
  const plain = lines.map(l => l.replace(/<[^>]+>/g, "")).join("\n");
  let idx = 0;
  const timer = setInterval(() => {
    idx += 2;
    if (idx >= plain.length) {
      el.innerHTML = fullHtml + `<span class="demo-typer-cursor"></span>`;
      clearInterval(timer);
    } else {
      el.innerHTML = plain.slice(0, idx).replace(/\n/g, "<br />") + `<span class="demo-typer-cursor"></span>`;
    }
  }, 24);
}

// Show Type Section input ONLY when Teacher has set sections!
function syncStudentSectionField() {
  const clsVal = (document.getElementById("sClass")?.value || "").trim();
  const secGroup = document.getElementById("sSectionGroup");
  const secInput = document.getElementById("sSection");
  if (!secGroup || !secInput) return;

  const anySections = hasAnyConfiguredSections(classSections);
  if (!anySections) {
    secGroup.classList.add("hidden");
    secInput.required = false;
    secInput.value = "";
    return;
  }

  if (clsVal) {
    const secsForCls = getSectionsForClass(classSections, clsVal);
    if (secsForCls.length > 0) {
      secGroup.classList.remove("hidden");
      secInput.required = true;
      secInput.placeholder = `Type Section (e.g. ${secsForCls.join(", ")})`;
    } else {
      secGroup.classList.add("hidden");
      secInput.required = false;
      secInput.value = "";
    }
  } else {
    // Sections exist in school — show Section field cleanly
    secGroup.classList.remove("hidden");
    secInput.required = false;
    secInput.placeholder = "Type Section (e.g. A or a)";
  }
}

(async () => {
  initDemoShell({ showTopBar: true });
  initPWA();
  bindPasswordToggles();
  const cfg = await loadSchoolConfig();
  applyInstitutionHeader(cfg);
  await ensureInitialDemoDataIfEmpty();

  classSections = (await cloudGet("classSections")) || {};
  syncStudentSectionField();

  const c10Secs = getSectionsForClass(classSections, "10");
  const studentTyperLines = c10Secs.length > 0
    ? [`Class: <strong>10</strong> • Sec: <strong>${c10Secs[0]}</strong> • Roll: <strong>1</strong>`, `Pass: <strong>webcap</strong>`]
    : [`Class: <strong>10</strong> • Roll No: <strong>1</strong>`, `Pass: <strong>webcap</strong>`];

  runTyperPreview("typerTeacher", ["Name: <strong>satish</strong>", "Pass: <strong>teacher143</strong>"]);
  runTyperPreview("typerStudent", studentTyperLines);
  runTyperPreview("typerParent", ["Class: <strong>10</strong> • Roll: <strong>1</strong> • Mob: <strong>9281267188</strong>", "Pass: <strong>webcap</strong>"]);
})();

document.getElementById("sClass")?.addEventListener("input", () => {
  setFieldError("sLoginErr", "");
  syncStudentSectionField();
});

document.querySelectorAll("[data-autotype]").forEach(btn => {
  btn.addEventListener("click", async () => {
    const role = btn.dataset.autotype;
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = "⌨️ Typing demo credentials...";
    try {
      if (role === "teacher") {
        await typeIntoInput("tUser", "satish");
        await typeIntoInput("tPass", "teacher143", true);
      } else if (role === "student") {
        await typeIntoInput("sClass", "10");
        syncStudentSectionField();
        const c10Secs = getSectionsForClass(classSections, "10");
        if (c10Secs.length > 0) {
          await typeIntoInput("sSection", c10Secs[0]);
        }
        await typeIntoInput("sRoll", "1");
        await typeIntoInput("sPass", "webcap", true);
      } else if (role === "parent") {
        await typeIntoInput("pClass", "10");
        await typeIntoInput("pRoll", "1");
        await typeIntoInput("pPhone", "9281267188");
        await typeIntoInput("pPass", "webcap", true);
      }
      showToast("✅ Demo credentials typed! Tap Login now.", "success");
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });
});

["tUser", "tPass"].forEach(id => document.getElementById(id)?.addEventListener("input", () => setFieldError("tLoginErr", "")));
["sSection", "sRoll", "sPass"].forEach(id => document.getElementById(id)?.addEventListener("input", () => setFieldError("sLoginErr", "")));
["pClass", "pRoll", "pPhone", "pPass"].forEach(id => document.getElementById(id)?.addEventListener("input", () => setFieldError("pLoginErr", "")));

document.getElementById("teacherLoginForm").addEventListener("submit", async e => {
  e.preventDefault();
  setFieldError("tLoginErr", "");
  const rl = checkRateLimit("teacher");
  if (!rl.ok) return setFieldError("tLoginErr", rl.msg);
  const btn = document.getElementById("tLoginBtn");
  btn.disabled = true; btn.textContent = "SIGNING IN...";
  try {
    await loginTeacher(document.getElementById("tUser").value, document.getElementById("tPass").value);
    clearRateLimit("teacher");
    window.location.href = "teacher.html";
  } catch (err) {
    failRateLimit("teacher");
    setFieldError("tLoginErr", err.message);
  } finally {
    btn.disabled = false; btn.textContent = "LOGIN AS TEACHER";
  }
});

document.getElementById("studentLoginForm").addEventListener("submit", async e => {
  e.preventDefault();
  setFieldError("sLoginErr", "");
  const rl = checkRateLimit("student");
  if (!rl.ok) return setFieldError("sLoginErr", rl.msg);
  const btn = document.getElementById("sLoginBtn");
  btn.disabled = true; btn.textContent = "SIGNING IN...";
  try {
    await loginStudent(
      document.getElementById("sClass").value,
      document.getElementById("sSection")?.value || "",
      document.getElementById("sRoll").value,
      document.getElementById("sPass").value
    );
    clearRateLimit("student");
    window.location.href = "student.html";
  } catch (err) {
    failRateLimit("student");
    setFieldError("sLoginErr", err.message);
  } finally {
    btn.disabled = false; btn.textContent = "LOGIN AS STUDENT";
  }
});

document.getElementById("parentLoginForm").addEventListener("submit", async e => {
  e.preventDefault();
  setFieldError("pLoginErr", "");
  const rl = checkRateLimit("parent");
  if (!rl.ok) return setFieldError("pLoginErr", rl.msg);
  const btn = document.getElementById("pLoginBtn");
  btn.disabled = true; btn.textContent = "SIGNING IN...";
  try {
    await loginParent(
      document.getElementById("pClass").value,
      document.getElementById("pRoll").value,
      document.getElementById("pPhone").value,
      document.getElementById("pPass").value
    );
    clearRateLimit("parent");
    window.location.href = "parent.html";
  } catch (err) {
    failRateLimit("parent");
    setFieldError("pLoginErr", err.message);
  } finally {
    btn.disabled = false; btn.textContent = "LOGIN AS PARENT";
  }
});
