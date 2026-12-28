const { DatabaseSync } = require("node:sqlite");

function createDb(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS leave_request (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee TEXT NOT NULL,
    from_date TEXT NOT NULL,
    to_date TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING'
  )`);
  return db;
}

module.exports = { createDb };
