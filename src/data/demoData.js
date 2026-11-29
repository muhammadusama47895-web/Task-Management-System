/**
 * Realistic demo data for TaskFlow.
 * Dates are generated relative to "today" at seed time so that deadlines,
 * overdue tasks and productivity charts always look current.
 */
import { offsetDate, offsetTimestamp } from '../utils/date.js';

export const DEMO_CREDENTIALS = {
  admin: { email: 'admin@taskflow.com', password: 'Admin123!' },
  employee: { email: 'employee@taskflow.com', password: 'Employee123!' },
};

const EMPLOYEES = [
  ['emp_1', 'Daniel Carter', 'employee@taskflow.com', 'Engineering', 'Frontend Developer', 'Active', '#2563EB', -420],
  ['emp_2', 'Priya Sharma', 'priya.sharma@taskflow.com', 'Engineering', 'Backend Developer', 'Active', '#7C3AED', -610],
  ['emp_3', 'Marcus Johnson', 'marcus.johnson@taskflow.com', 'Design', 'UI/UX Designer', 'Active', '#DB2777', -300],
  ['emp_4', 'Emily Chen', 'emily.chen@taskflow.com', 'Product', 'Product Manager', 'Active', '#16A34A', -820],
  ['emp_5', 'Omar Hassan', 'omar.hassan@taskflow.com', 'Quality Assurance', 'QA Engineer', 'Active', '#0891B2', -250],
  ['emp_6', 'Sofia Rodriguez', 'sofia.rodriguez@taskflow.com', 'Marketing', 'Marketing Specialist', 'Active', '#CA8A04', -180],
  ['emp_7', "Liam O'Connor", 'liam.oconnor@taskflow.com', 'Marketing', 'Content Writer', 'Inactive', '#4F46E5', -500],
];

const PROJECTS = [
  {
    id: 'prj_1',
    name: 'Website Redesign',
    description:
      'Complete redesign of the corporate website with a modern design system, improved accessibility and faster page loads.',
    start: -40,
    due: 20,
    managerId: 'emp_4',
    memberIds: ['emp_1', 'emp_3', 'emp_5'],
    status: 'In Progress',
    priority: 'High',
  },
  {
    id: 'prj_2',
    name: 'Mobile Banking App',
    description:
      'Customer-facing mobile banking application with account overview, transfers, card controls and biometric login.',
    start: -60,
    due: 35,
    managerId: 'emp_4',
    memberIds: ['emp_1', 'emp_2', 'emp_5'],
    status: 'In Progress',
    priority: 'Urgent',
  },
  {
    id: 'prj_3',
    name: 'Q4 Marketing Campaign',
    description:
      'Multi-channel campaign for the Q4 product launch including landing pages, email sequences and social content.',
    start: -5,
    due: 45,
    managerId: 'emp_6',
    memberIds: ['emp_6', 'emp_3'],
    status: 'Planning',
    priority: 'Medium',
  },
  {
    id: 'prj_4',
    name: 'CRM Integration',
    description: 'Integrate the sales CRM with the internal billing platform and automate customer data synchronisation.',
    start: -90,
    due: -10,
    managerId: 'emp_2',
    memberIds: ['emp_2', 'emp_1'],
    status: 'Completed',
    priority: 'High',
  },
  {
    id: 'prj_5',
    name: 'Internal Analytics Dashboard',
    description: 'Self-service analytics dashboard for leadership with KPI tracking, cohort reports and scheduled exports.',
    start: -30,
    due: 60,
    managerId: 'emp_4',
    memberIds: ['emp_2', 'emp_3'],
    status: 'On Hold',
    priority: 'Low',
  },
];

// [title, description, projectId, assigneeId, createdOffset, dueOffset, priority, status, completedOffset]
const TASKS = [
  ['Design new homepage layout', 'Create high-fidelity mockups for the homepage hero, features and testimonials sections.', 'prj_1', 'emp_3', -38, -20, 'High', 'Completed', -22],
  ['Build reusable component library', 'Implement buttons, inputs, cards and modals following the new design tokens.', 'prj_1', 'emp_1', -30, -2, 'High', 'In Progress', null],
  ['Implement responsive navigation', 'Build the header and mobile drawer navigation with keyboard support.', 'prj_1', 'emp_1', -20, 3, 'Medium', 'In Progress', null],
  ['Accessibility audit (WCAG 2.1)', 'Run automated and manual accessibility checks and document all issues.', 'prj_1', 'emp_5', -14, 6, 'Medium', 'Pending', null],
  ['Optimise images and assets', 'Convert hero images to WebP and lazy-load below-the-fold media.', 'prj_1', 'emp_1', -10, 12, 'Low', 'Pending', null],
  ['Write cross-browser test plan', 'Define the browser matrix and regression test cases for the new site.', 'prj_1', 'emp_5', -12, -1, 'High', 'Completed', -2],
  ['Set up authentication API', 'Create endpoints for login, token refresh and biometric enrolment.', 'prj_2', 'emp_2', -55, -25, 'Urgent', 'Completed', -27],
  ['Account overview screen', 'Build the account summary screen showing balances and recent transactions.', 'prj_2', 'emp_1', -40, -6, 'High', 'Completed', -5],
  ['Money transfer flow', 'Implement the multi-step transfer flow with confirmation and receipts.', 'prj_2', 'emp_1', -25, 1, 'Urgent', 'In Progress', null],
  ['Card freeze & unfreeze', 'Allow users to instantly freeze and unfreeze their debit cards.', 'prj_2', 'emp_2', -18, 9, 'High', 'In Progress', null],
  ['Push notification service', 'Integrate push notifications for transactions and security alerts.', 'prj_2', 'emp_2', -9, 18, 'Medium', 'Pending', null],
  ['Regression testing – sprint 6', 'Execute regression suite on iOS and Android builds before release.', 'prj_2', 'emp_5', -6, -3, 'Urgent', 'Pending', null],
  ['Fix login crash on Android 12', 'Investigate and fix the crash reported when opening the app after an OS update.', 'prj_2', 'emp_1', -4, 2, 'Urgent', 'Pending', null],
  ['Define campaign messaging', 'Agree key messages, tone of voice and value propositions for the campaign.', 'prj_3', 'emp_6', -5, 5, 'High', 'In Progress', null],
  ['Landing page wireframes', 'Wireframe the campaign landing page and sign-up journey.', 'prj_3', 'emp_3', -4, 10, 'Medium', 'Pending', null],
  ['Email nurture sequence', 'Draft a five-email nurture sequence for trial sign-ups.', 'prj_3', 'emp_6', -3, 21, 'Medium', 'Pending', null],
  ['Social media content calendar', 'Plan four weeks of social posts across LinkedIn, X and Instagram.', 'prj_3', 'emp_6', -2, 28, 'Low', 'Pending', null],
  ['Map CRM data fields', 'Document the mapping between CRM and billing customer fields.', 'prj_4', 'emp_2', -88, -70, 'High', 'Completed', -72],
  ['Build sync scheduler', 'Nightly job synchronising customer records between both systems.', 'prj_4', 'emp_2', -75, -40, 'High', 'Completed', -41],
  ['CRM settings UI', 'Admin screen for configuring CRM connection and sync rules.', 'prj_4', 'emp_1', -60, -25, 'Medium', 'Completed', -26],
  ['UAT sign-off', 'Coordinate user acceptance testing with the sales team and collect sign-off.', 'prj_4', 'emp_5', -30, -12, 'Medium', 'Completed', -11],
  ['KPI definitions workshop', 'Run a workshop with leadership to agree the KPI definitions.', 'prj_5', 'emp_2', -28, -4, 'Medium', 'Completed', -4],
  ['Dashboard visual design', 'Design chart styles and layout for the analytics dashboard.', 'prj_5', 'emp_3', -20, 15, 'Low', 'Pending', null],
  ['Data warehouse connection', 'Connect the dashboard to the data warehouse read replica.', 'prj_5', 'emp_2', -15, 25, 'Low', 'Pending', null],
  ['Update design system docs', 'Document new components and usage guidelines in the design wiki.', 'prj_1', 'emp_3', -8, -1, 'Low', 'Completed', -1],
  ['Performance budget review', 'Measure Core Web Vitals and agree a performance budget.', 'prj_1', 'emp_1', -7, -3, 'Medium', 'Completed', -3],
];

export function buildDemoData() {
  const employees = EMPLOYEES.map(([id, name, email, department, jobTitle, status, avatarColor, joined]) => ({
    id,
    name,
    email,
    department,
    jobTitle,
    status,
    avatarColor,
    phone: `+44 20 7946 0${String(100 + Number(id.split('_')[1]) * 37).slice(0, 3)}`,
    joinedAt: offsetDate(joined),
  }));

  const users = [
    {
      id: 'usr_admin',
      name: 'Sarah Mitchell',
      email: DEMO_CREDENTIALS.admin.email,
      password: DEMO_CREDENTIALS.admin.password,
      role: 'admin',
      jobTitle: 'Operations Director',
      department: 'Operations',
      avatarColor: '#F97316',
      employeeId: null,
      createdAt: offsetTimestamp(-900),
    },
    {
      id: 'usr_emp1',
      name: 'Daniel Carter',
      email: DEMO_CREDENTIALS.employee.email,
      password: DEMO_CREDENTIALS.employee.password,
      role: 'employee',
      jobTitle: 'Frontend Developer',
      department: 'Engineering',
      avatarColor: '#2563EB',
      employeeId: 'emp_1',
      createdAt: offsetTimestamp(-420),
    },
  ];

  const projects = PROJECTS.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    startDate: offsetDate(p.start),
    dueDate: offsetDate(p.due),
    managerId: p.managerId,
    memberIds: p.memberIds,
    status: p.status,
    priority: p.priority,
    createdAt: offsetTimestamp(p.start),
  }));

  const tasks = TASKS.map(([title, description, projectId, assigneeId, created, due, priority, status, completed], i) => ({
    id: `tsk_${i + 1}`,
    title,
    description,
    projectId,
    assigneeId,
    createdAt: offsetTimestamp(created, -i % 7),
    dueDate: offsetDate(due),
    priority,
    status,
    completedAt: completed !== null ? offsetTimestamp(completed, -3) : null,
    updatedAt: offsetTimestamp(completed ?? created),
  }));

  const activities = [
    ['task_completed', 'Daniel Carter completed “Performance budget review”', 'Daniel Carter', -0.1],
    ['task_assigned', 'Sarah Mitchell assigned “Fix login crash on Android 12” to Daniel Carter', 'Sarah Mitchell', -0.3],
    ['task_completed', 'Marcus Johnson completed “Update design system docs”', 'Marcus Johnson', -1],
    ['task_completed', 'Omar Hassan completed “Write cross-browser test plan”', 'Omar Hassan', -2],
    ['project_created', 'Sarah Mitchell created project “Q4 Marketing Campaign”', 'Sarah Mitchell', -5],
    ['employee_added', 'Sarah Mitchell added Sofia Rodriguez to the Marketing team', 'Sarah Mitchell', -6],
    ['task_status', 'Priya Sharma moved “Card freeze & unfreeze” to In Progress', 'Priya Sharma', -7],
    ['project_updated', 'Sarah Mitchell put “Internal Analytics Dashboard” on hold', 'Sarah Mitchell', -9],
    ['project_completed', 'CRM Integration was marked as completed', 'Priya Sharma', -10],
  ].map(([type, message, actor, days], i) => ({
    id: `act_${i + 1}`,
    type,
    message,
    actor,
    createdAt: offsetTimestamp(days),
  }));

  // recipientId: 'admin' for all admins, otherwise an employee id.
  const notifications = [
    ['emp_1', 'task_assigned', 'New task assigned', 'You have been assigned “Fix login crash on Android 12” (Urgent).', '/tasks', false, -0.3],
    ['emp_1', 'deadline', 'Deadline approaching', '“Money transfer flow” is due tomorrow.', '/tasks', false, -0.5],
    ['emp_1', 'deadline', 'Task overdue', '“Build reusable component library” is past its due date.', '/tasks', false, -1],
    ['emp_1', 'project_updated', 'Project updated', 'The due date for “Website Redesign” was confirmed.', '/projects/prj_1', true, -3],
    ['emp_1', 'task_completed', 'Great work!', 'You completed “Account overview screen”.', '/tasks', true, -5],
    ['admin', 'task_completed', 'Task completed', 'Daniel Carter completed “Performance budget review”.', '/tasks', false, -0.1],
    ['admin', 'deadline', 'Overdue tasks', '2 tasks in “Mobile Banking App” are overdue.', '/projects/prj_2', false, -0.8],
    ['admin', 'task_completed', 'Task completed', 'Marcus Johnson completed “Update design system docs”.', '/tasks', false, -1],
    ['admin', 'project_updated', 'Project updated', '“Internal Analytics Dashboard” status changed to On Hold.', '/projects/prj_5', true, -9],
    ['admin', 'system', 'Welcome to TaskFlow', 'Your workspace has been set up with demo data.', '/dashboard', true, -12],
  ].map(([recipientId, type, title, message, link, read, days], i) => ({
    id: `ntf_${i + 1}`,
    recipientId,
    type,
    title,
    message,
    link,
    read,
    createdAt: offsetTimestamp(days),
  }));

  return { users, employees, projects, tasks, activities, notifications };
}
