/**
 * Real-time tests: a real HTTP + Socket.IO server on a random port with several real socket clients.
 * Proves that changes made through the REST API reach *other* connected clients, and only the right ones.
 */
const http = require('http');
const request = require('supertest');
const { io: connectClient } = require('socket.io-client');
const { createApp } = require('../src/app');
const { initSocket } = require('../src/sockets');
const { setIO } = require('../src/services/realtime');
const db = require('./helpers/db');
const { createUser, loginAs, createProject, createTask } = require('./helpers/factory');

const app = createApp();
let server;
let io;
let url;
const clients = [];

/** Connect a socket client with a JWT and wait until it is connected (or rejected). */
function connect(token) {
  return new Promise((resolve, reject) => {
    const socket = connectClient(url, { auth: token ? { token } : {}, transports: ['websocket'], reconnection: false, forceNew: true });
    clients.push(socket);
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', (err) => reject(err));
  });
}

/** Resolve with the first `event` payload, or reject after `ms`. */
const nextEvent = (socket, event, ms = 3000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out waiting for ${event}`)), ms);
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });

/** Collect every `event` payload received during the test. */
const record = (socket, event) => {
  const got = [];
  socket.on(event, (p) => got.push(p));
  return got;
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

let admin;
let adminAuth;
let adminToken;
let emp1;
let emp1Token;
let emp1Auth;
let emp2;
let emp2Token;
let project;

beforeAll(async () => {
  await db.connect();
  server = http.createServer(app);
  io = initSocket(server);
  await new Promise((r) => server.listen(0, r));
  url = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  admin = await createUser({ role: 'admin', name: 'Admin' });
  emp1 = await createUser({ name: 'Emp One' });
  emp2 = await createUser({ name: 'Emp Two' });
  project = await createProject(emp1, [emp1, emp2]);
  ({ token: adminToken, auth: adminAuth } = await loginAs(app, admin));
  ({ token: emp1Token, auth: emp1Auth } = await loginAs(app, emp1));
  ({ token: emp2Token } = await loginAs(app, emp2));
});

afterEach(async () => {
  clients.splice(0).forEach((s) => s.disconnect());
  await db.clear();
});

afterAll(async () => {
  io.close();
  setIO(null);
  await new Promise((r) => server.close(r));
  await db.close();
});

test('connections without a valid JWT are rejected', async () => {
  await expect(connect()).rejects.toThrow(/Authentication required/);
  await expect(connect('not.a.token')).rejects.toThrow(/Invalid or expired token/);
});

test('admin creates a task → the assigned employee receives task:created and a notification instantly', async () => {
  const empSocket = await connect(emp1Token);
  const otherEmpTasks = record(await connect(emp2Token), 'task:created');

  const created = nextEvent(empSocket, 'task:created');
  const notified = nextEvent(empSocket, 'notification:new');
  const res = await request(app)
    .post('/api/tasks')
    .set(adminAuth)
    .send({ title: 'Realtime task', projectId: project.id, assigneeId: emp1.id, dueDate: '2026-12-31' });
  expect(res.status).toBe(201);

  const payload = await created;
  expect(payload).toMatchObject({ id: res.body.data.id, title: 'Realtime task', assigneeId: emp1.id });
  expect((await notified).title).toBe('New task assigned');

  await pause(200);
  expect(otherEmpTasks).toHaveLength(0); // employee 2 is not told about employee 1's task
});

test('admin updates a task → employee receives task:updated (and two tabs of the same user both get it)', async () => {
  const task = await createTask(project, emp1);
  const tabA = await connect(emp1Token);
  const tabB = await connect(emp1Token);

  const a = nextEvent(tabA, 'task:updated');
  const b = nextEvent(tabB, 'task:updated');
  await request(app).put(`/api/tasks/${task.id}`).set(adminAuth).send({ priority: 'Urgent', title: 'Updated title' });

  for (const payload of await Promise.all([a, b])) expect(payload).toMatchObject({ id: task.id, priority: 'Urgent', title: 'Updated title' });
});

test('employee changes task status → every admin client receives task:updated + task_completed notification', async () => {
  const task = await createTask(project, emp1);
  const adminSocket = await connect(adminToken);

  const updated = nextEvent(adminSocket, 'task:updated');
  const notified = nextEvent(adminSocket, 'notification:new');
  const res = await request(app).patch(`/api/tasks/${task.id}`).set(emp1Auth).send({ status: 'Completed' });
  expect(res.status).toBe(200);

  expect(await updated).toMatchObject({ id: task.id, status: 'Completed' });
  expect(await notified).toMatchObject({ type: 'task_completed', recipientId: 'admin' });
});

test('reassigning a task removes it from the old assignee and adds it for the new one', async () => {
  const task = await createTask(project, emp1);
  const s1 = await connect(emp1Token);
  const s2 = await connect(emp2Token);

  const removed = nextEvent(s1, 'task:deleted');
  const added = nextEvent(s2, 'task:updated');
  await request(app).put(`/api/tasks/${task.id}`).set(adminAuth).send({ assigneeId: emp2.id });

  expect(await removed).toEqual({ id: task.id });
  expect((await added).assigneeId).toBe(emp2.id);
});

test('task deletion and project updates are broadcast to project members', async () => {
  const task = await createTask(project, emp1);
  const s1 = await connect(emp1Token);

  const deleted = nextEvent(s1, 'task:deleted');
  await request(app).delete(`/api/tasks/${task.id}`).set(adminAuth);
  expect(await deleted).toEqual({ id: task.id });

  const projectUpdated = nextEvent(s1, 'project:updated');
  await request(app).put(`/api/projects/${project.id}`).set(adminAuth).send({ status: 'On Hold' });
  expect(await projectUpdated).toMatchObject({ id: project.id, status: 'On Hold' });
});

test('deactivating an employee revokes their live session', async () => {
  const s1 = await connect(emp1Token);
  const revoked = nextEvent(s1, 'session:revoked');
  const disconnected = nextEvent(s1, 'disconnect');
  await request(app).put(`/api/users/${emp1.id}`).set(adminAuth).send({ status: 'Inactive' });
  expect((await revoked).reason).toMatch(/deactivated/);
  await disconnected;
});

test('presence: connected clients see who is online', async () => {
  const adminSocket = await connect(adminToken);
  const presence = nextEvent(adminSocket, 'presence:update');
  await connect(emp1Token);
  const { online } = await presence;
  expect(online).toEqual(expect.arrayContaining([admin.id, emp1.id]));
});
