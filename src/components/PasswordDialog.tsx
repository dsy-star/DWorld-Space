"use client";

import { Lock, X, Check, Eye, EyeSlash } from "@phosphor-icons/react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect } from "react";

interface Props {
  title?: string;
  isOpen: boolean;
  onClose: () => void;
  targetUser?: string; // 管理员修改他人密码时传入
}

export default function PasswordDialog({ title, isOpen, onClose, targetUser }: Props) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPassword("");
      setConfirm("");
      setError("");
      setSuccess(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 4) {
      setError("密码至少 4 位");
      return;
    }
    if (password !== confirm) {
      setError("两次输入的密码不一致");
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("dcloud-token");
      const body: Record<string, string> = { newPassword: password };
      if (targetUser) body.targetUser = targetUser;

      const res = await fetch("/api/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.ok) {
        setSuccess(true);
        setTimeout(() => onClose(), 1200);
      } else {
        setError(data.error || "修改失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading(false);
    }
  };

  const dialogTitle = title || (targetUser ? `重置 ${targetUser} 的密码` : "修改密码");

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/35 backdrop-blur-sm p-6"
          onClick={onClose}
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ scale: 0.92, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 16 }}
            transition={{ type: "spring", stiffness: 350, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface rounded-[1.75rem] shadow-[0_20px_60px_-16px_rgba(0,0,0,0.15)] max-w-sm w-full p-7"
          >
            {/* Icon */}
            <div className="w-12 h-12 rounded-2xl bg-accent-soft flex items-center justify-center mb-5">
              <Lock size={22} weight="bold" className="text-accent" />
            </div>

            {/* Title */}
            <h3 className="text-[16px] font-semibold text-foreground tracking-tight">
              {dialogTitle}
            </h3>
            <p className="text-[12px] text-muted mt-1">
              {targetUser ? `输入新密码以重置用户 "${targetUser}" 的密码` : "设置一个新的登录密码"}
            </p>

            {/* Success */}
            {success ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-6 flex flex-col items-center gap-2 py-4"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                  <Check size={24} weight="bold" className="text-emerald-500" />
                </div>
                <span className="text-[13px] font-medium text-emerald-600">密码已更新</span>
              </motion.div>
            ) : (
              <>
                {/* New password */}
                <div className="mt-5">
                  <label className="block text-[11px] font-medium text-muted mb-1.5">新密码</label>
                  <div className="relative">
                    <input
                      ref={inputRef}
                      type={showPass ? "text" : "password"}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(""); }}
                      placeholder="至少 4 位"
                      className="w-full h-11 px-3.5 pr-10 rounded-[14px] border border-border text-[13px] text-foreground
                        placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-accent/15 focus:border-accent/30
                        transition-all duration-200"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground p-0.5"
                    >
                      {showPass ? <EyeSlash size={15} weight="bold" /> : <Eye size={15} weight="bold" />}
                    </button>
                  </div>
                </div>

                {/* Confirm password */}
                <div className="mt-3">
                  <label className="block text-[11px] font-medium text-muted mb-1.5">确认密码</label>
                  <input
                    type={showPass ? "text" : "password"}
                    value={confirm}
                    onChange={(e) => { setConfirm(e.target.value); setError(""); }}
                    placeholder="再次输入"
                    className="w-full h-11 px-3.5 rounded-[14px] border border-border text-[13px] text-foreground
                      placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-accent/15 focus:border-accent/30
                      transition-all duration-200"
                  />
                </div>

                {/* Error */}
                {error && (
                  <p className="text-[12px] text-red-500 mt-3 font-medium">{error}</p>
                )}

                {/* Actions */}
                <div className="flex items-center gap-3 mt-5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 h-11 rounded-[14px] border border-border text-[13px] font-medium text-muted
                      hover:text-foreground hover:bg-zinc-50 transition-all duration-150"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 h-11 rounded-[14px] bg-accent text-white text-[13px] font-semibold
                      shadow-[0_4px_14px_-4px_rgba(0,102,255,0.3)] hover:shadow-[0_6px_18px_-4px_rgba(0,102,255,0.4)]
                      transition-all duration-150 disabled:opacity-50"
                  >
                    {loading ? "修改中..." : "确认修改"}
                  </button>
                </div>
              </>
            )}
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}