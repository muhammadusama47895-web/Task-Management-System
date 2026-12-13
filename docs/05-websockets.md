# 5. WebSocket implementation (Socket.IO)

## Why
Without WebSockets an employee would have to refresh to see a task the admin just assigned. Socket.IO keeps a
persistent connection so the server can **push** changes the moment they happen. It also adds rooms, automatic
reconnection and an HTTP long-polling fallback.

## Connection & authentication (`server/src/sockets/index.js`)
1. After login the client lazy-loads `socket.io-client` and connects with `auth: { token: <JWT> }` (`src/services/socket.js`).
2. Server middleware verifies the JWT and checks the user still exists and is **Active**; otherwise the handshake is
   rejected (`Authentication required` / `Invalid or expired token`).
3. The socket joins rooms:
   | Room | Members | Used for |
   |---|---|---|
   | `user:<id>` | All tabs/devices of one user | Their tasks, notifications, session revocation |
   | `admins` | All admin sockets | Every task/project change, admin notifications |
   | `workspace` | Every signed-in socket | User list changes, presence, demo reset |

## Emitting (`server/src/services/realtime.js`)
Controllers call `emitTo(rooms, event, payload)` **after** the database write succeeds. Helpers decide the audience:
`taskRooms(task)` = admins + the assignee; `projectRooms(project)` = admins + manager + members.

## Events (server → client)
| Event | Payload | Sent to | Client reaction (`src/context/DataContext.jsx`) |
|---|---|---|---|
| `task:created` | task | admins, assignee | insert task |
| `task:updated` | task | admins, (new) assignee | update task |
| `task:deleted` | `{ id }` | admins, assignee; also the *previous* assignee on reassignment | remove task |
| `project:created` / `project:updated` | project | admins, manager, members | upsert project |
| `project:deleted` | `{ id }` | admins, manager, members (and members removed from the team) | remove project + its tasks |
| `user:created` / `user:updated` | user | workspace | upsert user; refresh own profile if it is me |
| `user:deleted` | `{ id }` | workspace | remove user, unassign their tasks |
| `notification:new` | notification | recipient or admins | add to bell + show toast |
| `activity:new` | activity | admins + related users | prepend to activity feed |
| `presence:update` | `{ online: [userIds] }` | workspace | footer shows "Live · N online" |
| `session:revoked` | `{ reason }` | deactivated/deleted user | sign out immediately, show reason on login page |
| `workspace:reset` | `{ by }` | workspace | reload all data |

All client updates are **idempotent upserts**, so receiving an echo of your own change is harmless. On reconnect the
client reloads everything to catch up on events missed while offline.

## Evidence of multi-client communication
- **Automated (backend):** `server/tests/socket.test.js` starts a real server and several real socket clients
  (admin, two employees, two tabs of one employee) and asserts: unauthenticated connections are rejected; the right
  employee (and only them) receives `task:created`; both tabs get `task:updated`; admins get the status change and a
  `task_completed` notification; reassignment removes the task from the old assignee; deactivation revokes the
  session; presence lists online users. **8/8 pass.**
- **End-to-end (real UI, two isolated browsers):** `e2e/realtime-two-clients.cjs` – admin creates a task through the
  form; the employee's open Tasks page shows it without reload (measured **≈110–170 ms**); the employee completes it;
  the admin's list updates (**≈23–29 ms**) and a "Task completed" toast appears. **12/12 pass** (dev server and Docker).
  Screenshots: `docs/evidence/screenshots/04-employee-realtime-new-task.png`, `05-admin-realtime-status-update.png`.

## Demo tip (video)
Open two browser windows side by side – one normal, one private/incognito (separate storage = separate users).
Sign in as Admin in one and Employee in the other, keep the employee on **Tasks**, create a task as admin → it appears
on the right instantly. Then drag it to *Completed* on the employee's Kanban board → the admin sees the toast.
