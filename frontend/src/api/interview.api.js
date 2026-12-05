import api from "../utils/axios";
import {
  createLocalMockInterview,
  getLocalMockInterview,
  submitLocalMockAnswer,
} from "../utils/mockInterviewEngine";

// ---------------------------------------
// Start Interview (falls back to Local Mock if backend/tokens unavailable)
// ---------------------------------------
export const startInterview = async (data) => {
  try {
    const response = await api.post(`/api/interview/start`, data);
    if (response?.data?.interviewId) {
      return response.data;
    }
    return createLocalMockInterview(data);
  } catch (error) {
    console.warn("Start interview API failed, switching to mock fallback:", error?.message || error);
    return createLocalMockInterview(data);
  }
};

// ---------------------------------------
// Submit Answer
// ---------------------------------------
export const submitAnswer = async (data) => {
  if (String(data?.interviewId || "").startsWith("local-")) {
    return submitLocalMockAnswer(data);
  }
  try {
    const response = await api.post(`/api/interview/answer`, data);
    return response.data;
  } catch (error) {
    console.log(error);
    return null;
  }
};

// ---------------------------------------
// Get Single Interview
// ---------------------------------------
export const getInterview = async (id) => {
  if (String(id || "").startsWith("local-")) {
    return getLocalMockInterview(id);
  }
  try {
    const response = await api.get(`/api/interview/${id}`);
    return response.data;
  } catch (error) {
    console.log(error);
    return null;
  }
};

// ---------------------------------------
// Get All Interviews
// ---------------------------------------
export const getAllInterviews = async () => {
  try {
    const response = await api.get(`/api/interview/all`);
    return response.data;
  } catch (error) {
    console.log(error);
    return null;
  }
};

// ---------------------------------------
// Transcribe Audio (Brave/Universal Fallback)
// ---------------------------------------
export const transcribeAudio = async (data) => {
  try {
    const response = await api.post(`/api/interview/transcribe`, data);
    return response.data;
  } catch (error) {
    const status = error?.response?.status;
    const code = error?.response?.data?.code || (status === 429 ? "RATE_LIMIT" : "TRANSCRIBE_ERROR");
    const msg =
      error?.response?.data?.message ||
      error?.message ||
      "Speech transcription failed";
    return { success: false, status, code, message: msg, text: "" };
  }
};
