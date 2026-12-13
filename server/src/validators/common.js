const { body, param } = require('express-validator');

const PASSWORD_MSG = 'Password must be at least 8 characters and include an uppercase letter, a lowercase letter and a number';

/** Same rule as the React forms: 8+ chars with upper, lower and a digit. */
const strongPassword = (field) =>
  body(field)
    .isString()
    .withMessage(PASSWORD_MSG)
    .bail()
    .isLength({ min: 8, max: 128 })
    .withMessage(PASSWORD_MSG)
    .matches(/[A-Z]/)
    .withMessage(PASSWORD_MSG)
    .matches(/[a-z]/)
    .withMessage(PASSWORD_MSG)
    .matches(/\d/)
    .withMessage(PASSWORD_MSG);

const idParam = param('id').isMongoId().withMessage('Invalid id');

/** Strict "YYYY-MM-DD" calendar date. */
const isoDate = (field) =>
  body(field)
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage(`${field} must be a date in YYYY-MM-DD format`)
    .bail()
    .isISO8601({ strict: true })
    .withMessage(`${field} is not a valid date`);

module.exports = { strongPassword, idParam, isoDate };
