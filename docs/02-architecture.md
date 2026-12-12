# 2. System architecture

## Components

```
                    ┌──────────────────────────── Browser ────────────────────────────┐
                    │ React SPA (Vite build)                                         │
                    │  AuthContext ── JWT in local/sessionStorage                     │
                    │  DataContext ── REST calls (fetch) + Socket.IO client           │
                    └──────────────┬───────────────────────────────┬─────────────────┘
                         HTTP /api │                     WebSocket │ /socket.io
                    ┌──────────────▼───────────────────────────────▼─────────────────┐
  Docker: frontend  │ NGINX :80  – static files, SPA fallback, reverse proxy          │
                    └──────────────┬───────────────────────────────┬─────────────────┘
                    ┌──────────────▼───────────────────────────────▼─────────────────┐
  Docker: backend   │ Node.js :5000                                                    │
                    │  Express app: helmet → cors → json → routes → errorHandler       │
                    │    routes → validate → authenticate → authorize → controller     │
                    │  Socket.IO server: JWT handshake → rooms (user:<id>, admins,     │
                    │    workspace) ← services/realtime.js ← controllers emit events   │
                    └──────────────────────────────┬──────────────────────────────────┘
                                         Mongoose  │ mongodb://mongo:27017/taskflow
                    ┌──────────────────────────────▼──────────────────────────────────┐
  Docker: mongo     │ MongoDB 7  – volume mongo-data (persistent)                      │
                    └─────────────────────────────────────────────────────────────────┘
```

In development (no Docker) the Vite dev server plays NGINX's role: it proxies `/api` and `/socket.io` to `localhost:5000`.

## Request flow example – admin assigns a task
1. The admin submits the task form → `DataContext.createTask()` → `POST /api/tasks` with `Authorization: Bearer <JWT>`.
2. `validate(createTask)` checks the body (title length, valid ids, `YYYY-MM-DD` date, enums) → 400 on failure.
3. `authenticate` verifies the JWT and loads the user (401 if invalid/inactive); `requireAdmin` → 403 for employees.
4. `taskController.createTask` checks that the project exists and the assignee is an **active employee**, saves the task,
   writes an Activity, creates a Notification for the assignee (if their preferences allow it).
5. `emitTo(['admins', 'user:<assignee>'], 'task:created', task)` – Socket.IO pushes the task to every admin tab and to the employee.
6. The HTTP response `201 { success: true, data: task }` returns to the admin; the employee's `DataContext` receives the
   socket event and inserts the task into state → their dashboard and task list re-render without a refresh.

## Design principles applied
- **MVC / separation of concerns:** Mongoose *models*; *controllers* hold business rules; *routes* only wire middleware
  and controllers; React components (views) never call `fetch` directly – they go through `DataContext`/`AuthContext`.
- **Single responsibility:** `tokenService` (JWT), `realtime` (broadcasting), `notificationService`, `activityService`,
  `validate` middleware, central `errorHandler`.
- **DRY:** one response envelope (`utils/response.js`), one `ApiError` class, one `toJSON` plugin for all models,
  shared validator helpers, one `api.js` client on the frontend.
- **Open/closed & dependency direction:** controllers call `emitTo()` without knowing Socket.IO; tests can run the
  Express app without a socket server (`realtime.js` simply no-ops).
- **Security by default:** permissions in the API, field allow-lists (`pick`) against mass assignment, passwords
  `select: false`, validated environment config that fails fast.
- **Preserved frontend contract:** the rewritten `DataContext` keeps the same function names and data shapes the
  pages already used (`createTask`, `employeesById`, `assigneeId`…), so ~40 components needed no changes.

## Folder structure
See the [README](../README.md#project-structure).
