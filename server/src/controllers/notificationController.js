/** The signed-in user's notifications. Admin notifications are shared by all admins. */
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { visibleTo, generateDeadlineReminders } = require('../services/notificationService');

/** GET /api/notifications — also runs the deadline-reminder check for this user. */
async function listNotifications(req, res) {
  await generateDeadlineReminders(req.user);
  const list = await Notification.find(visibleTo(req.user)).sort({ createdAt: -1 }).limit(200);
  return ok(res, list);
}

/** PATCH /api/notifications/:id  { read: boolean } */
async function markRead(req, res) {
  const read = req.body.read !== false;
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, ...visibleTo(req.user) }, { read }, { new: true });
  if (!n) throw ApiError.notFound('Notification not found');
  return ok(res, n);
}

/** PATCH /api/notifications/read-all */
async function markAllRead(req, res) {
  const { modifiedCount } = await Notification.updateMany({ ...visibleTo(req.user), read: false }, { read: true });
  return ok(res, { updated: modifiedCount });
}

/** DELETE /api/notifications/:id */
async function deleteNotification(req, res) {
  const n = await Notification.findOneAndDelete({ _id: req.params.id, ...visibleTo(req.user) });
  if (!n) throw ApiError.notFound('Notification not found');
  return ok(res, { id: String(n._id) });
}

module.exports = { listNotifications, markRead, markAllRead, deleteNotification };
