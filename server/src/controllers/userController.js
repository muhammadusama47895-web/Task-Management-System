/** Users / employees CRUD. Reading is open to any signed-in user (to show names & avatars); changes are admin-only. */
const User = require('../models/User');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const pick = require('../utils/pick');
const { ok, created } = require('../utils/response');
const { logActivity } = require('../services/activityService');
const { emitTo, rooms, getIO } = require('../services/realtime');

const EDITABLE = ['name', 'email', 'role', 'department', 'jobTitle', 'phone', 'status', 'password'];

async function findUserOr404(id) {
  const user = await User.findById(id);
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

/** GET /api/users?role=employee */
async function listUsers(req, res) {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  const users = await User.find(filter).sort({ name: 1 });
  return ok(res, users);
}

/** GET /api/users/:id */
async function getUser(req, res) {
  return ok(res, await findUserOr404(req.params.id));
}

/** POST /api/users (admin) — add an employee (or another admin). Password optional → invited account. */
async function createUser(req, res) {
  const values = pick(req.body, EDITABLE);
  if (await User.exists({ email: values.email })) throw ApiError.conflict('This email is already used by another employee or account.');
  const user = await User.create(values);
  await logActivity('employee_added', `${req.user.name} added ${user.name} to ${user.department}`, req.user, [user._id]);
  emitTo([rooms.workspace], 'user:created', user.toJSON());
  return created(res, user, 'Employee added');
}

/** PUT /api/users/:id (admin) */
async function updateUser(req, res) {
  const user = await findUserOr404(req.params.id);
  const values = pick(req.body, EDITABLE);
  const isSelf = user._id.equals(req.user._id);

  if (isSelf && values.role && values.role !== user.role) throw ApiError.badRequest('You cannot change your own role.');
  if (isSelf && values.status === 'Inactive') throw ApiError.badRequest('You cannot deactivate your own account.');
  if (values.email && values.email !== user.email && (await User.exists({ email: values.email }))) {
    throw ApiError.conflict('This email is already used by another employee or account.');
  }

  const wasActive = user.status === 'Active';
  user.set(values);
  await user.save();

  const statusOnly = Object.keys(values).length === 1 && values.status;
  const msg = statusOnly
    ? `${req.user.name} ${values.status === 'Active' ? 'reactivated' : 'deactivated'} ${user.name}`
    : `${req.user.name} updated ${user.name}'s profile`;
  await logActivity('employee_updated', msg, req.user, [user._id]);

  emitTo([rooms.workspace], 'user:updated', user.toJSON());
  if (wasActive && user.status !== 'Active') {
    // Sign the deactivated user out everywhere, immediately.
    emitTo([rooms.user(user._id)], 'session:revoked', { reason: 'Your account has been deactivated.' });
    getIO()?.in(rooms.user(user._id)).disconnectSockets(true);
  }
  return ok(res, user, 'Employee updated');
}

/** DELETE /api/users/:id (admin) — unassigns their tasks and removes them from project teams. */
async function deleteUser(req, res) {
  const user = await findUserOr404(req.params.id);
  if (user._id.equals(req.user._id)) throw ApiError.badRequest('You cannot delete your own account.');
  const managed = await Project.countDocuments({ managerId: user._id });
  if (managed) {
    throw ApiError.conflict(`${user.name} manages ${managed} project${managed > 1 ? 's' : ''}. Choose a new project manager first.`);
  }

  await Promise.all([
    Task.updateMany({ assigneeId: user._id }, { $set: { assigneeId: null } }),
    Project.updateMany({ memberIds: user._id }, { $pull: { memberIds: user._id } }),
    Notification.deleteMany({ recipient: user._id }),
  ]);
  await user.deleteOne();

  await logActivity('employee_deleted', `${req.user.name} deleted ${user.name}'s account`, req.user);
  emitTo([rooms.user(user._id)], 'session:revoked', { reason: 'Your account has been removed.' });
  getIO()?.in(rooms.user(user._id)).disconnectSockets(true);
  emitTo([rooms.workspace], 'user:deleted', { id: String(user._id) });
  return ok(res, { id: String(user._id) }, 'Employee deleted');
}

module.exports = { listUsers, getUser, createUser, updateUser, deleteUser };
