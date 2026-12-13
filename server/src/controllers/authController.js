/** Authentication: register, login, logout, current user, profile and password changes. */
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const pick = require('../utils/pick');
const { ok, created } = require('../utils/response');
const { signToken } = require('../services/tokenService');
const { logActivity } = require('../services/activityService');
const { notify } = require('../services/notificationService');
const { emitTo, rooms } = require('../services/realtime');

const session = (user) => ({ token: signToken(user), user: user.toProfile() });

/**
 * POST /api/auth/register — public sign-up (always creates an *employee*).
 * If an admin already added this email as an employee without a password, registering claims that record.
 */
async function register(req, res) {
  const { name, email, password } = req.body;
  let user = await User.findOne({ email });

  if (user) {
    if (user.hasLogin) throw ApiError.conflict('An account with this email already exists.');
    if (user.status !== 'Active') throw ApiError.forbidden('This employee record is deactivated. Please contact your administrator.');
    user.password = password; // hashed by the pre-save hook
    await user.save();
    emitTo([rooms.workspace], 'user:updated', user.toJSON());
  } else {
    user = await User.create({ name, email, password, role: 'employee' });
    emitTo([rooms.workspace], 'user:created', user.toJSON());
  }

  await logActivity('employee_added', `${user.name} registered a new account`, user);
  await notify('admin', 'system', 'New registration', `${user.name} (${user.email}) joined the workspace.`, '/employees');
  return created(res, session(user), 'Account created');
}

/** POST /api/auth/login */
async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw ApiError.unauthorized('Invalid email or password.');
  if (user.status !== 'Active') throw ApiError.forbidden('This account has been deactivated. Please contact your administrator.');
  return ok(res, session(user), 'Signed in');
}

/**
 * POST /api/auth/logout — JWTs are stateless, so the client discards its token.
 * The endpoint exists so the client has a single, explicit sign-out call (and for future token revocation).
 */
async function logout(_req, res) {
  return ok(res, null, 'Signed out');
}

/** GET /api/auth/me */
async function me(req, res) {
  return ok(res, req.user.toProfile());
}

/** Shallow-merge each settings section so one toggle doesn't wipe the others. */
function mergeSettings(current = {}, incoming = {}) {
  const next = { ...current };
  ['notifications', 'appearance', 'preferences'].forEach((section) => {
    if (incoming[section] && typeof incoming[section] === 'object') next[section] = { ...current[section], ...incoming[section] };
  });
  if (incoming.reset === true) return {};
  return next;
}

/** PATCH /api/auth/me — update own profile and/or settings. Role/status can never be changed here. */
async function updateMe(req, res) {
  const user = req.user;
  const values = pick(req.body, ['name', 'email', 'jobTitle', 'department', 'avatarColor']);
  if (values.email && values.email !== user.email && (await User.exists({ email: values.email }))) {
    throw ApiError.conflict('That email is already used by another account.');
  }
  user.set(values);
  if (req.body.settings) {
    user.settings = mergeSettings(user.settings, req.body.settings);
    user.markModified('settings');
  }
  await user.save();
  if (Object.keys(values).length) emitTo([rooms.workspace], 'user:updated', user.toJSON());
  return ok(res, user.toProfile(), 'Profile updated');
}

/** PUT /api/auth/password */
async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) throw ApiError.badRequest('Current password is incorrect.');
  user.password = req.body.newPassword;
  await user.save();
  return ok(res, null, 'Password changed');
}

module.exports = { register, login, logout, me, updateMe, changePassword };
