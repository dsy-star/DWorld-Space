import { createHmac, timingSafeEqual } from "crypto";

const JWT_SECRET = process.env.JWT_SECRET || (() => { console.warn("[DCloud] 未设置 JWT_SECRET 环境变量，使用默认密钥（不安全）"); return "dcloud-dev-secret"; })();

function b64(s: string): string { return Buffer.from(s).toString("base64url"); }
function ub64(s: string): string { return Buffer.from(s, "base64url").toString("utf-8"); }

export function signToken(username: string, role: string = "user"): string {
  const h = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const p = b64(JSON.stringify({ sub: username, role, iat: now, exp: now + 86400 }));
  const sig = createHmac("sha256", JWT_SECRET).update(h + "." + p).digest("base64url");
  return h + "." + p + "." + sig;
}

export function verifyToken(token: string): any {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const expected = createHmac("sha256", JWT_SECRET).update(parts[0] + "." + parts[1]).digest("base64url");
    if (!timingSafeEqual(Buffer.from(expected), Buffer.from(parts[2]))) return null;
    const payload = JSON.parse(ub64(parts[1]));
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return { username: payload.sub, role: payload.role };
  } catch { return null; }
}


// 临时公开 Token — 用于 Office Online 等外部服务预览，5分钟过期
export function signTempToken(username: string, filePath: string): string {
  const h = b64(JSON.stringify({ alg: "HS256", typ: "JWT", temp: true }));
  const now = Math.floor(Date.now() / 1000);
  const p = b64(JSON.stringify({ sub: username, file: filePath, iat: now, exp: now + 300 }));
  const sig = createHmac("sha256", JWT_SECRET).update(h + "." + p).digest("base64url");
  return h + "." + p + "." + sig;
}

export function verifyTempToken(token: string): { username: string; filePath: string } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const header = JSON.parse(ub64(parts[0]));
    if (!header.temp) return null;
    const expected = createHmac("sha256", JWT_SECRET).update(parts[0] + "." + parts[1]).digest("base64url");
    if (!timingSafeEqual(Buffer.from(expected), Buffer.from(parts[2]))) return null;
    const payload = JSON.parse(ub64(parts[1]));
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return { username: payload.sub, filePath: payload.file };
  } catch { return null; }
}
export function extractToken(request: Request): string | null {
  const auth = request.headers.get("authorization");
  if (!auth || !auth.startsWith("Bearer ")) return null;
  return auth.slice(7);
}

export function requireAuth(request: Request): { ok: true; username: string; role: string } | { ok: false; response: Response } {
  const token = extractToken(request);
  if (!token) {
    return { ok: false, response: new Response(JSON.stringify({ error: "未登录" }), { status: 401, headers: { "Content-Type": "application/json" } }) };
  }
  const result = verifyToken(token);
  if (!result) {
    return { ok: false, response: new Response(JSON.stringify({ error: "Token 无效" }), { status: 401, headers: { "Content-Type": "application/json" } }) };
  }
  return { ok: true, username: result.username, role: result.role };
}
