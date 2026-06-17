"use client";

import { X, Warning, Download, Trash } from "@phosphor-icons/react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useCallback } from "react";

interface ConfirmDetail {
  title: string;
  message: string;
  fileSize?: string;
  variant?: "default" | "danger";
  onConfirm: () => void;
}

export default function ConfirmDialog() {
  const [detail, setDetail] = useState<ConfirmDetail | null>(null);

  const open = useCallback((d: ConfirmDetail) => setDetail(d), []);

  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent).detail as ConfirmDetail;
      if (d) open({ ...d, variant: "default" });
    };
    const deleteHandler = (e: Event) => {
      const d = (e as CustomEvent).detail as ConfirmDetail;
      if (d) open({ ...d, variant: "danger" });
    };
    window.addEventListener("confirm-download", handler);
    window.addEventListener("confirm-delete", deleteHandler);
    return () => {
      window.removeEventListener("confirm-download", handler);
      window.removeEventListener("confirm-delete", deleteHandler);
    };
  }, [open]);

  const isDanger = detail?.variant === "danger";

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
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-5 ${
              isDanger ? "bg-red-50 dark:bg-red-950/40" : "bg-accent-soft"
            }`}>
              {isDanger ? (
                <Trash size={22} weight="bold" className="text-red-500" />
              ) : (
                <Download size={22} weight="bold" className="text-accent" />
              )}
            </div>

            <h3 className="text-[16px] font-semibold text-foreground tracking-tight">{detail.title}</h3>
            <p className="text-[13px] text-muted mt-2 leading-relaxed">{detail.message}</p>
            {detail.fileSize && (
              <span className="inline-block mt-2 text-[11px] font-mono text-muted/70 bg-zinc-50 dark:bg-zinc-800 px-2 py-0.5 rounded-lg">{detail.fileSize}</span>
            )}

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => setDetail(null)}
                className="flex-1 h-11 rounded-[14px] border border-border text-[13px] font-medium text-muted hover:text-foreground hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all"
              >
                取消
              </button>
              <button
                onClick={() => { detail.onConfirm(); setDetail(null); }}
                className={`flex-1 h-11 rounded-[14px] text-white text-[13px] font-semibold transition-all shadow-sm hover:shadow-md ${
                  isDanger
                    ? "bg-red-500 shadow-red-200 hover:bg-red-600"
                    : "bg-accent shadow-[0_4px_14px_-4px_rgba(0,102,255,0.3)] hover:shadow-[0_6px_18px_-4px_rgba(0,102,255,0.4)]"
                }`}
              >
                {isDanger ? "确认删除" : "确认下载"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
