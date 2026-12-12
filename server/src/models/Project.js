/** Project — groups tasks; has one manager and many team members (all Users). */
const mongoose = require('mongoose');
const toJSON = require('./plugins/toJSON');
const { PROJECT_STATUSES, PRIORITIES } = require('../utils/constants');

const { ObjectId } = mongoose.Schema.Types;

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Project name is required'], trim: true, minlength: 3, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 600, default: '' },
    startDate: { type: Date, required: [true, 'Start date is required'] },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
      validate: {
        validator(v) {
          // `this` is the document on save; on findOneAndUpdate the controller validates instead.
          return !(this instanceof mongoose.Document) || !this.startDate || v >= this.startDate;
        },
        message: 'Due date must be on or after the start date',
      },
    },
    status: { type: String, enum: PROJECT_STATUSES, default: 'Planning', index: true },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    managerId: { type: ObjectId, ref: 'User', required: [true, 'A project manager is required'] },
    memberIds: [{ type: ObjectId, ref: 'User' }],
    createdBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

// Fast lookup of "projects I belong to" for employees.
// Case-insensitive unique name ("Website" and "website" clash), matching the UI's check.
projectSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
projectSchema.index({ memberIds: 1 });
projectSchema.index({ managerId: 1 });

projectSchema.plugin(toJSON, { dateFields: ['startDate', 'dueDate'] });

module.exports = mongoose.model('Project', projectSchema);
