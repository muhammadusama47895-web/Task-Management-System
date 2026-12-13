/**
 * Tasks CRUD.
 *  Admin    – full CRUD on every task, assigns tasks to employees.
 *  Employee – reads only their own tasks and may change only the *status* of those tasks.
 * Every change is broadcast over Socket.IO to the admins and the assigned employee.
 */
const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const pick = require('../utils/pick');
const { ok, created } = require('../utils/response');
const { logActivity } = require('../services/activityService');
const { notify } = require('../services/notificationService');
const { emitTo, taskRooms } = require('../services/realtime');

const ADMIN_EDITABLE = ['title', 'description', 'projectId', 'assigneeId', 'dueDate', 'status', 'priority'];
const EMPLOYEE_EDITABLE = ['status'];

const isAdmin = (user) => user.role === 'admin';

async function findTaskOr404(id) {
  const task = await Task.findById(id);
  if (!task) throw ApiError.notFound('Task not found');
  return task;
}

function assertCanView(user, task) {
  if (!isAdmin(user) && String(task.assigneeId) !== String(user._id)) {
    throw ApiError.forbidden('You can only access tasks assigned to you.');
  }
}

/** The project must exist and the assignee must be an active employee. */
async function assertValidRefs({ projectId, assigneeId }) {
  if (projectId && !(await Project.exists({ _id: projectId }))) throw ApiError.badRequest('Project does not exist.');
  if (assigneeId) {
    const assignee = await User.findById(assigneeId);
    if (!assignee || assignee.role !== 'employee') throw ApiError.badRequest('Tasks can only be assigned to employees.');
    if (assignee.status !== 'Active') throw ApiError.badRequest(`${assignee.name} is inactive and cannot receive new tasks.`);
  }
}

const nameOf = async (Model, id, field, fallback) => (id ? (await Model.findById(id).select(field).lean())?.[field] : null) || fallback;

/** GET /api/tasks?projectId=&status=&assigneeId= */
async function listTasks(req, res) {
  const filter = pick(req.query, ['projectId', 'status', 'assigneeId']);
  if (!isAdmin(req.user)) filter.assigneeId = req.user._id; // employees: own tasks only, whatever they ask for
  const tasks = await Task.find(filter).sort({ dueDate: 1 });
  return ok(res, tasks);
}

/** GET /api/tasks/:id */
async function getTask(req, res) {
  const task = await findTaskOr404(req.params.id);
  assertCanView(req.user, task);
  return ok(res, task);
}

/** POST /api/tasks (admin) — create and assign. */
async function createTask(req, res) {
  const values = pick(req.body, ADMIN_EDITABLE);
  await assertValidRefs(values);
  const task = await Task.create({ ...values, createdBy: req.user._id });

  const [assigneeName, projectName] = await Promise.all([
    nameOf(User, task.assigneeId, 'name', 'Unassigned'),
    nameOf(Project, task.projectId, 'name', 'a project'),
  ]);
  await logActivity('task_assigned', `${req.user.name} assigned “${task.title}” to ${assigneeName}`, req.user, [task.assigneeId]);
  await notify(
    task.assigneeId,
    'task_assigned',
    'New task assigned',
    `You have been assigned “${task.title}” (${task.priority}) in ${projectName}.`,
    '/tasks',
  );
  emitTo(taskRooms(task), 'task:created', task.toJSON());
  return created(res, task, 'Task created');
}

/** PUT|PATCH /api/tasks/:id */
async function updateTask(req, res) {
  const task = await findTaskOr404(req.params.id);
  assertCanView(req.user, task);

  const allowed = isAdmin(req.user) ? ADMIN_EDITABLE : EMPLOYEE_EDITABLE;
  const forbidden = Object.keys(pick(req.body, ADMIN_EDITABLE)).filter((k) => !allowed.includes(k));
  if (forbidden.length) {
    throw ApiError.forbidden(`Employees can only update the status of their own tasks (not: ${forbidden.join(', ')}).`);
  }

  const values = pick(req.body, allowed);
  await assertValidRefs({
    projectId: values.projectId,
    // Only validate the assignee when it actually changes (existing assignee may since be inactive).
    assigneeId: values.assigneeId && String(values.assigneeId) !== String(task.assigneeId) ? values.assigneeId : undefined,
  });

  const before = { status: task.status, assigneeId: task.assigneeId && String(task.assigneeId) };
  const roomsBefore = taskRooms(task);
  task.set(values);
  await task.save();

  const actor = req.user;
  const reassigned = values.assigneeId && String(values.assigneeId) !== before.assigneeId;
  const statusChanged = values.status && values.status !== before.status;

  if (reassigned) {
    const name = await nameOf(User, task.assigneeId, 'name', 'Unassigned');
    await logActivity('task_assigned', `${actor.name} reassigned “${task.title}” to ${name}`, actor, [task.assigneeId, before.assigneeId]);
    await notify(task.assigneeId, 'task_assigned', 'New task assigned', `You have been assigned “${task.title}”.`, '/tasks');
  }
  if (statusChanged) {
    if (task.status === 'Completed') {
      await logActivity('task_completed', `${actor.name} completed “${task.title}”`, actor, [task.assigneeId]);
      if (!isAdmin(actor)) await notify('admin', 'task_completed', 'Task completed', `${actor.name} completed “${task.title}”.`, '/tasks');
    } else {
      await logActivity('task_status', `${actor.name} moved “${task.title}” to ${task.status}`, actor, [task.assigneeId]);
    }
    if (isAdmin(actor) && task.assigneeId) {
      await notify(task.assigneeId, 'project_updated', 'Task status changed', `“${task.title}” was moved to ${task.status}.`, '/tasks');
    }
  } else if (!reassigned) {
    await logActivity('task_updated', `${actor.name} updated “${task.title}”`, actor, [task.assigneeId]);
  }

  const json = task.toJSON();
  const roomsAfter = taskRooms(task);
  emitTo(roomsAfter, 'task:updated', json);
  // The previous assignee loses access to a reassigned task.
  emitTo(roomsBefore.filter((r) => !roomsAfter.includes(r)), 'task:deleted', { id: json.id });
  return ok(res, task, 'Task updated');
}

/** DELETE /api/tasks/:id (admin) */
async function deleteTask(req, res) {
  const task = await findTaskOr404(req.params.id);
  await task.deleteOne();
  await logActivity('task_deleted', `${req.user.name} deleted task “${task.title}”`, req.user, [task.assigneeId]);
  emitTo(taskRooms(task), 'task:deleted', { id: String(task._id) });
  return ok(res, { id: String(task._id) }, 'Task deleted');
}

module.exports = { listTasks, getTask, createTask, updateTask, deleteTask };
