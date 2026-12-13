import { getTemplateById } from "./demo-engine.js";

const SCENES = [
  { id: 0, label: "1. Demo Typer Login", duration: 3600 },
  { id: 1, label: "2. 1-Tap Attendance", duration: 3800 },
  { id: 2, label: "3. Auto SMS Alerts", duration: 3800 },
  { id: 3, label: "4. FA1–SA2 Marks", duration: 4000 },
  { id: 4, label: "5. Report & Digital ID", duration: 3600 },
  { id: 5, label: "6. Admin ERP Panel", duration: 3800 }
];
const TOTAL_DURATION = SCENES.reduce((a, s) => a + s.duration, 0);

let rafId = null;
let playing = false;
let elapsed = 0;
let lastTs = 0;
let activeTpl = null;
let logoImg = null;

function ensureLogoLoaded() {
  if (!logoImg) {
    logoImg = new Image();
    logoImg.src = "logos/st-school-logo.png";
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function getSceneAt(ms) {
  let acc = 0;
  for (let i = 0; i < SCENES.length; i++) {
    if (ms < acc + SCENES[i].duration) {
      return { index: i, scene: SCENES[i], localT: (ms - acc) / SCENES[i].duration };
    }
    acc += SCENES[i].duration;
  }
  return { index: SCENES.length - 1, scene: SCENES[SCENES.length - 1], localT: 1 };
}

function drawFrame(canvas, tpl, ms) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const pal = tpl.videoPalette;
  const { index, localT } = getSceneAt(ms);

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, pal.bg);
  bgGrad.addColorStop(1, "#020617");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = pal.primary;
  ctx.beginPath(); ctx.arc(140, 120, 170, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.accent;
  ctx.beginPath(); ctx.arc(W - 120, H - 80, 190, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  const rad = tpl.id === "bento" ? 28 : tpl.id === "heritage" ? 4 : tpl.id === "cyber" ? 8 : 18;
  const fx = 52, fy = 42, fw = W - 104, fh = H - 106;
  ctx.save();
  roundRect(ctx, fx, fy, fw, fh, rad);
  ctx.fillStyle = pal.panel;
  ctx.fill();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  roundRect(ctx, fx, fy, fw, 64, rad);
  ctx.fillStyle = pal.primary;
  ctx.fill();
  ctx.fillRect(fx, fy + 44, fw, 20);

  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.drawImage(logoImg, fx + 18, fy + 10, 44, 44);
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = tpl.id === "heritage" ? "bold 22px Georgia, serif" : "900 22px system-ui, sans-serif";
  ctx.fillText("ST SCHOOL — " + tpl.name, fx + 74, fy + 33);
  ctx.fillStyle = "#fde047";
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.fillText("Smart Digital Campus • Interactive Demo Walkthrough", fx + 74, fy + 53);

  roundRect(ctx, fx + fw - 175, fy + 17, 156, 30, 15);
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.fill();
  ctx.fillStyle = "#fde047";
  ctx.font = "800 12px system-ui, sans-serif";
  ctx.fillText("ALL FEATURES VIDEO", fx + fw - 161, fy + 36);

  const cx = fx + 28, cy = fy + 84, cw = fw - 56;
  const slideIn = Math.min(1, localT * 5);
  ctx.translate(0, (1 - slideIn) * 14);
  ctx.globalAlpha = Math.min(1, localT * 6);

  if (index === 0) {
    ctx.fillStyle = pal.text;
    ctx.font = "900 22px system-ui, sans-serif";
    ctx.fillText("🔐 4-Role No-Email Login with Demo Credential Typer", cx, cy + 20);

    const cards = [
      { title: "Teacher", user: "satish", pass: "teacher143", col: "#7c3aed" },
      { title: "Student", user: "CLS10-01", pass: "webcap", col: "#ea580c" },
      { title: "Parent", user: "9281267188", pass: "webcap", col: "#0284c7" },
      { title: "Admin", user: "satish", pass: "stgames143", col: "#d97706" }
    ];
    const cardW = (cw - 36) / 4;
    cards.forEach((c, i) => {
      const bx = cx + i * (cardW + 12), by = cy + 42;
      roundRect(ctx, bx, by, cardW, 200, Math.min(18, rad));
      ctx.fillStyle = pal.soft; ctx.fill();
      ctx.fillStyle = c.col;
      roundRect(ctx, bx, by, cardW, 34, Math.min(18, rad)); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.font = "800 14px system-ui, sans-serif";
      ctx.fillText(c.title + " Login", bx + 12, by + 22);

      const uLen = Math.floor(Math.min(1, Math.max(0, (localT - 0.1) * 2.2)) * c.user.length);
      const pLen = Math.floor(Math.min(1, Math.max(0, (localT - 0.45) * 2.5)) * c.pass.length);
      roundRect(ctx, bx + 10, by + 50, cardW - 20, 34, 8);
      ctx.fillStyle = "#0f172a"; ctx.fill();
      ctx.fillStyle = "#38bdf8"; ctx.font = "700 13px monospace";
      ctx.fillText(c.user.slice(0, uLen) + (uLen < c.user.length ? "|" : ""), bx + 18, by + 72);

      roundRect(ctx, bx + 10, by + 96, cardW - 20, 34, 8);
      ctx.fillStyle = "#0f172a"; ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.fillText(c.pass.slice(0, pLen) + (pLen < c.pass.length && uLen === c.user.length ? "|" : ""), bx + 18, by + 118);

      roundRect(ctx, bx + 10, by + 148, cardW - 20, 34, tpl.id === "bento" ? 17 : 8);
      ctx.fillStyle = c.col; ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.font = "800 13px system-ui, sans-serif";
      ctx.fillText("SIGN IN →", bx + cardW / 2 - 34, by + 170);
    });
  } else if (index === 1) {
    ctx.fillStyle = pal.text; ctx.font = "900 22px system-ui, sans-serif";
    ctx.fillText("📋 1-Tap Daily Attendance, Leave & Holiday Control", cx, cy + 20);
    const students = [
      { roll: "01", name: "Aarav Sharma", st: "Present" },
      { roll: "02", name: "Ananya Reddy", st: localT > 0.35 ? "Absent" : "Present" },
      { roll: "03", name: "Karthik Rao", st: "Present" },
      { roll: "04", name: "Meghana Devi", st: localT > 0.6 ? "Leave" : "Present" }
    ];
    students.forEach((s, i) => {
      const ry = cy + 44 + i * 52;
      roundRect(ctx, cx, ry, cw, 44, 10);
      ctx.fillStyle = pal.soft; ctx.fill();
      ctx.fillStyle = pal.text; ctx.font = "800 15px system-ui, sans-serif";
      ctx.fillText(`Roll ${s.roll}  •  ${s.name}`, cx + 16, ry + 27);
      [{ k: "Present", col: "#16a34a", x: cw - 295 }, { k: "Absent", col: "#dc2626", x: cw - 195 }, { k: "Leave", col: "#d97706", x: cw - 95 }].forEach(st => {
        const active = s.st === st.k;
        roundRect(ctx, cx + st.x, ry + 7, 86, 30, 8);
        ctx.fillStyle = active ? st.col : "rgba(100,116,139,0.22)"; ctx.fill();
        ctx.fillStyle = active ? "#ffffff" : pal.text; ctx.font = "800 12px system-ui, sans-serif";
        ctx.fillText(st.k, cx + st.x + 18, ry + 26);
      });
    });
  } else if (index === 2) {
    ctx.fillStyle = pal.text; ctx.font = "900 22px system-ui, sans-serif";
    ctx.fillText("📱 Auto SMS Attendance & Result Alerts (Custom School Portals)", cx, cy + 20);
    roundRect(ctx, cx, cy + 44, cw * 0.54, 198, 16);
    ctx.fillStyle = "#0f172a"; ctx.fill();
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#38bdf8"; ctx.font = "800 13px system-ui, sans-serif";
    ctx.fillText("📲 INSTANT PARENT SMS PREVIEW", cx + 18, cy + 72);
    ctx.save(); ctx.globalAlpha = Math.min(1, localT * 2.5);
    roundRect(ctx, cx + 16, cy + 88, cw * 0.54 - 32, 132, 12);
    ctx.fillStyle = "#1e293b"; ctx.fill();
    ctx.fillStyle = "#f8fafc"; ctx.font = "600 14px system-ui, sans-serif";
    ctx.fillText("Dear Parent, Ananya Reddy (Class 10, Roll 02)", cx + 28, cy + 118);
    ctx.fillText("is ABSENT today. Monthly Attendance: 92%.", cx + 28, cy + 142);
    ctx.fillStyle = "#4ade80"; ctx.font = "800 14px system-ui, sans-serif";
    ctx.fillText("✓ Auto-sent to Parent Mobile automatically", cx + 28, cy + 178);
    ctx.fillStyle = "#fde047"; ctx.font = "700 12px system-ui, sans-serif";
    ctx.fillText("— ST SCHOOL Digital Campus", cx + 28, cy + 204);
    ctx.restore();

    const rx = cx + cw * 0.57, rw = cw * 0.43;
    roundRect(ctx, rx, cy + 44, rw, 198, 16);
    ctx.fillStyle = pal.primary; ctx.fill();
    ctx.fillStyle = "#fde047"; ctx.font = "900 16px system-ui, sans-serif";
    ctx.fillText("CONNECT STGAMES TEAM", rx + 18, cy + 82);
    ctx.fillStyle = "#ffffff"; ctx.font = "600 14px system-ui, sans-serif";
    ctx.fillText("Live SMS is locked in Demo Mode.", rx + 18, cy + 116);
    ctx.fillText("Order your custom school portal", rx + 18, cy + 138);
    ctx.fillText("to activate Auto SMS Notifications!", rx + 18, cy + 160);
    ctx.fillStyle = "#fde047"; ctx.font = "800 14px monospace";
    ctx.fillText("stgames.online • +91 9281267188", rx + 18, cy + 214);
  } else if (index === 3) {
    ctx.fillStyle = pal.text; ctx.font = "900 22px system-ui, sans-serif";
    ctx.fillText("📝 FA1–SA2 Marks Matrix • Dynamic Subjects & Auto Grades", cx, cy + 20);
    const cols = ["Student", "Telugu", "English", "Maths", "Science", "Total", "%", "Grade"];
    const rows = [
      ["Aarav Sharma", "92", "88", "96", "94", "370", "92.5%", "A+"],
      ["Ananya Reddy", "86", "90", "85", "88", "349", "87.3%", "A"],
      ["Karthik Rao", "78", "82", "91", "84", "335", "83.8%", "A"]
    ];
    roundRect(ctx, cx, cy + 42, cw, 38, 8);
    ctx.fillStyle = pal.primary; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 13px system-ui, sans-serif";
    const colX = [14, 185, 265, 345, 425, 515, 595, 675];
    cols.forEach((c, idx) => ctx.fillText(c, cx + colX[idx], cy + 66));
    rows.forEach((r, ri) => {
      const ry = cy + 90 + ri * 48;
      roundRect(ctx, cx, ry, cw, 42, 8);
      ctx.fillStyle = pal.soft; ctx.fill();
      r.forEach((val, ci) => {
        ctx.fillStyle = ci === 7 ? "#16a34a" : pal.text;
        ctx.font = ci >= 5 ? "900 14px system-ui, sans-serif" : "600 14px system-ui, sans-serif";
        ctx.fillText(val, cx + colX[ci], ry + 26);
      });
    });
  } else if (index === 4) {
    ctx.fillStyle = pal.text; ctx.font = "900 22px system-ui, sans-serif";
    ctx.fillText("🎓 Student Private Report Card & Printable Digital ID", cx, cy + 20);
    roundRect(ctx, cx, cy + 44, cw * 0.46, 198, 16);
    ctx.fillStyle = pal.primary; ctx.fill();
    ctx.fillStyle = "#fde047"; ctx.font = "900 15px system-ui, sans-serif";
    ctx.fillText("ST SCHOOL DIGITAL ID", cx + 18, cy + 74);
    ctx.fillStyle = "#ffffff"; ctx.font = "800 20px system-ui, sans-serif";
    ctx.fillText("Aarav Sharma", cx + 18, cy + 114);
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.fillText("Class 10 • Roll 01 • ID: CLS10-01", cx + 18, cy + 144);
    ctx.fillText("Attendance: 95%  •  Grade: A+", cx + 18, cy + 174);
    ctx.fillStyle = "#fde047"; ctx.fillText("✓ Verified Student Portal", cx + 18, cy + 214);

    const rx = cx + cw * 0.50, rw = cw * 0.50;
    roundRect(ctx, rx, cy + 44, rw, 198, 16);
    ctx.fillStyle = pal.soft; ctx.fill();
    ctx.fillStyle = pal.text; ctx.font = "800 15px system-ui, sans-serif";
    ctx.fillText("Published Exam Performance", rx + 18, cy + 76);
    [{ lbl: "FA1 Assessment", pct: 0.92, col: "#2563eb" }, { lbl: "SA1 Summative", pct: 0.89, col: "#16a34a" }, { lbl: "Overall Attendance", pct: 0.95, col: "#d97706" }].forEach((b, i) => {
      const by = cy + 96 + i * 44;
      ctx.fillStyle = pal.text; ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillText(`${b.lbl} (${Math.round(b.pct * 100)}%)`, rx + 18, by + 12);
      roundRect(ctx, rx + 18, by + 18, rw - 36, 12, 6);
      ctx.fillStyle = "rgba(100,116,139,0.22)"; ctx.fill();
      roundRect(ctx, rx + 18, by + 18, (rw - 36) * b.pct * Math.min(1, localT * 2.2), 12, 6);
      ctx.fillStyle = b.col; ctx.fill();
    });
  } else {
    ctx.fillStyle = pal.text; ctx.font = "900 22px system-ui, sans-serif";
    ctx.fillText("🛡️ Super Admin ERP Dashboard • Full School Control", cx, cy + 20);
    const kpis = [
      { lbl: "Total Students", val: "6+", col: "#2563eb" },
      { lbl: "Active Teachers", val: "3+", col: "#7c3aed" },
      { lbl: "Today Present", val: "96%", col: "#16a34a" },
      { lbl: "Exam Tables", val: "FA1-SA2", col: "#d97706" }
    ];
    const kw = (cw - 36) / 4;
    kpis.forEach((k, i) => {
      const kx = cx + i * (kw + 12);
      roundRect(ctx, kx, cy + 44, kw, 96, 14);
      ctx.fillStyle = pal.soft; ctx.fill();
      ctx.fillStyle = k.col; ctx.font = "900 26px system-ui, sans-serif";
      ctx.fillText(k.val, kx + 16, cy + 92);
      ctx.fillStyle = pal.text; ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillText(k.lbl, kx + 16, cy + 122);
    });
    roundRect(ctx, cx, cy + 158, cw, 82, 14);
    ctx.fillStyle = pal.primary; ctx.fill();
    ctx.fillStyle = "#fde047"; ctx.font = "900 18px system-ui, sans-serif";
    ctx.fillText("100% Working Demo Stored Locally in Your Browser", cx + 22, cy + 194);
    ctx.fillStyle = "#ffffff"; ctx.font = "600 14px system-ui, sans-serif";
    ctx.fillText("Click 'Open This Template Live' below to test every feature now!", cx + 22, cy + 222);
  }
  ctx.restore();

  ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
  ctx.fillRect(0, H - 46, W, 46);
  ctx.fillStyle = "#fde047";
  ctx.font = "800 15px system-ui, sans-serif";
  ctx.fillText(`▶  ${SCENES[index].label}   •   UI Design: ${tpl.name}   •   ST SCHOOL Demo`, 24, H - 17);
}

export function openTemplateVideoPreview(templateId) {
  ensureLogoLoaded();
  activeTpl = getTemplateById(templateId);
  elapsed = 0;
  playing = true;
  lastTs = performance.now();

  const modal = document.getElementById("vidPreviewModal");
  const titleEl = document.getElementById("vidModalTitle");
  const canvas = document.getElementById("vidCanvas");
  const progressEl = document.getElementById("vidProgressFill");
  const scenesWrap = document.getElementById("vidScenePills");
  const launchBtn = document.getElementById("vidLaunchBtn");
  const toggleBtn = document.getElementById("vidTogglePlayBtn");

  titleEl.textContent = `🎬 ${activeTpl.name} — Feature Video`;
  launchBtn.onclick = () => { window.location.href = `portal.html?tpl=${encodeURIComponent(activeTpl.id)}`; };

  scenesWrap.innerHTML = SCENES.map((s, idx) =>
    `<button type="button" class="vid-scene-pill ${idx === 0 ? "active" : ""}" data-idx="${idx}">${s.label}</button>`
  ).join("");
  scenesWrap.querySelectorAll(".vid-scene-pill").forEach(btn => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.idx);
      let acc = 0;
      for (let i = 0; i < idx; i++) acc += SCENES[i].duration;
      elapsed = acc + 10;
      playing = true;
      toggleBtn.textContent = "⏸ Pause";
    };
  });

  modal.classList.remove("hidden");
  toggleBtn.textContent = "⏸ Pause";
  toggleBtn.onclick = () => {
    playing = !playing;
    lastTs = performance.now();
    toggleBtn.textContent = playing ? "⏸ Pause" : "▶ Play";
  };

  if (rafId) cancelAnimationFrame(rafId);
  const loop = (now) => {
    if (modal.classList.contains("hidden")) return;
    const dt = Math.min(80, now - lastTs);
    lastTs = now;
    if (playing) elapsed = (elapsed + dt) % TOTAL_DURATION;
    drawFrame(canvas, activeTpl, elapsed);
    progressEl.style.width = `${(elapsed / TOTAL_DURATION) * 100}%`;
    const cur = getSceneAt(elapsed).index;
    scenesWrap.querySelectorAll(".vid-scene-pill").forEach((p, i) => p.classList.toggle("active", i === cur));
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
}

export function closeTemplateVideoPreview() {
  playing = false;
  if (rafId) cancelAnimationFrame(rafId);
  const modal = document.getElementById("vidPreviewModal");
  if (modal) modal.classList.add("hidden");
}
