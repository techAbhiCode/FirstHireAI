import crypto from "crypto";
import { getAuth } from "firebase-admin/auth";

import { app } from "../configs/firebase.js";
import User from "../model/user.model.js";
import redis from "../../../shared/redis/redis.js";
import { parseFirebaseUserFromToken } from "../utils/firebaseToken.js";

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
};

const verifyPassword = (password, storedHash) => {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
};

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  username: user.username,
  email: user.email,
  interviewCoin: user.interviewCoin,
  authProvider: user.authProvider,
  createdAt: user.createdAt,
});

const createSessionAndRespond = async (res, user) => {
  const sessionId = crypto.randomUUID();

  await redis.set(
    `session:${sessionId}`,
    JSON.stringify({
      userId: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      interviewCoin: user.interviewCoin,
    }),
    "EX",
    60 * 60 * 24 * 7
  );

  const isProduction = process.env.NODE_ENV === "production";

  res.cookie("session", sessionId, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: "/",
  });

  return res.json({ success: true, user: sanitizeUser(user) });
};

export const login = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ message: "No token provided" });
    }

    let decoded;

    try {
      decoded = await getAuth(app).verifyIdToken(token);
    } catch (firebaseError) {
      decoded = parseFirebaseUserFromToken(token);

      if (!decoded?.uid) {
        return res.status(401).json({
          message: "Unable to verify Firebase token",
          details: firebaseError.message,
        });
      }
    }

    let user = await User.findOne({
      firebaseUid: decoded.uid,
    });

    if (!user && decoded.email) {
      user = await User.findOne({ email: decoded.email.toLowerCase() });
    }

    if (!user) {
      user = await User.create({
        firebaseUid: decoded.uid,
        email: decoded.email?.toLowerCase() || null,
        name: decoded.name || decoded.email?.split("@")[0] || "User",
        authProvider: "google",
      });
    }

    return await createSessionAndRespond(res, user);
  } catch (error) {
    return res.status(401).json({ message: error.message });
  }
};

export const register = async (req, res) => {
  try {
    const { name, username, email, password } = req.body || {};

    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanUsername = String(username || "").trim().toLowerCase();
    const cleanName = String(name || "").trim() || cleanUsername;
    const rawPassword = String(password || "");

    if (!cleanUsername || !/^[a-zA-Z0-9._-]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message:
          "Username must be 3–30 characters (letters, numbers, ., _, - only).",
      });
    }

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (rawPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }

    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const existingUsername = await User.findOne({ username: cleanUsername });
    if (existingUsername) {
      return res.status(409).json({
        success: false,
        message: "This username is already taken.",
      });
    }

    const user = await User.create({
      firebaseUid: `local_${crypto.randomUUID()}`,
      username: cleanUsername,
      name: cleanName,
      email: cleanEmail,
      passwordHash: hashPassword(rawPassword),
      authProvider: "local",
    });

    return await createSessionAndRespond(res, user);
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: error.message || "Registration failed",
    });
  }
};

export const loginWithCredentials = async (req, res) => {
  try {
    const { identifier, email, username, password } = req.body || {};
    const rawIdentifier = String(identifier || email || username || "")
      .trim()
      .toLowerCase();
    const rawPassword = String(password || "");

    if (!rawIdentifier || !rawPassword) {
      return res.status(400).json({
        success: false,
        message: "Email/username and password are required.",
      });
    }

    const user = await User.findOne({
      $or: [{ email: rawIdentifier }, { username: rawIdentifier }],
    }).select("+passwordHash");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email/username or password.",
      });
    }

    if (!user.passwordHash) {
      return res.status(400).json({
        success: false,
        message:
          "This account was created with Google Sign-In. Please click 'Continue with Google'.",
      });
    }

    const valid = verifyPassword(rawPassword, user.passwordHash);
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email/username or password.",
      });
    }

    return await createSessionAndRespond(res, user);
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: error.message || "Sign in failed",
    });
  }
};

export const logout = async (req, res) => {
  try {
    const sessionId = req.cookies?.session;

    if (sessionId) {
      await redis.del(`session:${sessionId}`);
    }

    const isProduction = process.env.NODE_ENV === "production";

    res.clearCookie("session", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/",
    });

    return res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const useInterviewCoins = async (req, res) => {
  try {
    const sessionId = req.cookies?.session;

    const session = await redis.get(`session:${sessionId}`);

    const sessionData = JSON.parse(session);

    const { coins, action } = req.body;

    if (!coins) {
      return res.status(400).json({
        success: false,
        message: "Coins are required",
      });
    }

    const user = await User.findById(sessionData.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Not enough coins
    if (user.interviewCoin < coins) {
      return res.status(403).json({
        success: false,
        message: "Not enough interview coins",
        interviewCoin: user.interviewCoin,
      });
    }

    // Deduct coins
    user.interviewCoin -= coins;

    await user.save();
    await redis.set(
      `session:${sessionId}`,
      JSON.stringify({
        userId: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        interviewCoin: user.interviewCoin,
      }),
      "EX",
      60 * 60 * 24 * 7
    );

    return res.status(200).json({
      success: true,
      message: "Interview coins updated successfully",
      action,
      interviewCoin: user.interviewCoin,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const addCoins = async (req, res) => {
  try {
    const sessionId = req.cookies?.session;

    const session = await redis.get(`session:${sessionId}`);

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session expired",
      });
    }

    const sessionData = JSON.parse(session);

    const { coins } = req.body;

    if (!coins || coins <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid coins are required",
      });
    }

    const user = await User.findById(sessionData.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.interviewCoin += Number(coins);

    await user.save();

    // Update Redis Session
    await redis.set(
      `session:${sessionId}`,
      JSON.stringify({
        userId: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        interviewCoin: user.interviewCoin,
      }),
      "EX",
      60 * 60 * 24 * 7
    );

    return res.status(200).json({
      success: true,
      message: "Coins added successfully",
      interviewCoin: user.interviewCoin,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
