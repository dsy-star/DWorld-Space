import { NextRequest, NextResponse } from "next/server";
import { createReadStream } from "fs";
import { stat } from "fs/promises";
import { Readable } from "stream";
import { resolveUserPath } from "@/lib/config";
import { requireAuth, verifyTempToken } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const filePath = searchParams.get("path") || "";

  // 支持两种认证方式：Bearer header 或临时 token 参数
  let username: string;
  const tempToken = searchParams.get("token");

  if (tempToken) {
    const tempResult = verifyTempToken(tempToken);
    if (!tempResult || tempResult.filePath !== filePath) {
      return NextResponse.json({ error: "Token 无效或已过期" }, { status: 401 });
    }
    username = tempResult.username;
  } else {
    const auth = requireAuth(request);
    if (!auth.ok) return auth.response;
    username = auth.username;
  }
  const { path: fullPath, error: pathError } = resolveUserPath(username, filePath);
  if (pathError) return NextResponse.json({ error: pathError }, { status: 403 });

  try {
    const stats = await stat(fullPath);

    const fileName = filePath.split("/").pop() || "download";
    const nodeStream = createReadStream(fullPath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    const ext = fileName.split(".").pop()?.toLowerCase() || "";
    const mimeMap: Record<string, string> = {
      pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      ppt: "application/vnd.ms-powerpoint",
      png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
      gif: "image/gif", webp: "image/webp", svg: "image/svg+xml",
      pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    };
    const isInline = searchParams.get("inline") === "1";
    const disposition = isInline ? "inline" : "attachment";
    const mime = mimeMap[ext] || "application/octet-stream";

    return new NextResponse(webStream, {
      headers: {
        "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Content-Type": mime,
        "Content-Length": String(stats.size),
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch {
    return NextResponse.json({ error: "文件不存在" }, { status: 404 });
  }
}
