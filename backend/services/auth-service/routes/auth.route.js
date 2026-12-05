import express from "express";
import {
  addCoins,
  login,
  loginWithCredentials,
  logout,
  register,
  useInterviewCoins,
} from "../controllers/auth.controller.js";

const authRouter = express.Router();

authRouter.post("/login", login);
authRouter.post("/register", register);
authRouter.post("/login-credentials", loginWithCredentials);

authRouter.get("/logout", logout);

authRouter.post("/add-coins", addCoins);

authRouter.post("/use-interview-coins", useInterviewCoins);

export default authRouter;