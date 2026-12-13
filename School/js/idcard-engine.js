// =========================================================================
// DIGITAL ID CARD ENGINE (Reference Vertical Plastic Card — NO BARCODE)
// Self-contained inline layout + CSS rules guarantee crisp proportions on
// Desktop mode, Normal mobile view, Dark mode, Light mode, and Print.
// =========================================================================
import { escapeHTML, sanitizeUrl, formatStudentClassLabel, formatClassName, getEffectiveSection } from "./cloud.js";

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
  personType = "student",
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
    <div class="id-card-stage" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:10px 4px;width:100%;">
      <div class="id-card-shell" style="width:336px;max-width:94vw;background:#ffffff;color:#111827;border-radius:18px;padding:10px 10px 12px;border:2px solid #cbd5e1;box-shadow:0 18px 44px rgba(0,0,0,0.30);position:relative;overflow:hidden;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
        <!-- Lanyard Clip Hole -->
        <div class="id-lanyard-slot" aria-hidden="true" style="width:58px;height:10px;background:#e2e8f0;border:1.5px solid #cbd5e1;border-radius:999px;margin:0 auto 8px;"></div>

        <div class="id-inner-card" style="position:relative;border-radius:12px;overflow:hidden;background:#ffffff;border:1px solid #d1d5db;">
          <!-- TOP GREEN INSTITUTIONAL HEADER -->
          <div class="id-header-green" style="background:linear-gradient(135deg,#15803d 0%,#168a44 100%);color:#ffffff;padding:10px 10px 8px;">
            <div class="id-header-top" style="display:flex;align-items:center;gap:10px;">
              <img src="${logo}" class="id-header-logo" width="48" height="48" alt="School Logo"
                   style="width:48px;height:48px;min-width:48px;max-width:48px;border-radius:50%;object-fit:contain;background:#ffffff;padding:2px;border:1.5px solid #fde047;display:block;" />
              <div class="id-header-school" style="flex:1;text-align:center;font-family:Georgia,'Times New Roman',serif;font-size:1.22rem;font-weight:900;letter-spacing:0.04em;line-height:1.1;text-transform:uppercase;color:#ffffff;">
                ${escapeHTML(cfg?.schoolName || "ST SCHOOL")}
              </div>
            </div>
            <div class="id-header-divider" style="height:1px;background:rgba(255,255,255,0.55);margin:6px 0 4px;"></div>
            <div class="id-header-meta" style="text-align:center;font-size:10px;line-height:1.35;color:#f0fdf4;font-weight:600;">
              <div>${escapeHTML(cfg?.affiliation || "Smart Digital Campus")}</div>
              <div>${escapeHTML(cfg?.address || "")}${cfg?.phone ? ` • Ph: ${escapeHTML(cfg.phone)}` : ""}</div>
            </div>
          </div>

          <!-- CARD BODY (NO BARCODE) -->
          <div class="id-body" style="position:relative;padding:10px 12px 10px;text-align:center;background:#ffffff;overflow:hidden;">
            <img src="${logo}" class="id-watermark" width="165" height="165" alt="" aria-hidden="true"
                 style="position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:165px;height:165px;max-width:165px;opacity:0.09;pointer-events:none;object-fit:contain;z-index:1;" />

            <div class="id-year" style="position:relative;z-index:2;font-size:14px;font-weight:900;color:#c81e1e;letter-spacing:0.05em;margin-bottom:8px;">
              ${escapeHTML(year)}
            </div>

            <div class="id-photo-row" style="position:relative;z-index:2;display:flex;align-items:center;justify-content:center;margin-bottom:10px;min-height:130px;">
              <div class="id-side-badge" style="position:absolute;left:4px;top:50%;transform:translateY(-50%);width:56px;height:56px;border-radius:50%;background:#15803d;color:#ffffff;font-size:9.5px;font-weight:900;line-height:1.15;display:flex;align-items:center;justify-content:center;text-align:center;padding:4px;text-transform:uppercase;box-shadow:0 3px 8px rgba(21,128,61,0.28);">
                ${escapeHTML(sideBadgeText || (personType === "teacher" ? "FACULTY" : "STUDENT"))}
              </div>
              <img src="${avatar}" class="id-passport-photo" width="108" height="128" alt="${escapeHTML(name)}"
                   style="width:108px;height:128px;max-width:108px;max-height:128px;object-fit:cover;border:2.5px solid #15803d;border-radius:4px;background:#f1f5f9;display:block;position:relative;z-index:2;" />
            </div>

            <div class="id-person-name" style="position:relative;z-index:2;font-size:16px;font-weight:900;color:#b91c1c;text-transform:uppercase;letter-spacing:0.03em;margin-bottom:3px;">
              ${escapeHTML(name)}
            </div>
            <div class="id-person-roll" style="position:relative;z-index:2;font-size:14.5px;font-weight:900;color:#1f2937;letter-spacing:0.03em;margin-bottom:3px;">
              ${escapeHTML(idLine)}
            </div>
            <div class="id-person-dept" style="position:relative;z-index:2;font-size:12.5px;font-weight:800;color:#15803d;text-transform:uppercase;letter-spacing:0.02em;margin-bottom:6px;">
              ${escapeHTML(deptLine)}
            </div>

            ${contactLines.length ? `
              <div class="id-contact-lines" style="position:relative;z-index:2;font-size:11.5px;color:#334155;font-weight:700;line-height:1.45;margin-bottom:10px;">
                ${contactLines.map(line => `<div>${escapeHTML(line)}</div>`).join("")}
              </div>
            ` : ""}

            <!-- BOTTOM MOTTO + PRINCIPAL SIGNATURE -->
            <div class="id-bottom-sign-row" style="position:relative;z-index:2;display:flex;align-items:flex-end;justify-content:space-between;gap:8px;margin-top:6px;padding-top:4px;">
              <div class="id-motto-pill" style="flex:1;background:#e2e8f0;color:#475569;font-size:9px;font-weight:800;letter-spacing:0.05em;text-transform:uppercase;padding:4px 6px;border-radius:3px;text-align:center;">
                ${escapeHTML(motto)}
              </div>
              <div class="id-principal-box" style="display:flex;flex-direction:column;align-items:center;min-width:86px;">
                <img src="${sigUrl}" class="id-principal-sig-img" width="84" height="30" alt="Principal Signature"
                     style="height:30px;max-width:90px;object-fit:contain;display:block;margin-bottom:-2px;" />
                <div class="id-principal-lbl" style="font-size:11px;font-weight:900;color:#111827;border-top:1px solid #94a3b8;padding-top:2px;width:100%;text-align:center;">
                  Principal
                </div>
              </div>
            </div>
          </div>

          <!-- BOTTOM SOLID GREEN STRIP -->
          <div class="id-footer-green" style="height:14px;background:linear-gradient(90deg,#15803d,#16a34a);"></div>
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
  const clsShort = formatClassName(student.className).replace(/^Class\s+/i, "CLS ");
  const sideBadge = effSec ? `${clsShort} • ${effSec}` : clsShort;
  const idLine = `ROLL NO: ${student.roll}`;
  const deptLine = classSecLabel.toUpperCase();
  const contactLines = [
    student.parentName ? `Parent: ${student.parentName}` : "",
    student.phone ? `Mobile: ${student.phone}` : ""
  ].filter(Boolean);

  return renderDigitalIdCardHTML({
    cfg, personType: "student", name: student.name, photo: student.photo,
    sideBadgeText: sideBadge, idLine, deptLine, contactLines, showPrintBtn
  });
}

export function renderTeacherIdCardHTML({ teacher, cfg, showPrintBtn = true }) {
  const subs = (teacher.assignedSubjects || []).join(", ") || "Academic Faculty";
  const clsArr = teacher.assignedClasses || [];
  const clsText = clsArr.length >= 10 ? "All Classes (Nursery–10)" : (clsArr.map(formatClassName).join(", ") || "All Classes");
  return renderDigitalIdCardHTML({
    cfg, personType: "teacher", name: teacher.name, photo: teacher.photo,
    sideBadgeText: "FACULTY",
    idLine: (teacher.designation || "TEACHER").toUpperCase(),
    deptLine: subs,
    contactLines: [
      `Classes: ${clsText}`,
      teacher.phone ? `Mobile: ${teacher.phone}` : ""
    ].filter(Boolean),
    showPrintBtn
  });
}
