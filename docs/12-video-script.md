# 12. Demonstration video – plan and narration (max 4:00)

## Before recording
- `docker compose up --build -d` and confirm `docker compose ps` shows 3 × healthy. Optionally reset data (Admin →
  Settings → Reset demo data).
- Window layout: **left** = normal Chrome window (Admin), **right** = Incognito window (Employee), both on
  `http://localhost:8080`. Have VS Code, a terminal, and the GitHub repo (Actions tab) ready in other tabs.
- Close notifications/other apps; zoom browser to 90 % so the sidebar and table fit.
- Rehearse once with a timer. Record at 1080p (OBS Studio or Xbox Game Bar `Win+Alt+R`).

## Sequence and script
| Time | Screen | Narration (≈150 words/min) |
|---|---|---|
| **0:00–0:25** Overview | Login page → sign in as Admin → dashboard | "This is TaskFlow, a full-stack task management system. The React frontend talks to a Node.js and Express REST API with a MongoDB database, authentication with bcrypt and JWT, and real-time updates with Socket.IO. There are two roles: admins manage projects, tasks and employees; employees work on their assigned tasks." |
| **0:25–0:55** Views & roles | Admin: Projects → create project; Tasks; Employees. Right window: sign in as Employee → My Tasks; try `/employees` → Access restricted | "Admins have full create, read, update and delete on projects, tasks and employees. The employee only sees their own tasks and can only change task status. These rules aren't just hidden buttons – the API enforces them and returns 403 if an employee tries anything else." |
| **0:55–1:30** Backend & DB | VS Code: `server/src` tree → `models/Task.js` → `routes/taskRoutes.js` → `controllers/taskController.js` (EMPLOYEE_EDITABLE) → MongoDB Compass (`localhost:27017`, `taskflow.tasks`) or Postman/curl `GET /api/tasks` | "The backend follows MVC: Mongoose models with validation and references between users, projects and tasks; routes that chain validation, authentication and role checks; and controllers with the business rules. Here is the same data stored in MongoDB." |
| **1:30–2:00** Docker | Terminal: `docker compose ps` (3 healthy), show `docker-compose.yml`, `docker compose logs backend --tail 5` | "Everything runs in three Docker containers: MongoDB with a persistent volume, the Node API, and NGINX serving the React build and proxying API and WebSocket traffic. Health checks make sure they start in the right order." |
| **2:00–2:45** WebSockets ⭐ | Side by side. Admin creates a task assigned to Daniel Carter → appears instantly on right + toast. Employee drags it to Completed on Kanban → admin gets "Task completed" toast. Point at footer "Live · 2 online" | "Now real time. The admin assigns a task… and it appears on the employee's screen immediately with a notification – no refresh. The employee completes it, and the admin is notified instantly. Each user's socket is authenticated with their token and joined to private and role rooms, so people only receive updates they're allowed to see." |
| **2:45–3:15** Testing & debugging | Terminal: `cd server && npm test` (show 84 passed) → `npm test` at root (32 passed) → open `docs/07-testing.md` bug table briefly | "The backend has 84 automated tests with Supertest covering login, protected routes, CRUD and permissions, plus WebSocket tests with multiple real clients. The frontend has 32 tests, and end-to-end tests drive real browsers. Testing exposed real issues – like a Jest incompatibility with the MongoDB driver and an insecure password reset – which I fixed." |
| **3:15–3:40** CI/CD | GitHub → Actions → latest green run → expand the three jobs | "On every push, GitHub Actions lints, tests and builds the frontend, tests the backend against a MongoDB service container, then builds the Docker images and smoke-tests the whole stack." |
| **3:40–4:00** Lighthouse | Open `docs/evidence/lighthouse/docker-before-desktop.report.html` then `final-admin-dashboard.png` | "Finally, Lighthouse. Self-hosting the font, lazy-loading the socket client and adding accessibility labels raised performance from 83–93 to 96–100, and accessibility, SEO and best practices are now 100. Thanks for watching." |

## Tips
- If the CI run isn't green yet (not pushed), show the workflow file and say it was verified locally – don't claim a GitHub run you haven't got.
- Keep typing to a minimum: pre-fill the task title in your clipboard.
- If anything fails live, it's fine to cut – but keep the WebSocket segment continuous (it's the strongest evidence).
