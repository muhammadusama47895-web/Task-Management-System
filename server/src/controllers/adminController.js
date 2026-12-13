const { ok } = require('../utils/response');
const { seedDatabase } = require('../seed/seedService');
const { emitTo, rooms } = require('../services/realtime');
const { logActivity } = require('../services/activityService');

/** POST /api/admin/reset-demo — restore demo projects/tasks/employees. Self-registered accounts are kept. */
async function resetDemo(req, res) {
  const summary = await seedDatabase({ keepExtraUsers: true });
  await logActivity('system', `${req.user.name} reset the demo workspace`, req.user);
  emitTo([rooms.workspace], 'workspace:reset', { by: req.user.name });
  return ok(res, summary, 'Demo data restored');
}

module.exports = { resetDemo };
