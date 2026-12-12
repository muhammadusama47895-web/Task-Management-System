/**
 * User — both administrators and employees.
 * An employee *is* a user with role "employee"; the admin "Employees" screen manages these documents.
 * An admin can add an employee without a password ("invited"); the employee then claims the
 * account by registering with the same email, which sets their password.
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { config } = require('../config/env');
const toJSON = require('./plugins/toJSON');
const { ROLES, EMPLOYEE_STATUSES, DEPARTMENTS, AVATAR_COLORS } = require('../utils/constants');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_RE, 'Email address is invalid'],
    },
    // bcrypt hash; `select: false` keeps it out of every query unless explicitly requested.
    password: { type: String, select: false, minlength: 8 },
    role: { type: String, enum: ROLES, default: 'employee', index: true },
    department: { type: String, enum: DEPARTMENTS, default: 'Engineering' },
    jobTitle: { type: String, trim: true, maxlength: 80, default: 'Team Member' },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    status: { type: String, enum: EMPLOYEE_STATUSES, default: 'Active', index: true },
    avatarColor: { type: String, match: /^#[0-9A-Fa-f]{6}$/ },
    joinedAt: { type: Date, default: Date.now },
    hasLogin: { type: Boolean, default: false },
    // Per-user UI preferences (notification toggles, appearance, default views).
    settings: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

/** The React UI links tasks/projects to an `employeeId`; for employees that is simply their user id. */
userSchema.virtual('employeeId').get(function employeeId() {
  return this.role === 'employee' ? String(this._id) : null;
});

userSchema.plugin(toJSON, { dateFields: ['joinedAt'], hidden: ['password', 'settings'] });

// Hash the password whenever it is set or changed — plain text is never stored.
userSchema.pre('save', async function hashPassword() {
  if (!this.avatarColor) {
    let h = 0;
    for (const ch of this.email) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    this.avatarColor = AVATAR_COLORS[h % AVATAR_COLORS.length];
  }
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, config.bcryptRounds);
  this.hasLogin = true;
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(candidate, this.password);
};

/** Own-profile view: the normal JSON plus the user's saved settings. */
userSchema.methods.toProfile = function toProfile() {
  return { ...this.toJSON(), settings: this.settings || {} };
};

module.exports = mongoose.model('User', userSchema);
