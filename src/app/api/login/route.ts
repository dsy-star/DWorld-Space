import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/user-store";
import { signToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();
    if (!username || !password) {
      return NextResponse.json({ error: "请输入用户名和密码" }, { status: 400 });
    }

    const result = authenticate(username, password);
    if (!result.ok) {
      return NextResponse.json({ error: result.reason }, { status: 401 });
    }

    const token = signToken(username, result.role);
    return NextResponse.json({ token, username, role: result.role });
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }
}
