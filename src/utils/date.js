const DAY = 24 * 60 * 60 * 1000;

/** Today's date as YYYY-MM-DD in local time. */
export function todayISO() {
  return toISODate(new Date());
}

export function toISODate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Date offset by `days` from today, as YYYY-MM-DD. */
export function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Timestamp offset by days/hours from now, as ISO string. */
export function offsetTimestamp(days = 0, hours = 0) {
  return new Date(Date.now() + days * DAY + hours * 60 * 60 * 1000).toISOString();
}

function parseLocal(dateStr) {
  if (!dateStr) return null;
  // YYYY-MM-DD → local midnight (avoid UTC shift)
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(dateStr);
}

export function formatDate(dateStr, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const d = parseLocal(dateStr);
  if (!d || Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', opts);
}

export function formatShortDate(dateStr) {
  return formatDate(dateStr, { day: 'numeric', month: 'short' });
}

/** Whole days from today until the given date (negative = past). */
export function daysUntil(dateStr) {
  const d = parseLocal(dateStr);
  if (!d) return null;
  const today = parseLocal(todayISO());
  return Math.round((d - today) / DAY);
}

export function isOverdue(task) {
  return task.status !== 'Completed' && task.dueDate && daysUntil(task.dueDate) < 0;
}

export function relativeTime(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr${hours > 1 ? 's' : ''} ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
  return formatDate(iso);
}

/** Human label describing a due date relative to today. */
export function dueLabel(dateStr, status) {
  if (status === 'Completed') return formatDate(dateStr);
  const n = daysUntil(dateStr);
  if (n === null) return '—';
  if (n < 0) return `${Math.abs(n)}d overdue`;
  if (n === 0) return 'Due today';
  if (n === 1) return 'Due tomorrow';
  return `In ${n} days`;
}

/** Does the task due date match a deadline filter value? */
export function matchesDeadline(dateStr, filter, status) {
  if (filter === 'all' || !filter) return true;
  const n = daysUntil(dateStr);
  if (n === null) return false;
  switch (filter) {
    case 'overdue':
      return n < 0 && status !== 'Completed';
    case 'today':
      return n === 0;
    case 'week':
      return n >= 0 && n <= 7;
    case 'month':
      return n >= 0 && n <= 30;
    default:
      return true;
  }
}

export { DAY };
