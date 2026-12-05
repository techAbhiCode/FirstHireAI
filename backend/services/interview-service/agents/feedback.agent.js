import llm from "../configs/llm.js";
import feedbackPrompt from "../prompts/feedback.prompt.js";
import {
  extractJsonSafe,
  generateFallbackFeedback,
} from "../utils/mockInterviewFallback.js";

export default async function feedbackAgent(data) {
  const prompt = feedbackPrompt(data);

  try {
    const response = await llm.invoke(prompt);
    const parsed = extractJsonSafe(response.content);
    if (!parsed || typeof parsed !== "object" || !parsed.feedback) {
      throw new Error("Incomplete feedback object");
    }
    return parsed;
  } catch (error) {
    console.warn(
      "[feedbackAgent] LLM unavailable or token limit reached — using mock fallback:",
      error?.message || error
    );
    return generateFallbackFeedback(data);
  }
}
