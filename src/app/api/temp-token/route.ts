import { NextRequest, NextResponse } from "next/server";
import { requireAuth, signTempToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const { filePath } = await request.json();
    if (!filePath) {
      return NextResponse.json({ error: "缺少 filePath" }, { status: 400 });
    }

    const token = signTempToken(auth.username, filePath);
    return NextResponse.json({ token });
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }
}