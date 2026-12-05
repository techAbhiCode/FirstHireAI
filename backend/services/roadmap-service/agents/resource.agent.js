import {
  HumanMessage,
  SystemMessage,
} from "@langchain/core/messages";

import llm from "../configs/llm.js";
import searchVideo from "../configs/youtube.js";

const extractJsonArray = (rawContent) => {
  if (typeof rawContent !== "string") return [];
  let cleaned = rawContent.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) cleaned = fenceMatch[1].trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start !== -1 && end !== -1 && end > start) {
    cleaned = cleaned.slice(start, end + 1);
  }
  const parsed = JSON.parse(cleaned);
  return Array.isArray(parsed) ? parsed : [];
};

const toValidHttpUrl = (val) => {
  if (typeof val !== "string") return "";
  const trimmed = val.trim();
  if (/^https?:\/\/\S+/i.test(trimmed)) return trimmed;
  return "";
};

const fallbackArticleUrl = (title) =>
  `https://www.google.com/search?q=${encodeURIComponent(`${title} official documentation guide`)}`;

const fallbackYoutubeUrl = (title) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} tutorial`)}`;

const resourceAgent = async (state) => {
  try {
    const roadmap = state.roadmap;

    const moduleTitles = roadmap.modules
      .map((module) => module.title)
      .join("\n");

    const docsResponse = await llm.invoke([
      new SystemMessage(`
You are an expert software engineer.

For every module below return the official documentation URL (starting with https://).

Rules:
1. Prefer official documentation URLs (e.g., https://react.dev, https://developer.mozilla.org, https://typescriptlang.org).
2. If official documentation does not exist, return the best high-quality learning article URL (starting with https://).
3. Return ONLY valid JSON array.
4. Do not explain anything.
5. Keep the exact module title.

Return format:
[
  {
    "title": "",
    "article": "https://..."
  }
]
`),
      new HumanMessage(`Modules:\n\n${moduleTitles}`),
    ]);

    let docs = [];
    try {
      docs = extractJsonArray(docsResponse.content);
    } catch {
      docs = [];
    }

    const docsMap = new Map();
    docs.forEach((item) => {
      if (!item?.title) return;
      const url = toValidHttpUrl(item.article);
      if (url) {
        docsMap.set(String(item.title).trim().toLowerCase(), url);
      }
    });

    roadmap.modules = await Promise.all(
      roadmap.modules.map(async (module) => {
        let video = null;
        try {
          video = await searchVideo(module.title);
        } catch (err) {
          console.log(err.message);
        }

        const key = String(module.title || "").trim().toLowerCase();
        const youtube = toValidHttpUrl(video?.url) || fallbackYoutubeUrl(module.title);
        const article = docsMap.get(key) || fallbackArticleUrl(module.title);

        return {
          ...module,
          youtube,
          article,
        };
      })
    );

    return {
      ...state,
      roadmap,
    };
  } catch (error) {
    console.log(error);
    return state;
  }
};

export default resourceAgent;
