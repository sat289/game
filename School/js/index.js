import {
  loadSchoolConfig, applyInstitutionHeader, bindPasswordToggles,
  checkRateLimit, failRateLimit, clearRateLimit, showToast
} from "./cloud.js";
import { loginTeacher, loginStudent, loginParent, loginAdmin, ensureInitialDemoDataIfEmpty } from "./auth.js";
import { initPWA } from "./pwa.js";
import { initDemoShell } from "./demo-engine.js";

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

(async () => {
  initDemoShell({ showTopBar: true });
  initPWA();
  bindPasswordToggles();
  const cfg = await loadSchoolConfig();
  applyInstitutionHeader(cfg);
  await ensureInitialDemoDataIfEmpty();

  runTyperPreview("typerTeacher", ["Name: <strong>satish</strong>", "Pass: <strong>teacher143</strong>"]);
  runTyperPreview("typerStudent", ["Class ID: <strong>CLS10-01</strong>", "Pass: <strong>webcap</strong>"]);
  runTyperPreview("typerParent", ["Child ID: <strong>CLS10-01</strong> • Mob: <strong>9281267188</strong>", "Pass: <strong>webcap</strong>"]);
  runTyperPreview("typerAdmin", ["User: <strong>satish</strong>", "Pass: <strong>stgames143</strong>"]);
})();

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
        await typeIntoInput("sClassId", "CLS10-01");
        await typeIntoInput("sPass", "webcap", true);
      } else if (role === "parent") {
        await typeIntoInput("pClassId", "CLS10-01");
        await typeIntoInput("pPhone", "9281267188");
        await typeIntoInput("pPass", "webcap", true);
      } else if (role === "admin") {
        await typeIntoInput("aDemoUser", "satish");
        await typeIntoInput("aDemoPass", "stgames143", true);
      }
      showToast("✅ Demo credentials typed! Tap Login now.", "success");
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });
});

["tUser", "tPass"].forEach(id => document.getElementById(id)?.addEventListener("input", () => setFieldError("tLoginErr", "")));
["sClassId", "sPass"].forEach(id => document.getElementById(id)?.addEventListener("input", () => setFieldError("sLoginErr", "")));
["pClassId", "pPhone", "pPass"].forEach(id => document.getElementById(id)?.addEventListener("input", () => setFieldError("pLoginErr", "")));
["aDemoUser", "aDemoPass"].forEach(id => document.getElementById(id)?.addEventListener("input", () => setFieldError("aLoginErr", "")));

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
    await loginStudent(document.getElementById("sClassId").value, document.getElementById("sPass").value);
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
    await loginParent(document.getElementById("pClassId").value, document.getElementById("pPhone").value, document.getElementById("pPass").value);
    clearRateLimit("parent");
    window.location.href = "parent.html";
  } catch (err) {
    failRateLimit("parent");
    setFieldError("pLoginErr", err.message);
  } finally {
    btn.disabled = false; btn.textContent = "LOGIN AS PARENT";
  }
});

document.getElementById("adminDemoLoginForm").addEventListener("submit", async e => {
  e.preventDefault();
  setFieldError("aLoginErr", "");
  const btn = document.getElementById("aLoginBtn");
  btn.disabled = true; btn.textContent = "SIGNING IN...";
  try {
    await loginAdmin(document.getElementById("aDemoUser").value, document.getElementById("aDemoPass").value);
    window.location.href = "admin.html";
  } catch (err) {
    setFieldError("aLoginErr", err.message);
  } finally {
    btn.disabled = false; btn.textContent = "LOGIN AS ADMIN";
  }
});
