# Assessment audit – evidence (2026-12-12)

All files here come from real runs during the audit. The **real `taskflow` database was not modified**: browser tests
ran against an isolated copy of the app (API on :5055 with a throwaway in-memory MongoDB, frontend build on :4174);
the Docker stack only received read-only checks. A SHA-256 fingerprint of all users/projects/tasks was identical
before and after.

| File | What it shows |
|---|---|
| `e2e-realtime-isolated.txt` | Two isolated browsers (admin + employee): Socket.IO task:created / task:updated, toasts, presence – 12/12 |
| `e2e-routes-isolated.txt` | Every route for both roles, deep-link redirect, 404, access restriction, no console errors – 30/30 |
| `e2e-features-responsive-isolated.txt` | 10 existing features (search, view toggle, create project/employee via forms, Kanban drag, notifications, settings, CSV export, logout) + responsive checks at 375/768/1440 px – 38/38 (second consecutive run) |
| `backend-tests.txt`, `frontend-tests.txt` | Unit/integration suites – 84/84 and 32/32 |
| `lighthouse-login-{mobile,desktop}.report.html/json` | Lighthouse on the Docker production build (login page) |
| `screenshots/` | Real-time flow (01–05) and responsive screenshots (mobile, tablet, desktop, mobile/tablet menu) |

Re-run (needs a non-production stack, because these tests create data):
`E2E_BASE_URL=… E2E_API_URL=… npm run test:e2e && npm run test:routes && npm run test:features`
