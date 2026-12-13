const { body } = require('express-validator');
const { strongPassword } = require('./common');
const { DEPARTMENTS, AVATAR_COLORS } = require('../utils/constants');

const register = [
  body('name', 'Name must be 2–60 characters').isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail({ gmail_remove_dots: false }),
  strongPassword('password'),
];

const login = [
  body('email').exists({ values: 'falsy' }).withMessage('Email is required').bail().isString().isEmail().withMessage('A valid email is required'),
  body('password').exists({ values: 'falsy' }).withMessage('Password is required').bail().isString().withMessage('Password is required'),
];

const updateMe = [
  body('name', 'Name must be 2–60 characters').optional().isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
  body('email').optional().isEmail().withMessage('A valid email is required').normalizeEmail({ gmail_remove_dots: false }),
  body('jobTitle').optional().isString().trim().isLength({ max: 80 }),
  body('department').optional().isIn(DEPARTMENTS).withMessage('Unknown department'),
  body('avatarColor').optional().isIn(AVATAR_COLORS).withMessage('Unknown avatar colour'),
  body('settings').optional().isObject().withMessage('settings must be an object'),
];

const changePassword = [body('currentPassword', 'Current password is required').isString().notEmpty().withMessage('Current password is required'), strongPassword('newPassword')];

module.exports = { register, login, updateMe, changePassword };
