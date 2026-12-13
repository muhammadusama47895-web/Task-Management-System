/**
 * Creates in-app notifications (respecting each recipient's notification preferences)
 * and delivers them instantly over Socket.IO.
 */
const Notification = require('../models/Notification');
const Task = require('../models/Task');
const User = require('../models/User');
const { daysUntil } = require('../utils/dates');
const { emitTo, rooms } = require('./realtime');

/** Notification type → user preference key that can switch it off. */
const PREF_FOR_TYPE = {
  task_assigned: 'taskAssigned',
  task_completed: 'taskCompleted',
  deadline: 'deadlineReminders',
  project_updated: 'projectUpdates',
};

const allows = (user, type) => user?.settings?.notifications?.[PREF_FOR_TYPE[type]] !== false;

/**
 * @param {string|ObjectId} recipient  a user id, or the string "admin" for all administrators
 */
async function notify(recipient, type, title, message, link = '/dashboard', dedupeKey) {
  if (!recipient) return null;
  const isAdmin = recipient === 'admin';

  if (PREF_FOR_TYPE[type]) {
    const users = isAdmin ? await User.find({ role: 'admin' }).select('settings') : [await User.findById(recipient).select('settings')];
    if (users.length && users.every((u) => !allows(u, type))) return null;
  }

  try {
    const doc = await Notification.create({
      audience: isAdmin ? 'admin' : 'user',
      recipient: isAdmin ? null : recipient,
      type,
      title,
      message,
      link,
      dedupeKey,
    });
    emitTo([isAdmin ? rooms.admins : rooms.user(recipient)], 'notification:new', doc.toJSON());
    return doc;
  } catch (err) {
    if (err.code === 11000) return null; // duplicate reminder – already sent
    throw err;
  }
}

/** Mongo filter for the notifications a user may see. */
const visibleTo = (user) => (user.role === 'admin' ? { audience: 'admin' } : { audience: 'user', recipient: user._id });

/**
 * Deadline reminder "job": employees get reminders for their own tasks due within 2 days or overdue;
 * admins get overdue alerts. Runs when a user loads their notifications; dedupeKey prevents repeats.
 */
async function generateDeadlineReminders(user) {
  const filter = { status: { $ne: 'Completed' } };
  if (user.role !== 'admin') filter.assigneeId = user._id;
  const tasks = await Task.find(filter).select('title dueDate').lean();
  const recipient = user.role === 'admin' ? 'admin' : user._id;
  const recipientKey = user.role === 'admin' ? 'admin' : String(user._id);

  for (const t of tasks) {
    const n = daysUntil(t.dueDate);
    if (n === null || n > 2) continue;
    if (user.role === 'admin' && n >= 0) continue;
    const overdue = n < 0;
    const due = t.dueDate.toISOString().slice(0, 10);
     
    await notify(
      recipient,
      'deadline',
      overdue ? 'Task overdue' : 'Deadline approaching',
      overdue
        ? `“${t.title}” is ${Math.abs(n)} day${Math.abs(n) > 1 ? 's' : ''} overdue.`
        : `“${t.title}” is due ${n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in 2 days'}.`,
      '/tasks',
      `deadline:${recipientKey}:${t._id}:${due}:${overdue ? 'o' : 'u'}`,
    );
  }
}

module.exports = { notify, visibleTo, generateDeadlineReminders };
