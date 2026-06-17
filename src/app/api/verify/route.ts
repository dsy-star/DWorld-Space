import { NextRequest, NextResponse } from "next/server";
import { verifyToken, extractToken } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const token = extractToken(request);
  if (!token) {
    return NextResponse.json({ valid: false }, { status: 401 });
  }

  const result = verifyToken(token);
  if (!result) {
    return NextResponse.json({ valid: false, reason: "Token 无效或已过期" }, { status: 401 });
  }

  return NextResponse.json({ valid: true, username: result.username, role: result.role });
}