import express from "express";

import {
  getAllInterviews,
  getInterview,
  startInterview,
  submitAnswer,
  transcribeAudio,
} from "../controllers/interview.controller.js";

const interviewRouter = express.Router();

interviewRouter.post("/start", startInterview);

interviewRouter.post("/answer", submitAnswer);

interviewRouter.post("/transcribe", transcribeAudio);

interviewRouter.get("/all", getAllInterviews);

interviewRouter.get("/:id", getInterview);

export default interviewRouter;