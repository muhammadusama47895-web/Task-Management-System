/**
 * Notification — an in-app alert.
 * `audience: "admin"` notifications are shared by all administrators (recipientId "admin" in the UI);
 * `audience: "user"` notifications belong to a single user.
 */
const mongoose = require('mongoose');
const toJSON = require('./plugins/toJSON');
const { NOTIFICATION_TYPES } = require('../utils/constants');

const notificationSchema = new mongoose.Schema(
  {
    audience: { type: String, enum: ['admin', 'user'], required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, maxlength: 120 },
    message: { type: String, required: true, maxlength: 300 },
    link: { type: String, default: '/dashboard' },
    read: { type: Boolean, default: false },
    // Prevents duplicate automatic reminders (e.g. one "task overdue" per task per due date).
    dedupeKey: { type: String, default: undefined },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ audience: 1, recipient: 1, createdAt: -1 });
notificationSchema.index({ dedupeKey: 1 }, { unique: true, sparse: true });

notificationSchema.plugin(toJSON);
// The UI groups notifications by recipientId: "admin" or the employee's id.
notificationSchema.virtual('recipientId').get(function recipientId() {
  return this.audience === 'admin' ? 'admin' : String(this.recipient);
});

module.exports = mongoose.model('Notification', notificationSchema);
