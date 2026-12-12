# 6. Docker setup

## Images
| Image | Dockerfile | How it is built |
|---|---|---|
| backend | `server/Dockerfile` | `node:22-alpine`, `npm ci --omit=dev` (production deps only, cached layer), copies `src/`, runs as the non-root `node` user, `HEALTHCHECK` calls `/api/health` |
| frontend | `Dockerfile` | **Multi-stage**: stage 1 `node:22-alpine` runs `npm ci` + `vite build`; stage 2 `nginx:1.27-alpine` serves only the built `dist/` (final image ≈ 75 MB) |
| mongo | official `mongo:7` | – |

`.dockerignore` files keep `node_modules`, `.env` files, tests, docs and git data out of the build context (smaller,
faster builds and no secrets inside images).

## docker-compose.yml services
| Service | Ports | Depends on | Notes |
|---|---|---|---|
| `mongo` | `127.0.0.1:27017` (local only, for Compass) | – | named volume `mongo-data:/data/db` → **data persists**; health check `mongosh ping` |
| `backend` | `5000` (optional direct API access) | mongo **healthy** | `env_file: server/.env` (secrets), overrides `MONGODB_URI=mongodb://mongo:27017/taskflow`, `NODE_ENV=production` |
| `frontend` | `8080 → 80` | backend **healthy** | NGINX proxies `/api` and `/socket.io` to `backend:5000` |

**Networking:** Compose creates a private network where each service is reachable by its *service name*
(`mongo`, `backend`). The browser only talks to NGINX on port 8080, so API and WebSocket calls are same-origin.

**Startup order:** `depends_on: condition: service_healthy` + health checks → MongoDB accepts connections before the API
starts, and the API is connected to the DB before NGINX starts. The API also retries the DB connection 5× as a safety net.

**NGINX (`nginx/default.conf`):** gzip; `/assets/*` cached for 1 year (file names contain content hashes);
`index.html` not cached; unknown paths fall back to `index.html` (React Router deep links); WebSocket upgrade headers
for `/socket.io/`.

## Commands (explained)
```bash
cp server/.env.example server/.env    # backend secrets – set JWT_SECRET
cp .env.example .env                  # frontend build values (optional demo buttons)
docker compose up --build -d          # build images, start all 3 containers in the background (-d = detached)
docker compose ps                     # list containers + health ("healthy" when checks pass)
docker compose logs -f backend        # follow API logs
docker compose exec backend npm run seed   # run the seed script inside the backend container
docker compose stop                   # stop (keep containers)
docker compose down                   # remove containers + network, KEEP the database volume
docker compose down -v                # also delete the database volume (fresh start)
```

## Verified results (this machine, Docker 29.8 / Compose 5.5)
- `docker compose up --build -d`: mongo healthy → backend healthy → frontend healthy.
- Backend log: `MongoDB connected (mongo/taskflow)`, demo data seeded on the empty DB, `listening on port 5000 (production)`.
- `GET http://localhost:8080/api/health` → `{"success":true,"data":{"status":"ok","db":"connected",…}}`; SPA deep link → 200.
- Two-browser real-time E2E against `http://localhost:8080`: **12/12 passed** (WebSockets through NGINX).
- Persistence: created a project → `docker compose down` → `docker compose up -d` → project still there; no re-seed.
- The same steps run automatically in CI (see [CI/CD](08-ci-cd.md)).

## Deploying beyond Docker
For the live site: MongoDB Atlas (database) + Render (API, `render.yaml` Blueprint included) + Vercel (frontend).
Step-by-step guide: **[Deployment guide](13-deployment.md)**. These steps need your own accounts and have **not**
been performed; the cross-origin setup they create was verified locally (E2E 12/12).
