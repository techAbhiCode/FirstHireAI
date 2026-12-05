import llm from "../configs/llm.js";
import summaryPrompt from "../prompts/summary.prompt.js";
import {
  extractJsonSafe,
  generateFallbackSummary,
} from "../utils/mockInterviewFallback.js";

export default async function summaryAgent(data) {
  const prompt = summaryPrompt(data);

  try {
    const response = await llm.invoke(prompt);
    const parsed = extractJsonSafe(response.content);
    if (!parsed || typeof parsed !== "object" || typeof parsed.overallScore !== "number") {
      throw new Error("Incomplete summary object");
    }
    return parsed;
  } catch (error) {
    console.warn(
      "[summaryAgent] LLM unavailable or token limit reached — using mock fallback:",
      error?.message || error
    );
    return generateFallbackSummary(data);
  }
}
