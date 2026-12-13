# 10. Code review – frontend views, APIs, routes and database

## Frontend views (React)
| Route | View (page) | Guard | Data source |
|---|---|---|---|
| `/login`, `/register` | `pages/auth/LoginPage`, `RegisterPage` | `GuestRoute` (signed-in users are redirected) | `AuthContext.login/register` → `POST /api/auth/*` |
| `/dashboard` | `DashboardPage` → `admin/AdminDashboard` or `employee/EmployeeDashboard` | `ProtectedRoute` | `useWorkspace()` (role-scoped data from `DataContext`) |
| `/projects`, `/projects/:id` | `ProjectsPage`, `ProjectDetailsPage` | Protected | projects/tasks; admin actions via `useProjectActions` |
| `/tasks` | `TasksPage` (table/cards, filters) | Protected | `useTaskActions` (create/edit/delete/status) |
| `/kanban` | `KanbanPage` (@dnd-kit drag-and-drop) | Protected | `changeStatus` → optimistic `PATCH /api/tasks/:id` |
| `/employees` | `admin/EmployeesPage` | `RoleRoute roles=[admin]` → `AccessDenied` otherwise | users CRUD |
| `/reports`, `/notifications`, `/profile`, `/settings` | respective pages | Protected | analytics utils, notifications API, `PATCH /api/auth/me`, `PUT /api/auth/password` |

**Component structure:** `components/common` is a small design system (Button, Modal, Badges, FormControls, StatCard,
ProgressBar…); feature folders (`tasks`, `projects`, `employees`, `dashboard`, `kanban`, `layout`) hold composed
components. Forms use React Hook Form with the same rules as the API validators.

**State & data layer (changed in this stage):**
- `context/AuthContext.jsx` – session via JWT; validates a stored token with `GET /api/auth/me` on load
  (`initializing` → full-screen loader instead of a wrong redirect); `signOutLocally` on 401 or `session:revoked`.
- `context/DataContext.jsx` – loads all collections after sign-in, exposes the same CRUD functions as before
  (now `async`, throwing user-friendly errors), applies Socket.IO events, optimistic Kanban updates with rollback.
- `context/SettingsContext.jsx` – preferences stored on the user document (synced across devices).
- `hooks/useWorkspace.js` – role-aware view of the data (unchanged).
- `services/api.js` – single fetch wrapper: base URL, Bearer header, envelope parsing, `ApiError`, 401 handler.

**Review notes:** pages were not rewritten – keeping the context API stable limited the frontend changes to 23 existing files modified/removed (mostly small edits; the three context files were rewritten) plus 3 new source files (`api.js`, `socket.js`, `config/demo.js`) and 4 test files. All
mutation handlers now `await` the API and show an error toast on failure (previously they assumed success). The
insecure self-service password reset was removed. Legacy LocalStorage data (incl. plain-text passwords from the old
demo) is deleted on start-up.

## Express routes → middleware → controllers
```
/api
├── /health                         GET   public
├── /auth        (authRoutes)       POST /register, /login (rate-limited) · POST /logout · GET|PATCH /me · PUT /password
├── /users       (userRoutes)       authenticate → GET / , /:id · requireAdmin → POST, PUT /:id, DELETE /:id
├── /projects    (projectRoutes)    authenticate → GET / , /:id · requireAdmin → POST, PUT, DELETE
├── /tasks       (taskRoutes)       authenticate → GET, PUT|PATCH (controller limits employees) · requireAdmin → POST, DELETE
├── /notifications                  authenticate → GET, PATCH /read-all, PATCH /:id, DELETE /:id
├── /activities                     authenticate → GET
└── /admin/reset-demo               authenticate → requireAdmin → POST
```
Each route chain: `validate(rules)` → `authenticate` → `authorize(role)` → controller. Unknown routes → `notFound`;
every thrown error → `errorHandler` (maps Mongoose validation/cast/duplicate-key errors to 400/409).

## Middleware
| File | Responsibility |
|---|---|
| `middleware/auth.js` | `authenticate`: parse Bearer token, verify JWT, re-load user, reject missing/inactive users. `authorize(...roles)` / `requireAdmin` |
| `middleware/validate.js` | Run express-validator chains; 400 with de-duplicated `details` |
| `middleware/errorHandler.js` | `notFound` + central error → JSON envelope; hides internal errors (500 generic message, logged) |
| `app.js` | `helmet` (security headers), `cors` (allow-list), `compression`, `express.json` (100 kB), `morgan` logging, `trust proxy` |
| `routes/authRoutes.js` | `express-rate-limit` on login/register |

## Controllers (business rules)
| Controller | Notable rules |
|---|---|
| `authController` | register always creates employees (role in body ignored); claims invited records; login rejects inactive; settings deep-merged; password change requires current password |
| `userController` | admin can't demote/deactivate/delete self; delete unassigns tasks & removes memberships; blocked if user manages projects; deactivation revokes sockets |
| `projectController` | employee visibility filter (member/manager/has tasks); date order; referenced users must exist; delete cascades tasks; notifies members |
| `taskController` | employees: own tasks only, `status` field only (403 otherwise); assignee must be an active employee; reassignment notifies new assignee and removes task from the old one's screen; completion notifies admins |
| `notificationController` | only own/admin-audience notifications; deadline reminders generated on read (de-duplicated) |

## Models
See [Database design](03-database.md). Highlights: schema validation mirrors the API validators; passwords hashed in a
pre-save hook and `select: false`; references with `ref`; indexes for every frequent query; shared `toJSON` plugin.

## Possible improvements (honest review)
- Refresh tokens / httpOnly cookies and a token blacklist (currently a JWT stays valid until expiry unless the account is deactivated).
- Pagination on the API for large datasets (the UI paginates client-side; fine for a team-sized workspace).
- Chart fill colours do not all meet the 3:1 graphics contrast guideline (see Lighthouse).
- Some large page components (e.g. `EmployeesPage`, `ReportsPage`) could be split further.
