"use client";
import { useState, useEffect, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Note, Plus, X, Check, Pencil, Trash } from "@phosphor-icons/react";

interface NoteData { id: string; title: string; content: string; color: string; createdAt: string; updatedAt: string; }
const COLORS = ["#fef3c7", "#dbeafe", "#dcfce7", "#fce7f3", "#e0e7ff", "#f1f5f9", "#ffedd5", "#fae8ff"];

function NotesInner() {
  const [notes, setNotes] = useState<NoteData[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [eTitle, setETitle] = useState(""); const [eContent, setEContent] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [nTitle, setNTitle] = useState(""); const [nContent, setNContent] = useState(""); const [nColor, setNColor] = useState("#fef3c7");

  const fetchNotes = async () => {
    try {
      const token = localStorage.getItem("dcloud-token");
      const res = await fetch("/api/notes", { headers: { Authorization: "Bearer " + token } });
      const data = await res.json();
      if (data.notes) setNotes(data.notes);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { fetchNotes(); }, []);

  const addNote = async () => {
    if (!nTitle.trim() && !nContent.trim()) return;
    try {
      const token = localStorage.getItem("dcloud-token");
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ title: nTitle.trim(), content: nContent.trim(), color: nColor }),
      });
      const data = await res.json();
      if (data.ok) {
        setNotes([data.note, ...notes]);
        setNTitle(""); setNContent(""); setNColor("#fef3c7"); setShowAdd(false);
      }
    } catch { /* ignore */ }
  };

  const updateNote = async (id: string) => {
    if (!eTitle.trim() && !eContent.trim()) return;
    try {
      const token = localStorage.getItem("dcloud-token");
      await fetch("/api/notes", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ id, title: eTitle.trim(), content: eContent.trim() }),
      });
      setNotes(notes.map((n) => n.id === id ? { ...n, title: eTitle.trim(), content: eContent.trim(), updatedAt: new Date().toISOString() } : n));
      setEditing(null);
    } catch { /* ignore */ }
  };

  const deleteNote = async (id: string) => {
    try {
      const token = localStorage.getItem("dcloud-token");
      await fetch("/api/notes?id=" + id, { method: "DELETE", headers: { Authorization: "Bearer " + token } });
      setNotes(notes.filter((n) => n.id !== id));
    } catch { /* ignore */ }
  };

  const changeColor = async (id: string, color: string) => {
    try {
      const token = localStorage.getItem("dcloud-token");
      await fetch("/api/notes", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ id, color }),
      });
      setNotes(notes.map((n) => n.id === id ? { ...n, color } : n));
    } catch { /* ignore */ }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, type: "spring", stiffness: 200, damping: 20 }}
      className="rounded-[2.5rem] bg-surface border border-border/50 p-7 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Note size={20} weight="duotone" className="text-accent" />
          <h3 className="text-[14px] font-semibold text-foreground tracking-tight">便签</h3>
          <span className="text-[11px] text-muted/60">{notes.length}</span>
        </div>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => setShowAdd(!showAdd)}
          className={`p-1.5 rounded-lg transition-all ${showAdd ? "text-accent bg-accent-soft/50" : "text-muted/60 hover:text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}>
          <Plus size={16} weight="bold" />
        </motion.button>
      </div>

      {/* Add form */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden mb-4">
            <div className="p-4 rounded-2xl border border-border/50" style={{ backgroundColor: nColor + "40" }}>
              <input value={nTitle} onChange={(e) => setNTitle(e.target.value)} placeholder="标题" autoFocus
                className="w-full text-[13px] font-medium bg-transparent outline-none text-foreground placeholder:text-muted/40 mb-2" />
              <textarea value={nContent} onChange={(e) => setNContent(e.target.value)} placeholder="内容..." rows={2}
                className="w-full text-[12px] bg-transparent outline-none text-foreground placeholder:text-muted/40 resize-none" />
              <div className="flex items-center justify-between mt-3">
                <div className="flex gap-1">
                  {COLORS.map((c) => (
                    <button key={c} onClick={() => setNColor(c)} className={`w-5 h-5 rounded-full border-2 transition-all ${nColor === c ? "border-foreground scale-110" : "border-transparent"}`} style={{ backgroundColor: c }} />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setShowAdd(false)} className="text-[11px] text-muted hover:text-foreground">取消</button>
                  <button onClick={addNote} className="text-[11px] font-medium text-accent hover:underline">保存</button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notes grid */}
      {loading ? (
        <div className="text-center py-8 text-muted/50 text-[12px]">加载中...</div>
      ) : notes.length === 0 ? (
        <div className="text-center py-10 text-muted/40 text-[12px]">
          <Note size={32} weight="duotone" className="mx-auto mb-2 opacity-30" />
          <p>还没有便签，点击 + 创建</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <AnimatePresence mode="popLayout">
            {notes.map((note) => (
              <motion.div key={note.id} layout initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                className="group/note rounded-2xl p-4 relative" style={{ backgroundColor: note.color + "99" }}>
                {editing === note.id ? (
                  <div>
                    <input value={eTitle} onChange={(e) => setETitle(e.target.value)} className="w-full text-[13px] font-medium bg-transparent outline-none text-foreground mb-1" autoFocus />
                    <textarea value={eContent} onChange={(e) => setEContent(e.target.value)} rows={3} className="w-full text-[12px] bg-transparent outline-none text-foreground resize-none" />
                    <div className="flex items-center gap-2 mt-2">
                      <button onClick={() => updateNote(note.id)} className="p-1 rounded-md bg-accent text-white"><Check size={12} /></button>
                      <button onClick={() => setEditing(null)} className="p-1 rounded-md text-muted"><X size={12} /></button>
                    </div>
                  </div>
                ) : (
                  <>
                    {note.title && <p className="text-[13px] font-semibold text-foreground mb-1 leading-tight">{note.title}</p>}
                    <p className="text-[12px] text-foreground/80 leading-relaxed whitespace-pre-wrap line-clamp-4">{note.content}</p>
                    <div className="flex items-center justify-between mt-3 opacity-0 group-hover/note:opacity-100 transition-opacity">
                      <div className="flex gap-1">
                        {COLORS.slice(0, 5).map((c) => (
                          <button key={c} onClick={() => changeColor(note.id, c)} className={`w-3.5 h-3.5 rounded-full border transition-all ${note.color === c ? "border-foreground/30" : "border-transparent hover:scale-110"}`} style={{ backgroundColor: c }} />
                        ))}
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => { setEditing(note.id); setETitle(note.title); setEContent(note.content); }} className="p-1 rounded text-muted/60 hover:text-accent"><Pencil size={11} /></button>
                        <button onClick={() => deleteNote(note.id)} className="p-1 rounded text-muted/60 hover:text-red-400"><Trash size={11} /></button>
                      </div>
                    </div>
                    <p className="text-[9px] text-muted/40 mt-1.5">{new Date(note.updatedAt).toLocaleDateString("zh-CN")}</p>
                  </>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}

export const Notes = memo(NotesInner);