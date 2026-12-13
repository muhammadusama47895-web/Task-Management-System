# 7. Testing and debugging

## Test layers
| Layer | Tool | Location | What it proves |
|---|---|---|---|
| API integration | Vitest + Supertest + MongoDB (in-memory locally, real `mongo:7` service in CI) | `server/tests/*.test.js` | Auth, CRUD for users/projects/tasks, permissions, validation, notifications, seeding |
| WebSocket | Vitest + real Socket.IO server + `socket.io-client` | `server/tests/socket.test.js` | Multi-client delivery to the right rooms only, auth on handshake, session revocation, presence |
| Frontend unit/component | Vitest + React Testing Library + jsdom | `src/tests/*.test.{js,jsx}` | Utilities, CSV export, API client (token, errors, 401 handling), login form, route guards |
| End-to-end (real-time) | Puppeteer with two isolated Chrome sessions | `e2e/realtime-two-clients.cjs` | Real UI → API → MongoDB → Socket.IO → other user's UI, persistence after reload |
| End-to-end (features + responsive) | Puppeteer | `e2e/features-responsive.cjs` | 10 existing features through the UI (verified via the API) and layout at 375 / 768 / 1440 px: no horizontal overflow, mobile menu drawer |
| End-to-end (routes) | Puppeteer | `e2e/route-smoke.cjs` | Every route renders for both roles, 404, access restriction, deep link → login → back, client-side navigation, no console errors |
| Colour contrast | Vitest (WCAG luminance formula) | `src/tests/contrast.test.js` | Brand, status and avatar colours keep ≥ 4.5:1 |
| Static analysis | ESLint (frontend + backend) | `eslint.config.js`, `server/eslint.config.js` | No undefined/unused variables, React hooks rules |

## How to run
```bash
cd server && npm test            # backend (starts an in-memory MongoDB automatically)
cd server && npm run test:coverage
npm test                         # frontend
npm run lint && (cd server && npm run lint)
npm run test:e2e                 # app must be running (dev: :5173). Docker: E2E_BASE_URL=http://localhost:8080 npm run test:e2e
npm run test:routes              # same, route smoke test
```

## Actual results (latest runs – raw output in `evidence/test-results/`)
| Suite | Files | Passed | Failed |
|---|---|---|---|
| Backend (`server`) | 7 | **84** | 0 |
| Frontend (incl. colour-contrast tests) | 4 | **32** | 0 |
| E2E real-time, two browsers – Docker stack | 1 | **12** | 0 |
| E2E real-time – cross-origin (frontend :4173 → production-mode API :10000, like Vercel + Render) | 1 | **12** | 0 |
| E2E route smoke – Docker stack (both roles, 11 routes each) | 1 | **30** checks | 0 |
| E2E features + responsive – isolated stack (audit) | 1 | **38** checks (2 consecutive runs) | 0 |
| ESLint frontend / backend (`--max-warnings 0`) | – | 0 errors, 0 warnings | – |
| `npm audit --omit=dev` frontend / backend | – | 0 vulnerabilities | – |

Backend coverage (`npm run test:coverage`): **Statements 94.2 %, Branches 80.0 %, Functions 94.7 %, Lines 96.3 %**.

### Required scenarios → tests
| Requirement | Test(s) |
|---|---|
| Valid login | `auth.test.js` › valid credentials return a JWT and the user profile |
| Invalid login | › wrong password → 401; unknown email → 401 (same message) |
| Missing credentials | › missing credentials → 400 with field details |
| Protected routes | › no token / tampered token → 401; every resource route requires auth; token stops working after deactivation |
| Create / read / update / delete user | `users.test.js` › Users CRUD (admin) |
| User permission restrictions | › employee cannot create / update (self-promote) / delete users → 403 |
| Project CRUD | `projects.test.js` › create, read, update, delete (cascade) + validation, duplicates, employee visibility |
| Task CRUD + assign to employee | `tasks.test.js` › create + assign (notification), read, update, reassign, delete |
| Task permissions | › employee sees only own tasks, may change only status, cannot edit other fields or others' tasks |
| WebSocket real-time updates | `socket.test.js` (8 tests) + E2E (same-origin and cross-origin) |

## Mutation check (do the tests really catch bugs?)
Temporarily changed the backend so employees could edit a task's `title` and `assigneeId`. The permission test failed
(`1 failed | 14 passed`), proving it guards the rule. The change was reverted.

## Bugs and problems found while testing – and fixes
| # | Problem | Cause | Fix |
|---|---|---|---|
| 1 | Backend tests hung / `MongooseServerSelectionError: Missing required sub-document 'driver'` | Jest runs tests in a separate VM realm; the MongoDB driver's `Map` fails BSON's `instanceof` check across realms | Switched backend tests to **Vitest** (normal Node context) |
| 2 | Validation errors said "Invalid value" | `withMessage` only applied to the last rule in a chain | Default message per field |
| 3 | The same password error listed 3 times | One entry per failed rule | De-duplicate details (+ test) |
| 4 | Old "forgot password" let anyone set any user's password by typing an email | Acceptable for LocalStorage demo, a takeover risk with a real backend | Replaced by admin password reset (Employees → Edit) |
| 5 | E2E: admin didn't "see" the status change | Test bug: task list is paginated; and the selector matched the navbar search box | Filter list in the test with the correct search input |
| 6 | Console `net::ERR_SOCKET_NOT_CONNECTED` (intermittent) | Lighthouse showed it was the **Google Fonts** file request, not our WebSocket | Self-hosted the font |
| 7 | ESLint: irregular whitespace in `exportCsv.js`; unused import in `TasksPage.jsx` (pre-existing) | Invisible BOM character in source | `String.fromCharCode(0xfeff)` + byte-level unit test. (A first attempt via shell turned it into the text "FEFF" – caught on review, fixed, now covered by the test.) |
| 8 | Dependency conflicts installing frontend test tools | Latest Vitest needs Vite 6; eslint-plugin-react not yet on ESLint 10 | Pinned Vitest 3, ESLint 9, jest-dom 6 (no risky Vite upgrade) |
| 9 | `npm audit`: 1 high + 1 moderate in `react-router(-dom)` 6 (pre-existing) | No patched 6.x release | Upgraded to React Router 7.18.7 → 0 vulnerabilities; verified by tests, build and both browser E2E suites |
| 10 | After the upgrade, signing in from a deep link landed on `/dashboard` instead of the requested page | `GuestRoute` always redirected to `/dashboard`, racing the login page's redirect (React Router 7 runs navigations as transitions) | Guard now honours `location.state.from`; caught by the new browser route smoke test. A jsdom unit test was added but does **not** reproduce the race (verified by mutation) – the browser test is the real guard |
| 11 | Avatar initials and several texts below 4.5:1 contrast | Light 500/600 shades | 700-shades of the same hues; stored legacy avatar colours migrated at start-up (4 users migrated in the Docker DB) |
| 12 | Backend lint warning (unused disable directive) hidden by my own "0 problems" echo | Warnings don't fail ESLint by default | Fixed; all lint runs now use `--max-warnings 0` |
| 13 | Audit test runs started failing at sign-in | The login **rate limiter** (20 attempts / 15 min / IP) answered 429 – the security feature working as designed | Test reuses the session token instead of signing in per screen size |
| 14 | Feature test failures on re-run (F2, F6, F7, F9) | Test assumptions: search matches description too; dnd-kit keyboard moves 25 px per key; state left by earlier runs; headless downloads | Fixed in the test (no app bugs); now passes twice in a row |

## Debugging checks performed
- **API responses:** checked with curl (status codes + envelope) and Supertest assertions.
- **Browser console & network:** E2E collects console errors, page errors and failed `/api/` responses – final runs: none.
- **Server logs:** `morgan` request logs; startup logs confirm DB connection and seeding; `docker compose logs backend`.
- **Database persistence:** E2E reload check; Docker `down`/`up` volume check; tests query MongoDB directly after API calls.
