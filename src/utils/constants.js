export const ROLES = { ADMIN: 'admin', EMPLOYEE: 'employee' };

export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'];
export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
export const PROJECT_STATUSES = ['Planning', 'In Progress', 'Completed', 'On Hold'];
export const PROJECT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
export const EMPLOYEE_STATUSES = ['Active', 'Inactive'];

export const DEPARTMENTS = ['Engineering', 'Design', 'Marketing', 'Product', 'Quality Assurance', 'Operations'];

export const PRIORITY_RANK = { Low: 1, Medium: 2, High: 3, Urgent: 4 };

/** Chart colours – validated categorical/status palette (see README). */
export const CHART_COLORS = {
  Pending: '#F59E0B',
  'In Progress': '#2563EB',
  Completed: '#16A34A',
  Overdue: '#DC2626',
  Low: '#94A3B8',
  Medium: '#2563EB',
  High: '#F97316',
  Urgent: '#DC2626',
  Planning: '#7C3AED',
  'On Hold': '#94A3B8',
  primary: '#F97316',
  secondary: '#2563EB',
};

/** Avatar backgrounds – each gives white initials at least 4.5:1 contrast (WCAG AA). */
export const AVATAR_COLORS = ['#C2410C', '#2563EB', '#15803D', '#7C3AED', '#DB2777', '#0E7490', '#A16207', '#4F46E5'];

/** Earlier low-contrast avatar colours → accessible replacements (for any value still stored). */
export const LEGACY_AVATAR_COLORS = { '#F97316': '#C2410C', '#16A34A': '#15803D', '#0891B2': '#0E7490', '#CA8A04': '#A16207' };

export const DEADLINE_FILTERS = [
  { value: 'all', label: 'Any deadline' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'today', label: 'Due today' },
  { value: 'week', label: 'Due in 7 days' },
  { value: 'month', label: 'Due in 30 days' },
];

export const NOTIFICATION_TYPES = {
  task_assigned: 'Task assigned',
  deadline: 'Deadline approaching',
  task_completed: 'Task completed',
  project_updated: 'Project updated',
  system: 'System',
};

/**
 * Browser storage keys. Only the auth token is stored client-side; all workspace data
 * (users, projects, tasks, notifications, settings) is persisted in MongoDB via the API.
 */
export const STORAGE_KEYS = {
  token: 'tf_token',
};

/** Keys used by the old LocalStorage-only version; removed on start-up so stale data can't be confused with real data. */
export const LEGACY_STORAGE_KEYS = [
  'tf_users',
  'tf_employees',
  'tf_projects',
  'tf_tasks',
  'tf_activities',
  'tf_notifications',
  'tf_settings',
  'tf_session',
  'tf_initialized',
  'tf_sidebar_collapsed',
];
