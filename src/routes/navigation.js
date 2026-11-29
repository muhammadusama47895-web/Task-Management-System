import { Bell, FolderKanban, LayoutDashboard, ListChecks, BarChart3, Settings, SquareKanban, User, Users } from 'lucide-react';

export const NAV_SECTIONS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/projects', label: 'Projects', icon: FolderKanban },
      { to: '/tasks', label: 'Tasks', icon: ListChecks },
      { to: '/kanban', label: 'Kanban Board', icon: SquareKanban },
      { to: '/employees', label: 'Employees', icon: Users, adminOnly: true },
      { to: '/reports', label: 'Reports', icon: BarChart3 },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell, badge: 'notifications' },
      { to: '/settings', label: 'Settings', icon: Settings },
      { to: '/profile', label: 'Profile', icon: User },
    ],
  },
];

/** Human titles for each top-level route segment (used by navbar + breadcrumbs). */
export const ROUTE_TITLES = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  tasks: 'Tasks',
  kanban: 'Kanban Board',
  employees: 'Employees',
  reports: 'Reports',
  notifications: 'Notifications',
  settings: 'Settings',
  profile: 'Profile',
};
