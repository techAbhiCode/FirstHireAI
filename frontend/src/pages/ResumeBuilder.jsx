import { useEffect, useState } from "react";
import { FiArrowLeft, FiArrowRight, FiEye, FiRotateCcw, FiZap } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import ResumePreview from "../components/resume/ResumePreview";
import ResumeForm from "../components/resume/ResumeForm";
import ATSTemplate from "../components/resume/ATSTemplate";
import DownloadButton from "../components/resume/DownloadButton";
import initialData, { sampleResumeData } from "../components/resume/initialData";

const STORAGE_KEY = "firsthire_resume_builder_v2";

const STEPS = [
  { step: 1, title: "Personal Information", subtitle: "Name, target role, contact & profile links" },
  { step: 2, title: "Professional Summary", subtitle: "Concise impact-focused overview" },
  { step: 3, title: "Technical Skills", subtitle: "Grouped skill categories for ATS parsing" },
  { step: 4, title: "Work Experience", subtitle: "Internships, full-time roles & measurable impact" },
  { step: 5, title: "Projects", subtitle: "Key technical projects with stack & links" },
  { step: 6, title: "Education", subtitle: "Degrees, CGPA & relevant coursework" },
  { step: 7, title: "Certifications & Achievements", subtitle: "Credentials, hackathons & coding profiles" },
];

const TOTAL_STEPS = STEPS.length;

function loadSavedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialData;
    const parsed = JSON.parse(raw);
    return {
      ...initialData,
      ...parsed,
      skillCategories:
        Array.isArray(parsed?.skillCategories) && parsed.skillCategories.length > 0
          ? parsed.skillCategories
          : initialData.skillCategories,
      experience: Array.isArray(parsed?.experience) ? parsed.experience : [],
      projects: Array.isArray(parsed?.projects) ? parsed.projects : [],
      education: Array.isArray(parsed?.education) ? parsed.education : [],
      certifications: Array.isArray(parsed?.certifications) ? parsed.certifications : [],
      achievements: Array.isArray(parsed?.achievements) ? parsed.achievements : [],
    };
  } catch {
    return initialData;
  }
}

export default function ResumeBuilder({ user, setUser }) {
  const [data, setData] = useState(loadSavedData);
  const [currentStep, setCurrentStep] = useState(1);
  const [showPreview, setShowPreview] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }, [data]);

  const goNext = () => {
    if (currentStep < TOTAL_STEPS) setCurrentStep(currentStep + 1);
  };

  const goPrev = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const isLastStep = currentStep === TOTAL_STEPS;
  const progressPct = ((currentStep - 1) / (TOTAL_STEPS - 1)) * 100;
  const activeStep = STEPS.find((s) => s.step === currentStep);

  // ── Full Preview Page ──────────────────────────────────────────────────────
  if (showPreview) {
    return (
      <ResumePreview
        data={data}
        user={user}
        setUser={setUser}
        onBack={() => setShowPreview(false)}
      />
    );
  }

  // ── Form + Desktop Live Preview ────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-white text-[#0A0A0A] flex flex-col">
      {/* Navbar */}
      <nav className="sticky top-0 z-20 border-b border-black/8 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-3 sm:px-5">
          <div
            onClick={() => navigate("/dashboard")}
            className="flex cursor-pointer items-center gap-1.5"
          >
            <span className="text-base font-extrabold tracking-tight">FirstHire.AI</span>
            <span className="hidden rounded bg-black/5 px-1.5 py-0.5 text-[10px] text-black/50 sm:block">
              Resume Builder
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setData(sampleResumeData)}
              className="flex h-8 items-center gap-1 rounded-lg border border-black/15 px-2.5 text-[11px] font-medium text-black/70 hover:border-black/40 hover:text-black transition"
              title="Fill sample ATS resume to preview formatting"
            >
              <FiZap size={12} />
              <span className="hidden sm:inline">Sample Fill</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setData(initialData);
                localStorage.removeItem(STORAGE_KEY);
              }}
              className="flex h-8 items-center gap-1 rounded-lg border border-black/15 px-2.5 text-[11px] font-medium text-black/55 hover:border-red-300 hover:text-red-600 transition"
              title="Clear all fields"
            >
              <FiRotateCcw size={12} />
              <span className="hidden sm:inline">Reset</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-black/15 text-black/75 transition px-2.5 text-[11px] font-medium hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
            >
              <FiEye size={13} />
              <span className="hidden sm:inline">Full Preview</span>
            </button>

            <div className="hidden md:block">
              <DownloadButton data={data} user={user} setUser={setUser} />
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="flex-1 mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_540px] gap-8 items-start">
          {/* Left: Stepper Form */}
          <div className="mx-auto w-full max-w-2xl">
            {/* Step Info */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-[10px] text-black/45 font-semibold tracking-wider uppercase">
                  STEP {currentStep} OF {TOTAL_STEPS}
                </p>
                <p className="text-[10px] text-black/45">{Math.round(progressPct)}% complete</p>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-1.5 bg-black/8 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0A0A0A] rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Quick Step Tabs */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {STEPS.map((s) => (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => setCurrentStep(s.step)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors ${
                      s.step === currentStep
                        ? "bg-[#0A0A0A] text-white"
                        : "bg-black/5 text-black/55 hover:bg-black/10 hover:text-black"
                    }`}
                  >
                    {s.step}. {s.title.split(" ")[0]}
                  </button>
                ))}
              </div>

              {/* Step Title */}
              <div className="mt-4">
                <h1 className="text-xl font-bold sm:text-2xl">{activeStep.title}</h1>
                <p className="mt-1 text-xs text-black/50 sm:text-sm">{activeStep.subtitle}</p>
              </div>
            </div>

            <div className="border-t border-black/8 mb-4" />

            <ResumeForm step={currentStep} data={data} setData={setData} />

            <div className="border-t border-black/8 mt-6 mb-4" />

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={goPrev}
                disabled={currentStep === 1}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-all
                  ${
                    currentStep === 1
                      ? "border-black/8 text-black/25 cursor-not-allowed"
                      : "border-black/20 text-black/65 hover:border-black/45 hover:text-[#0A0A0A]"
                  }`}
              >
                <FiArrowLeft size={15} />
                <span>Previous</span>
              </button>

              {isLastStep ? (
                <button
                  type="button"
                  onClick={() => setShowPreview(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0A0A0A] text-white shadow-[0_8px_24px_rgba(0,0,0,0.2)] hover:bg-black/85 transition-all"
                >
                  <FiEye size={14} />
                  <span>Preview & Download PDF</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goNext}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0A0A0A] text-white shadow-[0_8px_24px_rgba(0,0,0,0.2)] hover:bg-black/85 transition-all"
                >
                  <span>Next</span>
                  <FiArrowRight size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Right: Live Scaled ATS Preview (Desktop xl+) */}
          <div className="hidden xl:block sticky top-18">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-black/45">
                Live ATS Format Preview
              </span>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
                100% Selectable PDF Output
              </span>
            </div>
            <div className="rounded-2xl border border-black/10 bg-[#F4F5F7] p-3 overflow-hidden h-[760px] flex justify-center">
              <div
                style={{
                  transform: "scale(0.62)",
                  transformOrigin: "top center",
                }}
              >
                <div className="bg-white shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
                  <ATSTemplate data={data} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
