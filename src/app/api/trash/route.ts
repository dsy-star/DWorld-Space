import { NextRequest, NextResponse } from "next/server";
import { readdir, stat, mkdir, rename, rm } from "fs/promises";
import { join, dirname } from "path";
import { existsSync } from "fs";
import { ROOT_DIR, getFileType, formatSize, formatDate, resolveUserPath } from "@/lib/config";
import { requireAuth } from "@/lib/auth";

function getTrashDir(username: string): string {
  return join(ROOT_DIR, username, ".dcloud-trash");
}

function getRootForUser(username: string): string {
  return join(ROOT_DIR, username);
}

async function ensureTrashDir(trashDir: string) {
  if (!existsSync(trashDir)) {
    await mkdir(trashDir, { recursive: true });
  }
}

// GET
export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  const username = auth.username;

  const { searchParams } = new URL(request.url);
  const subPath = searchParams.get("path") || "";
  const trashDir = getTrashDir(username);
  await ensureTrashDir(trashDir);
  const dirPath = subPath ? join(trashDir, subPath) : trashDir;
  if (!dirPath.startsWith(trashDir)) return NextResponse.json({ error: "禁止访问" }, { status: 403 });

  try {
    const entries = await readdir(dirPath, { withFileTypes: true });
    const filtered = entries.filter((e) => !e.name.startsWith("."));
    filtered.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name, "zh-CN");
    });
    const files = await Promise.all(
      filtered.map(async (entry) => {
        const fullPath = join(dirPath, entry.name);
        const stats = await stat(fullPath);
        const relTrashPath = subPath ? subPath + "/" + entry.name : entry.name;
        return {
          name: entry.name,
          type: entry.isDirectory() ? "folder" : getFileType(entry.name),
          size: entry.isDirectory() ? null : formatSize(stats.size),
          rawSize: stats.size,
          modified: formatDate(stats.mtime),
          rawModified: stats.mtime.toISOString(),
          path: relTrashPath,
          originalPath: fullPath.substring(trashDir.length + 1),
          isDirectory: entry.isDirectory(),
        };
      })
    );
    return NextResponse.json({ files, total: files.length });
  } catch {
    return NextResponse.json({ files: [], total: 0 });
  }
}

// POST — move file to trash
export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  const username = auth.username;

  const body = await request.json();
  const userRoot = getRootForUser(username);
  const trashDir = getTrashDir(username);
  await ensureTrashDir(trashDir);

  const srcPath = join(userRoot, body.filePath);
  if (!srcPath.startsWith(userRoot)) return NextResponse.json({ error: "禁止访问" }, { status: 403 });

  try {
    const trashTarget = join(trashDir, body.filePath);
    const trashParent = dirname(trashTarget);
    if (!existsSync(trashParent)) await mkdir(trashParent, { recursive: true });
    await rename(srcPath, trashTarget);
    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    return NextResponse.json({ error: "移动失败: " + (e as Error).message }, { status: 500 });
  }
}

// PUT — restore from trash
export async function PUT(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  const username = auth.username;

  const body = await request.json();
  const userRoot = getRootForUser(username);
  const trashDir = getTrashDir(username);

  const trashPath = join(trashDir, body.trashPath);
  if (!trashPath.startsWith(trashDir)) return NextResponse.json({ error: "禁止访问" }, { status: 403 });
  const originalPath = join(userRoot, body.trashPath);
  if (!originalPath.startsWith(userRoot)) return NextResponse.json({ error: "禁止访问" }, { status: 403 });

  try {
    const parentDir = dirname(originalPath);
    if (!existsSync(parentDir)) await mkdir(parentDir, { recursive: true });
    await rename(trashPath, originalPath);
    const trashParent = dirname(trashPath);
    if (trashParent !== trashDir) { try { await rm(trashParent, { recursive: true, force: true }); } catch { /* ignore */ } }
    return NextResponse.json({ success: true, originalPath: body.trashPath });
  } catch (e: unknown) {
    return NextResponse.json({ error: "恢复失败: " + (e as Error).message }, { status: 500 });
  }
}

// DELETE — permanently delete
export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  const username = auth.username;

  const body = await request.json();
  const trashDir = getTrashDir(username);
  const trashPath = join(trashDir, body.trashPath);
  if (!trashPath.startsWith(trashDir)) return NextResponse.json({ error: "禁止访问" }, { status: 403 });

  try {
    await rm(trashPath, { recursive: body.isDirectory, force: true });
    const parent = dirname(trashPath);
    if (parent !== trashDir) { try { await rm(parent, { recursive: true, force: true }); } catch { /* ignore */ } }
    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    return NextResponse.json({ error: "删除失败: " + (e as Error).message }, { status: 500 });
  }
}
