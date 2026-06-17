import { scryptSync, randomBytes, timingSafeEqual } from "crypto";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join, resolve } from "path";

const DATA_DIR = resolve(join(process.cwd(), "data"));
const USERS_FILE = join(DATA_DIR, "users.json");

interface UserRecord {
  username: string;
  hash: string;       // scrypt hash format: salt:hash (base64)
  role: "admin" | "user";
  createdAt: string;
}

function ensureDataDir(): void {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

function loadUsers(): UserRecord[] {
  ensureDataDir();
  if (!existsSync(USERS_FILE)) return [];
  try {
    return JSON.parse(readFileSync(USERS_FILE, "utf-8"));
  } catch { return []; }
}

function saveUsers(users: UserRecord[]): void {
  ensureDataDir();
  writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("base64");
  const hash = scryptSync(password, salt, 64).toString("base64");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = scryptSync(password, salt, 64);
  return derived.toString("base64") === hash;
}

export function addUser(username: string, password: string, role: "admin" | "user" = "user"): { ok: true } | { ok: false; reason: string } {
  const users = loadUsers();
  if (users.find((u) => u.username === username)) {
    return { ok: false, reason: "用户名已存在" };
  }
  users.push({
    username,
    hash: hashPassword(password),
    role,
    createdAt: new Date().toISOString(),
  });
  saveUsers(users);
  return { ok: true };
}

export function authenticate(username: string, password: string): { ok: true; role: string } | { ok: false; reason: string } {
  const users = loadUsers();
  const user = users.find((u) => u.username === username);
  if (!user) return { ok: false, reason: "用户名或密码错误" };
  if (!verifyPassword(password, user.hash)) return { ok: false, reason: "用户名或密码错误" };
  return { ok: true, role: user.role };
}

export function getUserList(): { username: string; role: string; createdAt: string }[] {
  return loadUsers().map(({ hash, ...rest }) => rest);
}

export function deleteUser(username: string): boolean {
  if (username === "admin") return false;
  const users = loadUsers();
  const idx = users.findIndex((u) => u.username === username);
  if (idx === -1) return false;
  users.splice(idx, 1);
  saveUsers(users);
  return true;
}

export function changePassword(username: string, newPassword: string): boolean {
  const users = loadUsers();
  const user = users.find((u) => u.username === username);
  if (!user) return false;
  user.hash = hashPassword(newPassword);
  saveUsers(users);
  return true;
}
