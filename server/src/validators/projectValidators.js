const { body } = require('express-validator');
const { isoDate } = require('./common');
const { PROJECT_STATUSES, PRIORITIES } = require('../utils/constants');

const fields = (optional) => {
  const o = (chain) => (optional ? chain.optional() : chain);
  return [
    o(body('name', 'Project name must be 3–80 characters')).isString().trim().isLength({ min: 3, max: 80 }).withMessage('Project name must be 3–80 characters'),
    body('description', 'Description must be 600 characters or fewer').optional().isString().trim().isLength({ max: 600 }).withMessage('Description must be 600 characters or fewer'),
    o(isoDate('startDate')),
    o(isoDate('dueDate')),
    body('status').optional().isIn(PROJECT_STATUSES).withMessage('Invalid project status'),
    body('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
    o(body('managerId')).isMongoId().withMessage('A valid project manager is required'),
    o(body('memberIds')).isArray({ min: 1 }).withMessage('Assign at least one employee'),
    body('memberIds.*').isMongoId().withMessage('Invalid member id'),
  ];
};

module.exports = { createProject: fields(false), updateProject: fields(true) };
