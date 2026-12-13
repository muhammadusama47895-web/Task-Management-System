# TaskFlow – Full-Stack Task Management System

TaskFlow is a full-stack task management application for teams. **Admins** create projects, assign tasks to
employees, manage the team and track progress. **Employees** see their own tasks and projects and update task status.
Changes appear **in real time** on every connected screen.

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5, Tailwind CSS, React Router, Recharts, React Hook Form, Lucide icons, @dnd-kit |
| Backend | Node.js, Express 5, REST API, express-validator, Helmet, CORS, rate limiting |
| Database | MongoDB 7 + Mongoose 9 |
| Auth & security | bcrypt password hashing (bcryptjs), JWT, role-based access control (Admin / Employee) |
| Real-time | Socket.IO (JWT-authenticated, room-based) |
| Testing | Vitest, Supertest, socket.io-client, React Testing Library, Puppeteer (E2E), mongodb-memory-server |
| DevOps | Docker, Docker Compose, NGINX, GitHub Actions |
| Performance | Google Lighthouse |

Full assessment documentation is in [`docs/`](docs/README.md). The development log is in [`PROGRESS.md`](PROGRESS.md).

---

## Features

| Area | Admin | Employee |
|---|---|---|
| Sign in / register (JWT, bcrypt) | ✅ | ✅ (self-registration always creates an *employee*) |
| Dashboard (KPIs, charts, activity, deadlines) | Workspace-wide | Personal |
| Projects – create / read / update / delete | ✅ | Read projects they're involved in |
| Tasks – create / read / update / delete, assign to employees | ✅ | Read own tasks, **update status only** |
| Kanban board (drag & drop) | All tasks | Own tasks |
| Employees – create / read / update / deactivate / delete | ✅ | ❌ (access restricted) |
| Reports & CSV export | Workspace-wide | Personal |
| Notifications (real-time, deadline reminders, preferences) | ✅ | ✅ |
| Live presence indicator ("Live · N online") | ✅ | ✅ |

Every permission is **enforced by the API**, not only hidden in the UI (see `server/src/middleware/auth.js` and the
controllers).

---

## Project structure

```
Task-Management-System/
├── src/                      React frontend (unchanged design; data layer now uses the API)
│   ├── components/           UI components (common, layout, dashboard, tasks, projects, employees…)
│   ├── context/              AuthContext (JWT session), DataContext (API + Socket.IO), Settings, Toast
│   ├── hooks/                useWorkspace (role-scoped data), useTaskActions, useProjectActions…
│   ├── pages/                Route pages (dashboard, tasks, kanban, projects, employees, reports…)
│   ├── routes/               Route table + guards (protected / role / guest)
│   ├── services/             api.js (fetch wrapper), socket.js (Socket.IO client), storage.js
│   └── tests/                Vitest + Testing Library tests
├── server/                   Node.js / Express API
│   ├── src/
│   │   ├── config/           env.js (validated env vars), db.js (Mongo connection)
│   │   ├── models/           User, Project, Task, Activity, Notification (Mongoose)
│   │   ├── controllers/      Request handlers / business rules
│   │   ├── routes/           Express routers mounted under /api
│   │   ├── middleware/       authenticate, authorize, validate, errorHandler
│   │   ├── validators/       express-validator rule sets
│   │   ├── services/         JWT, real-time emitter, notifications, activity log
│   │   ├── sockets/          Socket.IO server (JWT handshake, rooms, presence)
│   │   ├── seed/             Demo data + seeding
│   │   ├── app.js            Express app (no network port – used by tests)
│   │   └── server.js         Entry point (DB + HTTP + Socket.IO)
│   ├── tests/                Supertest + socket.io-client tests
│   └── Dockerfile
├── e2e/                      Two-browser real-time E2E test, Lighthouse dashboard audit
├── nginx/default.conf        Serves the SPA, proxies /api and /socket.io to the backend
├── Dockerfile                Frontend image (Node build → NGINX)
├── docker-compose.yml        mongo + backend + frontend
├── render.yaml               Render Blueprint for deploying the API
├── .github/workflows/ci.yml  GitHub Actions pipeline
└── docs/                     Assessment documentation & evidence
```

---

## Getting started

You can run TaskFlow **with Docker** (easiest – one command) or **locally with Node.js**.

### Option A – Docker (recommended)

Requirements: [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
# 1. Backend settings (secrets) – then edit server/.env and set a long random JWT_SECRET
cp server/.env.example server/.env
#    Generate a secret:  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 2. Frontend settings (optional demo-login buttons)
cp .env.example .env

# 3. Build and start everything (MongoDB, API, frontend)
docker compose up --build -d

# 4. Open the app
#    http://localhost:8080
```

| Command | What it does |
|---|---|
| `docker compose up --build -d` | Build images and start all containers in the background |
| `docker compose ps` | Show containers and their health status |
| `docker compose logs -f backend` | Follow the API logs (Ctrl+C to stop following) |
| `docker compose stop` | Stop containers (keeps them and the data) |
| `docker compose down` | Remove containers (database volume is **kept**) |
| `docker compose down -v` | Remove containers **and delete the database volume** |
| `docker compose exec backend npm run seed` | Re-seed demo data inside the running backend |

On first start the API sees an empty database and seeds demo data (`SEED_ON_START=true`).

### Option B – Local development

Requirements: Node.js 18+ (22 recommended) and MongoDB (local install, Atlas, or just the Docker container:
`docker run -d --name taskflow-mongo -p 27017:27017 mongo:7`).

```bash
# Backend (terminal 1)
cd server
cp .env.example .env        # then set JWT_SECRET (see above)
npm install
npm run dev                 # http://localhost:5000  (seeds demo data on an empty DB)

# Frontend (terminal 2, repo root)
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173  (Vite proxies /api and /socket.io to :5000)
```

### Demo accounts

Created by the seed script using `SEED_ADMIN_PASSWORD` / `SEED_EMPLOYEE_PASSWORD` from `server/.env`
(the example file uses demo-only values):

| Role | Email | Password (from `.env.example`) |
|---|---|---|
| Admin | `admin@taskflow.com` | `Admin123!` |
| Employee | `employee@taskflow.com` | `Employee123!` |

The other seeded employees have no password yet ("invited"). They can activate their account on the **Register**
page with their email, or an admin can set a password in **Employees → Edit**.

---

## Environment variables

**`server/.env`** (backend – secret, never commit) – see [`server/.env.example`](server/.env.example)

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret for signing login tokens (32+ random characters; required) |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CORS_ORIGIN` | Comma-separated browser origins allowed to call the API |
| `PORT` | API port (default 5000) |
| `BCRYPT_SALT_ROUNDS` | bcrypt cost (default 12) |
| `SEED_ON_START` | `true` = seed demo data when the database is empty |
| `SEED_ADMIN_PASSWORD`, `SEED_EMPLOYEE_PASSWORD` | Passwords for the demo accounts |

**`.env`** (frontend – public build-time values, no secrets) – see [`.env.example`](.env.example)

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API base URL for a deployed frontend (empty = same origin `/api`) |
| `VITE_DEMO_*` | Optional one-click demo logins on the sign-in page |

---

## API overview

Base URL `/api`. All responses use `{ success: true, data, message? }` or
`{ success: false, error: { message, details? } }`. Protected routes need `Authorization: Bearer <token>`.

| Method & path | Access | Description |
|---|---|---|
| `POST /auth/register` | Public | Create an employee account → `{ token, user }` |
| `POST /auth/login` | Public | Sign in → `{ token, user }` |
| `POST /auth/logout` | Signed in | Sign out (client discards the token) |
| `GET /auth/me` · `PATCH /auth/me` | Signed in | Current profile · update profile/settings |
| `PUT /auth/password` | Signed in | Change password |
| `GET /users` · `GET /users/:id` | Signed in | List / read users |
| `POST /users` · `PUT /users/:id` · `DELETE /users/:id` | Admin | Create / update / delete users |
| `GET /projects` · `GET /projects/:id` | Signed in (employees: own) | List / read projects |
| `POST /projects` · `PUT /projects/:id` · `DELETE /projects/:id` | Admin | Create / update / delete projects |
| `GET /tasks` · `GET /tasks/:id` | Signed in (employees: own) | List (filters: `projectId`, `status`, `assigneeId`) / read |
| `POST /tasks` · `DELETE /tasks/:id` | Admin | Create & assign / delete tasks |
| `PUT\|PATCH /tasks/:id` | Admin: all fields · Employee: `status` of own tasks | Update a task |
| `GET /notifications` · `PATCH /notifications/:id` · `PATCH /notifications/read-all` · `DELETE /notifications/:id` | Signed in | Own notifications |
| `GET /activities` | Signed in | Activity feed |
| `POST /admin/reset-demo` | Admin | Restore demo data |
| `GET /health` | Public | Health check (used by Docker) |

Full reference with examples and status codes: [`docs/04-api.md`](docs/04-api.md).

## Real-time (WebSockets)

The browser opens a Socket.IO connection with its JWT. The server puts it in rooms – `user:<id>`, `admins`,
`workspace` – and broadcasts changes made through the API, e.g. `task:created`, `task:updated`, `task:deleted`,
`project:updated`, `notification:new`, `presence:update`, `session:revoked`. When an admin assigns a task, the
employee's dashboard updates and shows a notification without a refresh. Details: [`docs/05-websockets.md`](docs/05-websockets.md).

---

## Testing

```bash
cd server && npm test        # backend: 84 API/auth/CRUD/permission/WebSocket tests
npm test                     # frontend: 31 unit, component & colour-contrast tests
npm run lint                 # frontend lint   (cd server && npm run lint for the backend)
npm run test:e2e             # two-browser real-time E2E test (app must be running; set E2E_BASE_URL for Docker: http://localhost:8080)
```

Latest results: backend **84/84**, frontend **31/31**, E2E **12/12** – see [`docs/07-testing.md`](docs/07-testing.md).

## CI/CD

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request:
frontend lint → test → build; backend lint → tests against a MongoDB service container; then Docker image builds and a
Compose smoke test. No secrets are required. Deployment is **not** automated. See [`docs/08-ci-cd.md`](docs/08-ci-cd.md).

## Deployment notes

The frontend stays on **Vercel**; the API goes to **Render** (Blueprint: [`render.yaml`](render.yaml)) with
**MongoDB Atlas** as the database. Set `VITE_API_URL` in Vercel to the API URL and the Vercel URL as the API's
`CORS_ORIGIN`. Until the API is deployed, the Vercel site cannot sign in. Step-by-step:
[`docs/13-deployment.md`](docs/13-deployment.md).

## Security notes

- Passwords are hashed with bcrypt and never returned by the API (`select: false` + JSON transform).
- JWT is verified on every request and the user is re-loaded, so deactivated users lose access immediately.
- Input validation on every write endpoint; mass-assignment protection (field allow-lists).
- Helmet security headers, restricted CORS, JSON body size limit, login rate limiting.
- Secrets only in `.env` files that git ignores; example files contain placeholders/demo values only.
- The JWT is stored in browser storage (needed because the API may be on another domain than Vercel). This is
  exposed to XSS; React's escaping limits that risk. An httpOnly cookie would be the stronger option for a single-domain deployment.

## License

Created as a university Full Stack Development assessment.
