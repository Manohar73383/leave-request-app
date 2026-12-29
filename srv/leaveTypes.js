// Days each employee gets per calendar year.
const LEAVE_TYPES = [
  { type: "CASUAL", label: "Casual leave", total: 12 },
  { type: "SICK", label: "Sick leave", total: 10 },
  { type: "EARNED", label: "Earned leave", total: 15 }
];

function getBalances(db, userId, year) {
  const used = db.prepare(
    `SELECT COALESCE(SUM(julianday(to_date) - julianday(from_date) + 1), 0) AS days
     FROM leave_request
     WHERE user_id = ? AND leave_type = ? AND status <> 'REJECTED' AND substr(from_date, 1, 4) = ?`
  );
  return LEAVE_TYPES.map((leave) => {
    const { days } = used.get(userId, leave.type, String(year));
    return { ...leave, used: days, remaining: leave.total - days };
  });
}

module.exports = { LEAVE_TYPES, getBalances };
