# 4. API documentation

Base URL: `http://localhost:5000/api` (direct) or `http://localhost:8080/api` (through NGINX in Docker) or `/api`
via the Vite proxy in development.

## Conventions
- JSON request and response bodies. Max body size 100 kB.
- Protected endpoints require `Authorization: Bearer <JWT>` (from login/register).
- Response envelope:
  - success → `{ "success": true, "data": …, "message"?: "…" }`
  - error → `{ "success": false, "error": { "message": "…", "details"?: [{ "field", "message" }] } }`
- Dates: calendar dates are `YYYY-MM-DD`; timestamps are ISO 8601.
- Ids are MongoDB ObjectIds (24 hex chars). A malformed id → 400.

## Status codes
| Code | When |
|---|---|
| 200 / 201 | OK / created |
| 400 | Validation failed, malformed id/JSON, business rule (e.g. due date before start date, assigning to an inactive user) |
| 401 | No token, invalid/expired token, wrong credentials, account no longer active |
| 403 | Signed in but not allowed (employee calling an admin endpoint, employee editing someone else's task or non-status fields, deactivated account at login) |
| 404 | Resource or route not found |
| 409 | Duplicate (email, project name), or conflict (deleting a user who still manages projects) |
| 429 | Too many login/register attempts (20 per 15 min per IP) |
| 500 | Unexpected server error (logged; generic message returned) |

## Authentication – `/api/auth`
| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| POST | `/register` | Public | `name`, `email`, `password` (8+ chars, upper, lower, digit) | 201 `{ token, user }` – always role `employee`; claims an "invited" employee record with the same email |
| POST | `/login` | Public | `email`, `password` | 200 `{ token, user }` |
| POST | `/logout` | Signed in | – | 200 (stateless JWT; client deletes token) |
| GET | `/me` | Signed in | – | 200 profile incl. `settings` |
| PATCH | `/me` | Signed in | any of `name`, `email`, `jobTitle`, `department`, `avatarColor`, `settings` | 200 profile (role/status cannot be changed here) |
| PUT | `/password` | Signed in | `currentPassword`, `newPassword` | 200; 400 if current password wrong |

Real response from `POST /api/auth/login` (token shortened):
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs…",
    "user": {
      "name": "Daniel Carter", "email": "employee@taskflow.com", "role": "employee",
      "department": "Engineering", "jobTitle": "Frontend Developer", "status": "Active",
      "avatarColor": "#2563EB", "joinedAt": "2025-10-18", "hasLogin": true,
      "employeeId": "6b1da13357f380a0b8db568a", "id": "6b1da13357f380a0b8db568a", "settings": {}
    }
  },
  "message": "Signed in"
}
```

Real validation error (`POST /api/auth/register` with `{"name":"A","email":"bad","password":"weak"}`) → 400:
```json
{ "success": false, "error": { "message": "Name must be 2–60 characters", "details": [
  { "field": "name", "message": "Name must be 2–60 characters" },
  { "field": "email", "message": "A valid email is required" },
  { "field": "password", "message": "Password must be at least 8 characters and include an uppercase letter, a lowercase letter and a number" } ] } }
```

## Users – `/api/users`
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/` | Signed in | Optional `?role=employee`. Employees need names/avatars of colleagues. Passwords are never returned. |
| GET | `/:id` | Signed in | 404 if not found |
| POST | `/` | **Admin** | `name`, `email`, `department`, `jobTitle` required; `phone`, `status`, `role`, `password` optional. No password → invited (`hasLogin: false`). 409 duplicate email |
| PUT | `/:id` | **Admin** | Partial update; `password` resets the user's password. Admin cannot demote/deactivate themselves (400). Deactivation revokes the user's live sessions |
| DELETE | `/:id` | **Admin** | Unassigns their tasks, removes them from project teams, deletes their notifications. 409 if they manage a project; 400 for own account |

## Projects – `/api/projects`
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/` | Signed in | Admin: all. Employee: projects they manage, belong to, or have tasks in |
| GET | `/:id` | Signed in | Employee → 403 for unrelated projects |
| POST | `/` | **Admin** | `name`, `startDate`, `dueDate`, `managerId`, `memberIds[]` (≥1) required; `description`, `status`, `priority` optional. Members are notified |
| PUT | `/:id` | **Admin** | Partial update; due ≥ start validated against stored values |
| DELETE | `/:id` | **Admin** | Also deletes the project's tasks → `{ id, deletedTasks }` |

## Tasks – `/api/tasks`
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/` | Signed in | Filters `projectId`, `status`, `assigneeId`. Employees always get only their own tasks |
| GET | `/:id` | Signed in | Employee → 403 for other people's tasks |
| POST | `/` | **Admin** | `title`, `projectId`, `assigneeId`, `dueDate` required; `description`, `priority`, `status` optional. Assignee must be an active employee. Assignee is notified |
| PUT / PATCH | `/:id` | Admin: any field. **Employee: only `status`, only own tasks** | Any other field from an employee → 403 and nothing is saved. Completing a task sets `completedAt` and notifies admins |
| DELETE | `/:id` | **Admin** | |

Real task object:
```json
{ "title": "CRM settings UI", "description": "Admin screen for configuring CRM connection and sync rules.",
  "projectId": "6b1da13457f380a0b8db5694", "assigneeId": "6b1da13357f380a0b8db568a",
  "status": "Completed", "priority": "Medium", "dueDate": "2026-11-17",
  "completedAt": "2026-11-16T16:32:04.143Z", "createdBy": "6b1da13357f380a0b8db5689",
  "createdAt": "2026-10-13T14:32:04.143Z", "updatedAt": "2026-11-16T19:32:04.143Z", "id": "6b1da13457f380a0b8db56a9" }
```

## Notifications – `/api/notifications` (own only)
| Method | Path | Notes |
|---|---|---|
| GET | `/` | Also generates deadline reminders (due ≤ 2 days / overdue), de-duplicated |
| PATCH | `/:id` | `{ "read": true|false }` |
| PATCH | `/read-all` | → `{ updated }` |
| DELETE | `/:id` | |

## Other
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/activities` | Signed in | Admin: full feed; employee: entries about them (latest 100) |
| POST | `/api/admin/reset-demo` | **Admin** | Re-seeds demo data; keeps self-registered users; broadcasts `workspace:reset` |
| GET | `/api/health` | Public | `{ status, db, uptime }`; 503 if the DB is disconnected |

## Try it with curl
```bash
TOKEN=$(curl -s -X POST localhost:5000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@taskflow.com","password":"Admin123!"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).data.token")
curl -s localhost:5000/api/tasks -H "Authorization: Bearer $TOKEN"
```
