const express = require("express");

const isDate = (s) =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const isText = (s) => typeof s === "string" && s.trim().length > 0 && s.length <= 200;

function createRouter(db) {
  const router = express.Router();
  router.use(express.json());

  router.get("/leaves", (req, res) => {
    res.json(db.prepare("SELECT * FROM leave_request ORDER BY id DESC").all());
  });

  router.post("/leaves", (req, res) => {
    const { employee, from_date, to_date, reason } = req.body || {};
    if (!isText(employee) || !isText(reason) || !isDate(from_date) || !isDate(to_date)) {
      return res.status(400).json({ error: "employee, reason, from_date and to_date (YYYY-MM-DD) are required" });
    }
    if (to_date < from_date) {
      return res.status(400).json({ error: "to_date must not be before from_date" });
    }
    const overlap = db.prepare(
      `SELECT id FROM leave_request
       WHERE employee = ? AND status <> 'REJECTED' AND from_date <= ? AND to_date >= ?`
    ).get(employee.trim(), to_date, from_date);
    if (overlap) {
      return res.status(409).json({ error: "Dates overlap an existing request" });
    }
    const { lastInsertRowid } = db.prepare(
      "INSERT INTO leave_request (employee, from_date, to_date, reason) VALUES (?, ?, ?, ?)"
    ).run(employee.trim(), from_date, to_date, reason.trim());
    res.status(201).json(db.prepare("SELECT * FROM leave_request WHERE id = ?").get(lastInsertRowid));
  });

  router.patch("/leaves/:id", (req, res) => {
    const { status } = req.body || {};
    if (!["APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({ error: "status must be APPROVED or REJECTED" });
    }
    const result = db.prepare(
      "UPDATE leave_request SET status = ? WHERE id = ? AND status = 'PENDING'"
    ).run(status, req.params.id);
    if (!result.changes) {
      return res.status(404).json({ error: "No pending request with this id" });
    }
    res.json(db.prepare("SELECT * FROM leave_request WHERE id = ?").get(req.params.id));
  });

  return router;
}

module.exports = { createRouter };
