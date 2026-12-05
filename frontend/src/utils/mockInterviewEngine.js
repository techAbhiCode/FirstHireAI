const LOCAL_PREFIX = "firsthire_local_interview_";

const pickTopSkill = (resume) => {
  const skills = Array.isArray(resume?.skills) ? resume.skills.filter(Boolean) : [];
  return skills[0] || "";
};

const pickTopProject = (resume) => {
  const projects = Array.isArray(resume?.projects) ? resume.projects.filter(Boolean) : [];
  return projects[0] || "";
};

export function generateLocalQuestions({ type = "technical", role = "Software Engineer", useResume = false, resume = {} }) {
  const cleanRole = String(role || "Software Engineer").trim();
  const roleLower = cleanRole.toLowerCase();
  const topSkill = useResume ? pickTopSkill(resume) : "";
  const topProject = useResume ? pickTopProject(resume) : "";

  if (String(type).toLowerCase() === "hr") {
    return [
      {
        question: `Tell me about yourself and what excites you about the ${cleanRole} role.`,
        difficulty: "easy",
        timer: 75,
      },
      {
        question: topProject
          ? `Walk me through your project (${topProject}) — what was your core responsibility and impact?`
          : `What are your key strengths and one weakness you are actively improving as a ${cleanRole}?`,
        difficulty: "easy",
        timer: 90,
      },
      {
        question:
          "Describe a disagreement or conflict with a teammate. How did you resolve it constructively?",
        difficulty: "medium",
        timer: 110,
      },
      {
        question:
          "Tell me about a high-pressure deadline or unexpected blocker. How did you adapt and deliver?",
        difficulty: "hard",
        timer: 120,
      },
      {
        question:
          "Describe a time you took ownership beyond your assigned tasks to help your team succeed.",
        difficulty: "hard",
        timer: 120,
      },
      {
        question: `Where do you see yourself in 2–3 years as a ${cleanRole}, and why are you a strong fit?`,
        difficulty: "hard",
        timer: 120,
      },
    ];
  }

  if (/frontend|react|ui|angular|vue|web/i.test(roleLower)) {
    return [
      {
        question:
          "Explain how the Virtual DOM and reconciliation work in React, and what triggers a re-render.",
        difficulty: "easy",
        timer: 75,
      },
      {
        question:
          "Explain the JavaScript event loop (microtasks vs macrotasks) and how async/await works under the hood.",
        difficulty: "easy",
        timer: 90,
      },
      {
        question:
          "How would you diagnose and fix performance bottlenecks in a slow, laggy React page?",
        difficulty: "medium",
        timer: 120,
      },
      {
        question: topSkill
          ? `How do you structure state management, API caching, and error handling in a ${topSkill} app?`
          : "How do you prevent race conditions and stale state when fetching data in React?",
        difficulty: "hard",
        timer: 150,
      },
      {
        question:
          "Write a JavaScript debounce utility with cancel support and explain where you would apply it.",
        difficulty: "hard",
        timer: 420,
      },
      {
        question:
          "Write a function to deep-clone or flatten a nested object/array and discuss its time complexity.",
        difficulty: "hard",
        timer: 480,
      },
    ];
  }

  if (/backend|node|express|api|java|spring|golang|python|django/i.test(roleLower)) {
    return [
      {
        question:
          "Compare SQL and NoSQL databases and explain when you would pick each one.",
        difficulty: "easy",
        timer: 75,
      },
      {
        question:
          "How does JWT authentication work, and why are HTTP-only cookies safer than localStorage?",
        difficulty: "easy",
        timer: 90,
      },
      {
        question:
          "An API endpoint takes 4+ seconds under traffic. How do you profile queries, add indexes, and use Redis caching?",
        difficulty: "medium",
        timer: 120,
      },
      {
        question:
          "How would you design an idempotent payment or order API that safely handles retries and concurrency?",
        difficulty: "hard",
        timer: 150,
      },
      {
        question:
          "Implement an in-memory Rate Limiter per user ID and explain its time and space complexity.",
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

  return [
    {
      question: `Explain the core skills required for a ${cleanRole} and describe a technical project you are proud of.`,
      difficulty: "easy",
      timer: 75,
    },
    {
      question: topSkill
        ? `What are the main advantages and trade-offs of using ${topSkill} in production?`
        : "Explain REST APIs, HTTP status codes, and how authentication secures backend endpoints.",
      difficulty: "easy",
      timer: 90,
    },
    {
      question:
        "How would you optimize a slow database query and introduce caching without serving stale data?",
      difficulty: "medium",
      timer: 120,
    },
    {
      question: topProject
        ? `Walk through a challenging bug or scaling issue you solved in ${topProject}.`
        : "Describe how you design error handling, logging, and rate limiting in a production service.",
      difficulty: "hard",
      timer: 150,
    },
    {
      question:
        "Write a function that solves Two Sum in O(n) time and explain all edge cases.",
      difficulty: "hard",
      timer: 420,
    },
    {
      question:
        "Implement an LRU Cache (O(1) get/put) or a sliding-window rate limiter and explain your data structures.",
      difficulty: "hard",
      timer: 540,
    },
  ];
}

const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));

function evaluateLocalFeedback(question = "", answer = "", difficulty = "medium") {
  const clean = String(answer || "").trim();
  const isEmpty = !clean || /no answer provided|time over/i.test(clean) || clean.length < 10;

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
        "No meaningful answer was provided. Try sharing your core reasoning and a brief example next time.",
      improvements: [
        "Give a direct answer first.",
        "Add a real example.",
        "Cover key steps clearly.",
      ],
    };
  }

  const wordCount = clean.split(/\s+/).filter(Boolean).length;
  const hasExample = /example|project|built|implemented|used|experience|when i/i.test(clean);
  const hasMetrics = /\d+%|\d+x|o\(|latency|complexity|ms|users|requests/i.test(clean);
  const qTerms = String(question)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4);
  const matchedTerms = qTerms.filter((w) => clean.toLowerCase().includes(w)).length;

  let base = 55;
  if (wordCount >= 18) base += 10;
  if (wordCount >= 40) base += 10;
  if (hasExample) base += 8;
  if (hasMetrics) base += 6;
  if (difficulty === "easy") base += 2;
  base += Math.min(10, matchedTerms * 3);

  const score = clamp(base, 35, 92);

  return {
    score,
    correctness: clamp(score + 2, 30, 95),
    clarity: clamp(wordCount >= 20 ? score + 3 : score - 4, 30, 95),
    relevance: clamp(score + 1, 30, 95),
    detail: clamp(wordCount >= 40 ? score + 1 : score - 7, 25, 95),
    efficiency: clamp(hasMetrics ? score + 4 : score - 3, 25, 95),
    communication: clamp(wordCount >= 25 ? score + 4 : score - 2, 30, 95),
    problemSolving: clamp(hasExample ? score + 2 : score - 3, 25, 95),
    creativity: clamp(hasExample ? score : score - 4, 25, 92),
    feedback:
      score >= 76
        ? "Clear and structured answer with strong practical grounding. Adding specific metrics or edge cases will make it even sharper."
        : "Good attempt covering the basics. Try supporting your answer with a concrete example and deeper trade-off details.",
    improvements: [
      hasExample ? "Quantify your results." : "Include a practical example.",
      hasMetrics ? "Address edge cases clearly." : "Mention trade-offs or complexity.",
      "Keep structure crisp and concise.",
    ],
  };
}

export function createLocalMockInterview({ role, type = "technical", useResume = false, resume = {} }) {
  const id = `local-${Date.now()}`;
  const questions = generateLocalQuestions({ type, role, useResume, resume }).map((q) => ({
    ...q,
    userAnswer: "",
    feedback: {},
  }));

  const interview = {
    _id: id,
    role: role || "Software Engineer",
    type: type === "hr" ? "hr" : "technical",
    useResume: Boolean(useResume),
    currentQuestion: 0,
    questions,
    status: "in-progress",
    isLocalFallback: true,
    createdAt: new Date().toISOString(),
  };

  localStorage.setItem(`${LOCAL_PREFIX}${id}`, JSON.stringify(interview));

  return {
    success: true,
    isLocalFallback: true,
    interviewId: id,
    currentQuestion: 0,
    totalQuestions: questions.length,
    question: questions[0],
  };
}

export function getLocalMockInterview(id) {
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${id}`);
    if (!raw) return null;
    return { success: true, interview: JSON.parse(raw) };
  } catch {
    return null;
  }
}

export function submitLocalMockAnswer({ interviewId, answer }) {
  const raw = localStorage.getItem(`${LOCAL_PREFIX}${interviewId}`);
  if (!raw) return null;

  const interview = JSON.parse(raw);
  const idx = interview.currentQuestion || 0;
  const currentQ = interview.questions[idx];
  if (!currentQ) return null;

  currentQ.userAnswer = answer;
  currentQ.feedback = evaluateLocalFeedback(currentQ.question, answer, currentQ.difficulty);
  interview.currentQuestion = idx + 1;

  const completed = interview.currentQuestion >= interview.questions.length;

  if (completed) {
    const avg =
      interview.questions.reduce((acc, q) => acc + (q.feedback?.score || 0), 0) /
      Math.max(1, interview.questions.length);
    const overallScore = clamp(avg, 20, 95);
    const isHr = interview.type === "hr";

    interview.status = "completed";
    interview.overallScore = overallScore;
    interview.summary = `Completed the ${isHr ? "HR" : "technical"} mock interview for ${
      interview.role
    } (Offline Mock Mode) with an overall score of ${overallScore}/100. Focus on structuring responses clearly with concrete examples, measurable impact, and edge-case reasoning.`;
    interview.strengths = [
      "Completed all questions under timed conditions",
      isHr ? "Clear behavioral communication" : "Solid understanding of core concepts",
      "Consistent role-focused responses",
    ];
    interview.weaknesses = [
      "Add more measurable outcomes and real examples",
      "Expand concise answers with deeper reasoning",
      "Cover edge cases and trade-offs explicitly",
    ];
    interview.recommendations = [
      isHr
        ? "Use the STAR framework for behavioral stories"
        : "Explain time/space complexity and edge cases",
      "Back conceptual answers with real project work",
      "Practice structured spoken delivery in 60–90 seconds",
      `Review core ${interview.role} patterns`,
      "Re-run once AI quota resets for deep LLM evaluation",
    ];

    localStorage.setItem(`${LOCAL_PREFIX}${interviewId}`, JSON.stringify(interview));
    return { success: true, completed: true, interview };
  }

  localStorage.setItem(`${LOCAL_PREFIX}${interviewId}`, JSON.stringify(interview));
  return {
    success: true,
    completed: false,
    currentQuestion: interview.currentQuestion,
    question: interview.questions[interview.currentQuestion],
    feedback: currentQ.feedback,
  };
}
