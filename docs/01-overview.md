# 1. Project overview

## Purpose
TaskFlow is a task management system for small teams. It started as a React frontend that stored data in the
browser's LocalStorage (deployed on Vercel). This stage turned it into a **full-stack application**: a Node.js/Express
REST API, a MongoDB database, JWT authentication with role-based permissions, and real-time updates with Socket.IO,
packaged with Docker and tested in a CI pipeline. The existing UI, pages and design were kept.

## Users and roles
| Role | Can do |
|---|---|
| **Admin** | Sign in; dashboard with workspace KPIs; full CRUD on projects, tasks and employees; assign tasks; reports; reset demo data |
| **Employee** | Sign in or register; personal dashboard; view assigned tasks and related projects; change the **status** of own tasks (table, details modal, Kanban drag-and-drop); notifications; profile & settings |

## Main functionality
- **Authentication:** register, login (with "remember me"), logout, current-user restore on refresh, change password.
- **Projects:** grid/table views, search/filter/sort, create/edit/delete (cascades to tasks), project details with team and progress.
- **Tasks:** table/card views, filters, create/edit/delete, assign to active employees, status changes, Kanban board.
- **Employees (admin):** add (with or without an initial password), edit, deactivate/reactivate, delete, workload view.
- **Notifications:** created by the server for assignments, completions, project updates and deadline reminders; delivered live; per-user preferences enforced by the server.
- **Real-time:** task/project/user changes and notifications reach other connected users instantly; live "N online" indicator; deactivated users are signed out immediately.
- **Reports:** charts and CSV export.

## Entities (MongoDB)
Three core entities with full CRUD – **User**, **Project**, **Task** – plus two supporting collections,
**Notification** and **Activity**. See [Database design](03-database.md).

## Technology choices (and why)
| Choice | Reason |
|---|---|
| Express | Minimal, well-known Node framework; v5 forwards async errors to the error handler automatically |
| MongoDB + Mongoose | Permitted by the brief; schema validation, references and indexes via Mongoose |
| bcryptjs | bcrypt algorithm in pure JavaScript – no native build step in Docker/Windows |
| JWT (Bearer) | Stateless auth that works when frontend (Vercel) and API are on different domains |
| Socket.IO | Rooms, auto-reconnect and polling fallback on top of WebSockets |
| Vitest | Used for both front- and backend. Jest was tried first for the backend but fails with the MongoDB driver (cross-realm `Map` issue in Jest's VM sandbox) – see [Testing](07-testing.md) |
| NGINX | Serves the built SPA efficiently and proxies `/api` + WebSockets, so the browser uses one origin |
