export function extractJsonSafe(rawContent) {
  if (typeof rawContent !== "string") {
    throw new Error("Invalid LLM response type");
  }

  let cleaned = rawContent
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  const firstArray = cleaned.indexOf("[");
  const firstObj = cleaned.indexOf("{");
  const isArrayFirst =
    firstArray !== -1 && (firstObj === -1 || firstArray < firstObj);

  if (isArrayFirst) {
    const lastArray = cleaned.lastIndexOf("]");
    if (lastArray > firstArray) cleaned = cleaned.slice(firstArray, lastArray + 1);
  } else if (firstObj !== -1) {
    const lastObj = cleaned.lastIndexOf("}");
    if (lastObj > firstObj) cleaned = cleaned.slice(firstObj, lastObj + 1);
  }

  return JSON.parse(cleaned);
}

const pickTopSkill = (resume, fallback) => {
  const skills = Array.isArray(resume?.skills) ? resume.skills.filter(Boolean) : [];
  return skills[0] || fallback;
};

const pickTopProject = (resume) => {
  const projects = Array.isArray(resume?.projects) ? resume.projects.filter(Boolean) : [];
  return projects[0] || "";
};

export function generateFallbackQuestions({ type, role = "Software Engineer", useResume = false, resume = {} }) {
  const cleanRole = String(role || "Software Engineer").trim();
  const roleLower = cleanRole.toLowerCase();
  const topSkill = useResume ? pickTopSkill(resume, "") : "";
  const topProject = useResume ? pickTopProject(resume) : "";

  if (String(type).toLowerCase() === "hr") {
    return [
      {
        question: `Tell me about yourself and what motivated you to apply for the ${cleanRole} role.`,
        difficulty: "easy",
        timer: 75,
      },
      {
        question: topProject
          ? `Walk me through your project (${topProject}) — what was your specific contribution and biggest takeaway?`
          : `What are your top strengths and one area you are actively working to improve for this ${cleanRole} position?`,
        difficulty: "easy",
        timer: 90,
      },
      {
        question:
          "Describe a time when you had a disagreement or conflict within a team. How did you resolve it professionally?",
        difficulty: "medium",
        timer: 110,
      },
      {
        question:
          "Tell me about a situation where you faced a tight deadline or unexpected setback. How did you prioritize and deliver?",
        difficulty: "hard",
        timer: 120,
      },
      {
        question:
          "How do you handle critical feedback from a manager or peer, especially when you initially disagree with it?",
        difficulty: "hard",
        timer: 120,
      },
      {
        question: `Where do you see yourself growing in the next 2 to 3 years as a ${cleanRole}, and why should we hire you?`,
        difficulty: "hard",
        timer: 120,
      },
    ];
  }

  // Technical role-aware question banks
  if (/frontend|react|ui|angular|vue|web/i.test(roleLower)) {
    return [
      {
        question:
          "Explain the difference between the Virtual DOM, reconciliation, and how React decides when to re-render a component.",
        difficulty: "easy",
        timer: 75,
      },
      {
        question:
          "How does the JavaScript event loop handle microtasks (Promises) versus macrotasks (setTimeout), and why does it matter for UI responsiveness?",
        difficulty: "easy",
        timer: 90,
      },
      {
        question:
          "How would you diagnose and optimize a React page suffering from slow rendering and unnecessary re-renders?",
        difficulty: "medium",
        timer: 120,
      },
      {
        question: topSkill
          ? `Design a scalable frontend architecture for a dashboard using ${topSkill} with authentication, caching, and error boundaries.`
          : "Explain how you manage global state, API caching, and race conditions in a large single-page application.",
        difficulty: "hard",
        timer: 150,
      },
      {
        question:
          "Write a debounce function in JavaScript (with cancel support) and explain a real frontend scenario where you would use it.",
        difficulty: "hard",
        timer: 420,
      },
      {
        question:
          "Implement a function that flattens a deeply nested object or array without mutating the original input, and state its time complexity.",
        difficulty: "hard",
        timer: 480,
      },
    ];
  }

  if (/backend|node|express|api|java|spring|golang|python|django/i.test(roleLower)) {
    return [
      {
        question:
          "What is the difference between SQL and NoSQL databases, and when would you choose one over the other?",
        difficulty: "easy",
        timer: 75,
      },
      {
        question:
          "Explain how JWT authentication works, including the trade-offs between storing tokens in HTTP-only cookies versus localStorage.",
        difficulty: "easy",
        timer: 90,
      },
      {
        question:
          "Your API endpoint suddenly takes 4 seconds under load. Walk through how you would profile database queries, indexing, and Redis caching to fix it.",
        difficulty: "medium",
        timer: 120,
      },
      {
        question: topProject
          ? `In your project (${topProject}), how did you handle validation, error handling, and scaling bottlenecks across services?`
          : "How would you design an idempotent payment or order-processing endpoint that safely handles retries and concurrent requests?",
        difficulty: "hard",
        timer: 150,
      },
      {
        question:
          "Implement an in-memory Rate Limiter (sliding window or token bucket) for an API user ID and explain its time and space complexity.",
        difficulty: "hard",
        timer: 480,
      },
      {
        question:
          "Implement an LRU Cache supporting O(1) get and put operations.",
        difficulty: "hard",
        timer: 540,
      },
    ];
  }

  if (/data|ml|ai|machine learning|analyst|scientist/i.test(roleLower)) {
    return [
      {
        question:
          "Explain the bias-variance tradeoff and how you detect overfitting versus underfitting in a model.",
        difficulty: "easy",
        timer: 75,
      },
      {
        question:
          "When would you prefer precision, recall, or F1-score over plain accuracy when evaluating a classifier?",
        difficulty: "easy",
        timer: 90,
      },
      {
        question:
          "How do you handle missing data, outliers, and severe class imbalance in a real-world tabular dataset?",
        difficulty: "medium",
        timer: 120,
      },
      {
        question:
          "Design an end-to-end RAG or ML inference pipeline, covering chunking/features, latency, evaluation, and drift monitoring.",
        difficulty: "hard",
        timer: 150,
      },
      {
        question:
          "Write a function in Python or JavaScript to compute cosine similarity between two sparse vectors cleanly.",
        difficulty: "hard",
        timer: 420,
      },
      {
        question:
          "Given a stream of events (userId, timestamp), write an algorithm to find the top K most active users within a rolling window.",
        difficulty: "hard",
        timer: 480,
      },
    ];
  }

  if (/devops|cloud|sre|platform|aws|docker|kubernetes/i.test(roleLower)) {
    return [
      {
        question:
          "Explain the difference between a container and a virtual machine, and how Docker layers optimize image builds.",
        difficulty: "easy",
        timer: 75,
      },
      {
        question:
          "What happens behind the scenes from the moment a user hits a domain URL to receiving a response from a load-balanced service?",
        difficulty: "easy",
        timer: 90,
      },
      {
        question:
          "A production microservice keeps restarting with OOMKilled in Kubernetes. How do you investigate and resolve it?",
        difficulty: "medium",
        timer: 120,
      },
      {
        question:
          "Design a zero-downtime CI/CD deployment pipeline with automated rollbacks, secrets management, and health checks.",
        difficulty: "hard",
        timer: 150,
      },
      {
        question:
          "Write a script or function to parse access logs and output the top 5 endpoints with the highest 5xx error rate.",
        difficulty: "hard",
        timer: 420,
      },
      {
        question:
          "A database failover causes cascading timeouts across upstream services. Walk through circuit breakers, retries with jitter, and mitigation.",
        difficulty: "hard",
        timer: 300,
      },
    ];
  }

  // Default Full Stack / Software Engineer / General Technical
  return [
    {
      question: `Explain the core responsibilities of a ${cleanRole} and describe the architecture of a system or feature you built recently.`,
      difficulty: "easy",
      timer: 75,
    },
    {
      question: topSkill
        ? `What are the strengths and common pitfalls of using ${topSkill} in production applications?`
        : "Explain the difference between synchronous and asynchronous execution, and how REST APIs communicate over HTTP.",
      difficulty: "easy",
      timer: 90,
    },
    {
      question:
        "How do you structure database schemas, indexes, and caching to keep an application fast as traffic scales 10x?",
      difficulty: "medium",
      timer: 120,
    },
    {
      question: topProject
        ? `Walk through a tricky bug or performance bottleneck you solved in ${topProject}. How did you isolate the root cause?`
        : "Describe how you design authentication, authorization, and rate limiting for a multi-user web application.",
      difficulty: "hard",
      timer: 150,
    },
    {
      question:
        "Write a function that finds two numbers in an array adding up to a target sum in O(n) time, and handle edge cases.",
      difficulty: "hard",
      timer: 420,
    },
    {
      question:
        "Implement an LRU Cache (get and put in O(1) average time) or a rate-limiter utility and explain your data structures.",
      difficulty: "hard",
      timer: 540,
    },
  ];
}

const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));

export function generateFallbackFeedback({ question = "", answer = "", difficulty = "medium" }) {
  const cleanAnswer = String(answer || "").trim();
  const isEmpty =
    !cleanAnswer ||
    /no answer provided|time over/i.test(cleanAnswer) ||
    cleanAnswer.length < 10;

  if (isEmpty) {
    return {
      score: 20,
      correctness: 20,
      clarity: 25,
      relevance: 20,
      detail: 15,
      efficiency: 20,
      communication: 25,
      problemSolving: 20,
      creativity: 20,
      feedback:
        "No meaningful answer was recorded for this question. Try outlining at least your core approach and one concrete example before submitting.",
      improvements: [
        "Provide a clear direct answer first.",
        "Include at least one practical example.",
        "Speak or type key steps concisely.",
      ],
    };
  }

  const words = cleanAnswer.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const hasExample = /example|project|built|implemented|used|experience|for instance|when i/i.test(
    cleanAnswer
  );
  const hasMetricsOrComplexity = /\d+%|\d+x|o\(|latency|time complexity|space complexity|ms|seconds|users|requests/i.test(
    cleanAnswer
  );
  const hasCode = /function |const |let |def |class |return |=>|\{|\}/i.test(cleanAnswer);

  // Measure overlap with key terms from the question
  const qWords = String(question)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4);
  const aLower = cleanAnswer.toLowerCase();
  const matchedTerms = qWords.filter((w) => aLower.includes(w)).length;
  const relevanceBonus = Math.min(18, matchedTerms * 4);

  let base = 54;
  if (wordCount >= 18) base += 10;
  if (wordCount >= 40) base += 10;
  if (wordCount >= 75) base += 5;
  if (hasExample) base += 7;
  if (hasMetricsOrComplexity) base += 6;
  if (hasCode && /implement|write|algorithm|cache|debounce|function/i.test(question)) base += 8;
  if (difficulty === "easy") base += 2;

  const score = clamp(base + Math.round(relevanceBonus * 0.6), 35, 92);

  const feedback =
    score >= 78
      ? "Solid and well-structured response with relevant details. Adding even more measurable impact or edge-case trade-offs would make it stand out further."
      : score >= 62
      ? "Good start and you covered the main idea. Try backing up your explanation with a concrete implementation detail or real-world example."
      : "Your answer is a bit brief and misses key depth. Walk through the why, how, and one real example to make your response stronger.";

  const improvements = [];
  if (!hasExample) improvements.push("Include a real project or practical example.");
  if (!hasMetricsOrComplexity) improvements.push("Mention measurable impact, trade-offs, or complexity.");
  if (wordCount < 35) improvements.push("Elaborate more on the core steps.");
  if (improvements.length < 3) improvements.push("Structure the answer clearly from concept to result.");
  if (improvements.length < 3) improvements.push("Address potential edge cases or bottlenecks.");
  if (improvements.length < 3) improvements.push("Keep explanations concise and focused.");

  return {
    score,
    correctness: clamp(score + 2, 30, 95),
    clarity: clamp(wordCount >= 20 ? score + 3 : score - 4, 30, 95),
    relevance: clamp(score + (matchedTerms > 0 ? 4 : -3), 30, 95),
    detail: clamp(wordCount >= 40 ? score + 1 : score - 8, 25, 95),
    efficiency: clamp(hasMetricsOrComplexity ? score + 4 : score - 3, 25, 95),
    communication: clamp(wordCount >= 25 ? score + 4 : score - 2, 30, 95),
    problemSolving: clamp(hasExample || hasCode ? score + 2 : score - 4, 25, 95),
    creativity: clamp(hasExample ? score : score - 5, 25, 92),
    feedback,
    improvements: improvements.slice(0, 3),
  };
}

export function generateFallbackSummary({ role = "Software Engineer", type = "technical", questions = [] }) {
  const answered = (Array.isArray(questions) ? questions : []).filter(
    (q) => q?.feedback && typeof q.feedback.score === "number"
  );
  const overallScore =
    answered.length > 0
      ? clamp(
          answered.reduce((acc, q) => acc + (q.feedback.score || 0), 0) / answered.length,
          20,
          95
        )
      : 65;

  const isHr = String(type).toLowerCase() === "hr";

  const strengths =
    overallScore >= 75
      ? [
          isHr ? "Clear and structured behavioral storytelling" : "Strong grasp of core technical fundamentals",
          "Consistent relevance to the target role",
          "Good communication clarity across responses",
        ]
      : [
          "Willingness to tackle both conceptual and scenario questions",
          "Foundational understanding of key role concepts",
          "Concise framing of initial thoughts",
        ];

  const weaknesses = [
    isHr
      ? "Use more STAR-method measurable outcomes in examples"
      : "Add deeper trade-offs, edge cases, and complexity analysis",
    "Expand shorter answers with concrete real-world scenarios",
    "Highlight specific ownership and quantifiable results",
  ];

  const recommendations = isHr
    ? [
        "Structure behavioral answers using Situation, Task, Action, and Result (STAR)",
        "Quantify achievements with numbers, timelines, or team impact",
        "Prepare 2–3 versatile project conflict and leadership stories",
        `Align career goals directly with the ${role} growth path`,
        "Practice concise 60–90 second spoken delivery",
      ]
    : [
        `Review core architecture and debugging patterns for ${role}`,
        "Always discuss time/space complexity and edge cases for coding tasks",
        "Back conceptual explanations with concrete production examples",
        "Practice writing clean solutions aloud under timed conditions",
        "Deepen knowledge of caching, scalability, and error handling",
      ];

  const summary = `The candidate completed the ${isHr ? "HR" : "technical"} mock interview for the ${role} role with an overall score of ${overallScore}/100. Responses showed ${
    overallScore >= 75 ? "solid clarity and relevant domain alignment" : "a foundational understanding with room for greater depth"
  }. To perform even better in live interviews, focus on structuring answers clearly, citing concrete project outcomes or implementation trade-offs, and covering edge cases under time constraints.`;

  return {
    overallScore,
    summary,
    strengths,
    weaknesses,
    recommendations,
  };
}
