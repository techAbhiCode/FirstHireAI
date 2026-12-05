import { useState } from "react";
import { FiDownload, FiPrinter } from "react-icons/fi";
import { useReactToPrint } from "react-to-print";
import { useCoins } from "../../api/user.api";
import { downloadResumePdf } from "../../utils/generateResumePdf";

export default function DownloadButton({
  data,
  resumeRef,
  user,
  setUser,
}) {
  const [downloading, setDownloading] = useState(false);

  const handlePrint = useReactToPrint({
    contentRef: resumeRef,
    documentTitle: data?.name ? `${data.name} - Resume` : "FirstHire.AI Resume",
    pageStyle: `
      @page { size: A4; margin: 0; }
      @media print {
        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }
    `,
  });

  const deductCoinsAndRun = async (fn) => {
    try {
      setDownloading(true);
      const response = await useCoins({
        coins: 10,
        action: "resume-builder",
      });

      if (!response) {
        return alert("Not enough Interview Coins (10 coins required).");
      }

      if (response.interviewCoin !== undefined) {
        setUser((prev) => ({
          ...prev,
          interviewCoin: response.interviewCoin,
        }));
      }

      fn();
    } catch (error) {
      if (error.response?.status === 403) {
        return alert("Not enough Interview Coins.");
      }
      alert(error.response?.data?.message || "Something went wrong.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={downloading}
        onClick={() => deductCoinsAndRun(() => downloadResumePdf(data))}
        className="flex items-center gap-1.5 rounded-lg bg-[#0A0A0A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-black/85 disabled:opacity-50 transition-all shadow-sm"
        title="Downloads a true vector PDF with 100% selectable & ATS-parseable text"
      >
        <FiDownload size={13} />
        {downloading ? "Generating..." : "Download ATS PDF"}
      </button>

      {resumeRef && (
        <button
          type="button"
          disabled={downloading}
          onClick={() => deductCoinsAndRun(() => handlePrint())}
          className="hidden sm:flex items-center gap-1.5 rounded-lg border border-black/15 px-3 py-2 text-xs font-medium text-black/70 hover:border-black/40 hover:text-black transition-all"
          title="Open browser print dialog"
        >
          <FiPrinter size={13} />
          Print
        </button>
      )}
    </div>
  );
}
