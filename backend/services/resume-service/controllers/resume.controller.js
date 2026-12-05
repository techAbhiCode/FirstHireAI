import fs from "fs/promises";

import Resume from "../model/resume.model.js";
import extractPdfText from "../configs/pdf.js";
import resumeAgent from "../agents/resume.agent.js";

import redis from "../../../shared/redis/redis.js";

const upsertAndCacheResume = async (userId, payload) => {
  let resume = await Resume.findOne({ userId });

  if (resume) {
    Object.assign(resume, payload);
    await resume.save();
  } else {
    resume = await Resume.create({
      userId,
      ...payload,
    });
  }

  await redis.set(`resume:${userId}`, JSON.stringify(resume));
  return resume;
};

export const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Resume PDF is required",
      });
    }

    const userId = req.headers["x-user-id"];

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User Id is required",
      });
    }

    const jobDescription =
      typeof req.body?.jobDescription === "string"
        ? req.body.jobDescription.trim()
        : "";

    // -----------------------
    // Extract Resume Text
    // -----------------------
    const resumeText = await extractPdfText(req.file.path);

    if (!resumeText || resumeText.trim().length < 20) {
      await fs.unlink(req.file.path);
      return res.status(400).json({
        success: false,
        message:
          "Could not extract selectable text from this PDF. Please upload a text-based PDF rather than a scanned image.",
      });
    }

    // -----------------------
    // AI Resume Analysis (with optional Job Description)
    // -----------------------
    const resumeData = await resumeAgent(resumeText, jobDescription);

    // -----------------------
    // MongoDB & Redis
    // -----------------------
    const resume = await upsertAndCacheResume(userId, {
      ...resumeData,
      extractedText: resumeText,
      jobDescription,
    });

    await fs.unlink(req.file.path);

    return res.status(200).json({
      success: true,
      message: jobDescription
        ? "Resume analyzed against job description successfully"
        : "Resume analyzed successfully",
      data: resume,
    });
  } catch (error) {
    console.log(error);

    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch {}
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const analyzeWithJobDescription = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User Id is required",
      });
    }

    const jobDescription =
      typeof req.body?.jobDescription === "string"
        ? req.body.jobDescription.trim()
        : "";

    if (!jobDescription) {
      return res.status(400).json({
        success: false,
        message: "Job description is required",
      });
    }

    const resume = await Resume.findOne({ userId });

    if (!resume || !resume.extractedText) {
      return res.status(404).json({
        success: false,
        message: "No uploaded resume found. Please upload your resume PDF first.",
      });
    }

    const resumeData = await resumeAgent(resume.extractedText, jobDescription);

    const updatedResume = await upsertAndCacheResume(userId, {
      ...resumeData,
      extractedText: resume.extractedText,
      jobDescription,
    });

    return res.status(200).json({
      success: true,
      message: "Resume re-analyzed against job description successfully",
      data: updatedResume,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getResume = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];

    // -------------------------
    // Check Redis
    // -------------------------
    const cache = await redis.get(`resume:${userId}`);

    if (cache) {
      return res.status(200).json({
        success: true,
        source: "redis",
        data: JSON.parse(cache),
      });
    }

    // -------------------------
    // MongoDB
    // -------------------------
    const resume = await Resume.findOne({ userId });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found",
      });
    }

    // -------------------------
    // Update Redis
    // -------------------------
    await redis.set(`resume:${userId}`, JSON.stringify(resume));

    return res.status(200).json({
      success: true,
      source: "mongodb",
      data: resume,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
