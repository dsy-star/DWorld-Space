"use client";

import { CloudArrowUp } from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { useRef, useState } from "react";

interface UploadZoneProps {
  currentPath: string;
  onRefresh: () => void;
}

export default function UploadZone({ currentPath, onRefresh }: UploadZoneProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleFiles = async (files: FileList) => {
    setUploading(true);
    for (let i = 0; i < files.length; i++) {
      const formData = new FormData();
      formData.append("file", files[i]);
      formData.append("path", currentPath);
      try {
        const tk = localStorage.getItem("dcloud-token"); await fetch("/api/upload", { method: "POST", body: formData, headers: { Authorization: "Bearer " + tk } });
      } catch {
        // ignore
      }
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    onRefresh();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="px-10 py-3 border-t border-border/40 bg-background shrink-0">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex items-center justify-center rounded-[1.25rem] border-2 border-dashed px-6 py-2.5 cursor-pointer
          transition-all duration-300 ${
            dragOver
              ? "border-accent bg-accent-soft/40"
              : "border-border bg-surface/30 hover:border-accent/30 hover:bg-accent-soft/10"
          }`}
      >
        <motion.div
          animate={{ y: uploading ? 0 : [0, -3, 0] }}
          transition={uploading ? {} : { duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-accent-soft mr-3"
        >
          <CloudArrowUp size={16} weight="bold" className="text-accent" />
        </motion.div>
        <div className="text-left">
          <span className="text-[12px] font-medium text-foreground">
            {uploading ? "上传中..." : dragOver ? "松开以上传文件" : "拖拽文件到此处或点击上传"}
          </span>
          <span className="text-[10px] text-muted ml-2">
            任意类型 · 单文件最大 2 GB
          </span>
        </div>
      </motion.div>
    </div>
  );
}
