import { resolve, join } from "path";

export const ROOT_DIR = process.env.DCLOUD_ROOT || "/home/dual/files";

export const ALLOWED_PREVIEW_EXTENSIONS = [
  ".txt", ".json", ".xml", ".csv", ".log",
  ".js", ".ts", ".tsx", ".jsx", ".css",
  ".py", ".java", ".c", ".cpp", ".h", ".hpp", ".rs", ".go",
  ".yaml", ".yml", ".toml", ".ini", ".cfg",
  ".env", ".gitignore", ".dockerignore",
];

export const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".ico", ".svg"];
export const MARKDOWN_EXTENSIONS = [".md", ".mdx"];
export const HTML_EXTENSIONS = [".html", ".htm"];
export const DOCX_EXTENSIONS = [".docx"];
export const PPTX_EXTENSIONS = [".pptx"];

export function getFileType(name: string): "document" | "image" | "folder" | "archive" {
  const ext = name.toLowerCase().split(".").pop() || "";
  if (["pdf", "doc", "docx", "txt", "md", "xls", "xlsx", "ppt", "pptx", "csv", "json", "xml", "yaml", "yml"].includes(ext)) return "document";
  if (["png", "jpg", "jpeg", "gif", "webp", "bmp", "ico", "svg"].includes(ext)) return "image";
  if (["zip", "rar", "7z", "tar", "gz", "bz2", "xz"].includes(ext)) return "archive";
  return "document";
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

export function formatDate(d: Date): string {
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return minutes + " 分钟前";
  if (hours < 24) return hours + " 小时前";
  if (days < 7) return days + " 天前";
  if (days < 30) return Math.floor(days / 7) + " 周前";
  return d.toLocaleDateString("zh-CN");
}




// 返回用户隔离的根目录
export function getUserRoot(username: string): string {
  return resolve(join(ROOT_DIR, username));
}

// 验证并拼接用户文件路径，防止越权
export function resolveUserPath(username: string, subPath: string): { path: string; error?: string } {
  const userRoot = getUserRoot(username);
  const fullPath = resolve(join(userRoot, subPath || ""));
  if (!fullPath.startsWith(userRoot)) {
    return { path: "", error: "禁止越权访问" };
  }
  return { path: fullPath };
}

