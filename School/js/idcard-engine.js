// =========================================================================
// DIGITAL ID CARD ENGINE (Matching Reference Design — NO BARCODE + PRINCIPAL SIG)
// Renders vertical green-header institutional ID cards for Students & Teachers.
// =========================================================================
import { escapeHTML, sanitizeUrl, formatStudentClassLabel, getEffectiveSection } from "./cloud.js";

// Clean realistic handwritten Principal signature SVG fallback (used when no custom image/drawing uploaded)
export const DEFAULT_PRINCIPAL_SIG_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 75" width="220" height="75">
    <path d="M18 56 C24 22, 46 8, 52 24 C56 36, 32 48, 28 42 C46 38, 62 20, 74 20 C80 20, 72 48, 78 48 C86 48, 96 26, 106 28 C112 30, 108 46, 118 44 C128 42, 138 22, 148 26 C154 29, 148 46, 160 44 C172 42, 186 34, 204 36"
          fill="none" stroke="#1e293b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M36 60 C82 54, 142 52, 198 56" fill="none" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round" opacity="0.75"/>
  </svg>`);

export function getPrincipalSignatureSrc(cfg) {
  return sanitizeUrl(cfg?.principalSignatureUrl) || DEFAULT_PRINCIPAL_SIG_SVG;
}

export function renderDigitalIdCardHTML({
  cfg,
  personType = "student", // "student" | "teacher"
  name,
  photo,
  sideBadgeText,
  idLine,
  deptLine,
  contactLines = [],
  showPrintBtn = true
}) {
  const logo = sanitizeUrl(cfg?.logoUrl) || "logos/st-school-logo.png";
  const avatar = sanitizeUrl(photo) || logo;
  const sigUrl = getPrincipalSignatureSrc(cfg);
  const year = cfg?.academicYear || "2026-2027";
  const motto = cfg?.idCardMotto || "ENLIGHTENING YOUNG MINDS";

  return `
    <div class="id-card-stage">
      <div class="id-card-shell">
        <div class="id-lanyard-slot" aria-hidden="true"></div>
        <div class="id-inner-card">
          <!-- TOP INSTITUTIONAL GREEN HEADER -->
          <div class="id-header-green">
            <div class="id-header-top">
              <img src="${logo}" class="id-header-logo" alt="School Logo" />
              <div class="id-header-school">${escapeHTML(cfg?.schoolName || "ST SCHOOL")}</div>
            </div>
            <div class="id-header-divider"></div>
            <div class="id-header-meta">
              <div>${escapeHTML(cfg?.affiliation || "Smart Digital Campus")}</div>
              <div>${escapeHTML(cfg?.address || "")}${cfg?.phone ? ` • Ph: ${escapeHTML(cfg.phone)}` : ""}</div>
            </div>
          </div>

          <!-- MAIN CARD BODY (NO BARCODE) -->
          <div class="id-body">
            <img src="${logo}" class="id-watermark" alt="" aria-hidden="true" />
            <div class="id-year">${escapeHTML(year)}</div>

            <div class="id-photo-row">
              <div class="id-side-badge">${escapeHTML(sideBadgeText || (personType === "teacher" ? "FACULTY" : "STUDENT"))}</div>
              <img src="${avatar}" class="id-passport-photo" alt="${escapeHTML(name)}" />
            </div>

            <div class="id-person-name">${escapeHTML(name)}</div>
            <div class="id-person-roll">${escapeHTML(idLine)}</div>
            <div class="id-person-dept">${escapeHTML(deptLine)}</div>

            ${contactLines.length ? `
              <div class="id-contact-lines">
                ${contactLines.map(line => `<div>${escapeHTML(line)}</div>`).join("")}
              </div>
            ` : ""}

            <!-- BOTTOM MOTTO + PRINCIPAL SIGNATURE -->
            <div class="id-bottom-sign-row">
              <div class="id-motto-pill">${escapeHTML(motto)}</div>
              <div class="id-principal-box">
                <img src="${sigUrl}" class="id-principal-sig-img" alt="Principal Signature" />
                <div class="id-principal-lbl">Principal</div>
              </div>
            </div>
          </div>

          <!-- BOTTOM SOLID GREEN STRIP -->
          <div class="id-footer-green"></div>
        </div>
      </div>

      ${showPrintBtn ? `
        <button type="button" onclick="window.print()" class="btn btn-primary no-print" style="min-width:240px;">
          🖨️ Print / Save Digital ID Card
        </button>
      ` : ""}
    </div>
  `;
}

export function renderStudentIdCardHTML({ student, cfg, classSections = {}, showPrintBtn = true }) {
  const effSec = getEffectiveSection(student, classSections);
  const classSecLabel = formatStudentClassLabel(student, classSections);
  const sideBadge = effSec ? `CLASS ${student.className} • ${effSec}` : `CLASS ${student.className}`;
  const idLine = `ROLL NO: ${student.roll}`;
  const deptLine = classSecLabel.toUpperCase();
  const contactLines = [
    student.parentName ? `Parent: ${student.parentName}` : "",
    student.phone ? `Mobile: ${student.phone}` : ""
  ].filter(Boolean);

  return renderDigitalIdCardHTML({
    cfg,
    personType: "student",
    name: student.name,
    photo: student.photo,
    sideBadgeText: sideBadge,
    idLine,
    deptLine,
    contactLines,
    showPrintBtn
  });
}

export function renderTeacherIdCardHTML({ teacher, cfg, showPrintBtn = true }) {
  const subs = (teacher.assignedSubjects || []).join(", ") || "Academic Faculty";
  const cls = (teacher.assignedClasses || []).map(c => `Class ${c}`).join(", ") || "All Classes";
  return renderDigitalIdCardHTML({
    cfg,
    personType: "teacher",
    name: teacher.name,
    photo: teacher.photo,
    sideBadgeText: "FACULTY",
    idLine: (teacher.designation || "TEACHER").toUpperCase(),
    deptLine: subs,
    contactLines: [
      `Classes: ${cls}`,
      teacher.phone ? `Mobile: ${teacher.phone}` : ""
    ].filter(Boolean),
    showPrintBtn
  });
}
