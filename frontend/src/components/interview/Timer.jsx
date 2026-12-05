import { buildStyles, CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";

function Timer({ timeLeft, totalTime }) {
  const safeTotal = Math.max(1, Number(totalTime) || 60);
  const safeLeft = Math.max(0, Number(timeLeft) || 0);
  const percentage = Math.min(100, Math.max(0, (safeLeft / safeTotal) * 100));

  const pathColor =
    safeLeft <= 10 ? "#f43f5e" : safeLeft <= 20 ? "#f59e0b" : "#10b981";
  const textColor =
    safeLeft <= 10 ? "#fb7185" : safeLeft <= 20 ? "#fbbf24" : "#f8fafc";

  const mins = Math.floor(safeLeft / 60);
  const secs = safeLeft % 60;
  const label = mins > 0 ? `${mins}:${String(secs).padStart(2, "0")}` : `${safeLeft}s`;

  return (
    <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center">
      <CircularProgressbar
        value={percentage}
        text={label}
        strokeWidth={9}
        styles={buildStyles({
          textSize: "24px",
          pathColor,
          textColor,
          trailColor: "rgba(255,255,255,0.1)",
          pathTransitionDuration: 0.4,
        })}
      />
    </div>
  );
}

export default Timer;
