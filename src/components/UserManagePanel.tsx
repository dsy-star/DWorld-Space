"use client";

import { useState, useEffect } from "react";
import { Plus, Trash, User, Shield, X, Check, Key } from "@phosphor-icons/react";
import { motion, AnimatePresence } from "framer-motion";
import PasswordDialog from "@/components/PasswordDialog";

interface UserRecord {
  username: string;
  role: string;
  createdAt: string;
}

export default function UserManagePanel() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newUser, setNewUser] = useState("");
  const [newPass, setNewPass] = useState("");
  const [newRole, setNewRole] = useState<"user" | "admin">("user");
  const [addError, setAddError] = useState("");
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [resetPwdUser, setResetPwdUser] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("dcloud-token");
      const res = await fetch("/api/users", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (data.users) setUsers(data.users);
      else setError(data.error || "加载失败");
    } catch {
      setError("网络错误");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const username = newUser.trim();
    if (!username || !newPass) {
      setAddError("用户名和密码不能为空");
      return;
    }
    if (username.length < 2) {
      setAddError("用户名至少 2 个字符");
      return;
    }
    if (newPass.length < 4) {
      setAddError("密码至少 4 位");
      return;
    }

    setAdding(true);
    setAddError("");
    try {
      const token = localStorage.getItem("dcloud-token");
      const res = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ username, password: newPass, role: newRole }),
      });
      const data = await res.json();
      if (data.ok) {
        setNewUser("");
        setNewPass("");
        setNewRole("user");
        setShowAdd(false);
        await fetchUsers();
      } else {
        setAddError(data.error || "创建失败");
      }
    } catch {
      setAddError("网络错误");
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (username: string) => {
    if (!window.confirm(`确定要删除用户 "${username}" 吗？\n该用户的所有文件将保留在服务器上。`)) return;
    setDeleting(username);
    try {
      const token = localStorage.getItem("dcloud-token");
      const res = await fetch(`/api/users?username=${encodeURIComponent(username)}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (data.ok) {
        await fetchUsers();
      } else {
        setError(data.error || "删除失败");
        setTimeout(() => setError(""), 3000);
      }
    } catch {
      setError("网络错误");
      setTimeout(() => setError(""), 3000);
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex items-center gap-3 text-muted text-[13px]">
          <svg width="16" height="16" viewBox="0 0 256 256" fill="currentColor" className="animate-spin">
            <path d="M224,128a96,96,0,0,1-94.71,96H128A95.38,95.38,0,0,1,62.1,197.8a8,8,0,0,1,11-11.63A80,80,0,0,0,128,208h1.29A80,80,0,0,0,208,128c0-2.62-.13-5.24-.38-7.82L190.64,137a8,8,0,0,1-11.27-11.34l32-31.82a8,8,0,0,1,11.26,0l32,31.82A8,8,0,0,1,249,135.27a8,8,0,0,1-5.65,2.33,8,8,0,0,1-5.62-2.33l-17-16.88C221.2,121.28,224,124.39,224,128ZM128,48h-1.29A79.91,79.91,0,0,0,50.31,82.6a8,8,0,0,0,11,11.63A64,64,0,0,1,126.71,64H128a64.07,64.07,0,0,1,63.64,58.11l-17-16.88a8,8,0,1,0-11.27,11.34l32,31.82a8,8,0,0,0,11.26,0l32-31.82a8,8,0,0,0-11.27-11.34l-17,16.88C210.72,100.16,174.1,48,128,48Z"/>
          </svg>
          加载中...
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-semibold tracking-tight text-foreground flex items-center gap-2">
            <Shield size={22} weight="fill" className="text-accent" />
            用户管理
          </h2>
          <p className="text-[12px] text-muted mt-1">
            共 {users.length} 个用户 — 添加和删除即时生效，无需重启
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => { setShowAdd(true); setAddError(""); }}
          className="flex items-center gap-2 h-[42px] px-5 rounded-[14px] bg-accent text-white text-[13px] font-semibold
            shadow-[0_4px_14px_-4px_rgba(0,102,255,0.35)] hover:shadow-[0_6px_20px_-4px_rgba(0,102,255,0.45)]
            transition-shadow duration-200"
        >
          <Plus size={16} weight="bold" />
          添加用户
        </motion.button>
      </div>

      {/* Error banner */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-4 px-4 py-3 rounded-2xl bg-red-50 border border-red-100 text-[13px] text-red-600 font-medium"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add user form */}
      <AnimatePresence>
        {showAdd && (
          <motion.form
            onSubmit={handleAdd}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-5 overflow-hidden"
          >
            <div className="bg-surface border border-border rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[14px] font-semibold text-foreground">新建用户</span>
                <button type="button" onClick={() => setShowAdd(false)} className="p-1 rounded-lg hover:bg-zinc-100 text-muted hover:text-foreground transition-colors">
                  <X size={16} weight="bold" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-muted mb-1.5">用户名</label>
                  <input
                    type="text"
                    value={newUser}
                    onChange={(e) => { setNewUser(e.target.value); setAddError(""); }}
                    placeholder="输入用户名"
                    autoFocus
                    className="w-full h-[42px] px-3.5 rounded-[12px] border border-border text-[13px] text-foreground
                      placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-accent/15 focus:border-accent/30
                      transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted mb-1.5">密码</label>
                  <input
                    type="text"
                    value={newPass}
                    onChange={(e) => { setNewPass(e.target.value); setAddError(""); }}
                    placeholder="至少 4 位"
                    className="w-full h-[42px] px-3.5 rounded-[12px] border border-border text-[13px] text-foreground
                      placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-accent/15 focus:border-accent/30
                      transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted mb-1.5">角色</label>
                  <div className="flex items-center gap-2 h-[42px]">
                    {(["user", "admin"] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setNewRole(r)}
                        className={`flex-1 h-full rounded-[12px] text-[13px] font-medium transition-all border
                          ${newRole === r
                            ? "bg-accent-soft border-accent/30 text-accent"
                            : "border-border text-muted hover:text-foreground hover:border-zinc-300"
                          }`}
                      >
                        {r === "admin" ? "管理员" : "普通用户"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {addError && (
                <p className="text-[12px] text-red-500 mt-3 font-medium">{addError}</p>
              )}
              <div className="flex items-center gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="h-10 px-5 rounded-[12px] border border-border text-[13px] text-muted hover:text-foreground hover:bg-zinc-50 transition-all"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="h-10 px-5 rounded-[12px] bg-accent text-white text-[13px] font-semibold
                    shadow-[0_4px_14px_-4px_rgba(0,102,255,0.35)] hover:shadow-[0_6px_20px_-4px_rgba(0,102,255,0.45)]
                    transition-all disabled:opacity-60 flex items-center gap-2"
                >
                  <Check size={15} weight="bold" />
                  {adding ? "创建中..." : "确认创建"}
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* User list */}
      <div className="bg-surface border border-border rounded-2xl overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-[1fr_auto_auto_auto] md:grid-cols-[1fr_80px_130px_42px_56px] gap-2 md:gap-4 items-center px-3 md:px-5 py-3 bg-zinc-50 border-b border-border">
          <span className="text-[11px] font-semibold text-muted uppercase tracking-wider">用户名</span>
          <span className="text-[11px] font-semibold text-muted uppercase tracking-wider text-center">角色</span>
          <span className="text-[11px] font-semibold text-muted uppercase tracking-wider hidden sm:block text-center">创建时间</span>
          <span className="text-[11px] font-semibold text-muted uppercase tracking-wider text-center w-[42px]">密码</span>
          <span className="text-[11px] font-semibold text-muted uppercase tracking-wider text-center w-[56px]">删除</span>
        </div>

        {users.length === 0 ? (
          <div className="py-16 text-center text-muted text-[13px]">暂无用户数据</div>
        ) : (
          <AnimatePresence>
            {users.map((user) => (
              <motion.div
                key={user.username}
                initial={{ opacity: 1 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-[1fr_auto_auto_auto] md:grid-cols-[1fr_80px_130px_42px_56px] gap-2 md:gap-4 items-center px-3 md:px-5 py-3 border-b border-border/60 last:border-b-0 hover:bg-zinc-50/50 transition-colors"
              >
                {/* 用户名 */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-7 h-7 md:w-8 md:h-8 rounded-[10px] flex items-center justify-center shrink-0 ${user.role === "admin" ? "bg-accent-soft text-accent" : "bg-zinc-100 text-zinc-500"}`}>
                    <User size={14} weight="fill" />
                  </div>
                  <div className="min-w-0 flex items-center gap-1.5">
                    <span className="text-[13px] font-medium text-foreground truncate">{user.username}</span>
                    {user.username === "admin" && (
                      <span className="text-[10px] text-accent font-medium bg-accent-soft/50 px-1.5 py-0.5 rounded-md shrink-0">系统</span>
                    )}
                  </div>
                </div>

                {/* 角色 */}
                <span className={`text-[12px] font-medium text-center ${user.role === "admin" ? "text-accent" : "text-muted"}`}>
                  {user.role === "admin" ? "管理员" : "用户"}
                </span>

                {/* 创建时间 */}
                <span className="text-[12px] text-muted font-mono text-center hidden sm:block">
                  {new Date(user.createdAt).toLocaleDateString("zh-CN")}
                </span>

                {/* 重置密码 */}
                <div className="flex justify-center w-[42px]">
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={() => setResetPwdUser(user.username)}
                    className="p-1.5 rounded-lg text-muted/60 hover:text-accent hover:bg-accent-soft/30 transition-all"
                    title="重置密码"
                  >
                    <Key size={15} weight="bold" />
                  </motion.button>
                </div>

                {/* 删除 */}
                <div className="flex justify-center w-[56px]">
                  {user.username !== "admin" ? (
                    <motion.button
                      whileTap={{ scale: 0.85 }}
                      onClick={() => handleDelete(user.username)}
                      disabled={deleting === user.username}
                      className="p-1.5 rounded-lg text-muted/60 hover:text-red-500 hover:bg-red-50 transition-all disabled:opacity-30"
                      title="删除用户"
                    >
                      {deleting === user.username ? (
                        <svg width="14" height="14" viewBox="0 0 256 256" fill="currentColor" className="animate-spin">
                          <path d="M224,128a96,96,0,0,1-94.71,96H128A95.38,95.38,0,0,1,62.1,197.8a8,8,0,0,1,11-11.63A80,80,0,0,0,128,208h1.29A80,80,0,0,0,208,128c0-2.62-.13-5.24-.38-7.82L190.64,137a8,8,0,0,1-11.27-11.34l32-31.82a8,8,0,0,1,11.26,0l32,31.82A8,8,0,0,1,249,135.27a8,8,0,0,1-5.65,2.33,8,8,0,0,1-5.62-2.33l-17-16.88C221.2,121.28,224,124.39,224,128ZM128,48h-1.29A79.91,79.91,0,0,0,50.31,82.6a8,8,0,0,0,11,11.63A64,64,0,0,1,126.71,64H128a64.07,64.07,0,0,1,63.64,58.11l-17-16.88a8,8,0,1,0-11.27,11.34l32,31.82a8,8,0,0,0,11.26,0l32-31.82a8,8,0,0,0-11.27-11.34l-17,16.88C210.72,100.16,174.1,48,128,48Z"/>
                        </svg>
                      ) : (
                        <Trash size={15} weight="bold" />
                      )}
                    </motion.button>
                  ) : (
                    <span className="text-[10px] text-muted/40">—</span>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Info */}
      <div className="mt-5 flex items-center gap-2 px-1">
        <div className="flex items-center gap-1.5 text-[11px] text-muted">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
          用户数据存储在 <code className="text-[11px] bg-zinc-100 px-1 py-0.5 rounded">data/users.json</code>，操作即时生效
        </div>
      </div>

      {/* Password reset dialog */}
      <PasswordDialog
        isOpen={resetPwdUser !== null}
        onClose={() => setResetPwdUser(null)}
        targetUser={resetPwdUser || undefined}
      />
    </div>
  );
}