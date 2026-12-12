const { Router } = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/notificationController');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { authenticate } = require('../middleware/auth');

const router = Router();
router.use(authenticate);

router.get('/', ctrl.listNotifications);
router.patch('/read-all', ctrl.markAllRead);
router.patch('/:id', validate([idParam, body('read').optional().isBoolean()]), ctrl.markRead);
router.delete('/:id', validate([idParam]), ctrl.deleteNotification);

module.exports = router;
