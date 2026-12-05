import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, provider } from "../utils/firebase";
import { FcGoogle } from "react-icons/fc";
import { FiEye, FiEyeOff, FiLock, FiMail, FiUser, FiX } from "react-icons/fi";
import api from "../utils/axios";

export function LoginModal({ onClose, setUser }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response =
        mode === "login"
          ? await api.post("/api/auth/login-credentials", {
              identifier: identifier.trim(),
              password,
            })
          : await api.post("/api/auth/register", {
              username: username.trim(),
              name: name.trim(),
              email: email.trim(),
              password,
            });

      setUser(response.data.user);
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          (mode === "login"
            ? "Sign in failed. Please check your credentials."
            : "Account creation failed. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, provider);
      const token = await result.user.getIdToken();
      const response = await api.post("/api/auth/login", { token });
      setUser(response.data.user);
      onClose();
    } catch (err) {
      const code = err?.code || "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/cancelled-popup-request" ||
        code === "auth/popup-closed-by-user"
      ) {
        setError(
          "Google sign-in popup was blocked or closed. Use Email/Username & Password above instead."
        );
      } else {
        setError(err?.response?.data?.message || err?.message || "Google sign-in failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md px-4">
      <div className="relative w-full max-w-md bg-[#0D1018]/95 backdrop-blur-2xl border border-white/15 rounded-2xl overflow-hidden shadow-[0_16px_48px_rgba(0,0,0,0.45)]">
        <div className="absolute inset-0 bg-linear-to-br from-white/[0.08] via-transparent to-transparent pointer-events-none" />

        <div className="relative p-6 sm:p-7">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
          >
            <FiX size={17} />
          </button>

          <h2 className="text-lg font-bold text-center mb-1 text-white">
            {mode === "login" ? "Sign in to " : "Create account on "}
            <span className="font-extrabold tracking-tight text-white">FirstHire.AI</span>
          </h2>
          <p className="text-white/50 text-center text-xs mb-5">
            {mode === "login"
              ? "Sign in with email, username, or Google"
              : "Register with username, email & password (no popup needed)"}
          </p>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white/[0.06] p-1 mb-4 border border-white/10">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mode === "login"
                  ? "bg-white text-black shadow-sm"
                  : "text-white/60 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mode === "register"
                  ? "bg-white text-black shadow-sm"
                  : "text-white/60 hover:text-white"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-3.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          {/* Credentials Form */}
          <form onSubmit={handleCredentialsSubmit} className="space-y-3">
            {mode === "login" ? (
              <div className="relative">
                <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" size={14} />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Email or Username"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] pl-9 pr-3 py-2.5 text-xs text-white placeholder-white/35 outline-none focus:border-white/40 transition"
                />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="relative">
                    <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" size={14} />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Username (e.g. rahul_dev)"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.06] pl-9 pr-3 py-2.5 text-xs text-white placeholder-white/35 outline-none focus:border-white/40 transition"
                    />
                  </div>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name (optional)"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 text-xs text-white placeholder-white/35 outline-none focus:border-white/40 transition"
                  />
                </div>
                <div className="relative">
                  <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" size={14} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.06] pl-9 pr-3 py-2.5 text-xs text-white placeholder-white/35 outline-none focus:border-white/40 transition"
                  />
                </div>
              </>
            )}

            <div className="relative">
              <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" size={14} />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={mode === "register" ? 6 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "register" ? "Password (min 6 characters)" : "Password"}
                className="w-full rounded-xl border border-white/15 bg-white/[0.06] pl-9 pr-9 py-2.5 text-xs text-white placeholder-white/35 outline-none focus:border-white/40 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                tabIndex={-1}
              >
                {showPassword ? <FiEyeOff size={14} /> : <FiEye size={14} />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-white/90 disabled:opacity-50 transition-all shadow-sm"
            >
              {loading
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "login"
                ? "Sign In"
                : "Create Account"}
            </button>
          </form>

          {/* Divider */}
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[10px] uppercase tracking-wider text-white/35">or</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          {/* Google */}
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-2.5 py-2.5 rounded-xl border border-white/15 bg-white/10 hover:border-white/25 hover:bg-white/[0.14] disabled:opacity-50 transition-all"
          >
            <FcGoogle size={17} />
            <span className="text-white font-medium text-xs">Continue with Google</span>
          </button>
        </div>

        <div className="relative border-t border-white/10 bg-black/30 px-4 py-3 text-center">
          <p className="text-white/35 text-[11px]">
            150 free Interview Coins on new accounts
          </p>
        </div>
      </div>
    </div>
  );
}
