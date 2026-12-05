import express from "express";
import upload from "../configs/multer.js";
import {
  analyzeWithJobDescription,
  getResume,
  uploadResume,
} from "../controllers/resume.controller.js";

const resumeRouter = express.Router();

resumeRouter.post(
  "/upload",
  upload.single("resume"),
  uploadResume
);
resumeRouter.post("/analyze-jd", analyzeWithJobDescription);
resumeRouter.get("/get-resume", getResume);
export default resumeRouter;