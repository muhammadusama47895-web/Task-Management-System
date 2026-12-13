const request = require('supertest');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const Task = require('../src/models/Task');
const db = require('./helpers/db');
const { seedDatabase } = require('../src/seed/seedService');
const { createUser, loginAs } = require('./helpers/factory');

const app = createApp();

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

test('seedDatabase creates the demo workspace with hashed passwords', async () => {
  const summary = await seedDatabase();
  expect(summary).toMatchObject({ users: 8, projects: 5, tasks: 26 });
  const admin = await User.findOne({ email: 'admin@taskflow.com' }).select('+password');
  expect(admin.role).toBe('admin');
  expect(admin.password).toMatch(/^\$2[aby]\$/);
  // Demo password comes from SEED_ADMIN_PASSWORD (test env), not from source code.
  const login = await request(app).post('/api/auth/login').send({ email: 'admin@taskflow.com', password: process.env.SEED_ADMIN_PASSWORD });
  expect(login.status).toBe(200);
});

test('POST /api/admin/reset-demo restores demo data but keeps self-registered users (admin only)', async () => {
  await seedDatabase();
  const outsider = await createUser({ email: 'kept@test.com' });
  await Project.deleteMany({});
  const { auth: empAuth } = await loginAs(app, outsider);
  expect((await request(app).post('/api/admin/reset-demo').set(empAuth)).status).toBe(403);

  const adminLogin = await request(app).post('/api/auth/login').send({ email: 'admin@taskflow.com', password: process.env.SEED_ADMIN_PASSWORD });
  const res = await request(app).post('/api/admin/reset-demo').set('Authorization', `Bearer ${adminLogin.body.data.token}`);
  expect(res.status).toBe(200);
  expect(await Project.countDocuments()).toBe(5);
  expect(await Task.countDocuments()).toBe(26);
  expect(await User.exists({ email: 'kept@test.com' })).toBeTruthy();
});

test('GET /api/health reports database status; unknown routes → 404 JSON', async () => {
  const health = await request(app).get('/api/health');
  expect(health.status).toBe(200);
  expect(health.body.data.db).toBe('connected');
  const missing = await request(app).get('/api/nope');
  expect(missing.status).toBe(404);
  expect(missing.body.success).toBe(false);
});

test('start-up migration replaces legacy low-contrast avatar colours (idempotent)', async () => {
  const { migrateAvatarColors } = require('../src/seed/migrations');
  const { AVATAR_COLORS } = require('../src/utils/constants');
  const legacy = await createUser({ avatarColor: '#F97316' });
  const fine = await createUser({ avatarColor: '#2563EB' });
  expect(await migrateAvatarColors()).toBe(1);
  expect((await User.findById(legacy.id)).avatarColor).toBe('#C2410C');
  expect((await User.findById(fine.id)).avatarColor).toBe('#2563EB');
  expect(await migrateAvatarColors()).toBe(0);
  expect(AVATAR_COLORS).toContain('#C2410C');
});
