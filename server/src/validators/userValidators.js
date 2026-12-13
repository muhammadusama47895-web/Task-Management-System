const { body } = require('express-validator');
const { strongPassword } = require('./common');
const { ROLES, DEPARTMENTS, EMPLOYEE_STATUSES } = require('../utils/constants');

const fields = (optional) => {
  const o = (chain) => (optional ? chain.optional() : chain);
  return [
    o(body('name', 'Name must be 2–60 characters')).isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
    o(body('email')).isEmail().withMessage('A valid email is required').normalizeEmail({ gmail_remove_dots: false }),
    body('role').optional().isIn(ROLES).withMessage(`Role must be one of: ${ROLES.join(', ')}`),
    o(body('department')).isIn(DEPARTMENTS).withMessage('Unknown department'),
    o(body('jobTitle', 'Job title must be 2–80 characters')).isString().trim().isLength({ min: 2, max: 80 }).withMessage('Job title must be 2–80 characters'),
    body('phone', 'Enter a valid phone number').optional().isString().matches(/^[+()\d\s-]{0,20}$/).withMessage('Enter a valid phone number'),
    body('status').optional().isIn(EMPLOYEE_STATUSES).withMessage('Status must be Active or Inactive'),
    // Optional: when omitted on create the employee is "invited" and sets a password by registering.
    strongPassword('password').optional({ values: 'falsy' }),
  ];
};

module.exports = { createUser: fields(false), updateUser: fields(true) };
