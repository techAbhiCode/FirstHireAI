import llm from "../configs/llm.js";
import hrInterviewPrompt from "../prompts/hrInterviewPrompt.js";
import technicalInterviewPrompt from "../prompts/technicalInterviewPrompt.js";
import {
  extractJsonSafe,
  generateFallbackQuestions,
} from "../utils/mockInterviewFallback.js";

const normalizeQuestions = (list) => {
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error("Empty question list");
  }
  return list
    .map((q) => {
      const diff = String(q?.difficulty || "medium").toLowerCase();
      const difficulty = ["easy", "medium", "hard"].includes(diff)
        ? diff
        : "medium";
      const timerNum = Number(q?.timer);
      const timer = Number.isFinite(timerNum) && timerNum >= 45 ? Math.round(timerNum) : 90;
      return {
        question: String(q?.question || "").trim(),
        difficulty,
        timer,
      };
    })
    .filter((q) => q.question.length > 0);
};

export default async function interviewAgent(data) {
  const prompt =
    data.type?.toLowerCase() === "hr"
      ? hrInterviewPrompt(data)
      : technicalInterviewPrompt(data);

  try {
    const response = await llm.invoke(prompt);
    const parsed = extractJsonSafe(response.content);
    const normalized = normalizeQuestions(parsed);
    if (normalized.length === 0) throw new Error("No valid questions returned");
    return normalized;
  } catch (error) {
    console.warn(
      "[interviewAgent] LLM unavailable or token limit reached — using mock fallback:",
      error?.message || error
    );
    return generateFallbackQuestions(data);
  }
}
