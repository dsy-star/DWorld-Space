import { NextRequest, NextResponse } from "next/server";
import { readdir, stat } from "fs/promises";
import { join } from "path";
import { getFileType, formatSize, formatDate, resolveUserPath } from "@/lib/config";
import { requireAuth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  const username = auth.username;

  const { searchParams } = new URL(request.url);
  const subPath = searchParams.get("path") || "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const pageSize = Math.min(200, Math.max(5, parseInt(searchParams.get("pageSize") || "20")));
  const { path: dirPath, error: pathError } = resolveUserPath(username, subPath);
  if (pathError) return NextResponse.json({ error: pathError }, { status: 403 });

  try {
    const entries = await readdir(dirPath, { withFileTypes: true });
    const filtered = entries.filter(
      (e) => !e.name.startsWith(".") && e.name !== "node_modules" && e.name !== ".git" && e.name !== ".next"
    );

    filtered.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name, "zh-CN");
    });

    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize);
    const start = (page - 1) * pageSize;
    const pageEntries = filtered.slice(start, start + pageSize);

    const files = await Promise.all(
      pageEntries.map(async (entry) => {
        const fullPath = join(dirPath, entry.name);
        const stats = await stat(fullPath);
        const relativePath = subPath ? subPath + "/" + entry.name : entry.name;
        return {
          name: entry.name,
          type: entry.isDirectory() ? "folder" : getFileType(entry.name),
          size: entry.isDirectory() ? null : formatSize(stats.size),
          rawSize: stats.size,
          modified: formatDate(stats.mtime),
          rawModified: stats.mtime.toISOString(),
          path: relativePath,
          isDirectory: entry.isDirectory(),
        };
      })
    );

    return NextResponse.json({ files, total, page, pageSize, totalPages, currentPath: subPath });
  } catch (e) {
    return NextResponse.json({ error: "目录不存在: " + (e as Error).message }, { status: 404 });
  }
}
