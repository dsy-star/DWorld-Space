"use client";

import { FolderPlus, X } from "@phosphor-icons/react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useCallback, useRef } from "react";

interface DialogDetail {
  currentPath: string;
  onCreated: () => void;
}

export default function NewFolderDialog() {
  const [detail, setDetail] = useState<DialogDetail | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const open = useCallback((d: DialogDetail) => {
    setDetail(d);
    setName("");
    setError("");
    // Focus after animation
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent).detail as DialogDetail;
      if (d) open(d);
    };
    window.addEventListener("new-folder", handler);
    return () => window.removeEventListener("new-folder", handler);
  }, [open]);

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("请输入文件夹名称");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("dcloud-token");
      const res = await fetch("/api/folders", {
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        method: "POST",
        body: JSON.stringify({ path: detail?.currentPath || "", name: trimmed }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        detail?.onCreated();
        setDetail(null);
      }
    } catch {
      setError("创建失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleCreate();
    if (e.key === "Escape") setDetail(null);
  };

  return (
    <AnimatePresence>
      {detail && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/35 backdrop-blur-sm p-6"
          onClick={() => setDetail(null)}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 16 }}
            transition={{ type: "spring", stiffness: 350, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface rounded-[1.75rem] shadow-[0_20px_60px_-16px_rgba(0,0,0,0.15)] max-w-sm w-full p-7"
          >
            {/* Icon */}
            <div className="w-12 h-12 rounded-2xl bg-accent-soft flex items-center justify-center mb-5">
              <FolderPlus size={22} weight="bold" className="text-accent" />
            </div>

            {/* Title */}
            <h3 className="text-[16px] font-semibold text-foreground tracking-tight">
              新建文件夹
            </h3>
            <p className="text-[12px] text-muted mt-1">
              在{detail.currentPath ? ` "${detail.currentPath.split("/").pop()}"` : " 根目录"}中创建
            </p>

            {/* Input */}
            <div className="mt-5">
              <input
                ref={inputRef}
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(""); }}
                onKeyDown={handleKeyDown}
                placeholder="文件夹名称"
                className="w-full h-11 px-4 rounded-[14px] border border-border text-[13px] text-foreground
                  placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/15 focus:border-accent/30
                  transition-all duration-200"
              />
              {error && (
                <p className="text-[11px] text-red-500 mt-1.5 ml-1">{error}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 mt-5">
              <button
                onClick={() => setDetail(null)}
                className="flex-1 h-11 rounded-[14px] border border-border text-[13px] font-medium text-muted
                  hover:text-foreground hover:bg-zinc-50 transition-all duration-150"
              >
                取消
              </button>
              <button
                onClick={handleCreate}
                disabled={loading}
                className="flex-1 h-11 rounded-[14px] bg-accent text-white text-[13px] font-semibold
                  shadow-[0_4px_14px_-4px_rgba(0,102,255,0.3)] hover:shadow-[0_6px_18px_-4px_rgba(0,102,255,0.4)]
                  transition-all duration-150 disabled:opacity-50"
              >
                {loading ? "创建中..." : "创建"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}


