"use client";

import { useState, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Lock, Eye, EyeSlash, SignIn, X, Cloud } from "@phosphor-icons/react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (username: string, role: string, token: string) => void;
}

function LoginModalInner({ isOpen, onClose, onLogin }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim()) { setError("请输入用户名"); return; }
    if (!password) { setError("请输入密码"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("dcloud-token", data.token);
        localStorage.setItem("dcloud-user", data.username);
        localStorage.setItem("dcloud-role", data.role);
        onLogin(data.username, data.role, data.token);
        setUsername("");
        setPassword("");
        onClose();
      } else {
        setError(data.error || "登录失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-md p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-background/95 backdrop-blur-xl rounded-[2rem] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.15)] w-full max-w-[400px] p-8 border border-border/40"
          >
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[10px] bg-accent flex items-center justify-center shadow-[0_0_16px_-4px_rgba(0,102,255,0.3)]">
                  <Cloud size={16} weight="fill" className="text-white" />
                </div>
                <span className="text-[16px] font-bold text-foreground tracking-tight">DWorld</span>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-zinc-200/50 dark:hover:bg-zinc-700/50 text-muted hover:text-foreground transition-all">
                <X size={18} weight="bold" />
              </button>
            </div>

            <h2 className="text-[22px] font-bold tracking-tighter text-foreground">登录</h2>
            <p className="text-[12px] text-muted mt-1">输入账号信息以继续</p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div className="relative">
                <User size={16} weight="bold" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted/60 pointer-events-none" />
                <input
                  type="text" value={username}
                  onChange={(e) => { setUsername(e.target.value); setError(""); }}
                  placeholder="用户名" autoComplete="username"
                  className="w-full h-12 pl-10 pr-4 rounded-[16px] bg-surface/60 border border-border/60 text-[14px] text-foreground
                    placeholder:text-muted/40 focus:outline-none focus:ring-2 focus:ring-accent/15 focus:border-accent/30 focus:bg-surface
                    transition-all duration-200"
                />
              </div>

              <div className="relative">
                <Lock size={16} weight="bold" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted/60 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"} value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(""); }}
                  placeholder="密码" autoComplete="current-password"
                  className="w-full h-12 pl-10 pr-12 rounded-[16px] bg-surface/60 border border-border/60 text-[14px] text-foreground
                    placeholder:text-muted/40 focus:outline-none focus:ring-2 focus:ring-accent/15 focus:border-accent/30 focus:bg-surface
                    transition-all duration-200"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground p-0.5 transition-colors">
                  {showPassword ? <EyeSlash size={15} weight="bold" /> : <Eye size={15} weight="bold" />}
                </button>
              </div>

              {error && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-[12px] text-red-400 font-medium">{error}</motion.p>
              )}

              <motion.button
                type="submit" disabled={loading} whileTap={{ scale: 0.97 }}
                className="w-full h-12 rounded-[16px] bg-accent text-white text-[14px] font-semibold
                  shadow-[0_4px_16px_-4px_rgba(0,102,255,0.3)] hover:shadow-[0_6px_22px_-4px_rgba(0,102,255,0.4)]
                  transition-all disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
              >
                {loading ? (
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20" />
                    <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                ) : (<><SignIn size={17} weight="bold" />登录</>)}
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export const LoginModal = memo(LoginModalInner);