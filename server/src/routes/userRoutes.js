const { Router } = require('express');
const { query } = require('express-validator');
const ctrl = require('../controllers/userController');
const v = require('../validators/userValidators');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = Router();
router.use(authenticate);

router.get('/', validate([query('role').optional().isIn(['admin', 'employee'])]), ctrl.listUsers);
router.get('/:id', validate([idParam]), ctrl.getUser);
router.post('/', requireAdmin, validate(v.createUser), ctrl.createUser);
router.put('/:id', requireAdmin, validate([idParam, ...v.updateUser]), ctrl.updateUser);
router.delete('/:id', requireAdmin, validate([idParam]), ctrl.deleteUser);

module.exports = router;
