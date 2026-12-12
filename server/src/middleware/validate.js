/** Runs express-validator rule chains and returns a 400 with field-level details when any fail. */
const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validate = (rules) => [
  ...rules,
  (req, _res, next) => {
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    // One entry per field + message (a value can fail several rules with the same message).
    const seen = new Set();
    const details = result
      .array()
      .map((e) => ({ field: e.path, message: e.msg }))
      .filter((d) => !seen.has(`${d.field}|${d.message}`) && seen.add(`${d.field}|${d.message}`));
    throw ApiError.badRequest(details[0].message, details);
  },
];

module.exports = validate;
