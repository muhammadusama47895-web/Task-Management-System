/** Pure functions that turn task/project data into chart-ready series. */
import { TASK_PRIORITIES, TASK_STATUSES } from './constants.js';
import { DAY, isOverdue, toISODate } from './date.js';
import { percent, projectProgress } from './helpers.js';

export function taskStats(tasks) {
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
  const pending = tasks.filter((t) => t.status === 'Pending').length;
  const overdue = tasks.filter(isOverdue).length;
  return {
    total: tasks.length,
    completed,
    inProgress,
    pending,
    open: pending + inProgress,
    overdue,
    completionRate: percent(completed, tasks.length),
  };
}

export function statusBreakdown(tasks) {
  return TASK_STATUSES.map((status) => ({ name: status, value: tasks.filter((t) => t.status === status).length }));
}

export function priorityBreakdown(tasks) {
  return TASK_PRIORITIES.map((priority) => {
    const list = tasks.filter((t) => t.priority === priority);
    return {
      name: priority,
      total: list.length,
      completed: list.filter((t) => t.status === 'Completed').length,
      open: list.filter((t) => t.status !== 'Completed').length,
    };
  });
}

/** Tasks completed and created per day for the last `days` days. */
export function dailyActivity(tasks, days = 7) {
  const result = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * DAY);
    const key = toISODate(d);
    result.push({
      key,
      label: days <= 7 ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      completed: tasks.filter((t) => t.completedAt && toISODate(t.completedAt) === key).length,
      created: tasks.filter((t) => t.createdAt && toISODate(t.createdAt) === key).length,
    });
  }
  return result;
}

/** Aggregate daily activity into weekly buckets (for 30/90-day ranges). */
export function weeklyActivity(tasks, days = 30) {
  const daily = dailyActivity(tasks, days);
  const buckets = [];
  for (let i = daily.length; i > 0; i -= 7) {
    const slice = daily.slice(Math.max(0, i - 7), i);
    buckets.unshift({
      label: new Date(`${slice[0].key}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      completed: slice.reduce((s, d) => s + d.completed, 0),
      created: slice.reduce((s, d) => s + d.created, 0),
    });
  }
  return buckets;
}

export function employeeProductivity(tasks, employees) {
  return employees
    .map((e) => {
      const mine = tasks.filter((t) => t.assigneeId === e.id);
      const completed = mine.filter((t) => t.status === 'Completed').length;
      return {
        id: e.id,
        name: e.name.split(' ')[0],
        fullName: e.name,
        total: mine.length,
        completed,
        open: mine.length - completed,
        overdue: mine.filter(isOverdue).length,
        rate: percent(completed, mine.length),
      };
    })
    .filter((e) => e.total > 0)
    .sort((a, b) => b.completed - a.completed);
}

export function projectProgressSeries(projects, tasks) {
  return projects.map((p) => ({
    id: p.id,
    name: p.name,
    progress: projectProgress(p, tasks),
    status: p.status,
    total: tasks.filter((t) => t.projectId === p.id).length,
  }));
}

export function overdueByProject(tasks, projects) {
  return projects
    .map((p) => ({ name: p.name, overdue: tasks.filter((t) => t.projectId === p.id && isOverdue(t)).length }))
    .filter((p) => p.overdue > 0);
}

/**
 * Compare a timestamp field over the last 7 days vs. the 7 days before.
 * Returns a trend object for <StatCard>, or null when there's no baseline.
 */
export function weekOverWeek(items, field, { higherIsGood = true } = {}) {
  const now = Date.now();
  const count = (from, to) =>
    items.filter((i) => {
      if (!i[field]) return false;
      const t = new Date(i[field]).getTime();
      return t > now - from * DAY && t <= now - to * DAY;
    }).length;
  const current = count(7, 0);
  const previous = count(14, 7);
  if (!previous && !current) return null;
  if (!previous) return { value: `+${current}`, direction: 'up', good: higherIsGood, label: 'vs last week' };
  const change = Math.round(((current - previous) / previous) * 100);
  const up = change >= 0;
  return { value: `${up ? '+' : ''}${change}%`, direction: up ? 'up' : 'down', good: up === higherIsGood };
}

/** Tasks that were active in the period: created, completed or due inside the window. */
export function tasksInRange(tasks, days) {
  const from = Date.now() - days * DAY;
  return tasks.filter((t) => {
    const created = new Date(t.createdAt).getTime();
    const completed = t.completedAt ? new Date(t.completedAt).getTime() : null;
    return created >= from || (completed && completed >= from) || (t.status !== 'Completed' && created < from);
  });
}
