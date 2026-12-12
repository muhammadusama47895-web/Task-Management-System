const { Router } = require('express');
const ctrl = require('../controllers/projectController');
const v = require('../validators/projectValidators');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = Router();
router.use(authenticate);

router.get('/', ctrl.listProjects);
router.get('/:id', validate([idParam]), ctrl.getProject);
router.post('/', requireAdmin, validate(v.createProject), ctrl.createProject);
router.put('/:id', requireAdmin, validate([idParam, ...v.updateProject]), ctrl.updateProject);
router.delete('/:id', requireAdmin, validate([idParam]), ctrl.deleteProject);

module.exports = router;
