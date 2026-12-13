const { Router } = require('express');
const ctrl = require('../controllers/taskController');
const v = require('../validators/taskValidators');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = Router();
router.use(authenticate);

router.get('/', validate(v.listTasks), ctrl.listTasks);
router.get('/:id', validate([idParam]), ctrl.getTask);
router.post('/', requireAdmin, validate(v.createTask), ctrl.createTask);
// Both admins and employees may update; the controller restricts employees to the status of their own tasks.
router.put('/:id', validate([idParam, ...v.updateTask]), ctrl.updateTask);
router.patch('/:id', validate([idParam, ...v.updateTask]), ctrl.updateTask);
router.delete('/:id', requireAdmin, validate([idParam]), ctrl.deleteTask);

module.exports = router;
