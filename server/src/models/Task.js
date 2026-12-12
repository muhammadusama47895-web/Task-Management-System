/** Task — belongs to one Project and is assigned to one employee (User). */
const mongoose = require('mongoose');
const toJSON = require('./plugins/toJSON');
const { TASK_STATUSES, PRIORITIES } = require('../utils/constants');

const { ObjectId } = mongoose.Schema.Types;

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Task title is required'], trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    projectId: { type: ObjectId, ref: 'Project', required: [true, 'A project is required'] },
    // Null only when the assignee's account was deleted; the admin can then reassign.
    assigneeId: { type: ObjectId, ref: 'User', default: null },
    status: { type: String, enum: TASK_STATUSES, default: 'Pending' },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    dueDate: { type: Date, required: [true, 'Due date is required'] },
    completedAt: { type: Date, default: null },
    createdBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

taskSchema.index({ projectId: 1 });
taskSchema.index({ assigneeId: 1, status: 1 });
taskSchema.index({ dueDate: 1 });

// Keep completedAt consistent with the status on every save.
taskSchema.pre('save', function syncCompletedAt() {
  if (this.isModified('status')) {
    this.completedAt = this.status === 'Completed' ? this.completedAt || new Date() : null;
  }
});

taskSchema.plugin(toJSON, { dateFields: ['dueDate'] });

module.exports = mongoose.model('Task', taskSchema);
