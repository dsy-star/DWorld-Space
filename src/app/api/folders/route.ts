import { NextRequest, NextResponse } from "next/server";
import { mkdir } from "fs/promises";
import { resolveUserPath } from "@/lib/config";
import { requireAuth } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  const username = auth.username;

  try {
    const { path: parentPath, name: folderName } = await request.json();
    if (!folderName) {
      return NextResponse.json({ error: "文件夹名称不能为空" }, { status: 400 });
    }
    const safeName = folderName.replace(/[<>:"/\\|?*]/g, "_");
    const { path: dirPath, error: pathError } = resolveUserPath(username, parentPath ? parentPath + "/" + safeName : safeName);
    if (pathError) return NextResponse.json({ error: pathError }, { status: 403 });

    await mkdir(dirPath, { recursive: true });
    return NextResponse.json({ ok: true, name: safeName });
  } catch {
    return NextResponse.json({ error: "创建失败" }, { status: 500 });
  }
}
