const request = require('supertest');
const { createApp } = require('../src/app');
const Task = require('../src/models/Task');
const Notification = require('../src/models/Notification');
const db = require('./helpers/db');
const { createUser, loginAs, createProject, createTask } = require('./helpers/factory');

const app = createApp();
let admin;
let adminAuth;
let emp1;
let emp1Auth;
let emp2;
let project;

beforeAll(db.connect);
beforeEach(async () => {
  admin = await createUser({ role: 'admin', name: 'Admin' });
  emp1 = await createUser({ name: 'Emp One' });
  emp2 = await createUser({ name: 'Emp Two' });
  project = await createProject(emp1, [emp1, emp2]);
  ({ auth: adminAuth } = await loginAs(app, admin));
  ({ auth: emp1Auth } = await loginAs(app, emp1));
});
afterEach(db.clear);
afterAll(db.close);

const body = (overrides = {}) => ({
  title: 'Build login page',
  description: 'Form + validation',
  projectId: project.id,
  assigneeId: emp1.id,
  dueDate: '2026-02-15',
  priority: 'High',
  status: 'Pending',
  ...overrides,
});

describe('Tasks CRUD (admin)', () => {
  test('create + assign: POST /api/tasks → 201 and the employee is notified', async () => {
    const res = await request(app).post('/api/tasks').set(adminAuth).send(body());
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ title: 'Build login page', assigneeId: emp1.id, projectId: project.id, dueDate: '2026-02-15' });

    const n = await Notification.findOne({ recipient: emp1._id, type: 'task_assigned' });
    expect(n.message).toContain('Build login page');
  });

  test('create: validation errors → 400', async () => {
    const res = await request(app).post('/api/tasks').set(adminAuth).send({ title: 'x', status: 'Done', dueDate: '15/02/2026' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toEqual(expect.arrayContaining(['title', 'projectId', 'assigneeId', 'dueDate', 'status']));
  });

  test('create: cannot assign to an admin or an inactive employee → 400', async () => {
    expect((await request(app).post('/api/tasks').set(adminAuth).send(body({ assigneeId: admin.id }))).status).toBe(400);
    const inactive = await createUser({ status: 'Inactive' });
    expect((await request(app).post('/api/tasks').set(adminAuth).send(body({ assigneeId: inactive.id }))).status).toBe(400);
  });

  test('create: unknown project → 400', async () => {
    const res = await request(app).post('/api/tasks').set(adminAuth).send(body({ projectId: '507f1f77bcf86cd799439011' }));
    expect(res.status).toBe(400);
  });

  test('read: admin lists all tasks and can filter by project/status', async () => {
    await createTask(project, emp1, { status: 'Completed' });
    await createTask(project, emp2);
    expect((await request(app).get('/api/tasks').set(adminAuth)).body.data).toHaveLength(2);
    const filtered = await request(app).get('/api/tasks?status=Completed').set(adminAuth);
    expect(filtered.body.data).toHaveLength(1);
  });

  test('read: GET /api/tasks/:id', async () => {
    const t = await createTask(project, emp1);
    const res = await request(app).get(`/api/tasks/${t.id}`).set(adminAuth);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(t.id);
  });

  test('update: admin edits any field; completing sets completedAt', async () => {
    const t = await createTask(project, emp1);
    const res = await request(app).put(`/api/tasks/${t.id}`).set(adminAuth).send({ title: 'Renamed task', status: 'Completed' });
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Renamed task');
    expect(res.body.data.completedAt).toBeTruthy();

    const reopened = await request(app).put(`/api/tasks/${t.id}`).set(adminAuth).send({ status: 'In Progress' });
    expect(reopened.body.data.completedAt).toBeNull();
  });

  test('update: reassigning to another employee notifies the new assignee', async () => {
    const t = await createTask(project, emp1);
    const res = await request(app).put(`/api/tasks/${t.id}`).set(adminAuth).send({ assigneeId: emp2.id });
    expect(res.status).toBe(200);
    expect(res.body.data.assigneeId).toBe(emp2.id);
    expect(await Notification.countDocuments({ recipient: emp2._id, type: 'task_assigned' })).toBe(1);
  });

  test('delete: DELETE /api/tasks/:id', async () => {
    const t = await createTask(project, emp1);
    const res = await request(app).delete(`/api/tasks/${t.id}`).set(adminAuth);
    expect(res.status).toBe(200);
    expect(await Task.findById(t.id)).toBeNull();
    expect((await request(app).delete(`/api/tasks/${t.id}`).set(adminAuth)).status).toBe(404);
  });
});

describe('Tasks – employee permissions', () => {
  test('employee only sees tasks assigned to them (even when filtering for someone else)', async () => {
    const mine = await createTask(project, emp1);
    await createTask(project, emp2);
    const res = await request(app).get(`/api/tasks?assigneeId=${emp2.id}`).set(emp1Auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((t) => t.id)).toEqual([mine.id]);
  });

  test("employee cannot open someone else's task → 403", async () => {
    const other = await createTask(project, emp2);
    expect((await request(app).get(`/api/tasks/${other.id}`).set(emp1Auth)).status).toBe(403);
  });

  test('employee can update the status of their own task; admins are notified on completion', async () => {
    const t = await createTask(project, emp1);
    const res = await request(app).patch(`/api/tasks/${t.id}`).set(emp1Auth).send({ status: 'Completed' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Completed');
    expect(await Notification.countDocuments({ audience: 'admin', type: 'task_completed' })).toBe(1);
  });

  test('employee cannot change other task fields → 403 and nothing is saved', async () => {
    const t = await createTask(project, emp1);
    const res = await request(app).put(`/api/tasks/${t.id}`).set(emp1Auth).send({ status: 'In Progress', title: 'Hacked', assigneeId: emp2.id });
    expect(res.status).toBe(403);
    const fresh = await Task.findById(t.id);
    expect(fresh.title).toBe(t.title);
    expect(fresh.status).toBe('Pending');
  });

  test("employee cannot update someone else's task → 403", async () => {
    const other = await createTask(project, emp2);
    expect((await request(app).patch(`/api/tasks/${other.id}`).set(emp1Auth).send({ status: 'Completed' })).status).toBe(403);
  });

  test('employee cannot create or delete tasks → 403', async () => {
    const t = await createTask(project, emp1);
    expect((await request(app).post('/api/tasks').set(emp1Auth).send(body())).status).toBe(403);
    expect((await request(app).delete(`/api/tasks/${t.id}`).set(emp1Auth)).status).toBe(403);
  });
});
