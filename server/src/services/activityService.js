/** Records activity-feed entries and pushes them to interested clients in real time. */
const Activity = require('../models/Activity');
const { emitTo, rooms } = require('./realtime');

async function logActivity(type, message, actor, relatedUserIds = []) {
  const related = [...new Set([actor?.role === 'employee' && actor._id, ...relatedUserIds].filter(Boolean).map(String))];
  const activity = await Activity.create({
    type,
    message,
    actor: actor?.name || 'System',
    actorId: actor?._id || null,
    relatedUserIds: related,
  });
  const json = activity.toJSON();
  emitTo([rooms.admins, ...related.map(rooms.user)], 'activity:new', json);
  return activity;
}

module.exports = { logActivity };
