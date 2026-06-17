"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { List, House } from "@phosphor-icons/react";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import Toolbar from "@/components/Toolbar";
import FileGrid from "@/components/FileGrid";
import UploadZone from "@/components/UploadZone";
import PreviewModal from "@/components/PreviewModal";
import type { FilterType, SpecialView } from "@/lib/types";
import ConfirmDialog from "@/components/ConfirmDialog";
import NewFolderDialog from "@/components/NewFolderDialog";
import { useIsMobile } from "@/lib/useIsMobile";




export default function CloudPage() {
  const router = useRouter();
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [currentPath, setCurrentPath] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [authorized, setAuthorized] = useState(false);
  const [username, setUsername] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [specialView, setSpecialView] = useState<SpecialView>("none");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [role, setRole] = useState("");

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("dcloud-token");
      if (!token) { router.replace("/"); return; }
      try {
        const res = await fetch("/api/verify", {
          headers: { Authorization: "Bearer " + token },
        });
        if (res.ok) {
          setAuthorized(true);
          setUsername(localStorage.getItem("dcloud-user") || "");
          setRole(localStorage.getItem("dcloud-role") || "");
        } else {
          localStorage.clear();
          router.replace("/");
        }
      } catch {
        router.replace("/");
      }
    };
    checkAuth();
  }, [router]);

  const navigateTo = (path: string) => {
    setCurrentPath(path);
    setRefreshKey((k) => k + 1);
    setSearchQuery("");
    setSpecialView("none");
  };

  const navigateUp = () => {
    if (!currentPath) return;
    const parts = currentPath.split("/");
    parts.pop();
    const parent = parts.join("/");
    navigateTo(parent);
  };

  const handleRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);
  
  const handleBackToDashboard = () => {
    setSidebarOpen(false);
    router.push("/");
  };

  const showSpecial = (v: SpecialView) => {
    setSpecialView(v);
    setSearchQuery("");
    setFilterType("all");
  };

  if (!authorized) {
    return (
      <div className="flex items-center justify-center h-[100dvh] bg-background">
        <div className="text-muted text-[13px]">验证中...</div>
      </div>
    );
  }

  const isSpecial = specialView !== "none";

  return (
    <div className="flex h-[100dvh] max-h-[100dvh]">
      {isMobile ? (
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onNavigate={(path) => { navigateTo(path); setSidebarOpen(false); }}
          onLogout={handleBackToDashboard}
          showStarred={specialView === "starred"}
          showTrash={specialView === "trash"}
          showUsers={specialView === "users"}
          role={role}
          hideLogout={true}
          backHref="/"
          backLabel="返回仪表盘"
          onShowSpecial={(v) => { showSpecial(v); setSidebarOpen(false); }}
        />
      ) : (
        <Sidebar
          onNavigate={navigateTo}
          onLogout={handleBackToDashboard}
          showStarred={specialView === "starred"}
          showTrash={specialView === "trash"}
          showUsers={specialView === "users"}
          role={role}
          hideLogout={true}
          backHref="/"
          backLabel="返回仪表盘"
          onShowSpecial={showSpecial}
        />
      )}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {isMobile && (
          <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-surface shrink-0">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setSidebarOpen(true)}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors text-foreground"
            >
              <List size={22} weight="bold" />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleBackToDashboard}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors text-muted hover:text-foreground"
              title="返回仪表盘"
            >
              <House size={20} weight="bold" />
            </motion.button>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-[7px] bg-accent flex items-center justify-center">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"/></svg>
              </div>
              <span className="text-[15px] font-semibold text-foreground">DCloud</span>
            </div>
          </div>
        )}
        {!isSpecial && (
          <Toolbar
            viewMode={viewMode}
            onViewChange={setViewMode}
            currentPath={currentPath}
            onNavigateUp={navigateUp}
            onNavigateTo={navigateTo}
            onRefresh={handleRefresh}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterType={filterType}
            onFilterChange={setFilterType}
          />
        )}
        <div className="flex-1 overflow-y-auto dot-grid">
          {specialView === "users" ? (
            <div className="px-4 md:px-10 pt-6 pb-2">
              <UserManagePanel />
            </div>
          ) : (
            <FileGrid
              currentPath={currentPath}
              onNavigate={navigateTo}
              refreshKey={refreshKey}
              viewMode={viewMode}
              searchQuery={searchQuery}
              filterType={filterType}
              specialView={specialView}
              onRefresh={handleRefresh}
            />
          )}
        </div>
        {!isSpecial && <UploadZone currentPath={currentPath} onRefresh={handleRefresh} />}
      </main>
      <PreviewModal />
      <ConfirmDialog />
      <NewFolderDialog />
    </div>
  );
}

// Dynamic import for UserManagePanel
import dynamic from "next/dynamic";
const UserManagePanel = dynamic(() => import("@/components/UserManagePanel"), { ssr: false });