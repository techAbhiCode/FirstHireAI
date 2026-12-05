const initialData = {
  // Step 1 - Personal Info
  name: "",
  title: "",
  email: "",
  phone: "",
  location: "",
  linkedin: "",
  github: "",
  portfolio: "",

  // Step 2 - Summary
  summary: "",

  // Step 3 - Categorized Technical Skills (plus optional legacy flat skills string)
  skillCategories: [
    { category: "Languages", items: "" },
    { category: "Frameworks & Libraries", items: "" },
    { category: "Databases & Cloud", items: "" },
    { category: "Tools & Technologies", items: "" },
  ],
  skills: "",

  // Step 4 - Experience
  experience: [],

  // Step 5 - Projects
  projects: [],

  // Step 6 - Education
  education: [],

  // Step 7 - Certifications & Achievements
  certifications: [],
  achievements: [],
};

export const sampleResumeData = {
  name: "Rahul Sharma",
  title: "Full Stack Software Engineer",
  email: "rahul.sharma@email.com",
  phone: "+91 98765 43210",
  location: "Bengaluru, India",
  linkedin: "linkedin.com/in/rahulsharma",
  github: "github.com/rahulsharma",
  portfolio: "rahulsharma.dev",
  summary:
    "Full Stack Software Engineer with hands-on experience designing scalable Node.js microservices, React web applications, and cloud-native APIs. Improved backend query latency by 42% using Redis caching and shipped AI-powered developer tools serving 2,000+ active users.",
  skillCategories: [
    { category: "Languages", items: "JavaScript (ES6+), TypeScript, Python, SQL, C++" },
    { category: "Frameworks & Libraries", items: "React, Next.js, Node.js, Express.js, Tailwind CSS" },
    { category: "Databases & Cloud", items: "MongoDB, PostgreSQL, Redis, AWS (EC2, S3), Docker" },
    { category: "Tools & Technologies", items: "Git, GitHub Actions, REST APIs, LangChain, Linux" },
  ],
  skills: "",
  experience: [
    {
      role: "Software Engineer Intern",
      company: "TechNova Systems",
      location: "Bengaluru, India",
      duration: "Jan 2025 – Jun 2025",
      description:
        "Built 12+ RESTful microservices in Node.js and Express with JWT authentication and rate limiting, handling 50k+ daily requests.\nReduced MongoDB aggregation response time by 42% by introducing compound indexes and Redis read-through caching.\nCollaborated with frontend engineers to deliver a responsive React dashboard with zero production regressions.",
    },
  ],
  projects: [
    {
      name: "FirstHire.AI — AI Career & Interview Platform",
      techStack: "React, Node.js, Express, MongoDB, Redis, LangChain, Docker",
      duration: "2025",
      github: "github.com/rahulsharma/firsthire-ai",
      liveUrl: "firsthire.vercel.app",
      description:
        "Architected a 5-service microservice backend (Auth, Interview, Resume ATS, Roadmap, Billing) behind an Express API gateway.\nEngineered an ATS Resume Scorer comparing PDF resumes against target job descriptions with keyword match scoring and actionable feedback.\nImplemented real-time AI mock interviews with automated rubric scoring and personalized learning roadmaps.",
    },
  ],
  education: [
    {
      college: "SR Group of Institutions",
      location: "Jhansi, UP",
      degree: "B.Tech",
      branch: "Computer Science & Engineering",
      cgpa: "8.6 / 10",
      year: "2021 – 2025",
      coursework: "Data Structures, Algorithms, DBMS, Operating Systems, Computer Networks",
    },
  ],
  certifications: [
    {
      name: "AWS Certified Cloud Practitioner",
      issuer: "Amazon Web Services",
      year: "2025",
      link: "",
    },
  ],
  achievements: [
    "Solved 450+ Data Structures & Algorithms problems across LeetCode and GeeksforGeeks.",
    "Finalist at Smart India Hackathon 2024 among 500+ participating engineering teams.",
  ],
};

export default initialData;
