import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  FiUploadCloud,
  FiCheckCircle,
  FiAlertCircle,
  FiTrendingUp,
  FiUser,
  FiZap,
  FiBriefcase,
  FiTarget,
  FiFileText,
  FiRefreshCw,
} from "react-icons/fi";
import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";
import { analyzeResumeWithJD } from "../api/resume.api";
import { setResume } from "../redux/resumeSlice";
import api from "../utils/axios";
import { useCoins } from "../api/user.api";

// ─── Score Ring ──────────────────────────────────────────────
function ScoreRing({ score }) {
  const safeScore = Number.isFinite(Number(score)) ? Number(score) : 0;
  const color = safeScore >= 75 ? "#7c3aed" : safeScore >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <div className="relative flex items-center justify-center">
      <RadialBarChart
        width={110}
        height={110}
        cx={55}
        cy={55}
        innerRadius={40}
        outerRadius={53}
        startAngle={90}
        endAngle={-270}
        data={[{ value: safeScore, fill: color }]}
        barSize={8}
      >
        <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
        <RadialBar background={{ fill: "#e5e7eb" }} dataKey="value" cornerRadius={8} />
      </RadialBarChart>

      <div className="absolute flex flex-col items-center">
        <span className="text-lg font-bold text-white leading-none">{safeScore}</span>
        <span className="text-[9px] text-gray-200 mt-0.5">/ 100</span>
      </div>
    </div>
  );
}

// ─── Breakdown Bar ───────────────────────────────────────────
function BreakdownBar({ label, value }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const barColor =
    pct >= 75 ? "bg-emerald-400" : pct >= 50 ? "bg-amber-400" : "bg-rose-400";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-white/70">{label}</span>
        <span className="font-semibold text-white">{pct}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Tag ─────────────────────────────────────────────────────
function Tag({ text, color }) {
  const styles = {
    purple: "bg-purple-50 text-purple-700 border-purple-200",
    red: "bg-red-50 text-red-700 border-red-200",
    green: "bg-green-50 text-green-700 border-green-200",
    yellow: "bg-yellow-50 text-yellow-700 border-yellow-200",
  };
  return (
    <span className={`text-[10px] px-2 py-1 rounded-md border font-medium ${styles[color]}`}>
      {text}
    </span>
  );
}

// ─── Navbar ───────────────────────────────────────────────────
function Navbar({ label }) {
  const navigate = useNavigate();
  return (
    <nav className="fixed inset-x-0 top-0 z-20 border-b border-black/8 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-3 sm:px-5">
        <div
          onClick={() => navigate("/dashboard")}
          className="flex cursor-pointer items-center gap-1.5"
        >
          <span className="text-sm font-extrabold sm:text-base text-[#0A0A0A]">
            FirstHire.AI
          </span>
          <span className="hidden rounded bg-black/5 px-1.5 py-0.5 text-[10px] text-black/50 sm:block">
            {label}
          </span>
        </div>
      </div>
    </nav>
  );
}

// ─── Main Component ───────────────────────────────────────────
export default function Scorer({ setUser }) {
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [newJdInput, setNewJdInput] = useState("");
  const [showJdModal, setShowJdModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const dispatch = useDispatch();
  const { resume } = useSelector((s) => s.resume);

  const uploadResume = async () => {
    if (!file) return setErrorMsg("Please select a PDF resume first.");
    setErrorMsg("");

    try {
      setLoading(true);

      const coinResponse = await useCoins({ coins: 10, action: "resume-score" });
      if (!coinResponse) {
        setErrorMsg("Not enough Interview Coins (10 coins required).");
        return;
      }

      if (coinResponse.interviewCoin !== undefined) {
        setUser((prev) => ({
          ...prev,
          interviewCoin: coinResponse.interviewCoin,
        }));
      }

      const formData = new FormData();
      formData.append("resume", file);
      if (jobDescription.trim()) {
        formData.append("jobDescription", jobDescription.trim());
      }

      const response = await api.post("/api/resume/upload", formData);
      dispatch(setResume(response.data.data));
      setNewJdInput(jobDescription.trim());
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Upload Failed. Please try again.");
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReanalyzeWithJD = async () => {
    if (!newJdInput.trim()) {
      return setErrorMsg("Please paste a job description to analyze.");
    }
    setErrorMsg("");

    try {
      setReanalyzing(true);
      const coinResponse = await useCoins({ coins: 10, action: "resume-score" });
      if (!coinResponse) {
        setErrorMsg("Not enough Interview Coins (10 coins required).");
        return;
      }
      if (coinResponse.interviewCoin !== undefined) {
        setUser((prev) => ({
          ...prev,
          interviewCoin: coinResponse.interviewCoin,
        }));
      }

      const response = await analyzeResumeWithJD(newJdInput.trim());
      if (response?.data) {
        dispatch(setResume(response.data));
        setShowJdModal(false);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to re-analyze against job description.");
    } finally {
      setReanalyzing(false);
    }
  };

  // ── Step 2: Results ─────────────────────────────────────────
  if (resume) {
    const hasJD = Boolean(resume.jobDescription && resume.jobDescription.trim());
    const breakdown = resume.atsBreakdown;

    return (
      <div className="min-h-screen bg-white text-[#0A0A0A]">
        <Navbar label="Resume Scorer" />

        <div className="max-w-6xl mx-auto px-3 pt-18 sm:pt-20 pb-8 space-y-3.5">
          {/* Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] text-black/40 tracking-widest uppercase mb-0.5">
                {hasJD ? "Job-Targeted ATS Analysis" : "ATS Resume Analysis"}
              </p>
              <h1 className="text-lg font-bold">{resume.name || "Candidate Resume"}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  setNewJdInput(resume.jobDescription || "");
                  setErrorMsg("");
                  setShowJdModal((v) => !v);
                }}
                className="flex items-center gap-1.5 text-[10px] sm:text-xs font-medium text-white bg-[#0A0A0A] hover:bg-black/85 px-3 py-1.5 rounded-lg transition-colors"
              >
                <FiTarget size={12} />
                {hasJD ? "Test Another JD" : "Match Against JD"}
              </button>
              <button
                onClick={() => {
                  setErrorMsg("");
                  dispatch(setResume(null));
                }}
                className="text-[10px] sm:text-xs text-black/60 hover:text-[#0A0A0A] border border-black/15 hover:border-black/35 px-3 py-1.5 rounded-lg transition-colors"
              >
                Re-upload PDF
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Inline JD Re-Analyzer Drawer */}
          {showJdModal && (
            <div className="rounded-2xl border border-black/15 bg-[#F8F9FA] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0A0A0A]">
                  <FiBriefcase size={13} />
                  <span>Analyze Existing Resume Against Target Job Description</span>
                </div>
                <button
                  onClick={() => setShowJdModal(false)}
                  className="text-[11px] text-black/50 hover:text-black"
                >
                  Close
                </button>
              </div>
              <textarea
                value={newJdInput}
                onChange={(e) => setNewJdInput(e.target.value)}
                rows={4}
                placeholder="Paste the job description (requirements, tech stack, responsibilities) here..."
                className="w-full rounded-xl border border-black/15 bg-white p-2.5 text-xs text-[#0A0A0A] outline-none focus:border-black/50 resize-y"
              />
              <div className="flex justify-end">
                <button
                  onClick={handleReanalyzeWithJD}
                  disabled={reanalyzing || !newJdInput.trim()}
                  className="flex items-center gap-1.5 rounded-lg bg-[#0A0A0A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-black/85 disabled:opacity-40"
                >
                  <FiRefreshCw size={12} className={reanalyzing ? "animate-spin" : ""} />
                  {reanalyzing ? "Re-analyzing..." : "Run ATS Match (10 Coins)"}
                </button>
              </div>
            </div>
          )}

          {/* Score Card + ATS Breakdown */}
          <div className="relative overflow-hidden bg-[#000000]/90 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 sm:p-5 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent pointer-events-none" />
            <div className="relative grid grid-cols-1 gap-5 lg:grid-cols-[auto_1fr_280px] lg:items-center">
              <div className="flex justify-center sm:justify-start">
                <ScoreRing score={resume.score} />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-white/50 text-xs">
                    {hasJD ? "ATS Job Match Score" : "ATS Resume Score"}
                  </p>
                  {typeof resume.keywordMatchRate === "number" && (
                    <span className="rounded-full bg-purple-500/20 border border-purple-400/30 px-2 py-0.5 text-[10px] font-semibold text-purple-200">
                      {resume.keywordMatchRate}% Keyword Match
                    </span>
                  )}
                </div>
                <p className="text-lg sm:text-xl font-bold text-white">
                  {resume.score >= 75 ? "Strong Match" : resume.score >= 50 ? "Moderate Match" : "Needs Tailoring"}
                </p>
                <div className="flex items-center gap-1.5">
                  <FiUser className="text-purple-400 text-xs shrink-0" />
                  <span className="text-xs text-purple-300">{resume.suggestedRole || "Target Role"}</span>
                </div>
                {resume.jdAlignmentSummary && (
                  <p className="pt-1 text-xs leading-relaxed text-white/70">
                    {resume.jdAlignmentSummary}
                  </p>
                )}
              </div>

              {breakdown && (
                <div className="space-y-2 border-t border-white/10 pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                  <BreakdownBar label="Keyword Match" value={breakdown.keywordMatch} />
                  <BreakdownBar label="Skills Fit" value={breakdown.skillsMatch} />
                  <BreakdownBar label="Experience Relevance" value={breakdown.experienceRelevance} />
                  <BreakdownBar label="ATS Formatting" value={breakdown.formattingAndClarity} />
                </div>
              )}
            </div>
          </div>

          {/* Target JD Preview */}
          {hasJD && (
            <div className="rounded-2xl border border-black/10 bg-[#F8F9FA] p-3.5">
              <div className="flex items-center gap-1.5 mb-1">
                <FiBriefcase size={13} className="text-black/60" />
                <p className="text-[11px] font-semibold text-black/75 uppercase tracking-wider">
                  Target Job Description Used
                </p>
              </div>
              <p className="text-xs text-black/65 line-clamp-3 whitespace-pre-line">
                {resume.jobDescription}
              </p>
            </div>
          )}

          {/* Matched Keywords & Missing Skills */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="relative overflow-hidden bg-[#000000]/90 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
              <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent pointer-events-none" />
              <div className="relative flex items-center gap-1.5 mb-2.5">
                <FiTarget className="text-emerald-400" size={14} />
                <p className="text-xs font-semibold text-white">
                  {hasJD ? "Matched JD Keywords" : "Top ATS Keywords Found"}
                </p>
              </div>
              <div className="relative flex flex-wrap gap-1.5">
                {resume.matchedKeywords?.length > 0 ? (
                  resume.matchedKeywords.map((kw, idx) => (
                    <Tag key={`${kw}-${idx}`} text={kw} color="green" />
                  ))
                ) : (
                  <p className="text-xs text-white/45">No matched keywords extracted.</p>
                )}
              </div>
            </div>

            <div className="relative overflow-hidden bg-[#000000]/90 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
              <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent pointer-events-none" />
              <div className="relative flex items-center gap-1.5 mb-2.5">
                <FiZap className="text-red-400" size={14} />
                <p className="text-xs font-semibold text-white">
                  {hasJD ? "Missing JD Keywords & Skills" : "Missing Skills"}
                </p>
              </div>
              <div className="relative flex flex-wrap gap-1.5 overflow-hidden">
                {resume.missingSkills?.length > 0 ? (
                  resume.missingSkills.map((s, idx) => (
                    <Tag key={`${s}-${idx}`} text={s} color="red" />
                  ))
                ) : (
                  <p className="text-xs text-white/45">No major skill gaps detected.</p>
                )}
              </div>
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="relative overflow-hidden bg-[#000000]/90 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
              <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent pointer-events-none" />
              <div className="relative flex items-center gap-1.5 mb-2.5">
                <FiCheckCircle className="text-green-400" size={14} />
                <p className="text-xs font-semibold text-white">Strengths</p>
              </div>
              <div className="relative flex flex-wrap gap-1.5">
                {resume.strengths?.map((s, idx) => (
                  <Tag key={`${s}-${idx}`} text={s} color="green" />
                ))}
              </div>
            </div>

            <div className="relative overflow-hidden bg-[#000000]/90 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
              <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent pointer-events-none" />
              <div className="relative flex items-center gap-1.5 mb-2.5">
                <FiAlertCircle className="text-yellow-400" size={14} />
                <p className="text-xs font-semibold text-white">Weaknesses</p>
              </div>
              <div className="relative flex flex-wrap gap-1.5">
                {resume.weaknesses?.map((w, idx) => (
                  <Tag key={`${w}-${idx}`} text={w} color="yellow" />
                ))}
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div className="relative overflow-hidden bg-[#000000]/90 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent pointer-events-none" />
            <div className="relative flex items-center gap-1.5 mb-2.5">
              <FiTrendingUp className="text-purple-400" size={14} />
              <p className="text-xs font-semibold text-white">Actionable Recommendations</p>
            </div>
            <ul className="relative space-y-2">
              {resume.recommendations?.map((r, i) => (
                <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-white/70">
                  <span className="mt-0.5 w-4 h-4 rounded-full bg-white/10 border border-white/15 text-white/80 text-[10px] flex items-center justify-center shrink-0 font-semibold">
                    {i + 1}
                  </span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // ── Step 1: Upload + Job Description ──────────────────────────
  return (
    <div className="min-h-screen bg-white text-[#0A0A0A]">
      <Navbar label="Resume Scorer" />

      <div className="flex min-h-screen items-center justify-center px-3 pt-18 pb-8">
        <div className="relative w-full max-w-xl rounded-3xl overflow-hidden bg-[#000000]/90 backdrop-blur-2xl border border-white/10 p-5 shadow-[0_8px_32px_rgba(0,0,0,0.25)] sm:p-6">
          <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent pointer-events-none" />

          {/* Progress */}
          <p className="relative text-[10px] text-white/40 tracking-widest uppercase mb-1.5">
            ATS Resume & JD Analyzer
          </p>
          <div className="relative w-full h-1 bg-white/10 rounded-full mb-4">
            <div className="h-1 bg-white rounded-full w-1/2" />
          </div>

          <h1 className="relative text-lg sm:text-xl font-bold mb-1 text-white">
            Upload Resume & Job Description
          </h1>
          <p className="relative text-white/50 text-xs mb-4">
            We extract text from your PDF and compare it against the target Job Description for real ATS scoring.
          </p>

          {errorMsg && (
            <div className="relative mb-3 rounded-xl border border-red-400/30 bg-red-500/15 px-3 py-2 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          {/* Drop Zone */}
          <label
            className={`relative flex flex-col items-center justify-center w-full h-36 sm:h-40 rounded-2xl border-2 border-dashed cursor-pointer transition-colors
              ${
                file
                  ? "border-white/40 bg-white/[0.06]"
                  : "border-white/15 bg-white/[0.03] hover:border-white/30"
              }`}
          >
            <FiUploadCloud
              className={`text-3xl sm:text-4xl mb-2 ${file ? "text-white" : "text-white/30"}`}
            />
            <p className="text-xs font-medium text-white/85 px-3 text-center truncate max-w-full">
              {file ? file.name : "Click or drag your Resume PDF here"}
            </p>
            <p className="text-[10px] text-white/40 mt-1">Selectable-text PDF · Max 20MB</p>
            <input
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => {
                setErrorMsg("");
                setFile(e.target.files?.[0] || null);
              }}
            />
          </label>

          {/* Job Description Input */}
          <div className="relative mt-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/80">
                <FiFileText size={12} />
                Job Description (Recommended for ATS Match)
              </label>
              <span className="text-[10px] text-white/40">
                {jobDescription.trim() ? `${jobDescription.trim().split(/\s+/).length} words` : "Optional"}
              </span>
            </div>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={5}
              placeholder="Paste the job description here (Role, Required Skills, Responsibilities, Experience) so ATS checks exact keyword & skill match..."
              className="w-full rounded-2xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder-white/30 outline-none focus:border-white/40 transition-colors resize-y"
            />
          </div>

          {/* Submit */}
          <button
            onClick={uploadResume}
            disabled={loading || !file}
            className="relative mt-4 w-full h-10 rounded-xl font-semibold text-xs bg-white text-[#0A0A0A] shadow-[0_4px_14px_rgba(255,255,255,0.15)] hover:bg-white/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            {loading
              ? "Analyzing Resume & JD..."
              : jobDescription.trim()
              ? "Analyze Resume vs Job Description →"
              : "Analyze Resume →"}
          </button>
        </div>
      </div>
    </div>
  );
}
