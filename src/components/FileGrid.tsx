"use client";

import {
  FileText, Image, File, Folder, DotsThree, CaretUp, CaretDown,
  Star as StarIcon, Download, Eye, Trash, ArrowCounterClockwise,
} from "@phosphor-icons/react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Pagination from "@/components/Pagination";
import { toggleStarred, getStarred, isStarred, StarredFile } from "@/lib/starred";
import type { FilterType, SpecialView } from "@/lib/types";

interface ApiFile {
  name: string; type: "document" | "image" | "folder" | "archive";
  size: string | null; rawSize: number; modified: string; rawModified?: string; path: string; isDirectory: boolean;
}

interface TrashFile extends ApiFile { originalPath?: string; }

const typeConfig: Record<string, { icon: typeof File; bg: string; fg: string }> = {
  document: { icon: FileText, bg: "bg-blue-50", fg: "text-blue-600" },
  image: { icon: Image, bg: "bg-emerald-50", fg: "text-emerald-600" },
  folder: { icon: Folder, bg: "bg-amber-50", fg: "text-amber-600" },
  archive: { icon: File, bg: "bg-zinc-100", fg: "text-zinc-600" },
};

const ROW_HEIGHT = 54; const HEADER_HEIGHT = 100; const PADDING = 80;

interface FileGridProps {
  currentPath: string; onNavigate: (p: string) => void; refreshKey: number;
  viewMode: "list" | "grid"; searchQuery: string; filterType: FilterType;
  specialView: SpecialView; onRefresh: () => void;
}

export default function FileGrid(p: FileGridProps) {
  const { currentPath, onNavigate, refreshKey, viewMode, searchQuery, filterType, specialView, onRefresh } = p;
  const [files, setFiles] = useState<ApiFile[]>([]);
  const [specialFiles, setSpecialFiles] = useState<StarredFile[] | TrashFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"name" | "size" | "date">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [starredSet, setStarredSet] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const isSpecial = specialView !== "none";
  const isTrash = specialView === "trash";

  const refreshStarred = useCallback(() => setStarredSet(new Set(getStarred().map((f) => f.path))), []);

  const calcPageSize = useCallback(() => {
    const h = window.innerHeight;
    const toolbarH = isSpecial ? 0 : 120;
    const uploadH = isSpecial ? 0 : 52;
    const avail = h - toolbarH - uploadH - 56 - HEADER_HEIGHT - PADDING;
    if (viewMode === "grid") {
      const cols = Math.max(2, Math.floor((window.innerWidth - 260) / 180));
      setPageSize(Math.max(4, Math.floor(avail / 150) * cols));
    } else setPageSize(Math.max(5, Math.floor(avail / ROW_HEIGHT)));
  }, [viewMode, isSpecial]);

  useEffect(() => { calcPageSize(); window.addEventListener("resize", calcPageSize); return () => window.removeEventListener("resize", calcPageSize); }, [calcPageSize]);

  // Fetch normal files
  const fetchFiles = useCallback(async () => {
    if (isSpecial) return;
    setLoading(true);
    try {
      const pr = new URLSearchParams();
      if (currentPath) pr.set("path", currentPath);
      pr.set("page", String(page)); pr.set("pageSize", String(pageSize));
      const tk = localStorage.getItem("dcloud-token"); const r = await fetch(`/api/files?${pr}`, { headers: { Authorization: "Bearer " + tk } });
      const d = await r.json();
      if (d.files) { setFiles(d.files); setTotal(d.total || 0); setTotalPages(d.totalPages || 1); }
    } catch { setFiles([]); } finally { setLoading(false); }
  }, [currentPath, page, pageSize, isSpecial]);

  useEffect(() => { fetchFiles(); }, [fetchFiles, refreshKey]);
  useEffect(() => { setPage(1); }, [currentPath, specialView]);
  useEffect(() => { refreshStarred(); }, [refreshKey]);

  // Load special views
  useEffect(() => {
    if (specialView === "starred") {
      setLoading(true);
      const all = getStarred();
      setSpecialFiles(all); setTotal(all.length); setTotalPages(1); setPage(1);
      setLoading(false);
    } else if (specialView === "trash") {
      setLoading(true);
      fetch("/api/trash", { headers: { Authorization: "Bearer " + localStorage.getItem("dcloud-token") } }).then((r) => r.json()).then((d) => {
        setSpecialFiles(d.files || []); setTotal(d.total || 0); setTotalPages(1); setPage(1);
      }).catch(() => setSpecialFiles([])).finally(() => setLoading(false));
    }
  }, [specialView, refreshKey]);

  const handleToggleStar = (e: React.MouseEvent, file: { name: string; path: string; type: string; size: string | null; modified: string }, parentPath: string) => {
    e.stopPropagation();
    const result = toggleStarred({ name: file.name, path: file.path, type: file.type, parentPath, size: file.size, modified: file.modified });
    refreshStarred();
    window.dispatchEvent(new CustomEvent("starred-changed"));
    if (specialView === "starred" && !result) {
      setSpecialFiles((prev) => (prev as StarredFile[]).filter((f) => f.path !== file.path));
      setTotal((t) => t - 1);
    }
  };

  // Trash actions
  const handleDelete = (e: React.MouseEvent, file: ApiFile) => {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent("confirm-delete", {
      detail: {
        title: "移到回收站",
        message: `确定要将 "${file.name}" 移到回收站吗？`,
        fileSize: file.size || undefined,
        onConfirm: async () => {
          const tk2 = localStorage.getItem("dcloud-token"); await fetch("/api/trash", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tk2 },
            body: JSON.stringify({ filePath: file.path, isDirectory: file.isDirectory }),
          });
          window.dispatchEvent(new CustomEvent("trash-changed"));
          onRefresh();
        },
      },
    }));
  };

  const handleRestore = async (e: React.MouseEvent, file: TrashFile) => {
    e.stopPropagation();
    const tk3 = localStorage.getItem("dcloud-token"); await fetch("/api/trash", { method: "PUT", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tk3 },
      body: JSON.stringify({ trashPath: file.path }),
    });
    setSpecialFiles((prev) => (prev as TrashFile[]).filter((f) => f.path !== file.path));
    setTotal((t) => t - 1);
    window.dispatchEvent(new CustomEvent("trash-changed"));
    onRefresh();
  };

  const handlePermanentDelete = (e: React.MouseEvent, file: TrashFile) => {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent("confirm-delete", {
      detail: {
        title: "彻底删除",
        message: `确定要永久删除 "${file.name}" 吗？此操作不可撤销。`,
        onConfirm: async () => {
          const tk4 = localStorage.getItem("dcloud-token"); await fetch("/api/trash", { method: "DELETE", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tk4 },
            body: JSON.stringify({ trashPath: file.path, isDirectory: file.isDirectory }),
          });
          setSpecialFiles((prev) => (prev as TrashFile[]).filter((f) => f.path !== file.path));
          setTotal((t) => t - 1);
          window.dispatchEvent(new CustomEvent("trash-changed"));
        },
      },
    }));
  };

  // Filtering
  const sortArrow = (col: string) => {
    if (sortBy !== col) return null;
    return sortDir === "asc" ? <CaretUp size={10} weight="bold" className="inline ml-0.5" /> : <CaretDown size={10} weight="bold" className="inline ml-0.5" />;
  };

  const handleSort = (col: "name" | "size" | "date") => {
    if (sortBy === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortBy(col); setSortDir(col === "name" ? "asc" : "desc"); }
  };

  const displayFiles = useMemo(() => {
    let result: (ApiFile | TrashFile | (StarredFile & { isDirectory: boolean; rawSize: number }))[];
    if (isSpecial) result = specialFiles.map((f) => ({ ...f, isDirectory: (f as TrashFile).isDirectory || false, rawSize: (f as TrashFile).rawSize || 0 }));
    else result = files;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((f) => f.name.toLowerCase().includes(q));
    }
    if (!isSpecial && filterType !== "all") {
      if (filterType === "folder") result = result.filter((f) => f.isDirectory);
      else result = result.filter((f) => f.type === filterType);
    }
    // Apply sorting
    result.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortBy === "name") {
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
        return a.name.localeCompare(b.name, "zh-CN") * dir;
      }
      if (sortBy === "size") {
        const sa = a.isDirectory ? -1 : (a.rawSize || 0);
        const sb = b.isDirectory ? -1 : (b.rawSize || 0);
        return (sa - sb) * dir;
      }
      if (sortBy === "date") {
        const da = (a as any).rawModified ? new Date((a as any).rawModified).getTime() : 0;
        const db = (b as any).rawModified ? new Date((b as any).rawModified).getTime() : 0;
        return (da - db) * dir;
      }
      return 0;
    });
    return result;
  }, [isSpecial ? specialFiles : files, isSpecial, searchQuery, filterType, sortBy, sortDir]);

  const handleClick = (file: ApiFile | TrashFile | (StarredFile & { isDirectory: boolean; rawSize: number })) => {
    if (isTrash) return; // No preview in trash
    if (file.isDirectory) { onNavigate(file.path); return; }
    setSelectedPath(file.path);
    const pp = file.path.includes("/") ? file.path.substring(0, file.path.lastIndexOf("/")) : "";
    window.dispatchEvent(new CustomEvent("file-opened", { detail: { name: file.name, path: file.path, parentPath: pp, isDirectory: false } }));
    window.dispatchEvent(new CustomEvent("preview", { detail: { path: file.path, name: file.name, type: file.type } }));
  };

  const triggerDl = async (file: { path: string; name: string }) => {
    try {
      const token = localStorage.getItem("dcloud-token");
      const res = await fetch(`/api/download?path=${encodeURIComponent(file.path)}`, {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = file.name; a.click();
      URL.revokeObjectURL(url);
    } catch { /* ignore */ }
  };

  const handleDownload = (e: React.MouseEvent, file: { path: string; name: string; size?: string | null }) => {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent("confirm-download", {
      detail: { title: "确认下载", message: `确定要下载 "${file.name}" 吗？`, fileSize: file.size || undefined, onConfirm: () => triggerDl(file) },
    }));
  };

  const handlePreview = (e: React.MouseEvent, file: { path: string; name: string; type: string }) => {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent("preview", { detail: { path: file.path, name: file.name, type: file.type } }));
  };

  const title = specialView === "starred" ? "收藏" : specialView === "trash" ? "回收站" : (currentPath ? currentPath.split("/").pop() || "根目录" : "全部文件");

  if (loading) {
    return <div className="px-10 pt-12 pb-4"><div className="flex items-center gap-3 text-muted text-[13px]"><svg width="16" height="16" viewBox="0 0 256 256" fill="currentColor" className="animate-spin"><path d="M224,128a96,96,0,0,1-94.71,96H128A95.38,95.38,0,0,1,62.1,197.8a8,8,0,0,1,11-11.63A80,80,0,0,0,128,208h1.29A80,80,0,0,0,208,128c0-2.62-.13-5.24-.38-7.82L190.64,137a8,8,0,0,1-11.27-11.34l32-31.82a8,8,0,0,1,11.26,0l32,31.82A8,8,0,0,1,249,135.27a8,8,0,0,1-5.65,2.33,8,8,0,0,1-5.62-2.33l-17-16.88C221.2,121.28,224,124.39,224,128ZM128,48h-1.29A79.91,79.91,0,0,0,50.31,82.6a8,8,0,0,0,11,11.63A64,64,0,0,1,126.71,64H128a64.07,64.07,0,0,1,63.64,58.11l-17-16.88a8,8,0,1,0-11.27,11.34l32,31.82a8,8,0,0,0,11.26,0l32-31.82a8,8,0,0,0-11.27-11.34l-17,16.88C210.72,100.16,174.1,48,128,48Z"/></svg>加载中...</div></div>;
  }

  return (
    <div className={`${isSpecial ? "px-10 pt-12" : "px-10 pt-8"} pb-2`}>
      <div className="flex items-end justify-between mb-5">
        <div>
          <h2 className="text-[22px] font-semibold tracking-tight text-foreground">
            {specialView === "starred" && <StarIcon size={22} weight="fill" className="inline text-amber-500 mr-2 -mt-0.5" />}
            {specialView === "trash" && <Trash size={22} weight="fill" className="inline text-red-400 mr-2 -mt-0.5" />}
            {title}
          </h2>
          <p className="text-[12px] text-muted mt-1">
            {searchQuery ? `搜索 "${searchQuery}" — ` : ""}{displayFiles.length} 个结果
          </p>
        </div>
      </div>

      {displayFiles.length === 0 ? (
        <div className="py-24 text-center text-muted text-[13px]">
          {isTrash ? "回收站为空" : specialView === "starred" ? "还没有收藏任何文件" : searchQuery ? `没有找到匹配 "${searchQuery}" 的文件` : "此文件夹为空"}
        </div>
      ) : viewMode === "list" ? (
        <>
          <div className={`grid grid-cols-[1fr_auto] md:grid-cols-[1fr_100px_120px_72px] gap-2 md:gap-4 px-3 md:px-4 py-2 mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted/80 border-b border-border/40`}>
            <button onClick={() => handleSort("name")} className={`flex items-center hover:text-foreground transition-colors ${sortBy === "name" ? "text-accent" : ""}`}>名称{sortArrow("name")}</button>
            {!isSpecial && <button onClick={() => handleSort("size")} className={`hidden md:flex items-center hover:text-foreground transition-colors ${sortBy === "size" ? "text-accent" : ""}`}>大小{sortArrow("size")}</button>}
            {isSpecial && <button onClick={() => handleSort("date")} className={`hidden md:flex items-center hover:text-foreground transition-colors ${sortBy === "date" ? "text-accent" : ""}`}>位置{sortArrow("date")}</button>}
            {!isSpecial && <button onClick={() => handleSort("date")} className={`hidden md:flex items-center hover:text-foreground transition-colors ${sortBy === "date" ? "text-accent" : ""}`}>修改时间{sortArrow("date")}</button>}
            <span />
          </div>
          <AnimatePresence mode="popLayout">
            {displayFiles.map((file, idx) => {
              const ft = file.type as keyof typeof typeConfig;
              const cfg = typeConfig[ft] || typeConfig.document;
              const Icon = cfg.icon;
              const isStar = starredSet.has(file.path);
              const pp = "parentPath" in file ? (file as StarredFile).parentPath : currentPath;
              const subInfo = isSpecial ? (pp || "根目录") : file.modified;
              const tf = file as TrashFile;

              return (
                <motion.div
                  key={file.path}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.02, type: "spring", stiffness: 300, damping: 24 }}
                  layout
                  onClick={() => handleClick(file)}
                  className={`group grid grid-cols-[1fr_auto] md:grid-cols-[1fr_100px_120px_72px] gap-2 md:gap-4 items-center px-3 md:px-4 py-3 ${isTrash ? "" : "cursor-pointer"}
                    transition-all duration-150 border-l-2
                    ${!isTrash && selectedPath === file.path ? "border-l-accent bg-accent-soft/40" : "border-l-transparent"} ${!isTrash ? "hover:bg-surface hover:border-l-accent/25" : ""}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg} ${cfg.fg}`}><Icon size={18} weight="fill" /></div>
                    <span className="text-[13px] font-medium truncate text-foreground">{file.name}</span>
                  </div>
                  <span className="text-[12px] text-muted font-mono hidden md:inline">{file.size || "-"}</span>
                  <span className="text-[12px] text-muted text-ellipsis overflow-hidden whitespace-nowrap hidden md:inline">{subInfo}</span>
                  <div className="flex items-center justify-end gap-0.5 min-w-0">
                    {isTrash ? (
                      <>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => handleRestore(e, tf)} className="p-1.5 rounded-lg text-emerald-500/60 md:text-transparent md:group-hover:text-emerald-500 hover:bg-emerald-50 transition-all" title="恢复">
                          <ArrowCounterClockwise size={15} weight="bold" />
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => handlePermanentDelete(e, tf)} className="p-1.5 rounded-lg text-red-500/60 md:text-transparent md:group-hover:text-red-500 hover:bg-red-50 transition-all" title="彻底删除">
                          <Trash size={15} weight="bold" />
                        </motion.button>
                      </>
                    ) : (
                      <>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => { e.stopPropagation(); handlePreview(e, file); }} className="p-1.5 rounded-lg text-muted/60 md:text-transparent md:group-hover:text-muted/60 hover:bg-zinc-100 transition-all" title="预览"><Eye size={15} weight="bold" /></motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => handleDownload(e, file)} className="p-1.5 rounded-lg text-muted/60 md:text-transparent md:group-hover:text-muted/60 hover:bg-zinc-100 transition-all" title="下载"><Download size={15} weight="bold" /></motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => handleToggleStar(e, file, pp)} className={`p-1.5 rounded-lg transition-all ${isStar ? "text-amber-500" : "text-muted/60 md:text-transparent md:group-hover:text-muted/60 hover:bg-zinc-100"}`} title="收藏"><StarIcon size={15} weight={isStar ? "fill" : "regular"} /></motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => handleDelete(e, file as ApiFile)} className="p-1.5 rounded-lg text-red-400/60 md:text-transparent md:group-hover:text-red-400 hover:bg-red-50 transition-all" title="删除">
                          <Trash size={15} weight="bold" />
                        </motion.button>
                      </>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
          <AnimatePresence mode="popLayout">
            {displayFiles.map((file, idx) => {
              const ft = file.type as keyof typeof typeConfig;
              const cfg = typeConfig[ft] || typeConfig.document;
              const Icon = cfg.icon;
              const isStar = starredSet.has(file.path);
              const pp = "parentPath" in file ? (file as StarredFile).parentPath : currentPath;
              const tf = file as TrashFile;
              return (
                <motion.div
                  key={file.path}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.03, type: "spring", stiffness: 280, damping: 22 }}
                  layout
                  onClick={() => handleClick(file)}
                  className={`group flex flex-col items-center p-4 rounded-2xl ${isTrash ? "" : "cursor-pointer"} transition-all
                    hover:bg-surface border border-transparent hover:border-border hover:shadow-[0_4px_16px_-8px_rgba(0,0,0,0.06)]
                    ${!isTrash && selectedPath === file.path ? "bg-accent-soft/40 border-accent/20" : ""}`}
                >
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-3 ${cfg.bg} ${cfg.fg} group-hover:scale-105 transition-transform`}><Icon size={28} weight="fill" /></div>
                  <span className="text-[12px] font-medium text-center text-foreground line-clamp-2 leading-snug break-all w-full">{file.name}</span>
                  <span className="text-[10px] text-muted font-mono mt-1">{file.size || ""}</span>
                  <div className="flex items-center gap-0.5 mt-2 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity">
                    {isTrash ? (
                      <>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => handleRestore(e, tf)} className="p-1.5 rounded-lg text-muted/60 hover:text-emerald-500 hover:bg-emerald-50 transition-all" title="恢复"><ArrowCounterClockwise size={14} weight="bold" /></motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => handlePermanentDelete(e, tf)} className="p-1.5 rounded-lg text-muted/60 hover:text-red-500 hover:bg-red-50 transition-all" title="彻底删除"><Trash size={14} weight="bold" /></motion.button>
                      </>
                    ) : (
                      <>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => { e.stopPropagation(); handlePreview(e, file); }} className="p-1.5 rounded-lg text-muted/60 hover:text-foreground hover:bg-zinc-100 transition-all" title="预览"><Eye size={14} weight="bold" /></motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => handleDownload(e, file)} className="p-1.5 rounded-lg text-muted/60 hover:text-foreground hover:bg-zinc-100 transition-all" title="下载"><Download size={14} weight="bold" /></motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => handleToggleStar(e, file, pp)} className={`p-1.5 rounded-lg transition-all ${isStar ? "text-amber-500" : "text-muted/60 hover:text-foreground hover:bg-zinc-100"}`} title="收藏"><StarIcon size={14} weight={isStar ? "fill" : "regular"} /></motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => handleDelete(e, file as ApiFile)} className="p-1.5 rounded-lg text-muted/60 hover:text-red-400 hover:bg-red-50 transition-all" title="删除"><Trash size={14} weight="bold" /></motion.button>
                      </>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {!isSpecial && <Pagination page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />}
    </div>
  );
}

