const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const ctrl = require('../controllers/authController');
const v = require('../validators/authValidators');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { config } = require('../config/env');

const router = Router();

// Slow down password-guessing: max 20 login/register attempts per IP per 15 minutes (disabled in tests).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => config.isTest,
  message: { success: false, error: { message: 'Too many attempts. Please try again in a few minutes.' } },
});

router.post('/register', authLimiter, validate(v.register), ctrl.register);
router.post('/login', authLimiter, validate(v.login), ctrl.login);
router.post('/logout', authenticate, ctrl.logout);
router.get('/me', authenticate, ctrl.me);
router.patch('/me', authenticate, validate(v.updateMe), ctrl.updateMe);
router.put('/password', authenticate, validate(v.changePassword), ctrl.changePassword);

module.exports = router;
