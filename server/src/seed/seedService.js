/**
 * (Re)creates the demo workspace in MongoDB.
 * Used by `npm run seed`, by SEED_ON_START on an empty database, and by the admin "Reset demo data" button.
 * Demo account passwords come only from environment variables; if they are not set, the accounts are
 * created without a login and can be activated through the Register page.
 */
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const { config } = require('../config/env');
const { offsetDate } = require('../utils/dates');
const logger = require('../utils/logger');
const demo = require('./demoData');

const DAY = 24 * 60 * 60 * 1000;
const ts = (days, hours = 0) => new Date(Date.now() + days * DAY + hours * 3600 * 1000);

/** Save a document while keeping the historic createdAt/updatedAt we assign. */
async function saveWithDates(doc, createdAt, updatedAt = createdAt) {
  doc.createdAt = createdAt;
  if ('updatedAt' in doc.schema.paths) doc.updatedAt = updatedAt;
  await doc.save({ timestamps: false });
  return doc;
}

async function upsertDemoUser(values, password) {
  let user = await User.findOne({ email: values.email }).select('+password');
  if (!user) user = new User(values);
  else user.set(values);
  if (password) user.password = password;
  await user.save();
  return user;
}

async function seedDatabase({ keepExtraUsers = true } = {}) {
  await Promise.all([Project.deleteMany({}), Task.deleteMany({}), Activity.deleteMany({}), Notification.deleteMany({})]);
  const demoEmails = [demo.ADMIN.email, ...demo.EMPLOYEES.map((e) => e[2])];
  if (!keepExtraUsers) await User.deleteMany({ email: { $nin: demoEmails } });

  const { adminPassword, employeePassword } = config.seed;
  if (!adminPassword || !employeePassword) {
    logger.warn('SEED_ADMIN_PASSWORD / SEED_EMPLOYEE_PASSWORD not set – demo accounts without a password will need to register to sign in.');
  }

  // ---- Users ----
  const ids = {};
  const admin = await upsertDemoUser(
    {
      name: demo.ADMIN.name,
      email: demo.ADMIN.email,
      role: 'admin',
      department: demo.ADMIN.department,
      jobTitle: demo.ADMIN.jobTitle,
      avatarColor: demo.ADMIN.avatarColor,
      status: 'Active',
      joinedAt: offsetDate(demo.ADMIN.joined),
    },
    adminPassword,
  );
  ids.admin = admin._id;

  for (const [key, name, email, department, jobTitle, status, avatarColor, joined, hasLogin] of demo.EMPLOYEES) {
     
    const user = await upsertDemoUser(
      { name, email, role: 'employee', department, jobTitle, status, avatarColor, joinedAt: offsetDate(joined), phone: `+44 20 7946 0${100 + Number(key.split('_')[1]) * 37}`.slice(0, 17) },
      hasLogin ? employeePassword : undefined,
    );
    ids[key] = user._id;
  }

  // ---- Projects ----
  for (const p of demo.PROJECTS) {
    const project = new Project({
      name: p.name,
      description: p.description,
      startDate: offsetDate(p.start),
      dueDate: offsetDate(p.due),
      managerId: ids[p.manager],
      memberIds: p.members.map((m) => ids[m]),
      status: p.status,
      priority: p.priority,
      createdBy: ids.admin,
    });
     
    await saveWithDates(project, ts(p.start));
    ids[p.key] = project._id;
  }

  // ---- Tasks ----
  for (const [i, [title, description, prj, emp, created, due, priority, status, completed]] of demo.TASKS.entries()) {
    const task = new Task({
      title,
      description,
      projectId: ids[prj],
      assigneeId: ids[emp],
      dueDate: offsetDate(due),
      priority,
      status,
      createdBy: ids.admin,
    });
    task.completedAt = completed !== null ? ts(completed, -3) : null;
     
    await saveWithDates(task, ts(created, -(i % 7)), ts(completed ?? created));
  }

  // ---- Activity feed & notifications ----
  const byName = { 'Sarah Mitchell': ids.admin, 'Daniel Carter': ids.emp_1, 'Marcus Johnson': ids.emp_3, 'Omar Hassan': ids.emp_5, 'Priya Sharma': ids.emp_2 };
  for (const [type, message, actor, days] of demo.ACTIVITIES) {
    const actorId = byName[actor] || null;
    const related = actorId && !actorId.equals(ids.admin) ? [actorId] : [];
     
    await saveWithDates(new Activity({ type, message, actor, actorId, relatedUserIds: related }), ts(days));
  }
  for (const [recipient, type, title, message, link, read, days] of demo.NOTIFICATIONS) {
    const realLink = link.replace(/prj_\d+/, (k) => String(ids[k]));
    const doc = new Notification({
      audience: recipient === 'admin' ? 'admin' : 'user',
      recipient: recipient === 'admin' ? null : ids[recipient],
      type,
      title,
      message,
      link: realLink,
      read,
    });
     
    await saveWithDates(doc, ts(days));
  }

  const summary = {
    users: await User.countDocuments(),
    projects: demo.PROJECTS.length,
    tasks: demo.TASKS.length,
    activities: demo.ACTIVITIES.length,
    notifications: demo.NOTIFICATIONS.length,
  };
  logger.info('Demo data seeded', summary);
  return summary;
}

module.exports = { seedDatabase };
