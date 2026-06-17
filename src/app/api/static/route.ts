import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { resolveUserPath } from "@/lib/config";
import { requireAuth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  const username = auth.username;

  const { searchParams } = new URL(request.url);
  const filePath = searchParams.get("path") || "";
  const { path: fullPath, error: pathError } = resolveUserPath(username, filePath);
  if (pathError) return NextResponse.json({ error: pathError }, { status: 403 });

  try {
    const ext = filePath.split(".").pop()?.toLowerCase() || "";
    const mimeMap: Record<string, string> = {
      png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
      gif: "image/gif", webp: "image/webp", svg: "image/svg+xml",
      css: "text/css", js: "application/javascript",
    };
    const buffer = await readFile(fullPath);
    return new NextResponse(buffer, {
      headers: { "Content-Type": mimeMap[ext] || "application/octet-stream", "Cache-Control": "public, max-age=3600" },
    });
  } catch {
    return NextResponse.json({ error: "文件不存在" }, { status: 404 });
  }
}
