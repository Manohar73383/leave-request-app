const express = require("express");
const { createAuth } = require("./auth");

const isDate = (s) =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const isText = (s) => typeof s === "string" && s.trim().length > 0 && s.length <= 200;

const SELECT_LEAVES = `SELECT leave_request.id, leave_request.user_id, user.name AS employee,
  from_date, to_date, reason, status
  FROM leave_request JOIN user ON user.id = leave_request.user_id`;

function createRouter(db) {
  const router = express.Router();
  const auth = createAuth(db);
  router.use(express.json());
  router.use(auth.router);
  router.use(auth.requireUser);

  const findLeave = (id) => db.prepare(`${SELECT_LEAVES} WHERE leave_request.id = ?`).get(id);

  // Managers see every request, employees only their own.
  router.get("/leaves", (req, res) => {
    const rows = req.user.role === "MANAGER"
      ? db.prepare(`${SELECT_LEAVES} ORDER BY leave_request.id DESC`).all()
      : db.prepare(`${SELECT_LEAVES} WHERE leave_request.user_id = ? ORDER BY leave_request.id DESC`)
        .all(req.user.id);
    res.json(rows);
  });

  router.post("/leaves", (req, res) => {
    const { from_date, to_date, reason } = req.body || {};
    if (!isText(reason) || !isDate(from_date) || !isDate(to_date)) {
      return res.status(400).json({ error: "Enter a reason and valid from and to dates" });
    }
    if (to_date < from_date) {
      return res.status(400).json({ error: "To date must not be before from date" });
    }
    const overlap = db.prepare(
      `SELECT id FROM leave_request
       WHERE user_id = ? AND status <> 'REJECTED' AND from_date <= ? AND to_date >= ?`
    ).get(req.user.id, to_date, from_date);
    if (overlap) {
      return res.status(409).json({ error: "Dates overlap an existing request" });
    }
    const { lastInsertRowid } = db.prepare(
      "INSERT INTO leave_request (user_id, from_date, to_date, reason) VALUES (?, ?, ?, ?)"
    ).run(req.user.id, from_date, to_date, reason.trim());
    res.status(201).json(findLeave(lastInsertRowid));
  });

  router.patch("/leaves/:id", (req, res) => {
    if (req.user.role !== "MANAGER") {
      return res.status(403).json({ error: "Only a manager can approve or reject" });
    }
    const { status } = req.body || {};
    if (!["APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({ error: "status must be APPROVED or REJECTED" });
    }
    const result = db.prepare(
      "UPDATE leave_request SET status = ? WHERE id = ? AND status = 'PENDING' AND user_id <> ?"
    ).run(status, req.params.id, req.user.id);
    if (!result.changes) {
      return res.status(404).json({ error: "No pending request you can decide with this id" });
    }
    res.json(findLeave(req.params.id));
  });

  return router;
}

module.exports = { createRouter };
