const { body, query } = require('express-validator');
const { isoDate } = require('./common');
const { TASK_STATUSES, PRIORITIES } = require('../utils/constants');

const fields = (optional) => {
  const o = (chain) => (optional ? chain.optional() : chain);
  return [
    o(body('title', 'Title must be 3–100 characters')).isString().trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3–100 characters'),
    body('description', 'Description is too long').optional().isString().trim().isLength({ max: 1000 }).withMessage('Description is too long'),
    o(body('projectId')).isMongoId().withMessage('A valid project is required'),
    o(body('assigneeId')).isMongoId().withMessage('Please assign the task to an employee'),
    o(isoDate('dueDate')),
    body('status').optional().isIn(TASK_STATUSES).withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),
    body('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
  ];
};

const listTasks = [
  query('projectId').optional().isMongoId(),
  query('assigneeId').optional().isMongoId(),
  query('status').optional().isIn(TASK_STATUSES),
];

module.exports = { createTask: fields(false), updateTask: fields(true), listTasks };
