import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { resolveUserPath } from "@/lib/config";
import { requireAuth } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  const username = auth.username;

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const uploadPath = (formData.get("path") as string) || "";

    if (!file) {
      return NextResponse.json({ error: "未选择文件" }, { status: 400 });
    }

    const fileName = file.name.replace(/[<>:"/\\|?*]/g, "_");
    const { path: dirPath, error: pathError } = resolveUserPath(username, uploadPath);
    if (pathError) return NextResponse.json({ error: pathError }, { status: 403 });

    await mkdir(dirPath, { recursive: true });
    const fullPath = join(dirPath, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(fullPath, buffer);

    return NextResponse.json({ ok: true, name: fileName });
  } catch (e) {
    return NextResponse.json({ error: "上传失败: " + (e as Error).message }, { status: 500 });
  }
}
