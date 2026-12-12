const request = require('supertest');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const db = require('./helpers/db');
const { PASSWORD, createUser, loginAs } = require('./helpers/factory');

const app = createApp();

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

describe('POST /api/auth/login', () => {
  test('valid credentials return a JWT and the user profile (no password)', async () => {
    const user = await createUser({ email: 'valid@test.com' });
    const res = await request(app).post('/api/auth/login').send({ email: 'valid@test.com', password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
    expect(res.body.data.user).toMatchObject({ id: String(user._id), email: 'valid@test.com', role: 'employee' });
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('email is case-insensitive', async () => {
    await createUser({ email: 'case@test.com' });
    const res = await request(app).post('/api/auth/login').send({ email: 'CASE@Test.com', password: PASSWORD });
    expect(res.status).toBe(200);
  });

  test('wrong password → 401 with a generic message', async () => {
    await createUser({ email: 'wrong@test.com' });
    const res = await request(app).post('/api/auth/login').send({ email: 'wrong@test.com', password: 'Nope12345' });
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ success: false, error: { message: 'Invalid email or password.' } });
  });

  test('unknown email → 401 (same message, no account enumeration)', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'ghost@test.com', password: PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password.');
  });

  test('missing credentials → 400 with field details', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
  });

  test('deactivated account cannot sign in → 403', async () => {
    await createUser({ email: 'inactive@test.com', status: 'Inactive' });
    const res = await request(app).post('/api/auth/login').send({ email: 'inactive@test.com', password: PASSWORD });
    expect(res.status).toBe(403);
  });

  test('malformed JSON body → 400', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/register', () => {
  test('creates an employee account with a bcrypt-hashed password', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'New Person', email: 'new@test.com', password: 'Str0ngPass' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('employee');

    const stored = await User.findOne({ email: 'new@test.com' }).select('+password');
    expect(stored.password).not.toBe('Str0ngPass');
    expect(stored.password).toMatch(/^\$2[aby]\$/); // bcrypt hash prefix
  });

  test('ignores attempts to self-register as admin', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Sneaky', email: 'sneaky@test.com', password: 'Str0ngPass', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('employee');
  });

  test('weak password → 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Weak', email: 'weak@test.com', password: 'password' });
    expect(res.status).toBe(400);
  });

  test('duplicate email → 409', async () => {
    await createUser({ email: 'dupe@test.com' });
    const res = await request(app).post('/api/auth/register').send({ name: 'Dupe', email: 'dupe@test.com', password: 'Str0ngPass' });
    expect(res.status).toBe(409);
  });

  test('claims an employee record that an admin created without a password', async () => {
    await User.create({ name: 'Invited', email: 'invited@test.com', role: 'employee' });
    const res = await request(app).post('/api/auth/register').send({ name: 'Invited', email: 'invited@test.com', password: 'Str0ngPass' });
    expect(res.status).toBe(201);
    expect(await User.countDocuments({ email: 'invited@test.com' })).toBe(1);
    expect((await User.findOne({ email: 'invited@test.com' })).hasLogin).toBe(true);
  });
});

describe('Protected routes', () => {
  test('GET /api/auth/me without a token → 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me with a tampered token → 401', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me with a valid token returns the profile', async () => {
    const user = await createUser();
    const { auth } = await loginAs(app, user);
    const res = await request(app).get('/api/auth/me').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(user.email);
  });

  test('a token stops working once the account is deactivated', async () => {
    const user = await createUser();
    const { auth } = await loginAs(app, user);
    await User.updateOne({ _id: user._id }, { status: 'Inactive' });
    const res = await request(app).get('/api/tasks').set(auth);
    expect(res.status).toBe(401);
  });

  test.each(['/api/users', '/api/projects', '/api/tasks', '/api/notifications', '/api/activities'])('%s requires authentication', async (url) => {
    const res = await request(app).get(url);
    expect(res.status).toBe(401);
  });
});

describe('Profile & password', () => {
  test('PATCH /api/auth/me updates profile and merges settings, but cannot change role', async () => {
    const user = await createUser();
    const { auth } = await loginAs(app, user);
    const res = await request(app)
      .patch('/api/auth/me')
      .set(auth)
      .send({ name: 'Renamed', role: 'admin', settings: { notifications: { taskAssigned: false } } });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'Renamed', role: 'employee' });
    expect(res.body.data.settings.notifications.taskAssigned).toBe(false);
  });

  test('PUT /api/auth/password requires the current password', async () => {
    const user = await createUser();
    const { auth } = await loginAs(app, user);
    const bad = await request(app).put('/api/auth/password').set(auth).send({ currentPassword: 'Wrong1234', newPassword: 'NewPassw0rd' });
    expect(bad.status).toBe(400);

    const good = await request(app).put('/api/auth/password').set(auth).send({ currentPassword: PASSWORD, newPassword: 'NewPassw0rd' });
    expect(good.status).toBe(200);
    const relogin = await request(app).post('/api/auth/login').send({ email: user.email, password: 'NewPassw0rd' });
    expect(relogin.status).toBe(200);
  });

  test('POST /api/auth/logout succeeds for a signed-in user', async () => {
    const { auth } = await loginAs(app, await createUser());
    const res = await request(app).post('/api/auth/logout').set(auth);
    expect(res.status).toBe(200);
  });
});

test('validation errors list each field/message only once', async () => {
  const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: 'weak' });
  expect(res.status).toBe(400);
  const pw = res.body.error.details.filter((d) => d.field === 'password');
  expect(pw).toHaveLength(1);
});
