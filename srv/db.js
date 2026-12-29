const { DatabaseSync } = require("node:sqlite");
const { hashPassword } = require("./password");

// Demo accounts so the app can be tried straight after cloning.
const DEMO_USERS = [
  { username: "asha", name: "Asha", role: "EMPLOYEE" },
  { username: "ravi", name: "Ravi", role: "EMPLOYEE" },
  { username: "meera", name: "Meera", role: "MANAGER" }
];
const DEMO_PASSWORD = "demo123";

function createDb(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS user (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('EMPLOYEE', 'MANAGER')),
      password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS session (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES user(id),
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS leave_request (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES user(id),
      from_date TEXT NOT NULL,
      to_date TEXT NOT NULL,
      reason TEXT NOT NULL,
      leave_type TEXT NOT NULL DEFAULT 'CASUAL',
      status TEXT NOT NULL DEFAULT 'PENDING'
    );
    CREATE TABLE IF NOT EXISTS expense (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES user(id),
      expense_date TEXT NOT NULL,
      category TEXT NOT NULL,
      amount_paise INTEGER NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING'
    );
  `);
  // Databases created before leave types existed get the new column.
  const columns = db.prepare("PRAGMA table_info(leave_request)").all();
  if (!columns.some((column) => column.name === "leave_type")) {
    db.exec("ALTER TABLE leave_request ADD COLUMN leave_type TEXT NOT NULL DEFAULT 'CASUAL'");
  }
  const insert = db.prepare(
    "INSERT OR IGNORE INTO user (username, name, role, password_hash) VALUES (?, ?, ?, ?)"
  );
  for (const user of DEMO_USERS) {
    insert.run(user.username, user.name, user.role, hashPassword(DEMO_PASSWORD));
  }
  return db;
}

module.exports = { createDb };
