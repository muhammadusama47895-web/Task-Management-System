const request = require('supertest');
const { createApp } = require('../src/app');
const Project = require('../src/models/Project');
const Task = require('../src/models/Task');
const db = require('./helpers/db');
const { createUser, loginAs, createProject, createTask } = require('./helpers/factory');

const app = createApp();
let admin;
let adminAuth;
let emp1;
let emp1Auth;
let emp2;

beforeAll(db.connect);
beforeEach(async () => {
  admin = await createUser({ role: 'admin' });
  emp1 = await createUser();
  emp2 = await createUser();
  ({ auth: adminAuth } = await loginAs(app, admin));
  ({ auth: emp1Auth } = await loginAs(app, emp1));
});
afterEach(db.clear);
afterAll(db.close);

const body = () => ({
  name: 'Website Redesign',
  description: 'New marketing site',
  startDate: '2026-01-10',
  dueDate: '2026-03-31',
  status: 'In Progress',
  priority: 'High',
  managerId: String(emp2._id),
  memberIds: [String(emp1._id), String(emp2._id)],
});

describe('Projects CRUD (admin)', () => {
  test('create: POST /api/projects → 201 with YYYY-MM-DD dates and member ids', async () => {
    const res = await request(app).post('/api/projects').set(adminAuth).send(body());
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: 'Website Redesign', startDate: '2026-01-10', dueDate: '2026-03-31' });
    expect(res.body.data.memberIds).toEqual([String(emp1._id), String(emp2._id)]);
    expect(await Project.countDocuments()).toBe(1); // persisted
  });

  test('create: due date before start date → 400', async () => {
    const res = await request(app).post('/api/projects').set(adminAuth).send({ ...body(), dueDate: '2025-12-01' });
    expect(res.status).toBe(400);
  });

  test('create: missing required fields → 400', async () => {
    const res = await request(app).post('/api/projects').set(adminAuth).send({ name: 'X' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toEqual(expect.arrayContaining(['name', 'startDate', 'dueDate', 'managerId', 'memberIds']));
  });

  test('create: duplicate name (case-insensitive) → 409', async () => {
    await request(app).post('/api/projects').set(adminAuth).send(body());
    const res = await request(app).post('/api/projects').set(adminAuth).send({ ...body(), name: 'website redesign' });
    expect(res.status).toBe(409);
  });

  test('create: unknown member id → 400', async () => {
    const res = await request(app).post('/api/projects').set(adminAuth).send({ ...body(), memberIds: ['507f1f77bcf86cd799439011'] });
    expect(res.status).toBe(400);
  });

  test('read: GET /api/projects and /api/projects/:id', async () => {
    const p = await createProject(emp2, [emp2]);
    const list = await request(app).get('/api/projects').set(adminAuth);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    const one = await request(app).get(`/api/projects/${p.id}`).set(adminAuth);
    expect(one.status).toBe(200);
    expect(one.body.data.name).toBe(p.name);
  });

  test('update: PUT /api/projects/:id', async () => {
    const p = await createProject(emp2, [emp2]);
    const res = await request(app).put(`/api/projects/${p.id}`).set(adminAuth).send({ status: 'Completed', memberIds: [String(emp1._id)] });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Completed');
    expect((await Project.findById(p.id)).memberIds.map(String)).toEqual([String(emp1._id)]);
  });

  test('update: unknown project → 404', async () => {
    const res = await request(app).put('/api/projects/507f1f77bcf86cd799439011').set(adminAuth).send({ status: 'Completed' });
    expect(res.status).toBe(404);
  });

  test('delete: DELETE /api/projects/:id also deletes its tasks', async () => {
    const p = await createProject(emp2, [emp1]);
    await createTask(p, emp1);
    await createTask(p, emp1);
    const res = await request(app).delete(`/api/projects/${p.id}`).set(adminAuth);
    expect(res.status).toBe(200);
    expect(res.body.data.deletedTasks).toBe(2);
    expect(await Project.findById(p.id)).toBeNull();
    expect(await Task.countDocuments({ projectId: p.id })).toBe(0);
  });
});

describe('Projects – employee access', () => {
  test('employee sees only projects they belong to / have tasks in', async () => {
    const mine = await createProject(emp2, [emp1]);
    const viaTask = await createProject(emp2, [emp2]);
    await createTask(viaTask, emp1);
    await createProject(emp2, [emp2]); // not related to emp1

    const res = await request(app).get('/api/projects').set(emp1Auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((p) => p.id).sort()).toEqual([mine.id, viaTask.id].sort());
  });

  test('employee opening an unrelated project → 403', async () => {
    const other = await createProject(emp2, [emp2]);
    expect((await request(app).get(`/api/projects/${other.id}`).set(emp1Auth)).status).toBe(403);
  });

  test('employee cannot create, update or delete projects → 403', async () => {
    const p = await createProject(emp2, [emp1]);
    expect((await request(app).post('/api/projects').set(emp1Auth).send(body())).status).toBe(403);
    expect((await request(app).put(`/api/projects/${p.id}`).set(emp1Auth).send({ status: 'Completed' })).status).toBe(403);
    expect((await request(app).delete(`/api/projects/${p.id}`).set(emp1Auth)).status).toBe(403);
  });
});
