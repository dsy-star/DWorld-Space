import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { changePassword } from "@/lib/user-store";

export async function PUT(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const { newPassword, targetUser } = await request.json();

    if (!newPassword || newPassword.length < 4) {
      return NextResponse.json({ error: "密码至少 4 位" }, { status: 400 });
    }

    // 管理员修改他人密码
    if (targetUser && targetUser !== auth.username) {
      if (auth.role !== "admin") {
        return NextResponse.json({ error: "无权限" }, { status: 403 });
      }
      const ok = changePassword(targetUser, newPassword);
      if (!ok) {
        return NextResponse.json({ error: "用户不存在" }, { status: 404 });
      }
      return NextResponse.json({ ok: true, target: targetUser });
    }

    // 修改自己的密码
    const ok = changePassword(auth.username, newPassword);
    if (!ok) {
      return NextResponse.json({ error: "修改失败" }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }
}