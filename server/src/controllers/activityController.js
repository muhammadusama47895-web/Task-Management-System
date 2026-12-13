const Activity = require('../models/Activity');
const { ok } = require('../utils/response');

/** GET /api/activities — admins see the whole workspace feed; employees see entries that concern them. */
async function listActivities(req, res) {
  const filter = req.user.role === 'admin' ? {} : { relatedUserIds: req.user._id };
  const list = await Activity.find(filter).sort({ createdAt: -1 }).limit(100);
  return ok(res, list);
}

module.exports = { listActivities };
