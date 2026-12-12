# 3. Database design (MongoDB + Mongoose)

## Entity relationships

```
          ┌──────────────┐  managerId (1)      ┌───────────────┐
          │    User      │◄────────────────────│   Project     │
          │──────────────│  memberIds (many)   │───────────────│
          │ name, email  │◄────────────────────│ name (unique) │
          │ password*    │                     │ start/due     │
          │ role         │                     │ status, prio  │
          │ status ...   │                     └───────┬───────┘
          └──────┬───────┘                             │ projectId (1)
                 │ assigneeId (1)              ┌───────▼───────┐
                 └────────────────────────────►│    Task       │
                                               │ title, status │
                                               │ priority, due │
                                               └───────────────┘
   Notification.recipient → User (or audience "admin")      Activity.actorId / relatedUserIds → User
```

- A **User** manages many projects, is a member of many projects, and is assigned many tasks.
- A **Project** has one manager, many members and many tasks. Deleting a project deletes its tasks.
- A **Task** belongs to one project and is assigned to one employee (set to `null` if that user is deleted).
- Design decision: the original frontend had separate "employees" and "user accounts". In the database **an employee
  is a User with `role: "employee"`**. This removes duplicated data. An admin can add an employee without a password
  (`hasLogin: false`); the employee activates the account by registering with that email.

## Collections

### users (`server/src/models/User.js`)
| Field | Type / rules |
|---|---|
| name | String, required, 2–60 chars |
| email | String, required, **unique**, lowercase, email format |
| password | bcrypt hash, `select: false` (never returned), optional for invited employees |
| role | `admin` \| `employee` (indexed) |
| department | enum of 6 departments |
| jobTitle, phone | Strings with length/format limits |
| status | `Active` \| `Inactive` (indexed) – inactive users cannot sign in and lose existing sessions |
| avatarColor | hex colour (auto-assigned) |
| joinedAt | Date |
| hasLogin | Boolean (set when a password is stored) |
| settings | Object – notification/appearance/preferences (server enforces notification toggles) |
| createdAt / updatedAt | timestamps |

Pre-save hook hashes the password with bcrypt (`BCRYPT_SALT_ROUNDS`, default 12). Virtual `employeeId` = id for employees.

### projects (`Project.js`)
| Field | Type / rules |
|---|---|
| name | required, 3–80 chars, **unique case-insensitively** (collation index) |
| description | ≤ 600 chars |
| startDate, dueDate | Date, required; due ≥ start |
| status | `Planning` \| `In Progress` \| `Completed` \| `On Hold` |
| priority | `Low` \| `Medium` \| `High` \| `Urgent` |
| managerId | ObjectId → User, required |
| memberIds | [ObjectId → User] |
| createdBy | ObjectId → User |
Indexes: `name` (unique, case-insensitive), `memberIds`, `managerId`, `status`.

### tasks (`Task.js`)
| Field | Type / rules |
|---|---|
| title | required, 3–100 chars |
| description | ≤ 1000 chars |
| projectId | ObjectId → Project, required |
| assigneeId | ObjectId → User (must be an *active employee* when assigned) |
| status | `Pending` \| `In Progress` \| `Completed` |
| priority | `Low` \| `Medium` \| `High` \| `Urgent` |
| dueDate | Date, required |
| completedAt | set automatically when status becomes Completed, cleared otherwise (pre-save hook) |
| createdBy | ObjectId → User |
Indexes: `projectId`, compound `{ assigneeId, status }` (employee task lists), `dueDate` (deadline reminders).

### notifications (`Notification.js`)
`audience` (`admin` = shared by all admins, or `user`), `recipient` → User, `type`, `title`, `message`, `link`, `read`,
`dedupeKey` (unique sparse index – prevents duplicate deadline reminders), `createdAt`.

### activities (`Activity.js`)
`type`, `message`, `actor` (display name), `actorId` → User, `relatedUserIds` (who may see it), `createdAt`.

## JSON representation
A shared `toJSON` plugin returns `id` instead of `_id`, removes `__v` and private fields (password, settings), and
formats calendar dates as `YYYY-MM-DD` (the format the React date inputs and comparisons use).

## Seed data
`server/src/seed/` recreates the original demo workspace (1 admin, 7 employees, 5 projects, 26 tasks, activity,
notifications) with dates relative to today. Run `npm run seed` (keeps self-registered users) or `npm run seed -- --fresh`.
Demo passwords come from environment variables, not source code.
