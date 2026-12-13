/** Domain enumerations shared by models, validators and the seed script (mirrors src/utils/constants.js in the client). */
module.exports = {
  ROLES: ['admin', 'employee'],
  TASK_STATUSES: ['Pending', 'In Progress', 'Completed'],
  PRIORITIES: ['Low', 'Medium', 'High', 'Urgent'],
  PROJECT_STATUSES: ['Planning', 'In Progress', 'Completed', 'On Hold'],
  EMPLOYEE_STATUSES: ['Active', 'Inactive'],
  DEPARTMENTS: ['Engineering', 'Design', 'Marketing', 'Product', 'Quality Assurance', 'Operations'],
  NOTIFICATION_TYPES: ['task_assigned', 'deadline', 'task_completed', 'project_updated', 'system'],
  // All give white initials at least 4.5:1 contrast (WCAG AA).
  AVATAR_COLORS: ['#C2410C', '#2563EB', '#15803D', '#7C3AED', '#DB2777', '#0E7490', '#A16207', '#4F46E5'],
  // Earlier low-contrast colours → accessible replacements (used by the start-up migration).
  LEGACY_AVATAR_COLORS: { '#F97316': '#C2410C', '#16A34A': '#15803D', '#0891B2': '#0E7490', '#CA8A04': '#A16207' },
};
