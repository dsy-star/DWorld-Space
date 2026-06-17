"use client";

import {
  Cloud, HardDrive, Star, Trash, Users, ArrowLeft,
  Clock, SignOut, X, LockKey,
} from "@phosphor-icons/react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { getStarredCount } from "@/lib/starred";
import type { SpecialView } from "@/lib/types";
import { useIsMobile } from "@/lib/useIsMobile";
import PasswordDialog from "@/components/PasswordDialog";
import ThemeToggle from "@/components/ThemeToggle";

interface RecentFile {
  name: string; path: string; parentPath: string;
}

const STORAGE_KEY = "dcloud-recent-files";
const MAX_RECENT = 3;

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  showStarred: boolean;
  showTrash: boolean;
  showUsers: boolean;
  role: string;
  hideLogout?: boolean;
  backHref?: string;
  backLabel?: string;
  onShowSpecial: (v: SpecialView) => void;
}

export default function Sidebar({ onNavigate, onLogout, showStarred, showTrash, showUsers, role, hideLogout, backHref, backLabel, onShowSpecial, isOpen, onClose }: SidebarProps) {
  const isMobile = useIsMobile();
  const [recentFiles, setRecentFiles] = useState<RecentFile[]>([]);
  const [starredCount, setStarredCount] = useState(0);
  const [username, setUsername] = useState("");
  const [showPwdDialog, setShowPwdDialog] = useState(false);

  useEffect(() => {
    setUsername(localStorage.getItem("dcloud-user") || "");
  }, []);

  useEffect(() => {
    try { const s = localStorage.getItem(STORAGE_KEY); if (s) setRecentFiles(JSON.parse(s)); } catch { /* ignore */ }
    setStarredCount(getStarredCount());
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent).detail as RecentFile & { isDirectory?: boolean };
      if (d.isDirectory) return;
      setRecentFiles((prev) => {
        const f = prev.filter((x) => x.path !== d.path);
        const u = [{ name: d.name, path: d.path, parentPath: d.parentPath }, ...f].slice(0, MAX_RECENT);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(u)); } catch { /* ignore */ }
        return u;
      });
    };
    window.addEventListener("file-opened", handler);
    return () => window.removeEventListener("file-opened", handler);
  }, []);

  useEffect(() => {
    const handler = () => setStarredCount(getStarredCount());
    window.addEventListener("starred-changed", handler);
    window.addEventListener("trash-changed", handler);
    return () => {
      window.removeEventListener("starred-changed", handler);
      window.removeEventListener("trash-changed", handler);
    };
  }, []);

  const handleRecentClick = (file: RecentFile) => {
    onNavigate(file.parentPath);
    onClose?.();
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent("preview", { detail: { path: file.path, name: file.name, type: "document" } }));
    }, 300);
  };

  const isSpecial = showStarred || showTrash || showUsers;

  const sidebarContent = (
    <aside className={`${isMobile ? "w-[260px]" : "w-[252px]"} shrink-0 h-full bg-sidebar flex flex-col select-none`}>
      {isMobile && (
        <div className="flex items-center justify-between px-5 pt-7 pb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-accent flex items-center justify-center shadow-[0_0_16px_-4px_rgba(0,102,255,0.4)]">
              <Cloud size={18} weight="fill" className="text-white" />
            </div>
            <span className="text-white font-bold text-lg tracking-tight">DCloud</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-sidebar-text hover:text-white hover:bg-sidebar-hover transition-all">
            <X size={20} weight="bold" />
          </button>
        </div>
      )}
      {!isMobile && (
        <div className="px-5 pt-7 pb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-accent flex items-center justify-center shadow-[0_0_16px_-4px_rgba(0,102,255,0.4)]">
              <Cloud size={18} weight="fill" className="text-white" />
            </div>
            <span className="text-white font-bold text-lg tracking-tight">DCloud</span>
          </div>
        </div>
      )}      {!isMobile && backHref && (
        <div className="px-5 pb-2">
          <a
            href={backHref}
            className="flex items-center gap-2 text-sidebar-text hover:text-white text-[12px] font-medium transition-colors py-1.5 px-2 -ml-2 rounded-lg hover:bg-sidebar-hover/50 w-fit"
          >
            <ArrowLeft size={14} weight="bold" />
            <span>{backLabel || "返回仪表盘"}</span>
          </a>
        </div>
      )}

      <nav className="flex-1 px-3 overflow-y-auto">
        <span className="text-sidebar-text text-[10px] font-semibold uppercase tracking-[0.15em] px-3 mb-2 block">菜单</span>
        <ul className="space-y-0.5">
          {[
            { id: "drive", label: "我的网盘", icon: HardDrive },
            { id: "starred", label: "收藏", icon: Star, count: starredCount },
            { id: "trash", label: "回收站", icon: Trash },
          ].concat(role === "admin" ? [{ id: "users", label: "用户管理", icon: Users }] : []).map((item) => {
            const active = item.id === "starred" ? showStarred : item.id === "trash" ? showTrash : item.id === "users" ? showUsers : !isSpecial;
            return (
              <motion.li key={item.id} whileHover={{ x: 3 }} transition={{ type: "spring", stiffness: 400, damping: 25 }}>
                <button
                  onClick={() => {
                    if (item.id === "starred") onShowSpecial(showStarred ? "none" : "starred");
                    else if (item.id === "trash") onShowSpecial(showTrash ? "none" : "trash");
                    else if (item.id === "users") onShowSpecial(showUsers ? "none" : "users");
                    else onShowSpecial("none");
                    onClose?.();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                    active ? "bg-sidebar-hover text-white" : "text-sidebar-text hover:text-white hover:bg-sidebar-hover/50"
                  }`}
                >
                  <item.icon size={19} weight={active ? "fill" : "regular"} className={active ? "text-accent" : ""} />
                  <span>{item.label}</span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="ml-auto text-[10px] font-medium text-sidebar-text bg-sidebar-hover px-1.5 py-0.5 rounded-md">{item.count}</span>
                  )}
                </button>
              </motion.li>
            );
          })}
        </ul>

        {recentFiles.length > 0 && (
          <div className="mt-8">
            <span className="text-sidebar-text text-[10px] font-semibold uppercase tracking-[0.15em] px-3 mb-2 block">最近</span>
            <ul className="space-y-0.5">
              {recentFiles.map((file) => (
                <motion.li key={file.path} whileHover={{ x: 3 }} transition={{ type: "spring", stiffness: 400, damping: 25 }}>
                  <button onClick={() => handleRecentClick(file)} className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] text-sidebar-text hover:text-white hover:bg-sidebar-hover/50 transition-all">
                    <Clock size={15} weight="regular" />
                    <span className="truncate text-left">{file.name}</span>
                  </button>
                </motion.li>
              ))}
            </ul>
          </div>
        )}
      </nav>

      {/* Storage bar + Theme toggle */}
      <div className="px-4 pb-3">
        <div className="flex items-center gap-2">
          <div className="bg-sidebar-hover rounded-2xl p-4 flex-1">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-sidebar-text text-[10px] font-semibold uppercase tracking-[0.15em]">存储空间</span>
              <span className="text-white text-[11px] font-medium font-mono">6.4 / 15 GB</span>
            </div>
            <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
              <motion.div className="h-full bg-accent rounded-full" initial={{ width: 0 }} animate={{ width: "43%" }} transition={{ duration: 1.5, ease: "easeOut", delay: 0.3 }} />
            </div>
          </div>
          <ThemeToggle className="text-sidebar-text hover:text-white hover:bg-sidebar-hover shrink-0" />
        </div>
      </div>

      {/* User area */}
      <div className="px-4 pb-7">
        <div className="group/user flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-sidebar-hover/50 transition-colors cursor-pointer"
          onClick={() => setShowPwdDialog(true)}>
          <div className="w-7 h-7 rounded-full bg-zinc-700 flex items-center justify-center text-white text-[11px] font-semibold group-hover/user:ring-2 group-hover/user:ring-accent/50 transition-all">
            {username ? username.charAt(0).toUpperCase() : "?"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-[13px] font-medium truncate">{username || "用户"}</div>
            <div className="text-sidebar-text text-[11px] flex items-center gap-1">
              <LockKey size={10} weight="bold" />
              <span className="truncate">点击修改密码</span>
            </div>
          </div>
          {!hideLogout && (
          <button onClick={(e) => { e.stopPropagation(); onLogout(); }} className="p-1.5 rounded-lg hover:bg-sidebar-hover text-sidebar-text hover:text-red-400 transition-all" title="退出登录">
            <SignOut size={15} weight="bold" />
          </button>
          )}
        </div>
      </div>
      <PasswordDialog isOpen={showPwdDialog} onClose={() => setShowPwdDialog(false)} />
    </aside>
  );

  if (isMobile) {
    return (
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/40"
              onClick={onClose}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed left-0 top-0 z-50 h-full"
            >
              {sidebarContent}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    );
  }

  return sidebarContent;
}