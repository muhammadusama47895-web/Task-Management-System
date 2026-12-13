/** Factories for test data + a helper that logs a user in and returns an auth header. */
const request = require('supertest');
const User = require('../../src/models/User');
const Project = require('../../src/models/Project');
const Task = require('../../src/models/Task');

const PASSWORD = 'Passw0rdTest';
let n = 0;

async function createUser(overrides = {}) {
  n += 1;
  return User.create({
    name: `User ${n}`,
    email: `user${n}@test.com`,
    password: PASSWORD,
    role: 'employee',
    department: 'Engineering',
    jobTitle: 'Developer',
    ...overrides,
  });
}

async function loginAs(app, user) {
  const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { token: res.body.data.token, auth: { Authorization: `Bearer ${res.body.data.token}` } };
}

async function createProject(manager, members = [manager], overrides = {}) {
  n += 1;
  return Project.create({
    name: `Project ${n}`,
    description: 'Test project',
    startDate: '2026-01-01',
    dueDate: '2026-12-31',
    managerId: manager._id,
    memberIds: members.map((m) => m._id),
    ...overrides,
  });
}

async function createTask(project, assignee, overrides = {}) {
  n += 1;
  return Task.create({
    title: `Task ${n}`,
    description: 'Test task',
    projectId: project._id,
    assigneeId: assignee._id,
    dueDate: '2026-06-30',
    ...overrides,
  });
}

module.exports = { PASSWORD, createUser, loginAs, createProject, createTask };
