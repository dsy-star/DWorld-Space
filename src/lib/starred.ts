export interface StarredFile {
  path: string;
  name: string;
  type: string;
  parentPath: string;
  size: string | null;
  modified: string;
  rawModified?: string;
}

const STORAGE_KEY = "dcloud-starred";

function isBrowser(): boolean { return typeof window !== "undefined"; }

export function getStarred(): StarredFile[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function saveStarred(files: StarredFile[]): void {
  if (!isBrowser()) return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(files)); } catch { /* ignore */ }
}

export function isStarred(path: string): boolean {
  if (!isBrowser()) return false;
  return getStarred().some((f) => f.path === path);
}

export function toggleStarred(file: StarredFile): boolean {
  if (!isBrowser()) return false;
  const list = getStarred();
  const idx = list.findIndex((f) => f.path === file.path);
  if (idx >= 0) {
    list.splice(idx, 1);
    saveStarred(list);
    return false;
  } else {
    list.unshift(file);
    saveStarred(list);
    return true;
  }
}

export function getStarredCount(): number {
  if (!isBrowser()) return 0;
  return getStarred().length;
}

