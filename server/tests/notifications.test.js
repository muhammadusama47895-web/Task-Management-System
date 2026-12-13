const request = require('supertest');
const { createApp } = require('../src/app');
const Notification = require('../src/models/Notification');
const Activity = require('../src/models/Activity');
const db = require('./helpers/db');
const { offsetDate } = require('../src/utils/dates');
const { createUser, loginAs, createProject, createTask } = require('./helpers/factory');

const app = createApp();
let admin;
let adminAuth;
let emp;
let empAuth;

beforeAll(db.connect);
beforeEach(async () => {
  admin = await createUser({ role: 'admin' });
  emp = await createUser();
  ({ auth: adminAuth } = await loginAs(app, admin));
  ({ auth: empAuth } = await loginAs(app, emp));
});
afterEach(db.clear);
afterAll(db.close);

test('deadline reminders are generated once for tasks due soon / overdue', async () => {
  const project = await createProject(emp, [emp]);
  await createTask(project, emp, { title: 'Due tomorrow', dueDate: offsetDate(1) });
  await createTask(project, emp, { title: 'Overdue', dueDate: offsetDate(-3) });
  await createTask(project, emp, { title: 'Far away', dueDate: offsetDate(30) });

  const first = await request(app).get('/api/notifications').set(empAuth);
  expect(first.status).toBe(200);
  expect(first.body.data.map((n) => n.title).sort()).toEqual(['Deadline approaching', 'Task overdue']);
  expect(first.body.data[0].recipientId).toBe(emp.id);

  const second = await request(app).get('/api/notifications').set(empAuth);
  expect(second.body.data).toHaveLength(2); // deduplicated, not doubled
});

test('notification preferences are respected (taskAssigned switched off)', async () => {
  await request(app).patch('/api/auth/me').set(empAuth).send({ settings: { notifications: { taskAssigned: false } } });
  const project = await createProject(emp, [emp]);
  await request(app)
    .post('/api/tasks')
    .set(adminAuth)
    .send({ title: 'Quiet task', projectId: project.id, assigneeId: emp.id, dueDate: offsetDate(20) });
  expect(await Notification.countDocuments({ recipient: emp._id, type: 'task_assigned' })).toBe(0);
});

test('mark one read, mark all read, delete — and users only touch their own notifications', async () => {
  const mine = await Notification.create({ audience: 'user', recipient: emp._id, type: 'system', title: 'A', message: 'a' });
  await Notification.create({ audience: 'user', recipient: emp._id, type: 'system', title: 'B', message: 'b' });
  const adminOnly = await Notification.create({ audience: 'admin', type: 'system', title: 'Admin', message: 'x' });

  expect((await request(app).patch(`/api/notifications/${mine.id}`).set(empAuth).send({ read: true })).body.data.read).toBe(true);
  expect((await request(app).patch(`/api/notifications/${adminOnly.id}`).set(empAuth).send({ read: true })).status).toBe(404);

  const all = await request(app).patch('/api/notifications/read-all').set(empAuth);
  expect(all.body.data.updated).toBe(1);

  expect((await request(app).delete(`/api/notifications/${mine.id}`).set(empAuth)).status).toBe(200);
  expect((await request(app).delete(`/api/notifications/${adminOnly.id}`).set(empAuth)).status).toBe(404);
  expect(await Notification.countDocuments({ audience: 'admin' })).toBe(1);
});

test('activity feed: admins see everything, employees only entries about them', async () => {
  const other = await createUser();
  await Activity.create({ type: 'x', message: 'about emp', relatedUserIds: [emp._id] });
  await Activity.create({ type: 'x', message: 'about other', relatedUserIds: [other._id] });
  expect((await request(app).get('/api/activities').set(adminAuth)).body.data).toHaveLength(2);
  const mine = await request(app).get('/api/activities').set(empAuth);
  expect(mine.body.data.map((a) => a.message)).toEqual(['about emp']);
});
