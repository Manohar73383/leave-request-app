const isDate = (s) =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const isText = (s) => typeof s === "string" && s.trim().length > 0 && s.length <= 200;

module.exports = { isDate, isText };
