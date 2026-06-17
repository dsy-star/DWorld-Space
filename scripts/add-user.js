const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.resolve(path.join(__dirname, "..", "data"));
const USERS_FILE = path.join(DATA_DIR, "users.json");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadUsers() {
  ensureDataDir();
  if (!fs.existsSync(USERS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function saveUsers(users) {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("base64");
  const hash = crypto.scryptSync(password, salt, 64).toString("base64");
  return salt + ":" + hash;
}

const action = process.argv[2];
const username = process.argv[3];
const password = process.argv[4];
const role = process.argv[5] || "user";

if (!action) {
  console.log("");
  console.log("DCloud User Manager");
  console.log("Usage:");
  console.log("  node scripts/add-user.js add <username> <password> [role]");
  console.log("  node scripts/add-user.js list");
  console.log("  node scripts/add-user.js delete <username>");
  console.log("");
  process.exit(0);
}

switch (action) {
  case "add": {
    if (!username || !password) {
      console.error("Missing username/password");
      process.exit(1);
    }
    const users = loadUsers();
    if (users.find(function (u) { return u.username === username; })) {
      console.error("ERR 用户名已存在");
      process.exit(1);
    }
    users.push({
      username: username,
      hash: hashPassword(password),
      role: role,
      createdAt: new Date().toISOString(),
    });
    saveUsers(users);
    console.log("OK  Created: " + username + " (" + role + ")");
    break;
  }
  case "list": {
    const users = loadUsers();
    users.forEach(function (u) {
      console.log("  " + u.username + " [" + u.role + "]");
    });
    break;
  }
  case "delete": {
    if (!username) {
      console.error("Missing username");
      process.exit(1);
    }
    if (username === "admin") {
      console.error("ERR 不能删除 admin 用户");
      process.exit(1);
    }
    const users = loadUsers();
    const idx = users.findIndex(function (u) { return u.username === username; });
    if (idx === -1) {
      console.error("ERR 用户不存在");
      process.exit(1);
    }
    users.splice(idx, 1);
    saveUsers(users);
    console.log("OK  Deleted: " + username);
    break;
  }
  default:
    console.error("Unknown action: " + action);
    process.exit(1);
}