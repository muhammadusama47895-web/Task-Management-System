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

export const AVATAR_COLORS = [
  '#F97316',
  '#2563EB',
  '#16A34A',
  '#7C3AED',
  '#DB2777',
  '#0891B2',
  '#CA8A04',
  '#4F46E5',
];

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

export const STORAGE_KEYS = {
  users: 'tf_users',
  employees: 'tf_employees',
  projects: 'tf_projects',
  tasks: 'tf_tasks',
  activities: 'tf_activities',
  notifications: 'tf_notifications',
  settings: 'tf_settings',
  session: 'tf_session',
  initialized: 'tf_initialized',
  sidebar: 'tf_sidebar_collapsed',
};
