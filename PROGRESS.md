# TaskFlow – Development Progress Log

> Read this file first when resuming after an interruption. Resume from the
> **Current stage** below; don't repeat completed stages or overwrite working code.

**Last updated:** 2026-12-13
**Current stage:** Branch `feature/full-stack` pushed to GitHub (not merged); GitHub Actions passed. Test-coverage setup fixed locally (2026-12-13, see below). Next: user deploys API (Atlas + Render) per docs/13-deployment.md.

---

## Stage status

| # | Stage | Status |
|---|-------|--------|
| 1 | Inspect existing project, plan | ✅ Done |
| 2 | Node.js + Express backend | ✅ Done |
| 3 | MongoDB models + connection | ✅ Done |
| 4 | Auth (bcrypt, JWT) + role permissions | ✅ Done |
| 5 | CRUD APIs (users, projects, tasks) | ✅ Done (+ notifications, activities) |
| 6 | Connect React frontend to API | ✅ Done |
| 7 | Socket.IO real-time | ✅ Done (verified with 2 real browser sessions) |
| 8 | Docker + Docker Compose | ✅ Done |
| 9 | Automated tests | ✅ Backend 84/84, frontend 32/32, E2E 12/12 (Docker) + 12/12 (cross-origin), routes 30/30 |
| 10 | GitHub Actions CI | ✅ GitHub run #1 passed (all 3 jobs, incl. browser E2E on Linux Chrome) |
| 11 | Lighthouse + performance | ✅ Local prod build: Perf 96–100, A11y/BP/SEO 100 · ⏳ live site after deploy |
| 12 | Documentation + video script | ✅ Done |

---

## Stage 1 – Inspection findings

- Frontend: React 18 + Vite 5 + Tailwind, ~7,400 lines in `src/`. All data went through
  `src/context/DataContext.jsx` + `AuthContext.jsx` + `services/dataService.js` (LocalStorage).
- Frontend stays at the repo root (keeps the existing Vercel setup working); backend lives in `server/`.
- **Design decision:** the frontend had separate "employees" and "users" collections. In the backend an
  employee *is* a `User` with `role: "employee"` → three core entities: **User, Project, Task**
  (+ supporting `Activity`, `Notification`).
- Admin can add an employee without a password ("invited"); the employee claims it via Register.

## Stage 2–5 – Backend (server/)

Created:
- `server/package.json`, `server/.env.example`, `server/.env` (local only, git-ignored, random JWT secret)
- `src/app.js`, `src/server.js`
- `src/config/env.js`, `src/config/db.js`
- `src/models/User.js, Project.js, Task.js, Activity.js, Notification.js, plugins/toJSON.js`
- `src/middleware/auth.js, validate.js, errorHandler.js`
- `src/validators/*` (express-validator rules)
- `src/controllers/auth, user, project, task, notification, activity, admin`
- `src/routes/*` (mounted under `/api`)
- `src/services/tokenService.js, realtime.js, activityService.js, notificationService.js`
- `src/sockets/index.js` (Socket.IO with JWT handshake + rooms)
- `src/seed/demoData.js, seedService.js, seed.js`
- `src/utils/*`

Modified: `.gitignore` (allow `.env.example`, ignore `coverage`).

Manual checks run (curl against API + MongoDB in Docker): health 200, bad login 401,
missing credentials 400, no token 401, employee creating project 403, employee sees only own 8 tasks. ✅

## Stage 6–7 – Frontend integration + real-time

Created: `src/services/api.js` (fetch wrapper, JWT storage), `src/services/socket.js`, `src/config/demo.js`,
`.env.example`, `.env.local` (local only), `e2e/realtime-two-clients.cjs`.
Rewritten (same public API, now backed by REST + Socket.IO): `src/context/AuthContext.jsx`,
`src/context/DataContext.jsx`, `src/context/SettingsContext.jsx` (settings stored on the user in MongoDB).
Modified: `src/App.jsx` (Auth wraps Data), `src/main.jsx`, `src/routes/guards.jsx` (loader while token is checked),
`src/components/layout/AppLayout.jsx` (load/error states, "Live · N online" indicator),
`src/hooks/useTaskActions.jsx`, `src/hooks/useProjectActions.jsx`, `src/pages/admin/EmployeesPage.jsx`
(async + error toasts, **Delete employee**), `src/components/employees/EmployeeFormModal.jsx` (optional password),
`src/components/employees/EmployeeTable.jsx`, `src/pages/auth/LoginPage.jsx` (demo creds from env),
`src/components/auth/ForgotPasswordModal.jsx` (old self-reset let anyone change any password → now admin reset),
`src/pages/profile/ProfilePage.jsx`, `src/pages/settings/SettingsPage.jsx`, `src/utils/constants.js`, `vite.config.js` (dev proxy).
Deleted (replaced by the server): `src/services/dataService.js`, `src/data/demoData.js` (moved to `server/src/seed/`).
Old LocalStorage data keys are cleared on start-up; only the JWT is kept in browser storage.

Checks: `vite build` ✅. **E2E (`npm run test:e2e`, 2 isolated headless Chrome sessions): 12 passed / 0 failed.**
Admin→employee task:created delivered in ~170 ms; employee→admin status change in ~29 ms; persisted after reload.
Screenshots in `docs/evidence/screenshots/01–05`. Debugging notes: first runs failed because of test-script bugs
(paginated list; selector matched the navbar search) – fixed in the script, not the app.
One `net::ERR_SOCKET_NOT_CONNECTED` console entry seen once on the admin page — likely the socket closing when the
script shuts the browser; to re-check during the Docker run.

## Stage 8 – Docker

Created: `docker-compose.yml`, `Dockerfile` (frontend: multi-stage Node build → NGINX), `nginx/default.conf`
(serves SPA, proxies `/api` + `/socket.io` with WebSocket upgrade), `.dockerignore`, `server/Dockerfile`
(node:22-alpine, prod deps only, non-root user, HEALTHCHECK), `server/.dockerignore`.
Renamed local frontend env `.env.local` → `.env` (read by both Vite and compose; git-ignored).

Verified:
- `docker compose up --build -d` → start order mongo (healthy) → backend (healthy) → frontend. ✅
- Backend logs: connected to `mongo/taskflow`, auto-seeded empty DB, running with NODE_ENV=production. ✅
- `http://localhost:8080/api/health` via NGINX → 200, db connected; SPA deep link `/projects/abc` → 200. ✅
- **E2E against Docker (port 8080): 12 passed / 0 failed** (WebSockets work through NGINX). Screenshots in `docs/evidence/screenshots/docker/`.
- Persistence: created a project → `docker compose down` → `up` → project still present, no re-seed. ✅ (marker removed afterwards)
- Image sizes: frontend 75 MB, backend 282 MB.
- `net::ERR_SOCKET_NOT_CONNECTED`: appeared in 2 of 6 E2E runs, never with a failed API call or failed check.
  **Resolved in Stage 11:** Lighthouse showed it was the Google Fonts file download, not our WebSocket. Fonts are now self-hosted.

## Stage 9 – Tests

- **Issue found & fixed:** Jest hung / failed with
  `MongooseServerSelectionError: Missing required sub-document 'driver'`. Cause: Jest runs tests in a
  separate VM realm, so the MongoDB driver's `Map` isn't recognised by BSON (`instanceof` fails across
  realms). **Fix:** switched backend tests to **Vitest** (runs in the normal Node context).
- Test files: `server/tests/{auth,users,projects,tasks,notifications,seed,socket}.test.js` + `tests/helpers/*`,
  `server/vitest.config.mjs`, `server/eslint.config.js`.
- **Result (`npm test` in server/): 7 files, 82 passed / 0 failed.**
- Socket tests start a real Socket.IO server and connect multiple real clients (admin + 2 employees).
- Mutation check: temporarily allowed employees to edit task titles → the permission test failed as expected → code restored.
- `npm run lint` (server) → 0 errors, 0 warnings.

Frontend (added later in Stage 9):
- Tooling: Vitest **3** + Testing Library + jsdom, ESLint **9** (+ react, react-hooks plugins).
  Version notes: latest Vitest needs Vite 6+ (project is on Vite 5 – not upgraded to avoid risk);
  `eslint-plugin-react` doesn't support ESLint 10 yet; `@testing-library/jest-dom` pinned to v6.
- Files: `src/tests/setup.js`, `src/tests/utils.test.js`, `src/tests/api.test.js`, `src/tests/auth-ui.test.jsx`,
  `eslint.config.js`, `vite.config.js` (test block), `package.json` scripts (`test`, `test:watch`, `lint`, `test:e2e`).
- **Result (`npm test` at repo root): 3 files, 21 passed / 0 failed.**
- Lint fixed 2 pre-existing issues in the original frontend: unused `useState` import (`TasksPage.jsx`), and an
  invisible BOM character in `exportCsv.js` → now `String.fromCharCode(0xfeff)` (+ byte-level unit test).
  While fixing it I briefly introduced a bug (the shell turned the escape into the literal text "FEFF"); caught on
  review, corrected, and covered by the new test.
- `npm run lint` (frontend) → clean. `vite build` → OK.

## Stage 10 – CI/CD

Created `.github/workflows/ci.yml` (push / pull_request / manual). Jobs: **frontend** (npm ci → lint → test → build →
upload `dist` artifact), **backend** (MongoDB service container → npm ci → lint → test → app-load check),
**docker** (needs both; build images → `compose up --wait` → curl smoke tests through NGINX → logs → `down -v`).
No secrets needed (CI generates a throwaway JWT secret). No automatic deployment is configured.

Validation done locally (GitHub has NOT run it yet – that requires pushing):
- YAML parsed OK (3 jobs).
- Clean copy of only git-committable files (no `.env`, no node_modules) → ran the exact job commands:
  frontend lint ✅ / 21 tests ✅ / build ✅; backend `npm ci` ✅ / lint ✅ / 82 tests ✅ / app-load ✅;
  docker build ✅ / compose up --wait → all 3 healthy ✅ / HTML ✅ / health via NGINX ✅ / `/api/tasks` → 401 ✅.
- Real stack then restored with `docker compose up --build -d` (volume kept, no re-seed).

## Stage 11 – Lighthouse & performance

Tool: Lighthouse 13.8 (CLI + user-flow API) on local Chrome, headless. Reports (HTML+JSON+PNG) in `docs/evidence/lighthouse/`.

| Target | Perf | A11y | Best Pr. | SEO | Key metric |
|---|---|---|---|---|---|
| Vercel (original), /login, mobile | 72 | 95 | 100 | 91 | LCP 4.0 s |
| Vercel (original), /login, desktop | 72 | 96 | 100 | 91 | LCP 2.4 s |
| Docker build BEFORE fixes, /login, mobile | 93 | 95 | 100 | 91 | FCP 2.5 s |
| Docker build BEFORE fixes, /login, desktop | 83 | 96 | 96 | 91 | FCP 1.8 s |
| Docker build AFTER fixes, /login, mobile | **99** | 95 | **100** | **100** | FCP 0.8 s |
| Docker build AFTER fixes, /login, desktop | **100** | 96 | **100** | **100** | FCP 0.2 s |
| AFTER, admin dashboard (signed in), desktop | **100** | 96 | 100 | 100 | LCP 0.7 s, TBT 0 ms |
| AFTER, employee dashboard (signed in), desktop | **100** | 96 | 100 | 100 | LCP 0.7 s |

(localhost vs Vercel are not directly comparable – compare BEFORE vs AFTER on the same target.)

Problems found → fixes:
1. Render-blocking Google Fonts CSS (~1.6–1.9 s) → self-hosted `@fontsource-variable/inter` (`src/main.jsx`, `index.html`, `tailwind.config.js`).
2. Console error `net::ERR_SOCKET_NOT_CONNECTED` = Google Fonts woff2 download failing intermittently (this also
   explains the E2E console entry seen in Stage 8 — it was NOT the WebSocket) → gone with self-hosting.
3. No robots.txt (SPA fallback served HTML → 23 errors) → `public/robots.txt`.
4. 24 KiB unused JS on the login page → `socket.io-client` lazy-loaded (`src/services/socket.js`, `DataContext.jsx`);
   main chunk 102 KB → 60 KB.
5. Progress bars without accessible names → `aria-label` in `ProgressBar.jsx`.
6. Pie-chart slices (`role=img`) without alt text → `aria-label` per slice + text summary (`TaskStatusChart.jsx`).
   (First attempt – only a wrapper label – did not pass; re-audit showed it, then fixed per slice.)

Not changed (needs user decision): **colour contrast** of the brand orange `#F97316` with white/on white (~2.8:1,
WCAG AA needs 4.5:1). Fixing it means a darker orange (e.g. `#C2410C`) = visible design change.
Also ignored: Lighthouse's experimental "Agentic Browsing" category (llms.txt etc.) – not one of the four required.

Re-checked after changes: frontend lint ✅, 21 tests ✅, build ✅, Docker E2E 12/12 ✅ with **no console errors**.
Scripts added: `e2e/lighthouse-dashboard.mjs` (`npm run lighthouse:dashboard`); `lighthouse` added as dev dependency.

## Stage 12 – Documentation & evidence

Created/rewritten: `README.md` (full-stack), `docs/README.md` + `docs/01-overview` … `docs/12-video-script.md`,
`docs/evidence/test-results/*.txt` (raw outputs regenerated from the final code), coverage summary.
Small code fix found while documenting real API responses: duplicate validation messages → de-duplicated in
`server/src/middleware/validate.js` (+1 test). Corrected a wrong file count I had written in the code-review doc.

### Final verification (all on the final code, 2026-12-12)
- Lint: frontend ✅ clean, backend ✅ clean
- Backend tests: **83 passed / 0 failed** (coverage: statements 94.1 %, branches 79.9 %, functions 94.6 %, lines 96.3 %)
- Frontend tests: **21 passed / 0 failed**; `vite build` ✅
- Docker: rebuilt, 3 containers healthy; **E2E vs Docker 12 passed / 0 failed, no console errors**
- Secret scan: real JWT secret not present in any committable file; no `.env` file would be committed.

## Follow-up session – user decisions (2026-12-12)

User decisions: (1) separate branch, no push without explicit approval; (2) prepare Render + Atlas deployment, guide
only – no accounts/credentials used; (3) verify GitHub Actions after the approved push; (4) accessible brand orange.

### Brand colour / accessibility
- `tailwind.config.js`: brand `#F97316`→**`#C2410C`** (Tailwind orange-700, 5.18:1 with white), hover `#EA580C`→`#9A3412`,
  new `brand-light` = `#F97316` for text on the dark navy panels (6.33:1) – `Logo.jsx`, `AuthLayout.jsx`.
- Other pre-existing contrast failures found by Lighthouse on the dashboards, fixed with darker shades of the same hues:
  success → `#15803D`, danger → `#B91C1C` (hover `#991B1B`), sidebar labels slate-500→slate-400, timestamps → `text-muted`
  (`Sidebar.jsx`, `NotificationMenu.jsx`, `EmployeeDashboard.jsx`), avatar palette (4 colours) in
  `src/utils/constants.js` + `server/src/utils/constants.js` + seed data.
- Stored legacy avatar colours: `server/src/seed/migrations.js` (run at start-up, idempotent) → **migrated 4 users in
  the Docker DB** (verified with mongosh); `Avatar.jsx` also maps legacy values.
- Tests: `src/tests/contrast.test.js` (10 tests, WCAG formula), migration test in `server/tests/seed.test.js`.
- Lighthouse `color-contrast` now passes; accessibility **100** on login (mobile+desktop) and both dashboards.
- Visual check of screenshots: layout/design unchanged, orange slightly deeper. (Noticed "empty charts" in one
  screenshot → verified it was the chart entry animation; E2E now waits 2 s before that screenshot.)

### Deployment preparation (nothing deployed)
- `render.yaml` Blueprint (parses; secrets `sync: false`, `JWT_SECRET` generated by Render, health check, Node 22).
- `docs/13-deployment.md` step-by-step: Atlas → Render → Vercel → verification checklist → troubleshooting.
- **Cross-origin simulation of Vercel+Render:** production-mode API on :10000 (own DB, random secret,
  `CORS_ORIGIN=http://localhost:4173`) + frontend built with `VITE_API_URL=http://localhost:10000` served on :4173 with
  the proxy disabled → **E2E 12/12**, WebSockets included; CORS preflight allowed for the frontend origin, no
  Allow-Origin for a foreign origin. Temp DB dropped afterwards. `e2e/realtime-two-clients.cjs` gained `E2E_API_URL`.

### Dependency security
- `npm audit --omit=dev` (frontend) showed 1 high + 1 moderate in react-router 6 (pre-existing) → upgraded
  `react-router-dom` to **7.18.7** → 0 vulnerabilities (backend: 0).
- New `e2e/route-smoke.cjs` (`npm run test:routes`) found a regression: after signing in from a deep link the user
  landed on /dashboard (GuestRoute raced the login redirect) → fixed in `src/routes/guards.jsx`. A jsdom unit test was
  added but does NOT reproduce the race (checked by mutation) – labelled as such; the browser test is the guard.

### CI additions
- Docker job now also runs both browser E2E suites with the runner's Chrome and uploads screenshots. Run locally with
  `CI=true` (12/12, all routes passed) – Linux run on GitHub still unverified.

### Final verification (this session, final code)
| Check | Result |
|---|---|
| ESLint frontend / backend (`--max-warnings 0`) | 0 errors, 0 warnings (one backend warning found & fixed first) |
| Backend tests | **84 passed / 0 failed**; coverage stmts 94.2 %, branches 80.0 %, funcs 94.7 %, lines 96.3 % |
| Backend production app-load | OK |
| Frontend tests | **32 passed / 0 failed** |
| Frontend build | OK (main chunk 60.5 KB) |
| npm audit (prod deps) | frontend 0, backend 0 vulnerabilities |
| Docker | `build --no-cache` OK; mongo → backend → frontend healthy; `/api/health` db connected; 26 tasks before/after `down`→`up` |
| E2E real-time (Docker) | **12 passed / 0 failed**, no console errors |
| E2E route smoke (Docker) | **30 checks passed / 0 failed** |
| E2E cross-origin (Vercel+Render simulation) | **12 passed / 0 failed** |
| Lighthouse final | login mobile 96/100/100/100, desktop 100/100/100/100, admin dashboard 99/100/100/100, employee dashboard 100/100/100/100 |
| Demo data | reset to the clean demo workspace after testing |

## MongoDB container audit & database verification (2026-12-12, user request)

Containers found (`docker ps -a`) – nothing deleted, no volume removed:
| Container | Image | State | Role |
|---|---|---|---|
| `task-management-system-mongo-1` | mongo:7 | running, healthy | **TaskFlow's database** (docker-compose service `mongo`, volume `task-management-system_mongo-data`, 317 MB) |
| `taskflow-dev-mongo` | mongo:7 | stopped | Temporary dev container I created in Stage 2 before Compose existed. Not used by the project; own anonymous volume (316 MB). Safe to leave stopped; can be removed later if you want |
| `mongodb` | mongodb/mongodb-community-server | stopped since 30 Oct (exit 255) | **Not created by this project** (created 18 Oct). Own volume (212 MB). Untouched. It also maps host port 27017, so it can't run at the same time as TaskFlow's mongo |

Config: compose `mongo` = mongo:7, `127.0.0.1:27017`, named volume, `mongosh ping` health check; backend in Docker uses
`MONGODB_URI=mongodb://mongo:27017/taskflow` (service name on the compose network); `server/.env` uses
`mongodb://localhost:27017/taskflow` for local (non-Docker) runs. No credentials needed for the local container.

Verification (backup taken first with `mongodump`, read-only):
- Backend log `MongoDB connected (mongo/taskflow)`; `/api/health` db connected (direct :5000 and via NGINX :8080).
- Collections: users 8, projects 5, tasks 26, notifications 7, activities 10. Indexes present (unique email,
  case-insensitive unique project name, member/manager/assignee/status/dueDate indexes). Passwords stored as bcrypt
  hashes. Referential integrity: 0 tasks with missing project/assignee, 0 projects with missing manager/members.
- CRUD through the API with independent checks in mongosh (records prefixed DBCHECK): create user/project/task ✅,
  read + filter + new user login ✅, update (employee status → Completed sets completedAt; employee title edit → 403,
  unchanged in DB; admin project/user updates) ✅, delete (404 afterwards, deleted user can't log in, 0 docs) ✅;
  MongoDB itself rejected a duplicate email inserted directly (E11000) ✅.
- Persistence: identical data fingerprint before, after `docker compose restart`, and after `docker compose down` + `up`
  (same volume, no re-seed); deletes also persisted after a mongo restart ✅.
- Clean-up: test records and their 9 activity + 1 notification entries removed → counts back to the exact baseline.
- 84/84 backend tests also passed against this real MongoDB 7 server (temporary DBs dropped, `taskflow` untouched);
  browser route smoke test passed afterwards.

## Non-destructive backend ↔ MongoDB verification (2026-12-12, user request)

Rules followed: no existing user/project/task modified or deleted, no reset/seed, only temporary `TMPCHECK` records,
backup (`mongodump`) taken first, SHA-256 fingerprint of all existing documents compared before/after.

User observation: Compass showed 3 users. Verified facts: only one MongoDB listens on port 27017 on this PC (Docker's
forward to `task-management-system-mongo-1`; no Windows MongoDB service; the other two containers are stopped), and
that `taskflow` DB has **8 users, 5 projects, 26 tasks**. Projects match the user's view, users don't → most likely a
filter/stale view or a different connection in Compass (to be checked by the user; see report).

| # | Check | Result |
|---|---|---|
| 1 | Backend connected to the same DB | ✅ Backend's `MONGODB_URI=mongodb://mongo:27017/taskflow`; from inside the backend and via localhost:27017 the server reports the same hostname `6740665948a6` (= mongo container id), same start time, same counts |
| 2 | User/Project/Task endpoints | ✅ Live API: POST/GET/PUT/DELETE for all three returned success / HTTP 200, then 404 after delete |
| 3 | CRUD for all three entities | ✅ (a) automated: **84/84 passed** against the real MongoDB 7 server on isolated temp DBs (43 user/project/task CRUD + permission tests); (b) live: create/read/update/delete of a temp user, project and task on the running backend, each confirmed in mongosh |
| 4 | Outputs | `docs/evidence/test-results/backend-tests-real-mongo.txt`, `live-crud-real-db.txt` (note: a display-formatting bug in my script is annotated there; READ re-run) |
| 5 | Persistence after backend restart | ✅ `docker compose restart backend` (start time changed) → reconnected, no re-seed, temp records + updates still present |
| 6 | Persistent volume | ✅ `/data/db` mounted from named volume `task-management-system_mongo-data` (local driver, read-write, 318 MB, 13 WiredTiger collection files) |
| – | Existing data untouched | ✅ Fingerprint before = after: users 8 (a613aeb6…), projects 5 (562aa97d…), tasks 26 (c9e76d14…); activities/notifications counts back to 10/12 after removing 9 test activity entries |

## Assessment audit (2026-12-12, user request – no DB changes, no push, no deploy)

Backup: both mongodump archives copied to `backups/mongodb/` (git-ignored; originals kept in the scratchpad);
SHA-256 of copy = original; `mongorestore --dryRun` read all 5 collections from the archive.

Method: Docker stack/real DB → read-only checks only. Browser tests → isolated copy (API :5055 + in-memory MongoDB,
frontend build :4174). Real DB fingerprint (users/projects/tasks SHA-256 + activity/notification counts) identical
before and after the audit.

| # | Requirement | Result | Evidence | Missing |
|---|---|---|---|---|
| 1 | Socket.IO, two browser clients | **PASS** | `docs/evidence/audit/e2e-realtime-isolated.txt` (12/12), `server/tests/socket.test.js` (8 tests in 84/84), screenshots 01–05 | – |
| 2 | Frontend ↔ API integration | **PASS** | route smoke 30/30, features 10/10, realtime E2E; all UI changes confirmed via API | Live (Vercel↔Render) not deployed |
| 3 | Docker Compose containers | **PASS** | `docker compose ps`: mongo/backend/frontend healthy, restart unless-stopped, backend non-root; health 200 via NGINX; gzip + caching; named volume | – |
| 4 | Testing & debugging | **PASS** | backend 84/84, frontend 32/32, E2E 12 + 30 + 38, lint 0/0, bug log in `docs/07-testing.md` | – |
| 5 | GitHub Actions CI/CD | **NOT TESTED on GitHub** | `.github/workflows/ci.yml` (3 jobs, parses); job commands passed in a local clean-copy simulation; `git ls-remote` shows only `main` (initial commit) on GitHub | Push approval → first run; no CD by design |
| 6 | Lighthouse | **PASS** (local production build) | `docs/evidence/audit/lighthouse-login-*` (mobile 98/100/100/100, desktop 100/100/100/100); dashboards in `docs/evidence/lighthouse/final-*` (99–100/100/100/100) | Live-site audit after deployment |
| 7 | Existing features & responsive design | **PASS** | `e2e-features-responsive-isolated.txt` 38/38 (twice in a row); responsive screenshots | – |

Audit findings & fixes (test code only, no app changes): login rate limiter (20/15 min) returned 429 during repeated
runs – security feature working; test now reuses the session. F2/F6/F7/F9 test assumptions fixed (see testing doc).
Leftover processes from my earlier sessions found and stopped (Vite dev :5173, preview :4173, preview :4174 – all
identified by command line). An aborted 485 MB in-memory-MongoDB download I triggered was removed from `~/.cache`.

New files: `e2e/features-responsive.cjs` (`npm run test:features`), `docs/evidence/audit/*`.

## Push & GitHub Actions (2026-12-12, user-approved)

- Pushed **only** `feature/full-stack` (`git push -u origin feature/full-stack:feature/full-stack`); `main` unchanged
  (`ee907be`), no merge, no deployment.
- Branch: https://github.com/muhammadusama47895-web/Task-Management-System/tree/feature/full-stack
- **GitHub Actions run #1 – success** (https://github.com/muhammadusama47895-web/Task-Management-System/actions/runs/49032808971): frontend 29 s, backend 42 s, docker 109 s; every step green incl.
  browser E2E (real-time + routes) on Linux Chrome. Artifacts: `e2e-screenshots` (1.8 MB), `frontend-dist` (518 KB).
  No fixes were needed.
- Vercel automatically built a **Preview** for the branch (commit status "Vercel = success"). **Production unchanged**:
  it still serves the original bundle `index-yqXCLymu.js` (old LocalStorage version). The preview can't sign in until
  an API is deployed and `VITE_API_URL` is set (expected).

## Test-coverage setup fix (2026-12-13, user request)

**Problem reported:** `npm --prefix server run test:coverage` → 3 files failed (`socket`, `tasks`, `users`), 4 passed,
45 tests passed / 39 skipped; `db.connect()` timed out after 120000 ms in `beforeAll`.

**Root cause (verified):** npm sets `INIT_CWD` to the folder the command is typed in. With `--prefix server` from the
project root, mongodb-memory-server derived its binary cache from `INIT_CWD` → looked in the root's
`node_modules/.cache` (doesn't exist) and never in `server/node_modules/.cache`, where the binary already was. It then
downloaded the 86 MB mongod inside the first test file's `beforeAll`; the download took ~6 min (06:54 → 07:00 =
3 × 120 s), so the downloading file and the two files waiting on its lock timed out. A read-only path probe confirmed
it: `INIT_CWD`=root → binary not found; `INIT_CWD`=server → found.

**Fix (test setup only – no application code, test cases or assertions changed):**
- `server/package.json`: `config.mongodbMemoryServer.downloadDir` = `node_modules/.cache/mongodb-memory-server`
  (resolved relative to `server/`, so the cache is the same whatever folder npm is run from).
- `server/tests/helpers/globalSetup.js` (new): starts **one** in-memory MongoDB for the whole run, before any test
  file (a first-time download happens once, outside the per-file hook timeout); does nothing when `MONGODB_URI_TEST`
  is set (CI unchanged).
- `server/tests/helpers/db.js`: uses `MONGODB_URI_TEST`, else the shared server; per-file fallback kept. Each file
  still uses its own `taskflow_test_<pid>_<time>` database and drops it.
- `server/vitest.config.mjs`: registers `globalSetup`. Timeouts unchanged.
- Backups of the modified files: `backups/pre-coverage-fix-2026-12-13/*.bak` (git-ignored).

**Verified results (actually executed, 2026-12-13):**
| Command | Result |
|---|---|
| `npm --prefix server run test:coverage` from root, empty home dir (reproduces the failing condition) | 7/7 files, **84 passed / 0 failed / 0 skipped**, 23 s, exactly one mongod started |
| `cd server && npm run test:coverage` | 84 / 0 / 0 |
| `npm --prefix server test` | 84 / 0 / 0 |
| CI path: `MONGODB_URI_TEST` → throwaway mongod (scratch dbpath, port 27999) | 84 / 0 / 0; no test databases left behind |
| Frontend `npm test` | 32 / 0 / 0 |
| Backend lint (`--max-warnings 0`) | 0 errors, 0 warnings |
| Frontend lint (`--max-warnings 0`) | 0 errors, 0 warnings |

Backend coverage: **statements 94.18 % (826/877), branches 79.95 % (323/404), functions 94.65 % (124/131),
lines 96.31 % (758/787).**

Docker database untouched: `dbHash` of `taskflow` identical before and after the test runs (9 users, 5 projects,
27 tasks – changed since 12 Dec through normal app use, not by tests).

Notes: Mongoose prints a deprecation warning for the `new` option in tests (not a failure; changing it would touch
application code). An unused duplicate binary (86 MB) from the failed run is in `~/.cache/mongodb-binaries` and
can be deleted.

## Errors / blockers

- None blocking.
- Note: no backend hosting is configured yet. The Vercel frontend will need a deployed API URL
  (e.g. Render/Railway + MongoDB Atlas) — requires the user's accounts. **Do not push frontend changes
  to `main` before this is decided**, or the live Vercel site will lose its data source.

## Remaining (needs the user)

1. **Review and approve the push** of the 2026-12-13 coverage-fix commit (committed locally only). After the push,
   verify the GitHub Actions run. (The earlier push and run #1 were done on 2026-12-12 – see above.)
2. **Deploy** following `docs/13-deployment.md` (Atlas + Render + Vercel env vars) with your accounts. Then send the two
   URLs → re-run Lighthouse + E2E on the live site. Merge to `main` only after the API works.
3. Record the ≤4-min video (`docs/12-video-script.md`) and write the final report from `docs/`.

Local state: Docker stack running on http://localhost:8080 with clean demo data. Old dev container
`taskflow-dev-mongo` is stopped (remove with `docker rm taskflow-dev-mongo`).
