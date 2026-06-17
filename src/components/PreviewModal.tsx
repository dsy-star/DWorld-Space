"use client";

import { X, Download, FileText, CaretLeft, CaretRight } from "@phosphor-icons/react";
import { formatSize } from "@/lib/config";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useCallback } from "react";

interface PreviewData {
  path: string;
  name: string;
  type: string;
}

interface PreviewContent {
  type: string;
  data?: string;
  content?: string;
  html?: string;
  slides?: { number: number; texts: string[] }[];
  path?: string;
  message?: string;
  name?: string;
  size?: number;
  truncated?: boolean;
}

export default function PreviewModal() {
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [content, setContent] = useState<PreviewContent | null>(null);
  const [loading, setLoading] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const openPreview = useCallback(async (detail: PreviewData) => {
    setPreview(detail);
    setLoading(true);
    setContent(null);
    setSlideIndex(0);
    try {
      const token = localStorage.getItem("dcloud-token"); const res = await fetch(`/api/preview?path=${encodeURIComponent(detail.path)}`, { headers: { Authorization: "Bearer " + token } });
      const data = await res.json();
      setContent(data);
    } catch {
      setContent({ type: "error", message: "加载失败" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as PreviewData;
      if (detail) openPreview(detail);
    };
    window.addEventListener("preview", handler);
    return () => window.removeEventListener("preview", handler);
  }, [openPreview]);

  const handleDownload = () => {
    if (!preview) return;
    window.dispatchEvent(new CustomEvent("confirm-download", {
      detail: {
        title: "确认下载",
        message: `确定要下载 "${preview.name}" 吗？`,
        onConfirm: async () => {
          try {
            const token = localStorage.getItem("dcloud-token");
            const res = await fetch(`/api/download?path=${encodeURIComponent(preview.path)}`, {
              headers: { Authorization: "Bearer " + token },
            });
            if (!res.ok) return;
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = preview.name;
            a.click();
            URL.revokeObjectURL(url);
          } catch { /* download failed */ }
        },
      },
    }));
  };

  const close = () => { setPreview(null); setContent(null); };

  return (
    <AnimatePresence>
      {preview && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-6"
          onClick={close}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface rounded-[2rem] shadow-[0_20px_60px_-20px_rgba(0,0,0,0.2)] max-w-4xl w-full max-h-[88dvh] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <FileText size={20} weight="fill" className="text-accent shrink-0" />
                <span className="text-[14px] font-semibold truncate">{preview.name}</span>
                {content?.size && (
                  <span className="text-[11px] text-muted font-mono shrink-0">{formatSize(content.size)}</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button onClick={handleDownload} className="p-2 rounded-xl hover:bg-zinc-100 transition-colors text-muted hover:text-foreground" title="下载">
                  <Download size={18} weight="bold" />
                </button>
                <button onClick={close} className="p-2 rounded-xl hover:bg-zinc-100 transition-colors text-muted hover:text-foreground" title="关闭">
                  <X size={18} weight="bold" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto">
              {loading && <div className="flex items-center justify-center py-24 text-muted text-[13px]">加载中...</div>}

              {/* Image */}
              {!loading && content?.type === "image" && content.data && (
                <div className="flex items-center justify-center p-4">
                  <img src={content.data} alt={preview.name} className="max-w-full max-h-[75dvh] rounded-2xl object-contain" />
                </div>
              )}

              {/* Text / Code */}
              {!loading && content?.type === "text" && (
                <pre className="text-[13px] leading-relaxed text-foreground font-mono whitespace-pre-wrap break-all bg-zinc-50 m-4 rounded-2xl p-5 max-h-[75dvh] overflow-auto">
                  {content.content}
                </pre>
              )}

              {/* Markdown */}
              {!loading && content?.type === "markdown" && content.html && (
                <div
                  className="prose-custom m-6"
                  dangerouslySetInnerHTML={{ __html: content.html }}
                />
              )}

              {/* HTML Render */}
              {!loading && content?.type === "html-render" && content.content && (
                <iframe
                  srcDoc={content.content}
                  sandbox="allow-scripts"
                  className="w-full h-[75dvh] border-0"
                  title="HTML Preview"
                />
              )}

              {/* Rich HTML (DOCX) */}
              {!loading && content?.type === "rich-html" && content.html && (
                <div
                  className="prose-custom m-6"
                  dangerouslySetInnerHTML={{ __html: content.html }}
                />
              )}

              {/* PPTX — Office Online Viewer */}
              {!loading && content?.type === "pptx-office" && content.path && (
                <PptxOfficeViewer path={content.path} name={preview.name} />
              )}

              {/* Slides (PPTX) */}
              {!loading && content?.type === "slides" && content.slides && (
                <div className="p-6">
                  {content.slides.length > 1 && (
                    <div className="flex items-center justify-center gap-3 mb-5">
                      <button
                        onClick={() => setSlideIndex((s) => Math.max(0, s - 1))}
                        disabled={slideIndex === 0}
                        className="p-2 rounded-xl hover:bg-zinc-100 disabled:opacity-30 transition-all"
                      >
                        <CaretLeft size={18} weight="bold" />
                      </button>
                      <span className="text-[12px] text-muted font-mono">
                        {slideIndex + 1} / {content.slides.length}
                      </span>
                      <button
                        onClick={() => setSlideIndex((s) => Math.min(content.slides!.length - 1, s + 1))}
                        disabled={slideIndex >= content.slides.length - 1}
                        className="p-2 rounded-xl hover:bg-zinc-100 disabled:opacity-30 transition-all"
                      >
                        <CaretRight size={18} weight="bold" />
                      </button>
                    </div>
                  )}
                  {content.slides[slideIndex] && (
                    <div className="bg-zinc-50 rounded-2xl p-8 min-h-[50dvh]">
                      <div className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-4">
                        幻灯片 {content.slides[slideIndex].number}
                      </div>
                      <ul className="space-y-2">
                        {content.slides[slideIndex].texts.map((t, i) => (
                          <li key={i} className="text-[14px] text-foreground leading-relaxed">
                            {t}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Unsupported */}
              {!loading && content?.type === "unsupported" && (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <FileText size={48} weight="thin" className="text-muted/40 mb-4" />
                  <p className="text-[14px] text-muted">{content.message || "此文件类型暂不支持在线预览"}</p>
                  <button onClick={handleDownload} className="mt-4 inline-flex items-center gap-2 h-10 px-5 rounded-[14px] bg-accent text-white text-[13px] font-semibold shadow-[0_4px_14px_-4px_rgba(0,102,255,0.35)] hover:shadow-[0_6px_20px_-4px_rgba(0,102,255,0.45)] transition-shadow">
                    <Download size={16} weight="bold" /><span>下载文件</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}


function PptxOfficeViewer({ path, name }: { path: string; name: string }) {
  const [viewerUrl, setViewerUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("dcloud-token");
        const res = await fetch("/api/temp-token", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ filePath: path }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (data.token) {
          const downloadUrl = window.location.origin + "/api/download?inline=1&path=" + encodeURIComponent(path) + "&token=" + encodeURIComponent(data.token);
          setViewerUrl("https://view.officeapps.live.com/op/view.aspx?src=" + encodeURIComponent(downloadUrl));
        } else {
          setError("无法生成预览链接");
        }
      } catch {
        if (!cancelled) setError("网络错误，请重试");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [path]);

  const handleDownload2 = () => { window.dispatchEvent(new CustomEvent("confirm-download", { detail: { title: "确认下载", message: `确定要下载 "${name}" 吗？`, onConfirm: async () => { const tk = localStorage.getItem("dcloud-token"); const res = await fetch("/api/download?path=" + encodeURIComponent(path), { headers: { Authorization: "Bearer " + tk } }); if (!res.ok) return; const blob = await res.blob(); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url); } }, })); };

  return (
    <div className="flex flex-col h-[75dvh]">
      <div className="flex items-center gap-2 px-6 py-3 bg-zinc-50 border-b border-border text-[12px] text-muted shrink-0">
        <span className="w-2 h-2 rounded-full bg-green-500" />
        通过 Microsoft Office Online 预览
        <span className="mx-2 text-border">|</span>
        <button onClick={handleDownload2} className="text-accent hover:underline font-medium">直接下载</button>
      </div>
      {loading && <div className="flex-1 flex items-center justify-center text-muted text-[13px]">生成预览链接中...</div>}
      {error && <div className="flex-1 flex items-center justify-center text-red-500 text-[13px]">{error}</div>}
      {viewerUrl && !error && <iframe src={viewerUrl} className="flex-1 w-full border-0" title="PPTX Preview" />}
    </div>
  );
}





