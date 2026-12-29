const express = require("express");
const { isDate, isText } = require("./validate");

const CATEGORIES = ["TRAVEL", "FOOD", "EQUIPMENT", "OTHER"];
const MAX_AMOUNT = 100000;
// Amounts are stored as whole paise to avoid floating point rounding.
const SELECT_EXPENSES = `SELECT expense.id, expense.user_id, user.name AS employee, expense_date,
  category, amount_paise / 100.0 AS amount, description, status
  FROM expense JOIN user ON user.id = expense.user_id`;

function createExpenseRouter(db) {
  const router = express.Router();
  const find = (id) => db.prepare(`${SELECT_EXPENSES} WHERE expense.id = ?`).get(id);

  router.get("/expenses", (req, res) => {
    const rows = req.user.role === "MANAGER"
      ? db.prepare(`${SELECT_EXPENSES} ORDER BY expense.id DESC`).all()
      : db.prepare(`${SELECT_EXPENSES} WHERE expense.user_id = ? ORDER BY expense.id DESC`).all(req.user.id);
    res.json(rows);
  });

  router.post("/expenses", (req, res) => {
    const { expense_date, category, amount, description } = req.body || {};
    const value = Number(amount);
    if (!isDate(expense_date) || !isText(description) || !CATEGORIES.includes(category)) {
      return res.status(400).json({ error: "Enter a date, category and description" });
    }
    if (!(value >= 0.01 && value <= MAX_AMOUNT)) {
      return res.status(400).json({ error: `Amount must be between 0.01 and ${MAX_AMOUNT}` });
    }
    // One day of slack, because the user's time zone can be ahead of the server's.
    if (expense_date > new Date(Date.now() + 86400000).toISOString().slice(0, 10)) {
      return res.status(400).json({ error: "Expense date cannot be in the future" });
    }
    const { lastInsertRowid } = db.prepare(
      "INSERT INTO expense (user_id, expense_date, category, amount_paise, description) VALUES (?, ?, ?, ?, ?)"
    ).run(req.user.id, expense_date, category, Math.round(value * 100), description.trim());
    res.status(201).json(find(lastInsertRowid));
  });

  router.patch("/expenses/:id", (req, res) => {
    if (req.user.role !== "MANAGER") {
      return res.status(403).json({ error: "Only a manager can approve or reject" });
    }
    const { status } = req.body || {};
    if (!["APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({ error: "status must be APPROVED or REJECTED" });
    }
    const result = db.prepare(
      "UPDATE expense SET status = ? WHERE id = ? AND status = 'PENDING' AND user_id <> ?"
    ).run(status, req.params.id, req.user.id);
    if (!result.changes) {
      return res.status(404).json({ error: "No pending claim you can decide with this id" });
    }
    res.json(find(req.params.id));
  });

  return router;
}

module.exports = { createExpenseRouter };
