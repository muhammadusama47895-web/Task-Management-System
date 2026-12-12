/** Helpers for calendar dates that the UI handles as "YYYY-MM-DD" strings. */
const DAY = 24 * 60 * 60 * 1000;

/** Date → "YYYY-MM-DD" (UTC, so a stored midnight-UTC date round-trips exactly). */
function toISODate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" for today ± `days`. */
function offsetDate(days) {
  return toISODate(new Date(Date.now() + days * DAY));
}

/** Whole days from today until a date (negative = in the past). */
function daysUntil(value) {
  const iso = toISODate(value);
  if (!iso) return null;
  return Math.round((Date.parse(iso) - Date.parse(toISODate(new Date()))) / DAY);
}

module.exports = { DAY, toISODate, offsetDate, daysUntil };
