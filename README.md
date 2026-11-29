# TaskFlow – Professional Task Management System

TaskFlow is a modern, responsive **frontend-only** SaaS task management system built with React, Vite and Tailwind CSS.
Organisations can manage employees, projects, tasks, deadlines and productivity through role-based Admin and Employee workspaces.

> **Project stage:** Frontend only. All data is stored in the browser's **LocalStorage** and seeded with realistic demo data on first launch.
> The backend, database and real-time server will be developed separately later.

---

## ✨ Features

| Area | What's included |
| --- | --- |
| **Authentication** | Login, registration, show/hide password, remember me, simulated forgot-password flow, one-click demo logins, protected routes, role-based navigation |
| **Admin dashboard** | 6 KPI cards with live trends, task-status donut, weekly productivity chart, project progress, recent tasks table, activity feed |
| **Employee dashboard** | Personal KPIs, assigned tasks, upcoming deadlines, notifications, productivity chart, current projects |
| **Projects** | Grid & table views, search, status/deadline filters, sorting, pagination, create/edit/delete (with confirmation), project details page with team, progress and related tasks |
| **Tasks** | Table & card views, search, filters (project, employee, priority, status, deadline), sorting, pagination, modal create/edit with validation, details modal, inline status changes |
| **Kanban board** | Drag-and-drop (mouse, touch & keyboard) across Pending / In Progress / Completed with LocalStorage persistence |
| **Employees** *(admin only)* | Table (cards on mobile), search, department/status filters, add/edit, details view with workload, deactivate/reactivate |
| **Reports** | Completion trend, tasks by status & priority, project progress, employee productivity, overdue statistics, 7/30/90-day filters, CSV export |
| **Notifications** | Unread badge, dropdown, full page with tabs & type filter, mark read/unread, mark all read, delete, automatic deadline reminders |
| **Profile & settings** | Edit profile & avatar colour, change password, notification preferences (actually control which notifications you receive), appearance (compact density, reduce motion, collapsed sidebar), default views, rows per page, **admin reset demo data** |
| **Global** | Workspace search in the navbar, breadcrumbs, toast feedback, empty & loading states, 404 & access-denied pages, route-level code splitting |

### Role permissions

| Capability | Admin | Employee |
| --- | :---: | :---: |
| View all projects/tasks | ✅ | Own only |
| Create / edit / delete projects & tasks | ✅ | ❌ |
| Update task status | ✅ | Own tasks only |
| Kanban drag & drop | ✅ | Own tasks only |
| Employee management | ✅ | ❌ (Access restricted) |
| Reports | Workspace-wide | Personal |
| Reset demo data | ✅ | ❌ |

---

## 🔑 Demo credentials

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@taskflow.com` | `Admin123!` |
| Employee | `employee@taskflow.com` | `Employee123!` |

You can also click **Admin demo** or **Employee demo** on the login page, or register a new account (new accounts get the Employee role).

---

## 🛠️ Tech stack

- [React 18](https://react.dev/) + [Vite 5](https://vitejs.dev/)
- [Tailwind CSS 3](https://tailwindcss.com/)
- [React Router 6](https://reactrouter.com/)
- [Recharts](https://recharts.org/) – charts
- [@dnd-kit/core](https://dndkit.com/) – accessible drag and drop
- [React Hook Form](https://react-hook-form.com/) – form validation
- [Lucide React](https://lucide.dev/) – icons
- LocalStorage – data persistence

---

## 🚀 Getting started

**Requirements:** Node.js 18+ and npm.

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (http://localhost:5173)
npm run dev

# 3. Create a production build in /dist
npm run build

# 4. Preview the production build locally
npm run preview
```

---

## 📁 Folder structure

```
src/
├── components/
│   ├── auth/          # Auth layout, password input, forgot-password modal
│   ├── common/        # Design system: Button, Modal, Badges, StatCard, FormControls, Pagination…
│   ├── dashboard/     # Charts, activity feed, project overview, recent tasks, deadlines
│   ├── employees/     # Employee table, form and details modals
│   ├── kanban/        # Kanban column and draggable card
│   ├── layout/        # App layout, sidebar, navbar, breadcrumbs, search, menus
│   ├── projects/      # Project card, table and form modal
│   ├── reports/       # Report charts
│   └── tasks/         # Task table, card, filters, form and details modals
├── context/           # Auth, Data (CRUD + activity + notifications), Settings, Toast providers
├── data/              # Demo data generator
├── hooks/             # useWorkspace (role-scoped data), useTaskActions, useProjectActions, filters, pagination
├── pages/
│   ├── admin/         # Admin dashboard, employee management
│   ├── auth/          # Login, register
│   ├── employee/      # Employee dashboard
│   ├── notifications/
│   ├── profile/
│   ├── projects/      # Projects list, project details
│   ├── reports/
│   ├── settings/
│   └── tasks/         # Tasks list, Kanban board
├── routes/            # Route table, guards (protected / role / guest), navigation config
├── services/          # LocalStorage wrapper + data initialisation/reset
├── utils/             # Constants, date helpers, analytics, CSV export, misc helpers
├── App.jsx
├── main.jsx
└── index.css          # Tailwind layers and design tokens
```

### Data flow

```
LocalStorage ⇄ services/dataService ⇄ DataContext (CRUD actions)
                                          ⇣
                       useWorkspace() – applies role permissions
                                          ⇣
                                   Pages & components
```

All persistence goes through `src/services/`, so replacing LocalStorage with real API calls later only requires changes in the service and context layers.

### Demo data

- 7 employees, 5 projects, 26 tasks, activity entries and notifications.
- Dates are generated **relative to the first launch date**, so deadlines and charts always look current.
- Data is seeded only once (`tf_initialized` flag), so your changes survive page refreshes.
- Admins can restore the original data in **Settings → Data management → Reset data** (with confirmation).

---

## ☁️ Deploying to Vercel

The project is ready to deploy. `vercel.json` sets the Vite build and an SPA rewrite so deep links like `/projects/prj_1` work on refresh.

**Option A – Dashboard**
1. Push the project to a GitHub repository.
2. In [Vercel](https://vercel.com/new), choose **Import Project** and select the repository.
3. Vercel detects Vite automatically (build command `npm run build`, output directory `dist`).
4. Click **Deploy**.

**Option B – CLI**
```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production deployment
```

No environment variables are needed.

---

## ⚠️ Limitations (frontend-only stage)

- **Simulated authentication:** passwords are stored in plain text in LocalStorage, and sessions are client-side only. This is **not secure** and is for demonstration purposes only. A real backend must hash passwords and issue server-validated tokens.
- **Per-browser data:** each browser/device has its own copy of the data. Changes are not shared between users or devices.
- **No real email:** "Forgot password" lets you set a new password directly instead of sending a reset link.
- **No real-time updates:** notifications are generated locally when actions happen, and deadline reminders are checked when the app loads.
- **Storage limits:** LocalStorage is limited to about 5 MB per origin.
- Clearing site data in the browser removes all changes. The demo data reloads on the next visit.

---

## 📄 License

Created as a university Full Stack Development assignment.
