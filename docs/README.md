# TaskFlow – Assessment Documentation

| # | Document | Covers |
|---|---|---|
| 1 | [Project overview](01-overview.md) | Purpose, users, functionality, technology choices |
| 2 | [System architecture](02-architecture.md) | Components, request flow, folder structure, design principles |
| 3 | [Database design](03-database.md) | MongoDB models, relationships, indexes, validation |
| 4 | [API documentation](04-api.md) | Every endpoint, permissions, status codes, examples |
| 5 | [WebSockets](05-websockets.md) | Socket.IO auth, rooms, events, multi-client demo |
| 6 | [Docker](06-docker.md) | Images, Compose services, networking, volumes, commands, deployment |
| 7 | [Testing & debugging](07-testing.md) | Test suites, actual results, bugs found and fixed |
| 8 | [CI/CD](08-ci-cd.md) | GitHub Actions workflow explained |
| 9 | [Lighthouse & performance](09-lighthouse.md) | Scores before/after, optimisations |
| 10 | [Code review](10-code-review.md) | Frontend views, routes, controllers, middleware, models |
| 11 | [Evaluation](11-evaluation.md) | What is complete, limitations, what is pending |
| 12 | [Video plan & script](12-video-script.md) | 4-minute demonstration plan and narration |
| 13 | [Deployment guide](13-deployment.md) | MongoDB Atlas + Render (API) + Vercel (frontend), step by step |

Evidence (all generated from real runs): [`evidence/`](evidence/)
- `evidence/test-results/` – raw output of the backend, frontend and E2E test runs + coverage summary
- `evidence/screenshots/` – screenshots taken by the E2E test (dev server and `docker/` stack)
- `evidence/lighthouse/` – Lighthouse HTML/JSON reports and PNG captures
