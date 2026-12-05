import { jsPDF } from "jspdf";

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN_X = 15;
const MARGIN_TOP = 13;
const MARGIN_BOTTOM = 13;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const MAX_Y = PAGE_HEIGHT - MARGIN_BOTTOM;

// Sanitize characters outside WinAnsi so standard PDF Type-1 fonts render cleanly
const sanitizePdfText = (value) => {
  if (!value) return "";
  return String(value)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2014]/g, "-")
    .replace(/[\u2026]/g, "...")
    .replace(/\u00A0/g, " ")
    // Replace any remaining non-WinAnsi symbols (like emojis) safely
    .replace(/[^\x20-\x7E\xA0-\xFF\u2013\u2022]/g, "");
};

const normalizeDisplayUrl = (url) => {
  if (!url) return "";
  return sanitizePdfText(url).trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
};

const normalizeHref = (url, kind) => {
  if (!url) return "";
  const trimmed = String(url).trim();
  if (/^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)) return trimmed;
  if (kind === "linkedin" && !trimmed.includes("linkedin.com")) {
    return `https://linkedin.com/in/${trimmed.replace(/^\/+/, "")}`;
  }
  if (kind === "github" && !trimmed.includes("github.com")) {
    return `https://github.com/${trimmed.replace(/^\/+/, "")}`;
  }
  return `https://${trimmed}`;
};

const formatHandleLabel = (val, kind) => {
  if (!val) return "";
  const cleaned = normalizeDisplayUrl(val);
  if (kind === "linkedin" && !cleaned.includes("linkedin.com")) {
    return `linkedin.com/in/${cleaned}`;
  }
  if (kind === "github" && !cleaned.includes("github.com")) {
    return `github.com/${cleaned}`;
  }
  return cleaned;
};

const ptToMm = (pt) => pt * 0.352778;

export function buildResumePdfDoc(data = {}) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  let y = MARGIN_TOP;

  const ensureSpace = (neededMm) => {
    if (y + neededMm > MAX_Y) {
      doc.addPage();
      y = MARGIN_TOP;
    }
  };

  const setFont = (style = "normal", sizePt = 10) => {
    doc.setFont("times", style);
    doc.setFontSize(sizePt);
    doc.setTextColor(0, 0, 0);
  };

  const drawSectionHeader = (title) => {
    ensureSpace(11);
    y += 2;
    setFont("bold", 10.5);
    doc.text(sanitizePdfText(title).toUpperCase(), MARGIN_X, y);
    y += 1.4;
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.35);
    doc.line(MARGIN_X, y, PAGE_WIDTH - MARGIN_X, y);
    y += 4.2;
  };

  const drawWrappedLines = (
    text,
    { x = MARGIN_X, maxWidth = CONTENT_WIDTH, sizePt = 10, style = "normal", lineFactor = 1.38 } = {}
  ) => {
    const clean = sanitizePdfText(text).trim();
    if (!clean) return;
    setFont(style, sizePt);
    const lineHeightMm = ptToMm(sizePt) * lineFactor;
    const lines = doc.splitTextToSize(clean, maxWidth);
    for (const line of lines) {
      ensureSpace(lineHeightMm + 1);
      doc.text(line, x, y);
      y += lineHeightMm;
    }
  };

  const drawBullets = (rawText) => {
    if (!rawText) return;
    const bullets = String(rawText)
      .split("\n")
      .map((l) => sanitizePdfText(l).trim().replace(/^[-•*]\s*/, ""))
      .filter(Boolean);

    if (bullets.length === 0) return;

    const sizePt = 10;
    const lineHeightMm = ptToMm(sizePt) * 1.36;
    const bulletX = MARGIN_X + 2;
    const textX = MARGIN_X + 5.5;
    const maxWidth = PAGE_WIDTH - MARGIN_X - textX;

    setFont("normal", sizePt);

    for (const bullet of bullets) {
      const lines = doc.splitTextToSize(bullet, maxWidth);
      ensureSpace(lineHeightMm * Math.min(lines.length, 2) + 1);
      doc.text("\u2022", bulletX, y);
      for (let i = 0; i < lines.length; i++) {
        if (i > 0) ensureSpace(lineHeightMm + 1);
        doc.text(lines[i], textX, y);
        y += lineHeightMm;
      }
      y += 0.5;
    }
  };

  // ── HEADER ──────────────────────────────────────────────────────────────────
  const fullName = sanitizePdfText(data.name || "Your Full Name").toUpperCase();
  setFont("bold", 20);
  doc.text(fullName, PAGE_WIDTH / 2, y, { align: "center" });
  y += 5.5;

  if (data.title && String(data.title).trim()) {
    setFont("bold", 10.5);
    doc.text(sanitizePdfText(data.title).trim(), PAGE_WIDTH / 2, y, { align: "center" });
    y += 4.5;
  }

  const contactItems = [
    data.phone ? { label: sanitizePdfText(data.phone).trim(), url: null } : null,
    data.email
      ? { label: sanitizePdfText(data.email).trim(), url: `mailto:${String(data.email).trim()}` }
      : null,
    data.location ? { label: sanitizePdfText(data.location).trim(), url: null } : null,
    data.linkedin
      ? {
          label: formatHandleLabel(data.linkedin, "linkedin"),
          url: normalizeHref(data.linkedin, "linkedin"),
        }
      : null,
    data.github
      ? {
          label: formatHandleLabel(data.github, "github"),
          url: normalizeHref(data.github, "github"),
        }
      : null,
    data.portfolio
      ? {
          label: normalizeDisplayUrl(data.portfolio),
          url: normalizeHref(data.portfolio),
        }
      : null,
  ].filter(Boolean);

  if (contactItems.length > 0) {
    setFont("normal", 9);
    const sep = " | ";
    const sepW = doc.getTextWidth(sep);

    // Wrap contact items cleanly into centered rows if wide
    const rows = [];
    let currentRow = [];
    let currentWidth = 0;

    for (const item of contactItems) {
      const w = doc.getTextWidth(item.label);
      const nextWidth = currentRow.length === 0 ? w : currentWidth + sepW + w;
      if (nextWidth > CONTENT_WIDTH && currentRow.length > 0) {
        rows.push({ items: currentRow, width: currentWidth });
        currentRow = [{ ...item, width: w }];
        currentWidth = w;
      } else {
        currentRow.push({ ...item, width: w });
        currentWidth = nextWidth;
      }
    }
    if (currentRow.length > 0) {
      rows.push({ items: currentRow, width: currentWidth });
    }

    for (const row of rows) {
      let curX = (PAGE_WIDTH - row.width) / 2;
      row.items.forEach((item, idx) => {
        if (item.url) {
          doc.textWithLink(item.label, curX, y, { url: item.url });
        } else {
          doc.text(item.label, curX, y);
        }
        curX += item.width;
        if (idx < row.items.length - 1) {
          doc.text(sep, curX, y);
          curX += sepW;
        }
      });
      y += 4;
    }
  }

  y += 0.8;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(MARGIN_X, y, PAGE_WIDTH - MARGIN_X, y);
  y += 4;

  // ── SUMMARY ─────────────────────────────────────────────────────────────────
  if (data.summary && String(data.summary).trim()) {
    drawSectionHeader("Professional Summary");
    drawWrappedLines(data.summary, { sizePt: 10, style: "normal", lineFactor: 1.4 });
    y += 2;
  }

  // ── TECHNICAL SKILLS ────────────────────────────────────────────────────────
  const filledCategories = (Array.isArray(data.skillCategories) ? data.skillCategories : [])
    .map((c) => ({
      category: sanitizePdfText(c.category || "").trim(),
      items: sanitizePdfText(c.items || "").trim(),
    }))
    .filter((c) => c.items.length > 0);

  const flatSkills = sanitizePdfText(data.skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (filledCategories.length > 0 || flatSkills.length > 0) {
    drawSectionHeader("Technical Skills");
    const lineHeightMm = ptToMm(10) * 1.38;

    for (const cat of filledCategories) {
      ensureSpace(lineHeightMm + 1);
      if (cat.category) {
        const label = `${cat.category}:`;
        setFont("bold", 10);
        const labelW = doc.getTextWidth(label) + 1.5;
        doc.text(label, MARGIN_X, y);

        setFont("normal", 10);
        const lines = doc.splitTextToSize(cat.items, CONTENT_WIDTH - labelW);
        if (lines.length > 0) {
          doc.text(lines[0], MARGIN_X + labelW, y);
          y += lineHeightMm;
          for (let i = 1; i < lines.length; i++) {
            ensureSpace(lineHeightMm + 1);
            doc.text(lines[i], MARGIN_X + 4, y);
            y += lineHeightMm;
          }
        } else {
          y += lineHeightMm;
        }
      } else {
        drawWrappedLines(cat.items, { sizePt: 10, style: "normal" });
      }
    }

    if (flatSkills.length > 0) {
      const prefix = filledCategories.length > 0 ? "Additional:" : "";
      const joined = flatSkills.join(", ");
      if (prefix) {
        setFont("bold", 10);
        const pw = doc.getTextWidth(prefix) + 1.5;
        ensureSpace(lineHeightMm + 1);
        doc.text(prefix, MARGIN_X, y);
        setFont("normal", 10);
        const lines = doc.splitTextToSize(joined, CONTENT_WIDTH - pw);
        doc.text(lines[0] || "", MARGIN_X + pw, y);
        y += lineHeightMm;
        for (let i = 1; i < lines.length; i++) {
          ensureSpace(lineHeightMm + 1);
          doc.text(lines[i], MARGIN_X + 4, y);
          y += lineHeightMm;
        }
      } else {
        drawWrappedLines(joined, { sizePt: 10, style: "normal" });
      }
    }
    y += 2;
  }

  // ── EXPERIENCE ──────────────────────────────────────────────────────────────
  if (Array.isArray(data.experience) && data.experience.length > 0) {
    drawSectionHeader("Experience");
    data.experience.forEach((exp, idx) => {
      ensureSpace(14);
      const role = sanitizePdfText(exp.role || "Role").trim();
      const duration = sanitizePdfText(exp.duration || "").trim();

      setFont("bold", 10.5);
      doc.text(role, MARGIN_X, y);
      if (duration) {
        setFont("normal", 9.5);
        doc.text(duration, PAGE_WIDTH - MARGIN_X, y, { align: "right" });
      }
      y += 4.1;

      const company = sanitizePdfText(exp.company || "").trim();
      const loc = sanitizePdfText(exp.location || "").trim();
      if (company || loc) {
        setFont("italic", 9.8);
        if (company) doc.text(company, MARGIN_X, y);
        if (loc) doc.text(loc, PAGE_WIDTH - MARGIN_X, y, { align: "right" });
        y += 4;
      }

      drawBullets(exp.description);
      if (idx < data.experience.length - 1) y += 2;
    });
    y += 1.5;
  }

  // ── PROJECTS ────────────────────────────────────────────────────────────────
  if (Array.isArray(data.projects) && data.projects.length > 0) {
    drawSectionHeader("Projects");
    data.projects.forEach((proj, idx) => {
      ensureSpace(15);
      const projName = sanitizePdfText(proj.name || "Project").trim();
      const tech = sanitizePdfText(proj.techStack || "").trim();

      // Right side links
      const rightParts = [];
      if (proj.github) {
        rightParts.push({
          label: formatHandleLabel(proj.github, "github"),
          url: normalizeHref(proj.github, "github"),
        });
      }
      if (proj.liveUrl) {
        rightParts.push({
          label: normalizeDisplayUrl(proj.liveUrl),
          url: normalizeHref(proj.liveUrl),
        });
      }
      if (proj.duration) {
        rightParts.push({
          label: sanitizePdfText(proj.duration).trim(),
          url: null,
        });
      }

      setFont("normal", 9);
      const sep = " | ";
      const sepW = doc.getTextWidth(sep);
      let rightTotalW = 0;
      rightParts.forEach((p, i) => {
        p.w = doc.getTextWidth(p.label);
        rightTotalW += p.w + (i < rightParts.length - 1 ? sepW : 0);
      });

      // Draw left project name FIRST so ATS reading order is natural
      const leftMaxW = rightTotalW > 0 ? CONTENT_WIDTH - rightTotalW - 4 : CONTENT_WIDTH;
      setFont("bold", 10.5);
      const nameLines = doc.splitTextToSize(projName, Math.max(40, leftMaxW));
      doc.text(nameLines[0] || projName, MARGIN_X, y);

      if (rightParts.length > 0) {
        setFont("normal", 9);
        let rx = PAGE_WIDTH - MARGIN_X - rightTotalW;
        rightParts.forEach((p, i) => {
          if (p.url) {
            doc.textWithLink(p.label, rx, y, { url: p.url });
          } else {
            doc.text(p.label, rx, y);
          }
          rx += p.w;
          if (i < rightParts.length - 1) {
            doc.text(sep, rx, y);
            rx += sepW;
          }
        });
      }

      y += 4.1;

      if (tech) {
        const techLabel = "Tech Stack:";
        setFont("bold", 9.5);
        const tlw = doc.getTextWidth(techLabel) + 1.5;
        doc.text(techLabel, MARGIN_X, y);
        setFont("italic", 9.5);
        const techLines = doc.splitTextToSize(tech, CONTENT_WIDTH - tlw);
        doc.text(techLines[0] || "", MARGIN_X + tlw, y);
        y += 3.9;
        for (let i = 1; i < techLines.length; i++) {
          ensureSpace(4.2);
          doc.text(techLines[i], MARGIN_X + 4, y);
          y += 3.9;
        }
      }

      drawBullets(proj.description);
      if (idx < data.projects.length - 1) y += 2;
    });
    y += 1.5;
  }

  // ── EDUCATION ───────────────────────────────────────────────────────────────
  if (Array.isArray(data.education) && data.education.length > 0) {
    drawSectionHeader("Education");
    data.education.forEach((edu, idx) => {
      ensureSpace(12);
      const college = sanitizePdfText(edu.college || "Institution").trim();
      const rightTop = [edu.location, edu.year]
        .map((x) => sanitizePdfText(x).trim())
        .filter(Boolean)
        .join(" | ");

      setFont("bold", 10.5);
      doc.text(college, MARGIN_X, y);
      if (rightTop) {
        setFont("normal", 9.5);
        doc.text(rightTop, PAGE_WIDTH - MARGIN_X, y, { align: "right" });
      }
      y += 4.1;

      const degreeLine = [
        sanitizePdfText(edu.degree || "").trim(),
        edu.branch ? `in ${sanitizePdfText(edu.branch).trim()}` : "",
      ]
        .filter(Boolean)
        .join(" ");
      const cgpa = sanitizePdfText(edu.cgpa || "").trim();

      if (degreeLine || cgpa) {
        if (degreeLine) {
          setFont("italic", 9.8);
          doc.text(degreeLine, MARGIN_X, y);
        }
        if (cgpa) {
          const cgpaText = `CGPA: ${cgpa}`;
          setFont("normal", 9.8);
          doc.text(cgpaText, PAGE_WIDTH - MARGIN_X, y, { align: "right" });
        }
        y += 4;
      }

      if (edu.coursework && String(edu.coursework).trim()) {
        const prefix = "Relevant Coursework:";
        setFont("bold", 9.5);
        const pw = doc.getTextWidth(prefix) + 1.5;
        ensureSpace(4.5);
        doc.text(prefix, MARGIN_X, y);
        setFont("normal", 9.5);
        const lines = doc.splitTextToSize(sanitizePdfText(edu.coursework).trim(), CONTENT_WIDTH - pw);
        doc.text(lines[0] || "", MARGIN_X + pw, y);
        y += 3.9;
        for (let i = 1; i < lines.length; i++) {
          ensureSpace(4.5);
          doc.text(lines[i], MARGIN_X + 4, y);
          y += 3.9;
        }
      }

      if (idx < data.education.length - 1) y += 1.5;
    });
    y += 1.5;
  }

  // ── CERTIFICATIONS ──────────────────────────────────────────────────────────
  const validCerts = (Array.isArray(data.certifications) ? data.certifications : []).filter(
    (c) => sanitizePdfText(c.name || "").trim().length > 0
  );
  if (validCerts.length > 0) {
    drawSectionHeader("Certifications");
    const certLines = validCerts
      .map((c) => {
        const title = sanitizePdfText(c.name).trim();
        const issuer = sanitizePdfText(c.issuer || "").trim();
        const year = sanitizePdfText(c.year || "").trim();
        return `${title}${issuer ? ` - ${issuer}` : ""}${year ? ` (${year})` : ""}`;
      })
      .join("\n");
    drawBullets(certLines);
    y += 1.5;
  }

  // ── ACHIEVEMENTS ────────────────────────────────────────────────────────────
  const validAchievements = (Array.isArray(data.achievements) ? data.achievements : [])
    .map((a) => sanitizePdfText(a || "").trim())
    .filter(Boolean);
  if (validAchievements.length > 0) {
    drawSectionHeader("Achievements");
    drawBullets(validAchievements.join("\n"));
  }

  return doc;
}

export function downloadResumePdf(data) {
  const doc = buildResumePdfDoc(data);
  const safeName = sanitizePdfText(data?.name || "FirstHire_Resume")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const filename = `${safeName || "Resume"}_ATS_Resume.pdf`;
  doc.save(filename);
  return filename;
}
