import { useState, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, Eye, EyeOff, Lock, User } from "lucide-react";
import { AuthContext } from "../types";
import { getAvatarColor } from "../hooks/usePresence";

const IDENTITY_KEY = "heychat_identity"; // localStorage name hint

function getSavedName(): string {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { name?: string };
      return parsed.name ?? "";
    }
  } catch { /* ignore */ }
  return "";
}

export default function LoginScreen() {
  // Pre-fill name from localStorage hint (no auto-login — new tabs must sign in)
  const [name, setName] = useState(getSavedName);
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const { setUser } = useContext(AuthContext);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === "Harsh@@" && name.trim()) {
      setLoading(true);
      setError(false);
      const trimmedName = name.trim();
      // Always generate a fresh unique userId per login — prevents cross-tab collision
      const userId = `${trimmedName}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const avatarColor = getAvatarColor(trimmedName);
      console.log(`[HeyChat] Login: ${trimmedName} id=${userId}`);
      setTimeout(() => setUser({ name: trimmedName, id: userId, avatarColor }), 500);
    } else {
      setError(true);
      setTimeout(() => setError(false), 700);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center overflow-hidden relative"
      style={{
        background: "linear-gradient(155deg, #004D40 0%, #005C4B 25%, #008069 60%, #00A884 100%)",
      }}
    >
      {/* Decorative background blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-48 -left-48 w-[500px] h-[500px] rounded-full bg-white/[0.04]" />
        <div className="absolute -bottom-48 -right-48 w-[600px] h-[600px] rounded-full bg-white/[0.04]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full border border-white/[0.06]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border border-white/[0.06]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[420px] mx-4"
      >
        {/* Glassmorphism card */}
        <motion.div
          animate={error ? { x: [0, -12, 12, -8, 8, -4, 4, 0] } : {}}
          transition={{ duration: 0.45 }}
          className="rounded-3xl overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.45)]"
          style={{
            background: "rgba(255,255,255,0.08)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            border: "1px solid rgba(255,255,255,0.15)",
          }}
        >
          <div className="px-8 py-10">
            {/* Logo + title */}
            <div className="flex flex-col items-center mb-9">
              <motion.div
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.12, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="w-[72px] h-[72px] rounded-2xl flex items-center justify-center mb-4 shadow-[0_12px_32px_rgba(0,0,0,0.25)]"
                style={{
                  background: "rgba(255,255,255,0.18)",
                  border: "1px solid rgba(255,255,255,0.25)",
                }}
              >
                <MessageCircle className="w-9 h-9 text-white" strokeWidth={1.8} />
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.4 }}
                className="text-[32px] font-bold text-white tracking-tight leading-none"
              >
                HeyChat
              </motion.h1>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.32 }}
                className="text-white/55 text-[13.5px] mt-2 text-center leading-snug"
              >
                Real-time secure messaging
              </motion.p>
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-3.5">
              {/* Name */}
              <motion.div
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.38, duration: 0.35 }}
                className="relative group"
              >
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-white/70 transition-colors" />
                <input
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  autoFocus
                  autoComplete="name"
                  style={{
                    background: "rgba(255,255,255,0.1)",
                    border: "1px solid rgba(255,255,255,0.15)",
                  }}
                  className="w-full rounded-xl pl-11 pr-4 py-[14px] text-white text-[15px] placeholder-white/35
                    outline-none focus:border-white/45 focus:bg-white/[0.15] transition-all leading-none"
                  data-testid="input-name"
                />
              </motion.div>

              {/* Password */}
              <motion.div
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.44, duration: 0.35 }}
                className="relative group"
              >
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-white/70 transition-colors" />
                <input
                  type={showPwd ? "text" : "password"}
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  style={{
                    background: "rgba(255,255,255,0.1)",
                    border: "1px solid rgba(255,255,255,0.15)",
                  }}
                  className="w-full rounded-xl pl-11 pr-11 py-[14px] text-white text-[15px] placeholder-white/35
                    outline-none focus:border-white/45 focus:bg-white/[0.15] transition-all leading-none"
                  data-testid="input-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(v => !v)}
                  tabIndex={-1}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/35 hover:text-white/65 transition-colors"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </motion.div>

              {/* Hint: open incognito / different tab for multi-user test */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.48 }}
                className="text-white/35 text-[12px] text-center leading-snug px-2"
              >
                To chat with someone, open a second browser tab and sign in with a different name.
              </motion.p>

              {/* Error message */}
              <AnimatePresence>
                {error && (
                  <motion.p
                    key="err"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="text-red-300 text-[13px] text-center"
                    data-testid="text-error"
                  >
                    Incorrect password — please try again.
                  </motion.p>
                )}
              </AnimatePresence>

              {/* Sign In button */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.35 }}
                className="pt-1"
              >
                <button
                  type="submit"
                  disabled={loading || !name.trim() || !password}
                  className="w-full py-[14px] rounded-xl text-[15px] font-semibold transition-all duration-200
                    bg-white text-[#008069] hover:bg-white/92 active:scale-[0.98]
                    disabled:opacity-40 disabled:cursor-not-allowed
                    shadow-[0_6px_20px_rgba(0,0,0,0.25)]"
                  data-testid="button-login"
                >
                  {loading ? "Signing in…" : "Sign In"}
                </button>
              </motion.div>
            </form>

            {/* Footer */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.65 }}
              className="text-center text-white/25 text-[11.5px] mt-7 leading-snug"
            >
              End-to-end encrypted · HeyChat v1.0
            </motion.p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
