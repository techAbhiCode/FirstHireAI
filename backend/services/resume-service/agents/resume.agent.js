import llm from "../configs/llm.js";
import {
  HumanMessage,
  SystemMessage,
} from "@langchain/core/messages";

const extractJsonFromResponse = (rawContent) => {
  if (typeof rawContent !== "string") {
    throw new Error("Invalid AI response format");
  }

  let cleaned = rawContent
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleaned);
};

const normalizeResumeAnalysis = (parsed, hasJobDescription) => {
  const clampScore = (val) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.min(100, Math.round(num)));
  };

  const toStringArray = (val) =>
    Array.isArray(val)
      ? val.map((item) => String(item ?? "").trim()).filter(Boolean)
      : [];

  const breakdown = parsed?.atsBreakdown && typeof parsed.atsBreakdown === "object"
    ? {
        keywordMatch: clampScore(parsed.atsBreakdown.keywordMatch),
        skillsMatch: clampScore(parsed.atsBreakdown.skillsMatch),
        experienceRelevance: clampScore(parsed.atsBreakdown.experienceRelevance),
        formattingAndClarity: clampScore(parsed.atsBreakdown.formattingAndClarity),
      }
    : null;

  const score = clampScore(parsed?.score);
  const keywordMatchRate = clampScore(
    parsed?.keywordMatchRate ?? (hasJobDescription ? breakdown?.keywordMatch ?? score : score)
  );

  return {
    name: String(parsed?.name ?? "").trim(),
    email: String(parsed?.email ?? "").trim(),
    phone: String(parsed?.phone ?? "").trim(),
    summary: String(parsed?.summary ?? "").trim(),
    skills: toStringArray(parsed?.skills),
    projects: toStringArray(parsed?.projects),
    education: toStringArray(parsed?.education),
    experience: toStringArray(parsed?.experience),
    strengths: toStringArray(parsed?.strengths),
    weaknesses: toStringArray(parsed?.weaknesses),
    matchedKeywords: toStringArray(parsed?.matchedKeywords),
    missingSkills: toStringArray(parsed?.missingSkills),
    suggestedRole: String(parsed?.suggestedRole ?? "").trim(),
    jdAlignmentSummary: String(parsed?.jdAlignmentSummary ?? "").trim(),
    keywordMatchRate,
    score,
    atsBreakdown: breakdown,
    recommendations: toStringArray(parsed?.recommendations),
  };
};

const resumeAgent = async (resumeText, jobDescription = "") => {
  const trimmedJD = typeof jobDescription === "string" ? jobDescription.trim() : "";
  const hasJD = trimmedJD.length > 0;

  const systemPrompt = hasJD
    ? `
You are an Expert ATS (Applicant Tracking System) Resume Analyzer and Technical Recruiter.

Analyze the given RESUME specifically against the provided TARGET JOB DESCRIPTION (JD).

Tasks:
1. Extract candidate details from the resume:
   - Full Name, Email, Phone Number, Professional Summary, Technical Skills, Projects, Education, Experience.
2. Evaluate strict ATS compatibility & JD alignment:
   - matchedKeywords: important skills, tools, frameworks, technologies, and role terms present in BOTH the JD and the resume.
   - missingSkills: important skills, tools, qualifications, or keywords required/preferred by the JD that are missing or underrepresented in the resume.
   - keywordMatchRate: integer 0-100 reflecting percentage of key JD requirements/keywords present in the resume.
   - atsBreakdown: sub-scores (0-100 integers) for keywordMatch, skillsMatch, experienceRelevance, formattingAndClarity.
   - score: overall ATS match score (0-100 integer) weighted heavily on JD fit, keyword coverage, relevant projects/experience, and measurable impact.
   - suggestedRole: best-fitting role title considering the JD and resume.
   - jdAlignmentSummary: 2-3 clear sentences summarizing how well the resume matches the target JD and the biggest gaps.
   - strengths: specific strengths relative to the JD.
   - weaknesses: specific gaps or weak areas relative to the JD.
   - recommendations: concrete, actionable edits (exact JD keywords to add, bullet improvements, quantifiable metrics) to increase ATS match score.

IMPORTANT RULES:
1. Return ONLY valid JSON.
2. Do NOT use markdown fences or extra text.
3. Every field must exist and match the schema types.

Response Format:
{
  "name": "",
  "email": "",
  "phone": "",
  "summary": "",
  "skills": [],
  "projects": [],
  "education": [],
  "experience": [],
  "matchedKeywords": [],
  "missingSkills": [],
  "strengths": [],
  "weaknesses": [],
  "suggestedRole": "",
  "jdAlignmentSummary": "",
  "keywordMatchRate": 0,
  "score": 0,
  "atsBreakdown": {
    "keywordMatch": 0,
    "skillsMatch": 0,
    "experienceRelevance": 0,
    "formattingAndClarity": 0
  },
  "recommendations": []
}
`
    : `
You are an Expert ATS Resume Analyzer.

Analyze the given resume thoroughly for ATS readiness, structure, impact, and role fit.

Extract and evaluate:
- Full Name, Email, Phone Number, Professional Summary
- Technical Skills, Projects, Education, Experience
- matchedKeywords (key strong ATS technical/domain keywords already present in the resume)
- missingSkills (important industry-standard skills missing for the suggested role)
- Strengths, Weaknesses, Suggested Job Role
- jdAlignmentSummary (2-3 sentences summarizing overall ATS readiness and role positioning)
- keywordMatchRate (0-100 integer for industry keyword coverage)
- atsBreakdown (0-100 integers for keywordMatch, skillsMatch, experienceRelevance, formattingAndClarity)
- ATS Score (0-100 integer)
- Recommendations (actionable improvements)

IMPORTANT RULES:
1. Return ONLY valid JSON.
2. Do NOT use markdown fences or extra text.
3. Every field must exist and match the schema types.

Response Format:
{
  "name": "",
  "email": "",
  "phone": "",
  "summary": "",
  "skills": [],
  "projects": [],
  "education": [],
  "experience": [],
  "matchedKeywords": [],
  "missingSkills": [],
  "strengths": [],
  "weaknesses": [],
  "suggestedRole": "",
  "jdAlignmentSummary": "",
  "keywordMatchRate": 0,
  "score": 0,
  "atsBreakdown": {
    "keywordMatch": 0,
    "skillsMatch": 0,
    "experienceRelevance": 0,
    "formattingAndClarity": 0
  },
  "recommendations": []
}
`;

  const humanContent = hasJD
    ? `=== TARGET JOB DESCRIPTION ===\n${trimmedJD}\n\n=== RESUME TEXT ===\n${resumeText}`
    : resumeText;

  const response = await llm.invoke([
    new SystemMessage(systemPrompt),
    new HumanMessage(humanContent),
  ]);

  const parsed = extractJsonFromResponse(response.content);
  return normalizeResumeAnalysis(parsed, hasJD);
};

export default resumeAgent;
