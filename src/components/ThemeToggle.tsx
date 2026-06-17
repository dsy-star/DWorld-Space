"use client";

import { Sun, Moon } from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { useTheme } from "@/components/ThemeProvider";

interface Props {
  className?: string;
}

export default function ThemeToggle({ className = "" }: Props) {
  const { theme, toggle } = useTheme();

  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      onClick={toggle}
      className={`p-2 rounded-xl transition-colors ${className}`}
      title={theme === "dark" ? "切换亮色模式" : "切换暗色模式"}
    >
      {theme === "dark" ? (
        <Sun size={18} weight="bold" />
      ) : (
        <Moon size={18} weight="bold" />
      )}
    </motion.button>
  );
}