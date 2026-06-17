"use client";
import { useState, useEffect, memo } from "react";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import { CalendarCheck, Plus, X, Check, Pencil, DotsSixVertical } from "@phosphor-icons/react";

interface Countdown { id: string; title: string; date: string; emoji: string; }
const STORAGE_KEY = "dworld-countdowns";
const defaults: Countdown[] = [
  { id: "1", title: "元旦", date: "2027-01-01", emoji: "年" },
  { id: "2", title: "春节", date: "2027-01-29", emoji: "春" },
  { id: "3", title: "劳动节", date: "2027-05-01", emoji: "劳" },
];
function getDaysLeft(d: string): number { const t = new Date(d); const n = new Date(); n.setHours(0,0,0,0); t.setHours(0,0,0,0); return Math.ceil((t.getTime()-n.getTime())/86400000); }

function CountdownsInner({ isAdmin }: { isAdmin: boolean }) {
  const [items, setItems] = useState<Countdown[]>([]);
  const [editing, setEditing] = useState(false);
  const [eId, setEId] = useState<string | null>(null);
  const [eTitle, setETitle] = useState(""); const [eDate, setEDate] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [nTitle, setNTitle] = useState(""); const [nDate, setNDate] = useState(""); const [nLabel, setNLabel] = useState("");
  const [, setTick] = useState(0);

  useEffect(() => { try { const s = localStorage.getItem(STORAGE_KEY); setItems(s ? JSON.parse(s) : defaults); } catch { setItems(defaults); } }, []);
  useEffect(() => { const now = new Date(); const ms = new Date(now.getFullYear(),now.getMonth(),now.getDate()+1).getTime()-now.getTime(); const t = setTimeout(() => setTick((k)=>k+1), ms+1000); return () => clearTimeout(t); }, []);

  const save = (list: Countdown[]) => { setItems(list); localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); };
  const add = () => { if (!nTitle.trim() || !nDate) return; save([...items, { id: Date.now().toString(), title: nTitle.trim(), date: nDate, emoji: nLabel.trim() || nTitle.trim().charAt(0) }]); setNTitle(""); setNDate(""); setNLabel(""); setShowAdd(false); };

  const sorted = [...items].sort((a,b) => getDaysLeft(a.date) - getDaysLeft(b.date));

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, type: "spring", stiffness: 200, damping: 20 }}
      className="rounded-[2.5rem] bg-surface border border-border/50 p-7 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <CalendarCheck size={20} weight="duotone" className="text-accent" />
          <h3 className="text-[14px] font-semibold text-foreground tracking-tight">倒计时</h3>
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
        <Reorder.Group axis="y" values={items} onReorder={save} className="space-y-2">
          <AnimatePresence mode="popLayout">
            {items.map((item) => {
              const days = getDaysLeft(item.date);
              return (
                <Reorder.Item key={item.id} value={item} className="group/item flex items-center gap-2 p-2.5 rounded-2xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all cursor-grab active:cursor-grabbing">
                  <DotsSixVertical size={16} weight="bold" className="text-muted/30 group-hover/item:text-muted/60 shrink-0" />
                  {eId === item.id ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input value={eTitle} onChange={(e) => setETitle(e.target.value)} className="flex-1 text-[13px] bg-zinc-50 dark:bg-zinc-800 px-2 py-1 rounded-lg outline-none border border-border text-foreground" autoFocus />
                      <input type="date" value={eDate} onChange={(e) => setEDate(e.target.value)} className="text-[12px] bg-zinc-50 dark:bg-zinc-800 px-2 py-1 rounded-lg outline-none border border-border text-foreground" />
                      <button onClick={() => { save(items.map((c) => c.id === item.id ? { ...c, title: eTitle.trim(), date: eDate } : c)); setEId(null); }} className="p-1 rounded-md bg-accent text-white"><Check size={12} /></button>
                      <button onClick={() => setEId(null)} className="p-1 rounded-md text-muted"><X size={12} /></button>
                    </div>
                  ) : (
                    <>
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-[12px] ${days<0?"bg-zinc-100 dark:bg-zinc-800 text-muted":days===0?"bg-accent text-white":"bg-accent-soft text-accent"}`}>{item.emoji}</div>
                      <div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-foreground leading-tight">{item.title}</p><p className="text-[11px] text-muted">{new Date(item.date).toLocaleDateString("zh-CN",{month:"long",day:"numeric"})}</p></div>
                      <div className="text-right shrink-0">
                        {days<0?<span className="text-[11px] text-muted/50">已过</span>:days===0?<motion.span animate={{scale:[1,1.15,1]}} transition={{duration:2,repeat:Infinity}} className="text-[20px] font-bold text-accent">今天</motion.span>:<div className="flex items-baseline gap-0.5"><span className="text-[22px] font-bold text-foreground tabular-nums">{days}</span><span className="text-[11px] text-muted">天</span></div>}
                      </div>
                      <div className="flex gap-0.5 opacity-0 group-hover/item:opacity-100 shrink-0">
                        <button onClick={(e) => { e.stopPropagation(); setEId(item.id); setETitle(item.title); setEDate(item.date); }} className="p-1 rounded text-muted/60 hover:text-accent"><Pencil size={11} /></button>
                        <button onClick={(e) => { e.stopPropagation(); save(items.filter((c) => c.id !== item.id)); }} className="p-1 rounded text-muted/60 hover:text-red-400"><X size={11} /></button>
                      </div>
                    </>
                  )}
                </Reorder.Item>
              );
            })}
          </AnimatePresence>
          {showAdd ? (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex items-center gap-2 p-3 rounded-2xl bg-accent-soft/20 border border-accent/20">
              <input value={nTitle} onChange={(e) => setNTitle(e.target.value)} placeholder="事件" className="flex-1 text-[13px] bg-transparent outline-none text-foreground placeholder:text-muted/40" autoFocus />
              <input type="date" value={nDate} onChange={(e) => setNDate(e.target.value)} className="text-[12px] bg-transparent outline-none text-foreground" />
              <input value={nLabel} onChange={(e) => setNLabel(e.target.value)} maxLength={1} placeholder="标" className="w-7 text-center text-[13px] bg-transparent outline-none border-b border-accent/30 text-foreground" />
              <button onClick={add} className="p-1.5 rounded-md bg-accent text-white"><Check size={12} /></button>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-md text-muted"><X size={12} /></button>
            </motion.div>
          ) : (
            <motion.button whileTap={{ scale: 0.95 }} onClick={() => setShowAdd(true)} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-dashed border-border/50 hover:border-accent/30 hover:bg-accent-soft/10 transition-all text-muted/50 hover:text-accent text-[12px] font-medium cursor-pointer"><Plus size={14} weight="bold" />添加倒计时</motion.button>
          )}
        </Reorder.Group>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {sorted.map((item) => {
              const days = getDaysLeft(item.date);
              return (
                <motion.div key={item.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
                  className="group flex items-center gap-4 p-3 rounded-2xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 font-bold text-[13px] ${days<0?"bg-zinc-100 dark:bg-zinc-800 text-muted":days===0?"bg-accent text-white":"bg-accent-soft text-accent"}`}>{item.emoji}</div>
                  <div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-foreground leading-tight">{item.title}</p><p className="text-[11px] text-muted">{new Date(item.date).toLocaleDateString("zh-CN",{month:"long",day:"numeric"})}</p></div>
                  <div className="text-right shrink-0">
                    {days<0?<span className="text-[11px] text-muted/50">已过</span>:days===0?<motion.span animate={{scale:[1,1.15,1]}} transition={{duration:2,repeat:Infinity}} className="text-[22px] font-bold text-accent">今天</motion.span>:<div className="flex items-baseline gap-0.5"><span className="text-[24px] font-bold text-foreground tabular-nums">{days}</span><span className="text-[11px] text-muted">天</span></div>}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}

export const Countdowns = memo(CountdownsInner);