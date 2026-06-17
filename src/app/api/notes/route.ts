import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { readFile, writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import { join, resolve } from "path";

const DATA_DIR = resolve(join(process.cwd(), "data", "notes"));

interface Note {
  id: string;
  title: string;
  content: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

async function ensureDir() { if (!existsSync(DATA_DIR)) await mkdir(DATA_DIR, { recursive: true }); }

async function getUserFile(username: string): Promise<string> {
  await ensureDir();
  return join(DATA_DIR, username + ".json");
}

async function loadNotes(username: string): Promise<Note[]> {
  const file = await getUserFile(username);
  if (!existsSync(file)) return [];
  try { return JSON.parse(await readFile(file, "utf-8")); } catch { return []; }
}

async function saveNotes(username: string, notes: Note[]) {
  await writeFile(await getUserFile(username), JSON.stringify(notes, null, 2), "utf-8");
}

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ notes: await await loadNotes(auth.username) });
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  try {
    const { title, content, color } = await request.json();
    if (!title && !content) return NextResponse.json({ error: "内容不能为空" }, { status: 400 });
    const notes = await await loadNotes(auth.username);
    const now = new Date().toISOString();
    const note: Note = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      title: (title || "").trim(),
      content: (content || "").trim(),
      color: color || "#fef3c7",
      createdAt: now,
      updatedAt: now,
    };
    notes.unshift(note);
    await await saveNotes(auth.username, notes);
    return NextResponse.json({ ok: true, note });
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  try {
    const { id, title, content, color } = await request.json();
    if (!id) return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
    const notes = await await loadNotes(auth.username);
    const idx = notes.findIndex((n) => n.id === id);
    if (idx === -1) return NextResponse.json({ error: "便签不存在" }, { status: 404 });
    notes[idx] = {
      ...notes[idx],
      title: title !== undefined ? title.trim() : notes[idx].title,
      content: content !== undefined ? content.trim() : notes[idx].content,
      color: color || notes[idx].color,
      updatedAt: new Date().toISOString(),
    };
    await await saveNotes(auth.username, notes);
    return NextResponse.json({ ok: true, note: notes[idx] });
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth.ok) return auth.response;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
  const notes = await await loadNotes(auth.username);
  const filtered = notes.filter((n) => n.id !== id);
  if (filtered.length === notes.length) return NextResponse.json({ error: "便签不存在" }, { status: 404 });
  await await saveNotes(auth.username, filtered);
  return NextResponse.json({ ok: true });
}