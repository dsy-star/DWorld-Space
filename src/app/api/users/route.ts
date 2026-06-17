import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { addUser, getUserList, deleteUser } from "@/lib/user-store";

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  if (auth.role !== "admin") {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }
  return NextResponse.json({ users: getUserList() });
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  if (auth.role !== "admin") {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  try {
    const { username, password, role } = await request.json();
    if (!username || !password) {
      return NextResponse.json({ error: "用户名和密码不能为空" }, { status: 400 });
    }
    const result = addUser(username, password, role === "admin" ? "admin" : "user");
    if (!result.ok) {
      return NextResponse.json({ error: result.reason }, { status: 400 });
    }
    return NextResponse.json({ ok: true, username });
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  if (auth.role !== "admin") {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");
  if (!username) {
    return NextResponse.json({ error: "缺少用户名" }, { status: 400 });
  }

  if (!deleteUser(username)) {
    return NextResponse.json({ error: "无法删除（admin 用户或用户不存在）" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
