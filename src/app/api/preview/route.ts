import { NextRequest, NextResponse } from "next/server";
import { readFile, stat } from "fs/promises";
import { join, extname } from "path";
import { marked } from "marked";
import mammoth from "mammoth";
import {
  ALLOWED_PREVIEW_EXTENSIONS, IMAGE_EXTENSIONS,
  MARKDOWN_EXTENSIONS, HTML_EXTENSIONS, DOCX_EXTENSIONS, PPTX_EXTENSIONS,
  resolveUserPath,
} from "@/lib/config";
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
    const fileStats = await stat(fullPath);
    const ext = extname(filePath).toLowerCase();
    const fileName = filePath.split("/").pop() || "";

    // Image preview
    if (IMAGE_EXTENSIONS.includes(ext)) {
      const buffer = await readFile(fullPath);
      const base64 = buffer.toString("base64");
      const mimeMap: Record<string, string> = {
        ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
        ".gif": "image/gif", ".webp": "image/webp", ".bmp": "image/bmp",
        ".ico": "image/x-icon", ".svg": "image/svg+xml",
      };
      return NextResponse.json({
        type: "image",
        data: `data:${mimeMap[ext] || "application/octet-stream"};base64,${base64}`,
        name: fileName, size: fileStats.size,
      });
    }

    // Markdown
    if (MARKDOWN_EXTENSIONS.includes(ext)) {
      if (fileStats.size > 2 * 1024 * 1024)
        return NextResponse.json({ type: "text", content: "文件过大", name: fileName, truncated: true });
      const raw = await readFile(fullPath, "utf-8");
      const html = await marked.parse(raw, { breaks: true, gfm: true });
      return NextResponse.json({ type: "markdown", html, name: fileName, size: fileStats.size });
    }

    // HTML
    if (HTML_EXTENSIONS.includes(ext)) {
      if (fileStats.size > 2 * 1024 * 1024)
        return NextResponse.json({ type: "text", content: "文件过大", name: fileName, truncated: true });
      let content = await readFile(fullPath, "utf-8");
      const dir = filePath.includes("/") ? filePath.substring(0, filePath.lastIndexOf("/")) : "";
      content = rewriteRelativeUrls(content, dir);
      return NextResponse.json({ type: "html-render", content, name: fileName, size: fileStats.size });
    }

    // DOCX
    if (DOCX_EXTENSIONS.includes(ext)) {
      if (fileStats.size > 20 * 1024 * 1024)
        return NextResponse.json({ type: "text", content: "文件过大", name: fileName, truncated: true });
      const buffer = await readFile(fullPath);
      const result = await mammoth.convertToHtml({ buffer });
      return NextResponse.json({ type: "rich-html", html: result.value, name: fileName, size: fileStats.size });
    }

    // PPTX — Office Online Viewer
    if (PPTX_EXTENSIONS.includes(ext)) {
      if (fileStats.size > 50 * 1024 * 1024)
        return NextResponse.json({ type: "text", content: "文件超过 50MB，请下载后查看", name: fileName, truncated: true });
      return NextResponse.json({
        type: "pptx-office",
        name: fileName,
        size: fileStats.size,
        path: filePath,
      });
    }

    // Plain text
    if (ALLOWED_PREVIEW_EXTENSIONS.includes(ext)) {
      if (fileStats.size > 500 * 1024)
        return NextResponse.json({ type: "text", content: "文件过大", name: fileName, truncated: true });
      const buffer = await readFile(fullPath, "utf-8");
      return NextResponse.json({ type: "text", content: buffer, name: fileName, size: fileStats.size });
    }

    return NextResponse.json({
      type: "unsupported", name: fileName, size: fileStats.size,
      message: "此文件类型暂不支持在线预览",
    });
  } catch {
    return NextResponse.json({ error: "文件不存在" }, { status: 404 });
  }
}

function rewriteRelativeUrls(html: string, baseDir: string): string {
  const prefix = baseDir ? `/api/static?path=${encodeURIComponent(baseDir)}/` : "/api/static?path=";
  html = html.replace(/(src)=["'](?!https?:\/\/|\/|data:|#)([^"']+)["']/gi, (_m, attr, url) => {
    return `${attr}="${prefix}${url}"`;
  });
  html = html.replace(/(<link[^>]+href)=["'](?!https?:\/\/|\/|data:|#)([^"']+)["']/gi, (_m, prefix2, url) => {
    return `${prefix2}="${prefix}${url}"`;
  });
  html = html.replace(/url\(["']?(?!https?:\/\/|\/|data:)([^"')]+)["']?\)/gi, (_m, url) => {
    return `url("${prefix}${url}")`;
  });
  html = html.replace(/(<head[^>]*>)/i, (_m, headTag) => {
    return `${headTag}\n<base href="/">`;
  });
  return html;
}

