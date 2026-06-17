"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { motion } from "framer-motion";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, total, pageSize, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  // Generate page numbers to display
  const pages: (number | "...")[] = [];
  const maxVisible = 7;
  if (totalPages <= maxVisible) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("...");
    const startP = Math.max(2, page - 1);
    const endP = Math.min(totalPages - 1, page + 1);
    for (let i = startP; i <= endP; i++) pages.push(i);
    if (page < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  return (
    <div className="flex items-center justify-between px-10 py-4 border-t border-border/40">
      <span className="text-[11px] text-muted">
        {start}-{end} / 共 {total} 项
      </span>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        >
          <CaretLeft size={15} weight="bold" />
        </button>

        {pages.map((p, i) =>
          p === "..." ? (
            <span key={`dots-${i}`} className="w-8 text-center text-[12px] text-muted">
              ...
            </span>
          ) : (
            <motion.button
              key={p}
              whileTap={{ scale: 0.9 }}
              onClick={() => onPageChange(p as number)}
              className={`w-8 h-8 rounded-lg text-[12px] font-medium transition-all ${
                p === page
                  ? "bg-accent text-white shadow-sm"
                  : "text-muted hover:text-foreground hover:bg-zinc-100"
              }`}
            >
              {p}
            </motion.button>
          )
        )}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        >
          <CaretRight size={15} weight="bold" />
        </button>
      </div>
    </div>
  );
}
