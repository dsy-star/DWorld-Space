"use client";

import {
  MagnifyingGlass, Funnel, List, SquaresFour, Upload, Plus,
  ArrowUp, House, CaretRight, ArrowsClockwise, X,
} from "@phosphor-icons/react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect } from "react";
import type { FilterType } from "@/lib/types";

interface ToolbarProps {
  viewMode: "list" | "grid";
  onViewChange: (mode: "list" | "grid") => void;
  currentPath: string;
  onNavigateUp: () => void;
  onNavigateTo: (path: string) => void;
  onRefresh: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filterType: FilterType;
  onFilterChange: (f: FilterType) => void;
}

const filterOptions: { value: FilterType; label: string }[] = [
  { value: "all", label: "全部类型" },
  { value: "folder", label: "文件夹" },
  { value: "document", label: "文档" },
  { value: "image", label: "图片" },
  { value: "archive", label: "压缩包" },
];

export default function Toolbar({
  viewMode, onViewChange, currentPath, onNavigateUp, onNavigateTo, onRefresh,
  searchQuery, onSearchChange, filterType, onFilterChange,
}: ToolbarProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const handleNewFolder = () => {
    window.dispatchEvent(new CustomEvent("new-folder", {
      detail: { currentPath, onCreated: onRefresh },
    }));
  };

  const handleUploadClick = () => fileInputRef.current?.click();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    for (let i = 0; i < files.length; i++) {
      const fd = new FormData();
      fd.append("file", files[i]);
      fd.append("path", currentPath);
      try { const tk = localStorage.getItem("dcloud-token"); await fetch("/api/upload", { method: "POST", body: fd, headers: { Authorization: "Bearer " + tk } }); } catch { /* ignore */ }
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    onRefresh();
  };

  const pathParts = currentPath ? currentPath.split("/") : [];

  return (
    <div className="border-b border-border/40 shrink-0">
      <input ref={fileInputRef} type="file" multiple onChange={handleFileChange} className="hidden" />

      {/* Breadcrumb */}
      <div className="px-4 md:px-10 pt-4 pb-3 flex items-center gap-2 text-[12px] text-muted">
        <button onClick={() => onNavigateTo("")} className="p-1 rounded-md hover:bg-zinc-100 hover:text-foreground transition-colors" title="根目录">
          <House size={15} weight="bold" />
        </button>
        <CaretRight size={10} weight="bold" className="text-border" />
        {pathParts.length === 0 ? (
          <span className="text-foreground font-medium">根目录</span>
        ) : (
          <>
            {pathParts.map((part, i) => {
              const isLast = i === pathParts.length - 1;
              const clickPath = pathParts.slice(0, i + 1).join("/");
              return (
                <span key={i} className="flex items-center gap-2">
                  <button
                    onClick={() => onNavigateTo(clickPath)}
                    className={`hover:text-foreground transition-colors ${isLast ? "text-foreground font-medium cursor-default" : "cursor-pointer"}`}
                  >
                    {part}
                  </button>
                  {!isLast && <CaretRight size={10} weight="bold" className="text-border" />}
                </span>
              );
            })}
            <button onClick={onNavigateUp} className="ml-2 p-1 rounded-md hover:bg-zinc-100 hover:text-foreground transition-colors" title="返回上级">
              <ArrowUp size={14} weight="bold" />
            </button>
          </>
        )}
        <button onClick={onRefresh} className="ml-auto p-1 rounded-md hover:bg-zinc-100 hover:text-foreground transition-colors" title="刷新">
          <ArrowsClockwise size={14} weight="bold" />
        </button>
      </div>

      {/* Toolbar */}
      <div className="px-4 md:px-10 pb-4 flex items-center gap-2 md:gap-3">
        {/* Search */}
        <div className="flex-1 relative max-w-lg">
          <MagnifyingGlass size={17} weight="bold" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="搜索文件名..."
            className="w-full h-[42px] pl-10 pr-10 rounded-[14px] bg-surface border border-border text-[13px]
              placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/15 focus:border-accent/30
              transition-all duration-200"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground p-1 transition-colors"
            >
              <X size={14} weight="bold" />
            </button>
          )}
        </div>

        {/* View toggle */}
        <div className="flex items-center bg-surface border border-border rounded-[14px] p-[3px]">
          <button
            onClick={() => onViewChange("list")}
            className={`p-2 rounded-[11px] transition-all duration-200 ${viewMode === "list" ? "bg-accent text-white shadow-sm" : "text-muted hover:text-foreground"}`}
          >
            <List size={16} weight="bold" />
          </button>
          <button
            onClick={() => onViewChange("grid")}
            className={`p-2 rounded-[11px] transition-all duration-200 ${viewMode === "grid" ? "bg-accent text-white shadow-sm" : "text-muted hover:text-foreground"}`}
          >
            <SquaresFour size={16} weight="bold" />
          </button>
        </div>

        {/* Filter dropdown */}
        <div className="relative" ref={filterRef}>
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className={`flex items-center gap-2 h-[42px] px-4 rounded-[14px] border text-[13px] transition-all duration-150 ${
              filterType !== "all"
                ? "border-accent/40 bg-accent-soft/30 text-accent font-medium"
                : "border-border text-muted hover:text-foreground hover:border-zinc-300"
            }`}
          >
            <Funnel size={15} weight={filterType !== "all" ? "fill" : "bold"} className="shrink-0" /><span className="hidden sm:inline text-[12px] font-medium">{filterOptions.find((o) => o.value === filterType)?.label || "筛选"}</span>
          </button>
          <AnimatePresence>
            {filterOpen && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full left-0 mt-2 w-40 bg-surface border border-border rounded-2xl shadow-[0_12px_32px_-12px_rgba(0,0,0,0.12)] p-1.5 z-30"
              >
                {filterOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => { onFilterChange(opt.value); setFilterOpen(false); }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-[13px] transition-all ${
                      filterType === opt.value
                        ? "bg-accent-soft text-accent font-medium"
                        : "text-foreground hover:bg-zinc-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex-1" />

        {/* Upload */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleUploadClick}
          disabled={uploading}
          className="flex items-center gap-2 h-[42px] px-5 rounded-[14px] bg-accent text-white text-[13px] font-semibold
            shadow-[0_4px_14px_-4px_rgba(0,102,255,0.35)] hover:shadow-[0_6px_20px_-4px_rgba(0,102,255,0.45)]
            transition-shadow duration-200 disabled:opacity-60"
        >
          <Upload size={16} weight="bold" />
          <span>{uploading ? "上传中..." : "上传"}</span>
        </motion.button>

        {/* New folder */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleNewFolder}
          className="flex items-center gap-2 h-[42px] px-5 rounded-[14px] border border-border text-[13px] font-semibold
            text-foreground hover:bg-surface transition-colors duration-150"
        >
          <Plus size={16} weight="bold" />
          <span className="hidden md:inline">新建文件夹</span>
        </motion.button>
      </div>
    </div>
  );
}

