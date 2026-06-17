"use client";
import { useState, useEffect, memo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { User, SignOut, Cloud, ArrowRight, Layout, DotsSixVertical } from "@phosphor-icons/react";
import ThemeToggle from "@/components/ThemeToggle";
import { ClockWeather } from "@/components/dashboard/ClockWeather";
import { QuoteCard } from "@/components/dashboard/QuoteCard";
import { Bookmarks } from "@/components/dashboard/Bookmarks";
import { Countdowns } from "@/components/dashboard/Countdowns";
import { Notes } from "@/components/dashboard/Notes";
import { LoginModal } from "@/components/dashboard/LoginModal";

// ── Types ──────────────────────────────────────────────
type ModuleKey = "clock" | "quote" | "cloud" | "bookmarks" | "countdowns" | "notes";
const ALL_MODULES: ModuleKey[] = ["clock", "quote", "cloud", "bookmarks", "countdowns", "notes"];

interface ModuleLayout { col: number; row: number; colSpan: number; rowSpan: number; }
type LayoutMap = Record<ModuleKey, ModuleLayout>;

const DEFAULT_LAYOUT: LayoutMap = {
  clock:     { col: 1, row: 1, colSpan: 1, rowSpan: 1 },
  quote:     { col: 2, row: 1, colSpan: 1, rowSpan: 1 },
  cloud:     { col: 3, row: 1, colSpan: 1, rowSpan: 1 },
  bookmarks: { col: 1, row: 2, colSpan: 3, rowSpan: 1 },
  countdowns:{ col: 1, row: 3, colSpan: 2, rowSpan: 1 },
  notes:     { col: 3, row: 3, colSpan: 1, rowSpan: 1 },
};

// ── MouseGlow ──────────────────────────────────────────
function MouseGlow() {
  const [pos, setPos] = useState({ x: 0.5, y: 0.5 });
  useEffect(() => {
    const h = (e: MouseEvent) => setPos({ x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight });
    window.addEventListener("mousemove", h, { passive: true });
    return () => window.removeEventListener("mousemove", h);
  }, []);
  return (<>
    <motion.div className="fixed pointer-events-none z-0 w-[600px] h-[600px] rounded-full opacity-[0.04]" style={{ background: "radial-gradient(circle, var(--color-accent) 0%, transparent 70%)", left: "50%", top: "50%", x: (pos.x - 0.5) * 300, y: (pos.y - 0.5) * 300, translateX: "-50%", translateY: "-50%" }} transition={{ type: "spring", stiffness: 50, damping: 30 }} />
    <motion.div className="fixed pointer-events-none z-0 w-[400px] h-[400px] rounded-full opacity-[0.03]" style={{ background: "radial-gradient(circle, #a78bfa 0%, transparent 70%)", left: "50%", top: "50%", x: (0.5 - pos.x) * 200, y: (0.5 - pos.y) * 200, translateX: "-50%", translateY: "-50%" }} transition={{ type: "spring", stiffness: 40, damping: 30 }} />
  </>);
}

// ── LogoutConfirm ──────────────────────────────────────
function LogoutConfirm({ open, onConfirm, onCancel }: { open: boolean; onConfirm: () => void; onCancel: () => void }) {
  if (!open) return null;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-6" onClick={onCancel}>
      <motion.div initial={{ scale: 0.92, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} onClick={(e) => e.stopPropagation()}
        className="bg-surface rounded-[1.75rem] shadow-[0_20px_60px_-16px_rgba(0,0,0,0.15)] max-w-sm w-full p-7 border border-border/50">
        <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/40 flex items-center justify-center mb-5">
          <SignOut size={22} weight="bold" className="text-red-500" />
        </div>
        <h3 className="text-[16px] font-semibold text-foreground tracking-tight">确认退出</h3>
        <p className="text-[13px] text-muted mt-2 leading-relaxed">确定要退出登录吗？退出后需重新输入账号密码。</p>
        <div className="flex items-center gap-3 mt-6">
          <button onClick={onCancel} className="flex-1 h-11 rounded-[14px] border border-border text-[13px] font-medium text-muted hover:text-foreground hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all">取消</button>
          <button onClick={onConfirm} className="flex-1 h-11 rounded-[14px] bg-red-500 text-white text-[13px] font-semibold hover:bg-red-600 shadow-sm hover:shadow-md transition-all">退出登录</button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Helpers ────────────────────────────────────────────
const COLS = 3;
const MAX_COL_SPAN = 3;
const MAX_ROW_SPAN = 2;

function rectsOverlap(a: ModuleLayout, b: ModuleLayout): boolean {
  const aRight = a.col + a.colSpan - 1;
  const aBottom = a.row + a.rowSpan - 1;
  const bRight = b.col + b.colSpan - 1;
  const bBottom = b.row + b.rowSpan - 1;
  return a.col <= bRight && aRight >= b.col && a.row <= bBottom && aBottom >= b.row;
}

function hasCollision(key: ModuleKey, layout: ModuleLayout, all: LayoutMap): boolean {
  for (const [k, b] of Object.entries(all)) {
    if (k === key) continue;
    if (rectsOverlap(layout, b)) return true;
  }
  return false;
}

function clampLayout(l: ModuleLayout): ModuleLayout {
  return {
    col: Math.max(1, Math.min(COLS - l.colSpan + 1, l.col)),
    row: Math.max(1, l.row),
    colSpan: Math.max(1, Math.min(MAX_COL_SPAN, l.colSpan)),
    rowSpan: Math.max(1, Math.min(MAX_ROW_SPAN, l.rowSpan)),
  };
}

function resolveOverlaps(all: LayoutMap): LayoutMap {
  const result = { ...all };
  const keys = (Object.keys(result) as ModuleKey[]).sort(
    (a, b) => result[a].row - result[b].row || result[a].col - result[b].col
  );
  for (const key of keys) {
    let safety = 0;
    while (hasCollision(key, result[key], result) && safety < 100) {
      result[key] = { ...result[key], col: result[key].col + 1 };
      if (result[key].col > COLS - result[key].colSpan + 1) {
        result[key] = { ...result[key], col: 1, row: result[key].row + 1 };
      }
      safety++;
    }
  }
  return result;
}

function compactLayout(all: LayoutMap): LayoutMap {
  const result = { ...all };
  const keys = (Object.keys(result) as ModuleKey[]).sort(
    (a, b) => result[a].row - result[b].row || result[a].col - result[b].col
  );
  for (const key of keys) {
    let moved = true;
    while (moved) {
      moved = false;
      if (result[key].row <= 1) break;
      const candidate: ModuleLayout = { ...result[key], row: result[key].row - 1 };
      if (!hasCollision(key, candidate, result)) {
        result[key] = candidate;
        moved = true;
      }
    }
  }
  return resolveOverlaps(result);
}

/** Find which module occupies a grid cell, if any */
function moduleAtCell(col: number, row: number, layout: LayoutMap): ModuleKey | null {
  for (const [key, lo] of Object.entries(layout)) {
    if (col >= lo.col && col <= lo.col + lo.colSpan - 1 && row >= lo.row && row <= lo.row + lo.rowSpan - 1) {
      return key as ModuleKey;
    }
  }
  return null;
}

function normalizeLayout(all: LayoutMap): LayoutMap {
  return resolveOverlaps(compactLayout(all));
}

// ── GridCellOverlay ────────────────────────────────────
/** Dashed grid cell lines displayed behind modules in edit mode */
function GridCellOverlay({ maxRow, hoverCell, layout }: { maxRow: number; hoverCell: { col: number; row: number } | null; layout: LayoutMap }) {
  const cells: { col: number; row: number }[] = [];
  for (let r = 1; r <= maxRow; r++) {
    for (let c = 1; c <= COLS; c++) {
      cells.push({ col: c, row: r });
    }
  }
  return (
    <div className="absolute inset-0 pointer-events-none z-0 grid gap-4" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridAutoRows: "1fr" }}>
      {cells.map(({ col, row }) => {
        const occupied = moduleAtCell(col, row, layout);
        const isHover = hoverCell?.col === col && hoverCell?.row === row;
        return (
          <div
            key={`cell-${row}-${col}`}
            className={`border rounded-2xl min-h-[120px] flex items-center justify-center transition-colors duration-150 ${
              isHover && !occupied
                ? "border-accent/60 bg-accent-soft/20 border-solid"
                : isHover && occupied
                ? "border-accent/40 bg-accent-soft/10 border-solid"
                : "border-dashed border-accent/15"}`}
          >
            <span className="text-[10px] text-accent/20 font-mono select-none">{col},{row}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Main Dashboard ─────────────────────────────────────
function DashboardInner() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("");
  const [showLogin, setShowLogin] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [layoutEdit, setLayoutEdit] = useState(false);
  const [layout, setLayout] = useState<LayoutMap>(DEFAULT_LAYOUT);

  const gridRef = useRef<HTMLDivElement>(null);
  const resizeRef = useRef<{ key: ModuleKey; edge: "right" | "bottom" | "corner"; startX: number; startY: number; startLayout: ModuleLayout } | null>(null);
  const dragKeyRef = useRef<ModuleKey | null>(null);
  const [dragOverKey, setDragOverKey] = useState<ModuleKey | null>(null);
  const [hoverCell, setHoverCell] = useState<{ col: number; row: number } | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem("dworld-layout");
      if (raw) {
        const parsed = JSON.parse(raw) as LayoutMap;
        const valid = { ...DEFAULT_LAYOUT, ...parsed };
        setLayout(normalizeLayout(valid));
      }
    } catch { /* fallback */ }
    const token = localStorage.getItem("dcloud-token");
    const user = localStorage.getItem("dcloud-user");
    const r = localStorage.getItem("dcloud-role");
    if (token && user) {
      fetch("/api/verify", { headers: { Authorization: "Bearer " + token } })
        .then((res) => res.json())
        .then((d) => { if (d.valid) { setLoggedIn(true); setUsername(d.username || user); setRole(d.role || r || "user"); } })
        .catch(() => {});
    }
  }, []);

  const handleLogin = useCallback((u: string, r: string) => { setLoggedIn(true); setUsername(u); setRole(r); }, []);
  const handleLogout = useCallback(() => {
    localStorage.removeItem("dcloud-token"); localStorage.removeItem("dcloud-user"); localStorage.removeItem("dcloud-role");
    setLoggedIn(false); setUsername(""); setRole(""); setShowLogoutConfirm(false);
  }, []);

  const saveLayout = useCallback((newLayout: LayoutMap) => {
    setLayout(newLayout);
    localStorage.setItem("dworld-layout", JSON.stringify(newLayout));
  }, []);

  const changeSpan = useCallback((key: ModuleKey, dCol: number, dRow: number) => {
    const cur = layout[key];
    if (!cur) return;
    const next = clampLayout({ ...cur, colSpan: cur.colSpan + dCol, rowSpan: cur.rowSpan + dRow });
    saveLayout(normalizeLayout({ ...layout, [key]: next }));
  }, [layout, saveLayout]);

  // ── Calculate grid cell from mouse position ──────────
  const cellFromMouse = useCallback((clientX: number, clientY: number): { col: number; row: number } | null => {
    if (!gridRef.current) return null;
    const rect = gridRef.current.getBoundingClientRect();
    const gap = 16;
    const colW = (rect.width - gap * (COLS - 1)) / COLS;
    const firstItem = gridRef.current.querySelector("[data-grid-row=\"1\"]");
    const rowH = firstItem ? firstItem.getBoundingClientRect().height + gap : 180;
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    let col = 1;
    for (let c = 1; c <= COLS; c++) {
      const bandStart = (c - 1) * (colW + gap);
      const bandEnd = bandStart + colW;
      if (relX >= bandStart && relX <= bandEnd) { col = c; break; }
      if (c === COLS) col = COLS;
    }
    const row = Math.max(1, Math.floor(relY / rowH) + 1);
    return { col, row };
  }, []);

  // ── Resize via mouse drag ────────────────────────────
  useEffect(() => {
    if (!layoutEdit) return;

    const onMouseMove = (e: MouseEvent) => {
      const r = resizeRef.current;
      if (!r || !gridRef.current) return;

      const gridRect = gridRef.current.getBoundingClientRect();
      const gap = 16;
      const colW = (gridRect.width - gap * (COLS - 1)) / COLS;

      let newLayout = { ...r.startLayout };

      if (r.edge === "right" || r.edge === "corner") {
        const dx = e.clientX - r.startX;
        const deltaCols = Math.round(dx / colW);
        newLayout.colSpan = Math.max(1, Math.min(MAX_COL_SPAN, r.startLayout.colSpan + deltaCols));
        if (newLayout.col + newLayout.colSpan - 1 > COLS) {
          newLayout.colSpan = COLS - newLayout.col + 1;
        }
      }
      if (r.edge === "bottom" || r.edge === "corner") {
        const dy = e.clientY - r.startY;
        const firstRowEl = gridRef.current.querySelector("[data-grid-row='1']");
        const rowH = firstRowEl ? firstRowEl.getBoundingClientRect().height + gap : 200;
        const deltaRows = Math.round(dy / rowH);
        newLayout.rowSpan = Math.max(1, Math.min(MAX_ROW_SPAN, r.startLayout.rowSpan + deltaRows));
      }

      setLayout(prev => ({ ...prev, [r.key]: newLayout }));
    };

    const onMouseUp = () => {
      if (resizeRef.current) {
        setLayout(prev => {
          const normalized = normalizeLayout(prev);
          saveLayout(normalized);
          return normalized;
        });
        resizeRef.current = null;
      }
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [layoutEdit, saveLayout]);

  const startResize = (e: React.MouseEvent, key: ModuleKey, edge: "right" | "bottom" | "corner") => {
    e.preventDefault();
    e.stopPropagation();
    resizeRef.current = { key, edge, startX: e.clientX, startY: e.clientY, startLayout: { ...layout[key] } };
  };

  // ── Drag reorder ──────────────────────────────────────
  const handleDragStart = (e: React.DragEvent, key: ModuleKey) => {
    dragKeyRef.current = key;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", key);
  };

  const handleGridDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!dragKeyRef.current) return;
    const cell = cellFromMouse(e.clientX, e.clientY);
    setHoverCell(cell);
    if (cell) {
      const occupant = moduleAtCell(cell.col, cell.row, layout);
      if (occupant && occupant !== dragKeyRef.current) {
        setDragOverKey(occupant);
      } else {
        setDragOverKey(null);
      }
    }
  };

  const handleGridDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setHoverCell(null);
    setDragOverKey(null);
  };

  const handleGridDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const fromKey = dragKeyRef.current;
    const cell = hoverCell;
    setHoverCell(null);
    setDragOverKey(null);
    if (!fromKey || !cell) return;
    const occupant = moduleAtCell(cell.col, cell.row, layout);
    if (occupant && occupant !== fromKey) {
      const fromLayout = layout[fromKey];
      const toLayout = layout[occupant];
      if (!fromLayout || !toLayout) return;
      const updated = {
        ...layout,
        [fromKey]: { ...fromLayout, col: toLayout.col, row: toLayout.row },
        [occupant]: { ...toLayout, col: fromLayout.col, row: fromLayout.row },
      };
      saveLayout(normalizeLayout(updated));
    } else if (!occupant) {
      const fromLayout = layout[fromKey];
      if (!fromLayout) return;
      const newPos = clampLayout({ ...fromLayout, col: cell.col, row: cell.row });
      const updated = { ...layout, [fromKey]: newPos };
      saveLayout(normalizeLayout(updated));
    }
  };

  const handleDragEnd = () => {
    dragKeyRef.current = null;
    setDragOverKey(null);
    setHoverCell(null);
  };

  // ── Compute max visible row for grid overlay ────────
  const maxRow = Math.max(...ALL_MODULES.map(k => {
    const lo = layout[k] || DEFAULT_LAYOUT[k];
    return lo.row + lo.rowSpan - 1;
  }), 3);

  if (!mounted) return <div className="min-h-[100dvh] bg-background flex items-center justify-center"><div className="text-muted text-[13px]">加载中...</div></div>;

  const isAdmin = role === "admin";

  const moduleMap: Record<ModuleKey, { label: string; render: () => React.ReactNode }> = {
    clock: { label: "时钟天气", render: () => <ClockWeather /> },
    quote: { label: "格言", render: () => <QuoteCard /> },
    cloud: { label: "网盘", render: () => (
      <div onClick={() => { if (!loggedIn) setShowLogin(true); else router.push("/cloud"); }}
        className="relative overflow-hidden rounded-[2rem] bg-surface border border-border/50 p-6 shadow-sm flex flex-col justify-center cursor-pointer hover:shadow-md transition-shadow group h-full min-h-[160px]">
        <div className="absolute inset-0 bg-gradient-to-br from-accent-soft/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        <div className="relative z-10 flex flex-col items-center text-center gap-3">
          <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity }} className="w-12 h-12 rounded-[1rem] bg-accent-soft flex items-center justify-center"><Cloud size={26} weight="duotone" className="text-accent" /></motion.div>
          <div><h3 className="text-[14px] font-semibold text-foreground">{loggedIn ? "进入网盘" : "我的网盘"}</h3><p className="text-[11px] text-muted mt-0.5">{loggedIn ? "管理文件" : "登录后使用"}</p></div>
          <motion.div whileHover={{ x: 3 }} className="flex items-center gap-1 text-accent text-[12px] font-medium">{loggedIn ? "打开" : "登录"}<ArrowRight size={12} /></motion.div>
        </div>
      </div>
    )},
    bookmarks: { label: "快捷书签", render: () => <Bookmarks isAdmin={isAdmin} /> },
    countdowns: { label: "倒计时", render: () => <Countdowns isAdmin={isAdmin} /> },
    notes: { label: "便签", render: () => loggedIn ? <Notes /> : <div className="rounded-[2rem] bg-surface border border-border/50 p-6 shadow-sm text-center py-10 text-muted/40 text-[13px]">登录后使用便签</div> },
  };

  return (
    <div className="min-h-[100dvh] bg-background relative overflow-hidden">
      <MouseGlow />
      <div className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {/* Header */}
        <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[12px] bg-accent flex items-center justify-center shadow-[0_0_20px_-4px_rgba(0,102,255,0.4)]"><Cloud size={20} weight="fill" className="text-white" /></div>
            <div><h1 className="text-[18px] font-bold tracking-tight text-foreground">DWorld</h1><p className="text-[11px] text-muted tracking-wide">数字栖居</p></div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle className="text-muted hover:text-foreground hover:bg-surface border border-border" />
            {isAdmin && (
              <motion.button whileTap={{ scale: 0.9 }} onClick={() => setLayoutEdit(!layoutEdit)}
                className={`p-2 rounded-xl transition-all ${layoutEdit ? "text-accent bg-accent-soft/50 ring-2 ring-accent/20" : "text-muted hover:text-foreground hover:bg-surface border border-border"}`} title="编辑布局">
                <Layout size={16} weight={layoutEdit ? "fill" : "bold"} />
              </motion.button>
            )}
            {loggedIn ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 text-[13px] text-muted">
                  <div className="w-7 h-7 rounded-full bg-accent-soft flex items-center justify-center"><User size={14} weight="bold" className="text-accent" /></div>
                  <span className="font-medium text-foreground">{username}</span>
                  {isAdmin && <span className="text-[10px] text-accent font-medium bg-accent-soft/50 px-1.5 py-0.5 rounded-md">管理员</span>}
                </div>
                <motion.button whileTap={{ scale: 0.9 }} onClick={() => setShowLogoutConfirm(true)}
                  className="flex items-center gap-1.5 h-9 px-3.5 rounded-[12px] border border-border text-[12px] text-muted hover:text-red-500 hover:border-red-200 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all">
                  <SignOut size={14} weight="bold" /><span className="hidden sm:inline">退出</span>
                </motion.button>
              </div>
            ) : (
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={() => setShowLogin(true)}
                className="flex items-center gap-2 h-10 px-5 rounded-[14px] bg-accent text-white text-[13px] font-semibold shadow-[0_4px_14px_-4px_rgba(0,102,255,0.35)] hover:shadow-[0_6px_20px_-4px_rgba(0,102,255,0.45)] transition-shadow">
                <User size={16} weight="bold" />登录
              </motion.button>
            )}
          </div>
        </motion.header>

        {/* ── Grid ──────────────────────────────────── */}
        <div ref={gridRef} className="relative" onDragOver={layoutEdit ? handleGridDragOver : undefined} onDragLeave={layoutEdit ? handleGridDragLeave : undefined} onDrop={layoutEdit ? handleGridDrop : undefined}>
          {/* Dashed grid overlay in edit mode */}
          {layoutEdit && <GridCellOverlay maxRow={maxRow + 1} hoverCell={hoverCell} layout={layout} />}

          {/* Module cards — positioned on top of the overlay */}
          <div className="relative z-10 grid gap-4" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
            {ALL_MODULES.map((key) => {
              const lo = layout[key] || DEFAULT_LAYOUT[key];
              const mod = moduleMap[key];
              const isOver = dragOverKey === key;

              return (
                <div
                  key={key}
                  data-grid-key={key}
                  data-grid-row={lo.row}
                  style={{
                    gridColumn: `${lo.col} / span ${lo.colSpan}`,
                    gridRow: `${lo.row} / span ${lo.rowSpan}`,
                    transition: layoutEdit ? "none" : "grid-column 0.3s ease, grid-row 0.3s ease",
                  }}
                  className={`relative group/card ${layoutEdit ? "ring-2 ring-accent/30 rounded-[2.5rem]" : ""} ${isOver ? "ring-2 ring-accent/50 bg-accent-soft/10 rounded-[2.5rem] scale-[1.02]" : ""} transition-all duration-200`}
                  
                >
                  {/* ── Drag handle ── */}
                  {layoutEdit && (
                    <div
                      draggable
                      onDragStart={(e) => handleDragStart(e, key)}
                      onDragEnd={handleDragEnd}
                      className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-surface/95 backdrop-blur-sm border border-border/60 rounded-xl px-3 py-1.5 cursor-grab active:cursor-grabbing hover:bg-accent-soft/30 transition-colors"
                      title="拖拽排序"
                    >
                      <DotsSixVertical size={14} weight="bold" className="text-muted" />
                      <span className="text-[11px] text-muted font-medium select-none">拖拽</span>
                    </div>
                  )}

                  {/* ── Admin controls ── */}
                  {layoutEdit && (
                    <>
                      <div className="absolute top-3 left-3 z-30 flex items-center gap-1 bg-surface/95 backdrop-blur-sm border border-border/60 rounded-xl px-2 py-1 text-[10px] text-muted font-mono pointer-events-none">
                        {lo.colSpan}×{lo.rowSpan}
                      </div>

                      <div className="absolute top-3 right-3 z-30 flex items-center gap-0.5 bg-surface/95 backdrop-blur-sm border border-border/60 rounded-xl p-0.5 opacity-0 group-hover/card:opacity-100 transition-opacity">
                        <button onMouseDown={(e) => { e.stopPropagation(); changeSpan(key, -1, 0); }} className="p-1 rounded-lg hover:bg-accent-soft/50 text-muted hover:text-accent disabled:opacity-20" disabled={lo.colSpan <= 1} title="减少列宽">◀</button>
                        <button onMouseDown={(e) => { e.stopPropagation(); changeSpan(key, 1, 0); }} className="p-1 rounded-lg hover:bg-accent-soft/50 text-muted hover:text-accent disabled:opacity-20" disabled={lo.colSpan >= MAX_COL_SPAN} title="增加列宽">▶</button>
                        <span className="w-px h-4 bg-border/60 mx-0.5" />
                        <button onMouseDown={(e) => { e.stopPropagation(); changeSpan(key, 0, -1); }} className="p-1 rounded-lg hover:bg-accent-soft/50 text-muted hover:text-accent disabled:opacity-20" disabled={lo.rowSpan <= 1} title="减少行高">▲</button>
                        <button onMouseDown={(e) => { e.stopPropagation(); changeSpan(key, 0, 1); }} className="p-1 rounded-lg hover:bg-accent-soft/50 text-muted hover:text-accent disabled:opacity-20" disabled={lo.rowSpan >= MAX_ROW_SPAN} title="增加行高">▼</button>
                      </div>

                      {/* Resize handles */}
                      <div className="absolute top-0 -right-1 w-3 h-full z-30 cursor-col-resize opacity-0 group-hover/card:opacity-100 transition-opacity group-hover/card:bg-accent/10 rounded-r-[2.5rem]" onMouseDown={(e) => startResize(e, key, "right")} />
                      <div className="absolute -bottom-1 left-0 w-full h-3 z-30 cursor-row-resize opacity-0 group-hover/card:opacity-100 transition-opacity group-hover/card:bg-accent/10 rounded-b-[2.5rem]" onMouseDown={(e) => startResize(e, key, "bottom")} />
                      <div className="absolute -bottom-1 -right-1 w-6 h-6 z-30 cursor-nwse-resize opacity-0 group-hover/card:opacity-100 transition-opacity" onMouseDown={(e) => startResize(e, key, "corner")}>
                        <div className="absolute bottom-1 right-1 w-3 h-3 border-r-2 border-b-2 border-accent/40 rounded-br" />
                      </div>
                    </>
                  )}

                  <div className="h-full">{mod.render()}</div>
                </div>
              );
            })}
          </div>
        </div>

        <motion.footer initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-16 pb-8 text-center">
          <p className="text-[11px] text-muted/50">DWorld · 数字栖居 · 你的私人数字空间</p>
        </motion.footer>
      </div>
      <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} onLogin={handleLogin} />
      <LogoutConfirm open={showLogoutConfirm} onConfirm={handleLogout} onCancel={() => setShowLogoutConfirm(false)} />
    </div>
  );
}

export default memo(DashboardInner);
