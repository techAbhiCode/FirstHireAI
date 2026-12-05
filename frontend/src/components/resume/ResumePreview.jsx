import { FiArrowLeft, FiCheckCircle } from "react-icons/fi";
import { useState, useEffect, useRef } from "react";
import DownloadButton from "./DownloadButton";
import ATSTemplate from "./ATSTemplate";

export default function ResumePreview({ data, onBack, user, setUser }) {
  const resumeRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const updateScale = () => {
      if (window.innerWidth < 640) {
        setScale(0.42);
      } else if (window.innerWidth < 768) {
        setScale(0.58);
      } else if (window.innerWidth < 1024) {
        setScale(0.75);
      } else {
        setScale(0.92);
      }
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#0A0A0A]">
      {/* Header */}
      <div className="sticky top-0 z-20 border-b border-black/8 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          {/* Left */}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold sm:text-lg">Resume Preview</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                <FiCheckCircle size={10} />
                Selectable Text ATS PDF
              </span>
            </div>
            <p className="mt-0.5 text-[10px] text-black/50 sm:text-xs">
              Vector PDF export with clickable links, crisp typography, and full ATS text selectability
            </p>
          </div>

          {/* Right */}
          <div className="flex items-center justify-between lg:justify-end gap-2.5">
            <button
              onClick={onBack}
              className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-black/15 px-2.5 sm:px-3 text-xs text-black/65 transition hover:border-black/35 hover:text-[#0A0A0A]"
            >
              <FiArrowLeft size={14} />
              <span>Back to Edit</span>
            </button>

            <DownloadButton
              data={data}
              resumeRef={resumeRef}
              user={user}
              setUser={setUser}
            />
          </div>
        </div>
      </div>

      {/* Resume Sheet */}
      <div className="overflow-auto bg-[#F4F5F7] px-3 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto flex justify-center">
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: "top center",
            }}
          >
            <div
              ref={resumeRef}
              className="rounded-sm bg-white shadow-[0_12px_40px_rgba(0,0,0,0.18)]"
            >
              <ATSTemplate data={data} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
