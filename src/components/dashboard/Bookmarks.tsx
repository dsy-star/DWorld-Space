"use client";
import { useState, useEffect, memo } from "react";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import { Plus, X, Check, Pencil, BookmarkSimple, DotsSixVertical } from "@phosphor-icons/react";

interface Bookmark { id: string; title: string; url: string; }
const STORAGE_KEY = "dworld-bookmarks";
const defaults: Bookmark[] = [
  { id: "1", title: "GitHub", url: "https://github.com" },
  { id: "2", title: "Google", url: "https://www.google.com" },
  { id: "3", title: "Bilibili", url: "https://www.bilibili.com" },
  { id: "4", title: "知乎", url: "https://www.zhihu.com" },
  { id: "5", title: "Vercel", url: "https://vercel.com" },
  { id: "6", title: "MDN", url: "https://developer.mozilla.org" },
];

function getFaviconSources(url: string): string[] {
  try {
    const u = new URL(url); const d = u.hostname;
    return [`https://www.google.com/s2/favicons?domain=${d}&sz=32`,`https://icons.duckduckgo.com/ip3/${d}.ico`,`https://favicon.im/${d}?size=32`,`${u.origin}/favicon.ico`];
  } catch { return []; }
}

function FaviconImg({ url, title }: { url: string; title: string }) {
  const [si, setSi] = useState(0); const [fail, setFail] = useState(false);
  const srcs = getFaviconSources(url);
  useEffect(() => { setSi(0); setFail(false); }, [url]);
  if (srcs.length === 0 || fail) return <span className="text-[14px] font-bold text-accent">{title.charAt(0).toUpperCase()}</span>;
  return <img src={srcs[si]} alt="" className="w-5 h-5" onError={() => si < srcs.length - 1 ? setSi(si + 1) : setFail(true)} />;
}

function BookmarksInner({ isAdmin }: { isAdmin: boolean }) {
  const [items, setItems] = useState<Bookmark[]>([]);
  const [editing, setEditing] = useState(false);
  const [eId, setEId] = useState<string | null>(null);
  const [eTitle, setETitle] = useState(""); const [eUrl, setEUrl] = useState("");
  const [nTitle, setNTitle] = useState(""); const [nUrl, setNUrl] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => { try { const s = localStorage.getItem(STORAGE_KEY); setItems(s ? JSON.parse(s) : defaults); } catch { setItems(defaults); } }, []);

  const save = (list: Bookmark[]) => { setItems(list); localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); };
  const add = () => { if (!nTitle.trim() || !nUrl.trim()) return; const u = nUrl.trim().startsWith("http") ? nUrl.trim() : "https://" + nUrl.trim(); save([...items, { id: Date.now().toString(), title: nTitle.trim(), url: u }]); setNTitle(""); setNUrl(""); setShowAdd(false); };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, type: "spring", stiffness: 200, damping: 20 }}
      className="rounded-[2.5rem] bg-surface border border-border/50 p-7 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <BookmarkSimple size={20} weight="duotone" className="text-accent" />
          <h3 className="text-[14px] font-semibold text-foreground tracking-tight">快捷书签</h3>
          {editing && <span className="text-[10px] text-accent/70 bg-accent-soft/50 px-1.5 py-0.5 rounded-md">拖拽排序</span>}
        </div>
        {isAdmin && (
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => setEditing(!editing)}
            className={`p-1.5 rounded-lg transition-all ${editing ? "text-accent bg-accent-soft/50" : "text-muted/60 hover:text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}>
            {editing ? <Check size={14} weight="bold" /> : <Pencil size={14} weight="bold" />}
          </motion.button>
        )}
      </div>

      {editing ? (
        <Reorder.Group axis="x" values={items} onReorder={save} className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          <AnimatePresence mode="popLayout">
            {items.map((b) => (
              <Reorder.Item key={b.id} value={b} className="relative group/item cursor-grab active:cursor-grabbing">
                <div className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl hover:bg-accent-soft/20 transition-all">
                  <DotsSixVertical size={12} weight="bold" className="text-muted/30 group-hover/item:text-muted/60 transition-colors absolute -top-0.5 left-1" />
                  <div className="w-9 h-9 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center overflow-hidden mt-1"><FaviconImg url={b.url} title={b.title} /></div>
                  <span className="text-[10px] text-foreground font-medium text-center line-clamp-1 max-w-[70px]">{b.title}</span>
                  <div className="flex gap-0.5 opacity-0 group-hover/item:opacity-100">
                    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEId(b.id); setETitle(b.title); setEUrl(b.url); }} className="p-0.5 rounded text-muted/60 hover:text-accent"><Pencil size={9} /></button>
                    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); save(items.filter((x) => x.id !== b.id)); }} className="p-0.5 rounded text-muted/60 hover:text-red-400"><X size={9} /></button>
                  </div>
                </div>
                {eId === b.id && (
                  <div className="absolute inset-0 flex flex-col items-center gap-1 p-2 rounded-2xl bg-surface border border-accent/30 z-10">
                    <input value={eTitle} onChange={(e) => setETitle(e.target.value)} className="w-full text-center text-[11px] font-medium bg-transparent border-b border-accent/30 outline-none text-foreground" autoFocus onKeyDown={(e) => e.key === "Enter" && (save(items.map((x) => x.id === b.id ? { ...x, title: eTitle.trim(), url: eUrl.trim() } : x)), setEId(null))} />
                    <input value={eUrl} onChange={(e) => setEUrl(e.target.value)} className="w-full text-center text-[10px] bg-transparent border-b border-accent/30 outline-none text-muted" onKeyDown={(e) => e.key === "Enter" && (save(items.map((x) => x.id === b.id ? { ...x, title: eTitle.trim(), url: eUrl.trim() } : x)), setEId(null))} />
                    <div className="flex gap-1"><button onClick={() => { save(items.map((x) => x.id === b.id ? { ...x, title: eTitle.trim(), url: eUrl.trim() } : x)); setEId(null); }} className="p-1 rounded-md bg-accent text-white"><Check size={10} /></button><button onClick={() => setEId(null)} className="p-1 rounded-md bg-zinc-200 dark:bg-zinc-700 text-muted"><X size={10} /></button></div>
                  </div>
                )}
              </Reorder.Item>
            ))}
          </AnimatePresence>
          {!showAdd ? (
            <motion.button layout onClick={() => setShowAdd(true)} className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border-2 border-dashed border-border/50 hover:border-accent/30 hover:bg-accent-soft/10 transition-all cursor-pointer">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"><Plus size={18} weight="bold" className="text-muted/40" /></div>
              <span className="text-[10px] text-muted/50">添加</span>
            </motion.button>
          ) : (
            <motion.div layout className="flex flex-col items-center gap-1.5 p-2 rounded-2xl bg-accent-soft/20 border border-accent/20">
              <input value={nTitle} onChange={(e) => setNTitle(e.target.value)} className="w-full text-center text-[11px] bg-transparent border-b border-accent/30 outline-none text-foreground" placeholder="标题" autoFocus onKeyDown={(e) => e.key === "Enter" && add()} />
              <input value={nUrl} onChange={(e) => setNUrl(e.target.value)} className="w-full text-center text-[10px] bg-transparent border-b border-accent/30 outline-none text-muted" placeholder="网址" onKeyDown={(e) => e.key === "Enter" && add()} />
              <div className="flex gap-1"><button onClick={add} className="p-1 rounded-md bg-accent text-white"><Check size={10} /></button><button onClick={() => { setShowAdd(false); setNTitle(""); setNUrl(""); }} className="p-1 rounded-md bg-zinc-200 dark:bg-zinc-700 text-muted"><X size={10} /></button></div>
            </motion.div>
          )}
        </Reorder.Group>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {items.map((b) => (
            <a key={b.id} href={b.url} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl hover:bg-accent-soft/20 transition-all group/link">
              <div className="w-9 h-9 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center overflow-hidden group-hover/link:scale-110 transition-transform"><FaviconImg url={b.url} title={b.title} /></div>
              <span className="text-[10px] text-foreground font-medium text-center line-clamp-1 max-w-[70px]">{b.title}</span>
            </a>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export const Bookmarks = memo(BookmarksInner);