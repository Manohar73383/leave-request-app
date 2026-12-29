const { LEAVE_TYPES } = require("./leaveTypes");

const DAYS = "julianday(to_date) - julianday(from_date) + 1";

// Adds the bar length of each row, relative to the largest value.
function withPercent(rows) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return rows.map((row) => ({ ...row, percent: (row.value / max) * 100 }));
}

function getDashboard(db, year) {
  const inYear = "substr(from_date, 1, 4) = ?";
  const statusCount = db.prepare(`SELECT COUNT(*) AS n FROM leave_request WHERE status = ? AND ${inYear}`);
  const typeDays = db.prepare(
    `SELECT COALESCE(SUM(${DAYS}), 0) AS n FROM leave_request
     WHERE leave_type = ? AND status = 'APPROVED' AND ${inYear}`
  );
  const employeeDays = db.prepare(
    `SELECT user.name AS label, SUM(${DAYS}) AS value
     FROM leave_request JOIN user ON user.id = leave_request.user_id
     WHERE status = 'APPROVED' AND ${inYear}
     GROUP BY user.id ORDER BY value DESC, label`
  ).all(String(year));

  const byStatus = [["PENDING", "Pending", "Warning"], ["APPROVED", "Approved", "Success"], ["REJECTED", "Rejected", "Error"]]
    .map(([status, label, state]) => ({ label, state, value: statusCount.get(status, String(year)).n }));
  const byType = LEAVE_TYPES.map(({ type, label }) => ({ label, value: typeDays.get(type, String(year)).n }));

  return { byStatus: withPercent(byStatus), byType: withPercent(byType), byEmployee: withPercent(employeeDays) };
}

module.exports = { getDashboard };
