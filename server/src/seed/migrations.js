/**
 * Small, idempotent data migrations run at start-up.
 * migrateAvatarColors: replaces the earlier low-contrast avatar colours stored on users with
 * their accessible (WCAG AA) replacements, so existing accounts keep a valid colour.
 */
const User = require('../models/User');
const { LEGACY_AVATAR_COLORS } = require('../utils/constants');
const logger = require('../utils/logger');

async function migrateAvatarColors() {
  let changed = 0;
  for (const [oldColor, newColor] of Object.entries(LEGACY_AVATAR_COLORS)) {
    const { modifiedCount } = await User.updateMany({ avatarColor: oldColor }, { $set: { avatarColor: newColor } });
    changed += modifiedCount;
  }
  if (changed) logger.info(`Migrated ${changed} user avatar colour(s) to accessible shades`);
  return changed;
}

module.exports = { migrateAvatarColors };
