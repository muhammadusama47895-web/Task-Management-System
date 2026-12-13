# 8. CI/CD pipeline (GitHub Actions)

File: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)

## Triggers
Every `push` (any branch), every `pull_request`, and manual runs (`workflow_dispatch`). A newer run on the same branch
cancels the older one (`concurrency`). The workflow has read-only repository permissions.

## Jobs
```
push / PR ─┬─► frontend ──┐
           └─► backend  ──┴─► docker
```
| Job | Steps |
|---|---|
| **frontend** | checkout → Node 22 (npm cache) → `npm ci` → `npm run lint` → `npm test` (Vitest) → `npm run build` → upload `dist` as an artifact |
| **backend** | starts a **MongoDB 7 service container** → `npm ci` (in `server/`) → `npm run lint` → `npm test` with `MONGODB_URI_TEST=mongodb://localhost:27017` → check the Express app loads |
| **docker** (only if both pass) | create a CI-only `server/.env` from the example with a **random** `JWT_SECRET` (`openssl rand`) → `docker compose build` → `docker compose up -d --wait` (waits for all health checks) → smoke tests through NGINX: page HTML, `/api/health` reports DB connected, `/api/tasks` without a token returns 401 → **browser E2E with the runner's Chrome: two-user real-time test + route smoke test** → upload screenshots artifact → print logs → `docker compose down -v` |

No repository secrets are needed for these checks.

## CI vs CD – what is and isn't automated
- **CI (continuous integration): implemented.** Every change is linted, tested, built and container-tested.
- **CD (continuous deployment): not automated.** The existing Vercel project rebuilds the frontend from GitHub on its
  own, but there is no automated backend deployment (no hosting account configured). A deploy job could be added once
  an API host exists (e.g. a Render deploy hook stored as a GitHub secret, run only on `main` after all jobs pass).

## Verification status
- The workflow YAML parses (3 jobs).
- Every job's commands were executed locally on a **clean copy containing only committable files** (no `.env`, no
  `node_modules`): frontend lint/test/build ✅, backend `npm ci`/lint/all 82 tests at that time/app-load ✅ (one more test was added later: 83), Docker build → compose
  `--wait` → 3 healthy containers → all three smoke checks ✅.
- ✅ **First GitHub run passed** (run #1, push to `feature/full-stack` @ `0eb6909`, 2026-12-12): frontend (29 s),
  backend (42 s, incl. the MongoDB service container) and docker (109 s, incl. compose health checks, NGINX smoke tests
  and both browser E2E suites with Linux Chrome) – every step green. Artifacts: `frontend-dist`, `e2e-screenshots`.
  https://github.com/muhammadusama47895-web/Task-Management-System/actions/runs/49032808971
