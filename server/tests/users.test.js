const request = require('supertest');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const Task = require('../src/models/Task');
const Project = require('../src/models/Project');
const db = require('./helpers/db');
const { createUser, loginAs, createProject, createTask } = require('./helpers/factory');

const app = createApp();
let admin;
let adminAuth;
let employee;
let employeeAuth;

beforeAll(db.connect);
beforeEach(async () => {
  admin = await createUser({ role: 'admin', name: 'Admin User' });
  employee = await createUser({ name: 'Emp User' });
  ({ auth: adminAuth } = await loginAs(app, admin));
  ({ auth: employeeAuth } = await loginAs(app, employee));
});
afterEach(db.clear);
afterAll(db.close);

const newEmployee = { name: 'Alex Morgan', email: 'alex@test.com', department: 'Design', jobTitle: 'Designer', phone: '+44 20 7946 0000' };

describe('Users CRUD (admin)', () => {
  test('create: POST /api/users → 201, invited employee without login', async () => {
    const res = await request(app).post('/api/users').set(adminAuth).send(newEmployee);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ ...newEmployee, role: 'employee', status: 'Active', hasLogin: false });
    expect(res.body.data.employeeId).toBe(res.body.data.id);
  });

  test('create with password → employee can sign in immediately', async () => {
    const res = await request(app).post('/api/users').set(adminAuth).send({ ...newEmployee, password: 'Welcome123' });
    expect(res.status).toBe(201);
    expect(res.body.data.hasLogin).toBe(true);
    expect(res.body.data.password).toBeUndefined();
    const login = await request(app).post('/api/auth/login').send({ email: 'alex@test.com', password: 'Welcome123' });
    expect(login.status).toBe(200);
  });

  test('create validates input → 400', async () => {
    const res = await request(app).post('/api/users').set(adminAuth).send({ name: 'A', email: 'not-an-email', department: 'Nowhere' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toEqual(expect.arrayContaining(['name', 'email', 'department']));
  });

  test('create with duplicate email → 409', async () => {
    const res = await request(app).post('/api/users').set(adminAuth).send({ ...newEmployee, email: employee.email });
    expect(res.status).toBe(409);
  });

  test('read: GET /api/users lists users and never exposes passwords', async () => {
    const res = await request(app).get('/api/users').set(adminAuth);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    res.body.data.forEach((u) => expect(u.password).toBeUndefined());
  });

  test('read: GET /api/users/:id', async () => {
    const res = await request(app).get(`/api/users/${employee.id}`).set(adminAuth);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(employee.email);
  });

  test('read: unknown id → 404, malformed id → 400', async () => {
    expect((await request(app).get('/api/users/507f1f77bcf86cd799439011').set(adminAuth)).status).toBe(404);
    expect((await request(app).get('/api/users/not-an-id').set(adminAuth)).status).toBe(400);
  });

  test('update: PUT /api/users/:id', async () => {
    const res = await request(app).put(`/api/users/${employee.id}`).set(adminAuth).send({ jobTitle: 'Senior Developer', status: 'Inactive' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ jobTitle: 'Senior Developer', status: 'Inactive' });
  });

  test('update: admin cannot deactivate or demote themselves', async () => {
    expect((await request(app).put(`/api/users/${admin.id}`).set(adminAuth).send({ status: 'Inactive' })).status).toBe(400);
    expect((await request(app).put(`/api/users/${admin.id}`).set(adminAuth).send({ role: 'employee' })).status).toBe(400);
  });

  test('delete: DELETE /api/users/:id unassigns tasks and removes from project teams', async () => {
    const project = await createProject(admin, [admin, employee]);
    const task = await createTask(project, employee);

    const res = await request(app).delete(`/api/users/${employee.id}`).set(adminAuth);
    expect(res.status).toBe(200);
    expect(await User.findById(employee.id)).toBeNull();
    expect((await Task.findById(task.id)).assigneeId).toBeNull();
    expect((await Project.findById(project.id)).memberIds.map(String)).not.toContain(employee.id);
  });

  test('delete: refused while the user manages a project → 409', async () => {
    await createProject(employee, [employee]);
    const res = await request(app).delete(`/api/users/${employee.id}`).set(adminAuth);
    expect(res.status).toBe(409);
  });

  test('delete: admin cannot delete their own account → 400', async () => {
    expect((await request(app).delete(`/api/users/${admin.id}`).set(adminAuth)).status).toBe(400);
  });
});

describe('Users – permission restrictions (employee)', () => {
  test('employee can read the team list (names/avatars for the UI)', async () => {
    expect((await request(app).get('/api/users').set(employeeAuth)).status).toBe(200);
  });

  test('employee cannot create users → 403', async () => {
    expect((await request(app).post('/api/users').set(employeeAuth).send(newEmployee)).status).toBe(403);
  });

  test('employee cannot update users (e.g. promote themselves) → 403', async () => {
    const res = await request(app).put(`/api/users/${employee.id}`).set(employeeAuth).send({ role: 'admin' });
    expect(res.status).toBe(403);
    expect((await User.findById(employee.id)).role).toBe('employee');
  });

  test('employee cannot delete users → 403', async () => {
    expect((await request(app).delete(`/api/users/${admin.id}`).set(employeeAuth)).status).toBe(403);
  });
});
