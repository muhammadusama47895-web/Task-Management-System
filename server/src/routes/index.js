/** Mounts every resource router under /api. */
const { Router } = require('express');
const { dbState } = require('../config/db');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { listActivities } = require('../controllers/activityController');
const { resetDemo } = require('../controllers/adminController');

const router = Router();

/** Liveness/readiness probe used by Docker health checks and CI. */
router.get('/health', (_req, res) => {
  const db = dbState();
  res.status(db === 'connected' ? 200 : 503).json({ success: db === 'connected', data: { status: 'ok', db, uptime: Math.round(process.uptime()) } });
});

router.use('/auth', require('./authRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/projects', require('./projectRoutes'));
router.use('/tasks', require('./taskRoutes'));
router.use('/notifications', require('./notificationRoutes'));
router.get('/activities', authenticate, listActivities);
router.post('/admin/reset-demo', authenticate, requireAdmin, resetDemo);

module.exports = router;
