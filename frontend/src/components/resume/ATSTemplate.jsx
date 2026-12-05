// ATS Friendly Executive Resume Template (Single-column LaTeX / Jake's Resume style)
// Pure black & white, crisp hierarchy, categorized skills, selectable text

const normalizeDisplayUrl = (url) => {
  if (!url) return "";
  return url.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
};

const normalizeHref = (url, prefix = "https://") => {
  if (!url) return "";
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)) return trimmed;
  if (prefix === "linkedin" && !trimmed.includes("linkedin.com")) {
    return `https://linkedin.com/in/${trimmed.replace(/^\/+/, "")}`;
  }
  if (prefix === "github" && !trimmed.includes("github.com")) {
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

export default function ATSTemplate({ data }) {
  const {
    name,
    title,
    email,
    phone,
    location,
    linkedin,
    github,
    portfolio,
    summary,
    skillCategories,
    skills,
    experience,
    projects,
    education,
    certifications,
    achievements,
  } = data;

  const filledCategories = (Array.isArray(skillCategories) ? skillCategories : [])
    .map((c) => ({
      category: (c.category || "").trim(),
      items: (c.items || "").trim(),
    }))
    .filter((c) => c.items.length > 0);

  const flatSkills = (skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const validAchievements = (Array.isArray(achievements) ? achievements : [])
    .map((a) => (a || "").trim())
    .filter(Boolean);

  const validCerts = (Array.isArray(certifications) ? certifications : []).filter(
    (c) => (c.name || "").trim().length > 0
  );

  const renderBullets = (text) => {
    if (!text) return null;
    const lines = text
      .split("\n")
      .map((l) => l.trim().replace(/^[-•*]\s*/, ""))
      .filter(Boolean);

    if (lines.length === 0) return null;

    return (
      <ul style={{ margin: "3px 0 0 15px", padding: 0, listStyleType: "disc" }}>
        {lines.map((line, i) => (
          <li
            key={i}
            style={{
              fontSize: "10pt",
              lineHeight: "1.38",
              color: "#000",
              marginBottom: "1.5px",
            }}
          >
            {line}
          </li>
        ))}
      </ul>
    );
  };

  const sectionHeadingStyle = {
    fontSize: "10.5pt",
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: "#000",
    borderBottom: "1px solid #000",
    paddingBottom: "2px",
    marginBottom: "6px",
    marginTop: "0",
  };

  const contactItems = [
    phone ? { label: phone.trim(), href: null } : null,
    email ? { label: email.trim(), href: `mailto:${email.trim()}` } : null,
    location ? { label: location.trim(), href: null } : null,
    linkedin
      ? { label: formatHandleLabel(linkedin, "linkedin"), href: normalizeHref(linkedin, "linkedin") }
      : null,
    github
      ? { label: formatHandleLabel(github, "github"), href: normalizeHref(github, "github") }
      : null,
    portfolio
      ? { label: normalizeDisplayUrl(portfolio), href: normalizeHref(portfolio) }
      : null,
  ].filter(Boolean);

  return (
    <div
      style={{
        width: "210mm",
        minHeight: "297mm",
        padding: "13mm 15mm",
        fontFamily: "'Times New Roman', Times, serif",
        boxSizing: "border-box",
        backgroundColor: "#fff",
        color: "#000",
      }}
    >
      {/* ── HEADER ── */}
      <div
        style={{
          textAlign: "center",
          marginBottom: "9px",
          paddingBottom: "7px",
          borderBottom: "1.5px solid #000",
        }}
      >
        <h1
          style={{
            fontSize: "21pt",
            fontWeight: "bold",
            letterSpacing: "0.04em",
            margin: "0 0 2px 0",
            textTransform: "uppercase",
            lineHeight: "1.15",
          }}
        >
          {name || "Your Full Name"}
        </h1>

        {title && (
          <div
            style={{
              fontSize: "10.5pt",
              fontWeight: "600",
              color: "#111",
              marginBottom: "4px",
            }}
          >
            {title}
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            fontSize: "9.5pt",
            color: "#000",
            lineHeight: "1.35",
          }}
        >
          {contactItems.map((item, i) => (
            <span key={i}>
              {item.href ? (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "#000", textDecoration: "none" }}
                >
                  {item.label}
                </a>
              ) : (
                item.label
              )}
              {i < contactItems.length - 1 && (
                <span style={{ margin: "0 6px" }}>|</span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* ── SUMMARY ── */}
      {summary && summary.trim() && (
        <div style={{ marginBottom: "9px" }}>
          <h2 style={sectionHeadingStyle}>Professional Summary</h2>
          <p style={{ fontSize: "10pt", lineHeight: "1.4", margin: 0, color: "#000" }}>
            {summary.trim()}
          </p>
        </div>
      )}

      {/* ── TECHNICAL SKILLS ── */}
      {(filledCategories.length > 0 || flatSkills.length > 0) && (
        <div style={{ marginBottom: "9px" }}>
          <h2 style={sectionHeadingStyle}>Technical Skills</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
            {filledCategories.map((cat, i) => (
              <div key={i} style={{ fontSize: "10pt", lineHeight: "1.38", color: "#000" }}>
                {cat.category ? <strong>{cat.category}: </strong> : null}
                <span>{cat.items}</span>
              </div>
            ))}
            {flatSkills.length > 0 && (
              <div style={{ fontSize: "10pt", lineHeight: "1.38", color: "#000" }}>
                {filledCategories.length > 0 ? <strong>Additional: </strong> : null}
                <span>{flatSkills.join(", ")}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── EXPERIENCE ── */}
      {experience?.length > 0 && (
        <div style={{ marginBottom: "9px" }}>
          <h2 style={sectionHeadingStyle}>Experience</h2>
          {experience.map((exp, i) => (
            <div
              key={i}
              style={{
                marginBottom: i === experience.length - 1 ? "0" : "7px",
                breakInside: "avoid",
                pageBreakInside: "avoid",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <span style={{ fontWeight: "bold", fontSize: "10.5pt", color: "#000" }}>
                  {exp.role || "Role"}
                </span>
                <span style={{ fontSize: "9.5pt", color: "#000", whiteSpace: "nowrap", marginLeft: "8px" }}>
                  {exp.duration}
                </span>
              </div>
              {(exp.company || exp.location) && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    fontSize: "9.8pt",
                    fontStyle: "italic",
                    color: "#000",
                    marginBottom: "1px",
                  }}
                >
                  <span>{exp.company}</span>
                  {exp.location && <span>{exp.location}</span>}
                </div>
              )}
              {renderBullets(exp.description)}
            </div>
          ))}
        </div>
      )}

      {/* ── PROJECTS ── */}
      {projects?.length > 0 && (
        <div style={{ marginBottom: "9px" }}>
          <h2 style={sectionHeadingStyle}>Projects</h2>
          {projects.map((proj, i) => (
            <div
              key={i}
              style={{
                marginBottom: i === projects.length - 1 ? "0" : "7px",
                breakInside: "avoid",
                pageBreakInside: "avoid",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <span style={{ fontWeight: "bold", fontSize: "10.5pt", color: "#000" }}>
                  {proj.name || "Project"}
                </span>
                <div style={{ fontSize: "9pt", color: "#000", whiteSpace: "nowrap", marginLeft: "8px" }}>
                  {[
                    proj.github ? formatHandleLabel(proj.github, "github") : null,
                    proj.liveUrl ? normalizeDisplayUrl(proj.liveUrl) : null,
                    proj.duration || null,
                  ]
                    .filter(Boolean)
                    .join(" | ")}
                </div>
              </div>
              {proj.techStack && (
                <div style={{ fontSize: "9.5pt", color: "#000", marginBottom: "1px" }}>
                  <strong>Tech Stack:</strong> <span style={{ fontStyle: "italic" }}>{proj.techStack}</span>
                </div>
              )}
              {renderBullets(proj.description)}
            </div>
          ))}
        </div>
      )}

      {/* ── EDUCATION ── */}
      {education?.length > 0 && (
        <div style={{ marginBottom: validCerts.length > 0 || validAchievements.length > 0 ? "9px" : "0" }}>
          <h2 style={sectionHeadingStyle}>Education</h2>
          {education.map((edu, i) => (
            <div
              key={i}
              style={{
                marginBottom: i === education.length - 1 ? "0" : "6px",
                breakInside: "avoid",
                pageBreakInside: "avoid",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <span style={{ fontWeight: "bold", fontSize: "10.5pt", color: "#000" }}>
                  {edu.college || "Institution"}
                </span>
                <span style={{ fontSize: "9.5pt", color: "#000", whiteSpace: "nowrap", marginLeft: "8px" }}>
                  {[edu.location, edu.year].filter(Boolean).join(" | ")}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  fontSize: "9.8pt",
                  color: "#000",
                }}
              >
                <span style={{ fontStyle: "italic" }}>
                  {edu.degree}
                  {edu.branch ? ` in ${edu.branch}` : ""}
                </span>
                {edu.cgpa && (
                  <span>
                    CGPA: <strong>{edu.cgpa}</strong>
                  </span>
                )}
              </div>
              {edu.coursework && (
                <div style={{ fontSize: "9.5pt", color: "#000", marginTop: "1px" }}>
                  <strong>Relevant Coursework:</strong> {edu.coursework}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── CERTIFICATIONS ── */}
      {validCerts.length > 0 && (
        <div style={{ marginBottom: validAchievements.length > 0 ? "9px" : "0" }}>
          <h2 style={sectionHeadingStyle}>Certifications</h2>
          <ul style={{ margin: "3px 0 0 15px", padding: 0, listStyleType: "disc" }}>
            {validCerts.map((cert, i) => (
              <li
                key={i}
                style={{ fontSize: "10pt", lineHeight: "1.38", color: "#000", marginBottom: "1.5px" }}
              >
                <strong>{cert.name}</strong>
                {cert.issuer ? ` — ${cert.issuer}` : ""}
                {cert.year ? ` (${cert.year})` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── ACHIEVEMENTS ── */}
      {validAchievements.length > 0 && (
        <div>
          <h2 style={sectionHeadingStyle}>Achievements</h2>
          <ul style={{ margin: "3px 0 0 15px", padding: 0, listStyleType: "disc" }}>
            {validAchievements.map((ach, i) => (
              <li
                key={i}
                style={{ fontSize: "10pt", lineHeight: "1.38", color: "#000", marginBottom: "1.5px" }}
              >
                {ach}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
