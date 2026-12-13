/** Activity — audit/feed entry ("Sarah created project X"). Shown in the dashboard activity feed. */
const mongoose = require('mongoose');
const toJSON = require('./plugins/toJSON');

const activitySchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    message: { type: String, required: true, maxlength: 300 },
    actor: { type: String, default: 'System' }, // display name at the time of the action
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Users this entry concerns (so employees only see their own activity).
    relatedUserIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ createdAt: -1 });
activitySchema.index({ relatedUserIds: 1 });
activitySchema.plugin(toJSON);

module.exports = mongoose.model('Activity', activitySchema);
