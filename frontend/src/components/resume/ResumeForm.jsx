import { FiPlus, FiTrash2 } from "react-icons/fi";

// ─── Reusable Input ───────────────────────────────────────────────────────────
function Input({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-semibold text-black/70 uppercase tracking-wider">
        {label}
      </label>
      <input
        type={type}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-white border border-black/20 text-[#0A0A0A] text-xs rounded-lg px-2.5 py-2 outline-none focus:border-black/60 transition-colors placeholder-black/30 shadow-[0_1px_4px_rgba(0,0,0,0.03)]"
      />
    </div>
  );
}

// ─── Reusable Textarea ────────────────────────────────────────────────────────
function Textarea({ label, value, onChange, placeholder, rows = 3, hint }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-semibold text-black/70 uppercase tracking-wider">
        {label}
      </label>
      <textarea
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="bg-white border border-black/20 text-[#0A0A0A] text-xs rounded-lg px-2.5 py-2 outline-none focus:border-black/60 transition-colors placeholder-black/30 resize-y shadow-[0_1px_4px_rgba(0,0,0,0.03)]"
      />
      {hint && <p className="text-[10px] text-black/45">{hint}</p>}
    </div>
  );
}

// ─── Add / Remove Entry Card ──────────────────────────────────────────────────
function EntryCard({ children, onRemove, title }) {
  return (
    <div className="relative overflow-hidden bg-[#F8F9FA] border border-black/15 rounded-xl p-3.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-[11px] font-semibold text-black/60">{title}</span>
        <button
          type="button"
          onClick={onRemove}
          className="text-black/35 hover:text-red-500 transition-colors p-0.5"
          title="Remove"
        >
          <FiTrash2 size={13} />
        </button>
      </div>
      <div className="relative flex flex-col gap-2.5">{children}</div>
    </div>
  );
}

// ─── Main ResumeForm ──────────────────────────────────────────────────────────
export default function ResumeForm({ step, data, setData }) {
  // ── Step 1: Personal Info ──────────────────────────────────────────────────
  if (step === 1) {
    return (
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Full Name"
            value={data.name}
            onChange={(v) => setData({ ...data, name: v })}
            placeholder="Rahul Sharma"
          />
          <Input
            label="Target Job Title"
            value={data.title}
            onChange={(v) => setData({ ...data, title: v })}
            placeholder="Full Stack Software Engineer"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Email"
            value={data.email}
            onChange={(v) => setData({ ...data, email: v })}
            placeholder="rahul@email.com"
          />
          <Input
            label="Phone"
            value={data.phone}
            onChange={(v) => setData({ ...data, phone: v })}
            placeholder="+91 98765 43210"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Location"
            value={data.location}
            onChange={(v) => setData({ ...data, location: v })}
            placeholder="Bengaluru, India"
          />
          <Input
            label="Portfolio / Website"
            value={data.portfolio}
            onChange={(v) => setData({ ...data, portfolio: v })}
            placeholder="rahulsharma.dev"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="LinkedIn URL or Username"
            value={data.linkedin}
            onChange={(v) => setData({ ...data, linkedin: v })}
            placeholder="linkedin.com/in/rahulsharma"
          />
          <Input
            label="GitHub URL or Username"
            value={data.github}
            onChange={(v) => setData({ ...data, github: v })}
            placeholder="github.com/rahulsharma"
          />
        </div>
      </div>
    );
  }

  // ── Step 2: Summary ────────────────────────────────────────────────────────
  if (step === 2) {
    return (
      <div className="flex flex-col gap-3">
        <Textarea
          label="Professional Summary"
          value={data.summary}
          onChange={(v) => setData({ ...data, summary: v })}
          placeholder="Backend / Full Stack Developer experienced in Node.js, React, and MongoDB. Built scalable APIs and reduced query latency by 40%..."
          rows={5}
          hint="Keep it 2–4 concise lines highlighting your core stack, domain, and measurable impact. Leave empty to omit."
        />
      </div>
    );
  }

  // ── Step 3: Categorized Skills ─────────────────────────────────────────────
  if (step === 3) {
    const categories = Array.isArray(data.skillCategories) ? data.skillCategories : [];

    const updateCat = (index, field, value) => {
      const updated = categories.map((c, i) =>
        i === index ? { ...c, [field]: value } : c
      );
      setData({ ...data, skillCategories: updated });
    };

    const addCat = () => {
      setData({
        ...data,
        skillCategories: [...categories, { category: "", items: "" }],
      });
    };

    const removeCat = (index) => {
      setData({
        ...data,
        skillCategories: categories.filter((_, i) => i !== index),
      });
    };

    return (
      <div className="flex flex-col gap-3">
        <p className="text-[11px] text-black/55">
          Grouped skills parse cleanly in ATS systems and look crisp on 1-page resumes.
        </p>

        {categories.map((cat, index) => (
          <EntryCard
            key={index}
            title={`Skill Group ${index + 1}`}
            onRemove={() => removeCat(index)}
          >
            <Input
              label="Category Name"
              value={cat.category}
              onChange={(v) => updateCat(index, "category", v)}
              placeholder="e.g., Languages / Frameworks / Databases"
            />
            <Input
              label="Skills (comma separated)"
              value={cat.items}
              onChange={(v) => updateCat(index, "items", v)}
              placeholder="e.g., JavaScript, TypeScript, React, Node.js"
            />
          </EntryCard>
        ))}

        <button
          type="button"
          onClick={addCat}
          className="flex items-center justify-center gap-1.5 w-full py-2.5 border border-dashed border-black/20 rounded-xl text-xs text-black/55 hover:border-black/45 hover:text-[#0A0A0A] transition-all"
        >
          <FiPlus size={13} />
          Add Skill Category
        </button>

        {data.skills && (
          <Textarea
            label="Additional Skills (Optional)"
            value={data.skills}
            onChange={(v) => setData({ ...data, skills: v })}
            placeholder="Comma-separated additional skills"
            rows={2}
          />
        )}
      </div>
    );
  }

  // ── Step 4: Experience ─────────────────────────────────────────────────────
  if (step === 4) {
    const addExp = () => {
      setData({
        ...data,
        experience: [
          ...data.experience,
          { company: "", role: "", location: "", duration: "", description: "" },
        ],
      });
    };

    const updateExp = (index, field, value) => {
      const updated = data.experience.map((exp, i) =>
        i === index ? { ...exp, [field]: value } : exp
      );
      setData({ ...data, experience: updated });
    };

    const removeExp = (index) => {
      setData({
        ...data,
        experience: data.experience.filter((_, i) => i !== index),
      });
    };

    return (
      <div className="flex flex-col gap-3">
        {data.experience.length === 0 && (
          <p className="text-xs text-black/45 text-center py-4 bg-[#F8F9FA] rounded-xl border border-dashed border-black/15">
            No experience added yet. Add internships, full-time roles, or freelance work.
          </p>
        )}

        {data.experience.map((exp, index) => (
          <EntryCard
            key={index}
            title={`Experience ${index + 1}`}
            onRemove={() => removeExp(index)}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label="Role / Job Title"
                value={exp.role}
                onChange={(v) => updateExp(index, "role", v)}
                placeholder="Software Engineer Intern"
              />
              <Input
                label="Company"
                value={exp.company}
                onChange={(v) => updateExp(index, "company", v)}
                placeholder="TechNova Systems"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label="Duration"
                value={exp.duration}
                onChange={(v) => updateExp(index, "duration", v)}
                placeholder="Jan 2025 – Jun 2025"
              />
              <Input
                label="Location"
                value={exp.location}
                onChange={(v) => updateExp(index, "location", v)}
                placeholder="Bengaluru / Remote"
              />
            </div>
            <Textarea
              label="Impact Bullets (one per line)"
              value={exp.description}
              onChange={(v) => updateExp(index, "description", v)}
              placeholder={"Built REST APIs serving 50k+ daily requests using Node.js\nReduced query latency by 40% via Redis caching"}
              rows={4}
              hint="Start each line with a strong action verb and include numbers/metrics where possible."
            />
          </EntryCard>
        ))}

        <button
          type="button"
          onClick={addExp}
          className="flex items-center justify-center gap-1.5 w-full py-2.5 border border-dashed border-black/20 rounded-xl text-xs text-black/55 hover:border-black/45 hover:text-[#0A0A0A] transition-all"
        >
          <FiPlus size={13} />
          Add Experience
        </button>
      </div>
    );
  }

  // ── Step 5: Projects ───────────────────────────────────────────────────────
  if (step === 5) {
    const addProject = () => {
      setData({
        ...data,
        projects: [
          ...data.projects,
          { name: "", techStack: "", duration: "", github: "", liveUrl: "", description: "" },
        ],
      });
    };

    const updateProject = (index, field, value) => {
      const updated = data.projects.map((proj, i) =>
        i === index ? { ...proj, [field]: value } : proj
      );
      setData({ ...data, projects: updated });
    };

    const removeProject = (index) => {
      setData({
        ...data,
        projects: data.projects.filter((_, i) => i !== index),
      });
    };

    return (
      <div className="flex flex-col gap-3">
        {data.projects.length === 0 && (
          <p className="text-xs text-black/45 text-center py-4 bg-[#F8F9FA] rounded-xl border border-dashed border-black/15">
            No projects added yet. Strong projects significantly boost ATS & recruiter scores!
          </p>
        )}

        {data.projects.map((proj, index) => (
          <EntryCard
            key={index}
            title={`Project ${index + 1}`}
            onRemove={() => removeProject(index)}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label="Project Name"
                value={proj.name}
                onChange={(v) => updateProject(index, "name", v)}
                placeholder="FirstHire.AI"
              />
              <Input
                label="Year / Duration (Optional)"
                value={proj.duration}
                onChange={(v) => updateProject(index, "duration", v)}
                placeholder="2025"
              />
            </div>
            <Input
              label="Tech Stack"
              value={proj.techStack}
              onChange={(v) => updateProject(index, "techStack", v)}
              placeholder="React, Node.js, MongoDB, Redis, Docker"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label="GitHub Link"
                value={proj.github}
                onChange={(v) => updateProject(index, "github", v)}
                placeholder="github.com/rahul/firsthire"
              />
              <Input
                label="Live Demo Link (Optional)"
                value={proj.liveUrl}
                onChange={(v) => updateProject(index, "liveUrl", v)}
                placeholder="firsthire.vercel.app"
              />
            </div>
            <Textarea
              label="Key Highlights / Bullets (one per line)"
              value={proj.description}
              onChange={(v) => updateProject(index, "description", v)}
              placeholder={"Architected microservices backend with API gateway\nAdded JD-aware ATS resume scoring and selectable-text PDF export"}
              rows={4}
            />
          </EntryCard>
        ))}

        <button
          type="button"
          onClick={addProject}
          className="flex items-center justify-center gap-1.5 w-full py-2.5 border border-dashed border-black/20 rounded-xl text-xs text-black/55 hover:border-black/45 hover:text-[#0A0A0A] transition-all"
        >
          <FiPlus size={13} />
          Add Project
        </button>
      </div>
    );
  }

  // ── Step 6: Education ──────────────────────────────────────────────────────
  if (step === 6) {
    const addEdu = () => {
      setData({
        ...data,
        education: [
          ...data.education,
          { college: "", location: "", degree: "", branch: "", cgpa: "", year: "", coursework: "" },
        ],
      });
    };

    const updateEdu = (index, field, value) => {
      const updated = data.education.map((edu, i) =>
        i === index ? { ...edu, [field]: value } : edu
      );
      setData({ ...data, education: updated });
    };

    const removeEdu = (index) => {
      setData({
        ...data,
        education: data.education.filter((_, i) => i !== index),
      });
    };

    return (
      <div className="flex flex-col gap-3">
        {data.education.length === 0 && (
          <p className="text-xs text-black/45 text-center py-4 bg-[#F8F9FA] rounded-xl border border-dashed border-black/15">
            No education added yet. Click below to add your degree.
          </p>
        )}

        {data.education.map((edu, index) => (
          <EntryCard
            key={index}
            title={`Education ${index + 1}`}
            onRemove={() => removeEdu(index)}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label="College / University"
                value={edu.college}
                onChange={(v) => updateEdu(index, "college", v)}
                placeholder="SR Group of Institutions"
              />
              <Input
                label="Location (Optional)"
                value={edu.location}
                onChange={(v) => updateEdu(index, "location", v)}
                placeholder="Jhansi, UP"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label="Degree"
                value={edu.degree}
                onChange={(v) => updateEdu(index, "degree", v)}
                placeholder="B.Tech"
              />
              <Input
                label="Branch / Major"
                value={edu.branch}
                onChange={(v) => updateEdu(index, "branch", v)}
                placeholder="Computer Science & Engineering"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label="CGPA / Percentage"
                value={edu.cgpa}
                onChange={(v) => updateEdu(index, "cgpa", v)}
                placeholder="8.6 / 10"
              />
              <Input
                label="Duration / Graduation Year"
                value={edu.year}
                onChange={(v) => updateEdu(index, "year", v)}
                placeholder="2021 – 2025"
              />
            </div>
            <Input
              label="Relevant Coursework (Optional)"
              value={edu.coursework}
              onChange={(v) => updateEdu(index, "coursework", v)}
              placeholder="DSA, DBMS, Operating Systems, Computer Networks"
            />
          </EntryCard>
        ))}

        <button
          type="button"
          onClick={addEdu}
          className="flex items-center justify-center gap-1.5 w-full py-2.5 border border-dashed border-black/20 rounded-xl text-xs text-black/55 hover:border-black/45 hover:text-[#0A0A0A] transition-all"
        >
          <FiPlus size={13} />
          Add Education
        </button>
      </div>
    );
  }

  // ── Step 7: Certifications & Achievements ─────────────────────────────────
  if (step === 7) {
    const certs = Array.isArray(data.certifications) ? data.certifications : [];
    const achievements = Array.isArray(data.achievements) ? data.achievements : [];

    const addCert = () => {
      setData({
        ...data,
        certifications: [...certs, { name: "", issuer: "", year: "", link: "" }],
      });
    };

    const updateCert = (index, field, value) => {
      setData({
        ...data,
        certifications: certs.map((c, i) => (i === index ? { ...c, [field]: value } : c)),
      });
    };

    const removeCert = (index) => {
      setData({
        ...data,
        certifications: certs.filter((_, i) => i !== index),
      });
    };

    const addAchievement = () => {
      setData({ ...data, achievements: [...achievements, ""] });
    };

    const updateAchievement = (index, value) => {
      setData({
        ...data,
        achievements: achievements.map((a, i) => (i === index ? value : a)),
      });
    };

    const removeAchievement = (index) => {
      setData({
        ...data,
        achievements: achievements.filter((_, i) => i !== index),
      });
    };

    return (
      <div className="flex flex-col gap-5">
        {/* Certifications */}
        <div className="flex flex-col gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-black/70">
            Certifications (Optional)
          </p>
          {certs.map((cert, index) => (
            <EntryCard
              key={index}
              title={`Certification ${index + 1}`}
              onRemove={() => removeCert(index)}
            >
              <Input
                label="Certification Name"
                value={cert.name}
                onChange={(v) => updateCert(index, "name", v)}
                placeholder="AWS Certified Cloud Practitioner"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  label="Issuing Organization"
                  value={cert.issuer}
                  onChange={(v) => updateCert(index, "issuer", v)}
                  placeholder="Amazon Web Services"
                />
                <Input
                  label="Year"
                  value={cert.year}
                  onChange={(v) => updateCert(index, "year", v)}
                  placeholder="2025"
                />
              </div>
              <Input
                label="Credential URL (Optional)"
                value={cert.link}
                onChange={(v) => updateCert(index, "link", v)}
                placeholder="credly.com/badges/..."
              />
            </EntryCard>
          ))}
          <button
            type="button"
            onClick={addCert}
            className="flex items-center justify-center gap-1.5 w-full py-2.5 border border-dashed border-black/20 rounded-xl text-xs text-black/55 hover:border-black/45 hover:text-[#0A0A0A] transition-all"
          >
            <FiPlus size={13} />
            Add Certification
          </button>
        </div>

        {/* Achievements */}
        <div className="flex flex-col gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-black/70">
            Achievements & Coding Profiles (Optional)
          </p>
          {achievements.map((ach, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type="text"
                value={ach}
                onChange={(e) => updateAchievement(index, e.target.value)}
                placeholder="e.g., Solved 450+ DSA problems on LeetCode"
                className="flex-1 bg-white border border-black/20 text-[#0A0A0A] text-xs rounded-lg px-2.5 py-2 outline-none focus:border-black/60 transition-colors placeholder-black/30"
              />
              <button
                type="button"
                onClick={() => removeAchievement(index)}
                className="text-black/35 hover:text-red-500 p-1.5"
                title="Remove"
              >
                <FiTrash2 size={13} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addAchievement}
            className="flex items-center justify-center gap-1.5 w-full py-2.5 border border-dashed border-black/20 rounded-xl text-xs text-black/55 hover:border-black/45 hover:text-[#0A0A0A] transition-all"
          >
            <FiPlus size={13} />
            Add Achievement
          </button>
        </div>
      </div>
    );
  }

  return null;
}
