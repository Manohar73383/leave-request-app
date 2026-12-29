// Sample records so a fresh online demo does not look empty.
function seedDemoData(db) {
  if (db.prepare("SELECT COUNT(*) AS n FROM leave_request").get().n) {
    return;
  }
  const year = new Date().getFullYear();
  const userId = (username) => db.prepare("SELECT id FROM user WHERE username = ?").get(username).id;
  const leave = db.prepare(
    "INSERT INTO leave_request (user_id, from_date, to_date, reason, leave_type, status) VALUES (?, ?, ?, ?, ?, ?)"
  );
  leave.run(userId("asha"), `${year}-01-12`, `${year}-01-14`, "Family function", "CASUAL", "APPROVED");
  leave.run(userId("ravi"), `${year}-02-02`, `${year}-02-03`, "Fever", "SICK", "APPROVED");
  leave.run(userId("ravi"), `${year}-03-09`, `${year}-03-13`, "Vacation", "EARNED", "PENDING");
  const expense = db.prepare(
    "INSERT INTO expense (user_id, expense_date, category, amount_paise, description, status) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const today = new Date().toISOString().slice(0, 10);
  expense.run(userId("asha"), today, "TRAVEL", 125000, "Client visit cab", "APPROVED");
  expense.run(userId("ravi"), today, "EQUIPMENT", 89900, "Keyboard", "PENDING");
}

module.exports = { seedDemoData };
