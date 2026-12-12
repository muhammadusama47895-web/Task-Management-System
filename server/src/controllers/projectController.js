/** Projects CRUD. Admins manage everything; employees can only read projects they are involved in. */
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const pick = require('../utils/pick');
const { ok, created } = require('../utils/response');
const { logActivity } = require('../services/activityService');
const { notify } = require('../services/notificationService');
const { emitTo, taskRooms, projectRooms } = require('../services/realtime');

const EDITABLE = ['name', 'description', 'startDate', 'dueDate', 'status', 'priority', 'managerId', 'memberIds'];

/** Mongo filter restricting an employee to projects they manage, belong to, or have tasks in. */
async function visibilityFilter(user) {
  if (user.role === 'admin') return {};
  const taskProjectIds = await Task.distinct('projectId', { assigneeId: user._id });
  return { $or: [{ memberIds: user._id }, { managerId: user._id }, { _id: { $in: taskProjectIds } }] };
}

async function findVisibleOr404(user, id) {
  const project = await Project.findOne({ _id: id, ...(await visibilityFilter(user)) });
  if (!project) {
    if (await Project.exists({ _id: id })) throw ApiError.forbidden('You do not have access to this project.');
    throw ApiError.notFound('Project not found');
  }
  return project;
}

/** Ensure the manager and members reference real users, and dates are in order. */
async function assertValidRefs(values, existing) {
  const startDate = values.startDate ?? existing?.startDate;
  const dueDate = values.dueDate ?? existing?.dueDate;
  if (startDate && dueDate && new Date(dueDate) < new Date(startDate)) {
    throw ApiError.badRequest('Due date must be on or after the start date');
  }
  const ids = [...new Set([values.managerId, ...(values.memberIds || [])].filter(Boolean).map(String))];
  if (ids.length && (await User.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw ApiError.badRequest('Project manager or team members reference unknown users.');
  }
}

/** GET /api/projects */
async function listProjects(req, res) {
  const projects = await Project.find(await visibilityFilter(req.user)).sort({ createdAt: -1 });
  return ok(res, projects);
}

/** GET /api/projects/:id */
async function getProject(req, res) {
  return ok(res, await findVisibleOr404(req.user, req.params.id));
}

/** POST /api/projects (admin) */
async function createProject(req, res) {
  const values = pick(req.body, EDITABLE);
  await assertValidRefs(values);
  const project = await Project.create({ ...values, createdBy: req.user._id });

  await logActivity('project_created', `${req.user.name} created project “${project.name}”`, req.user, project.memberIds);
  await Promise.all(
    project.memberIds.map((m) =>
      notify(m, 'project_updated', 'Added to project', `You were added to “${project.name}”.`, `/projects/${project.id}`),
    ),
  );
  emitTo(projectRooms(project), 'project:created', project.toJSON());
  return created(res, project, 'Project created');
}

/** PUT /api/projects/:id (admin) */
async function updateProject(req, res) {
  const project = await Project.findById(req.params.id);
  if (!project) throw ApiError.notFound('Project not found');
  const values = pick(req.body, EDITABLE);
  await assertValidRefs(values, project);

  const beforeRooms = projectRooms(project);
  const beforeStatus = project.status;
  project.set(values);
  await project.save();

  const statusChanged = values.status && values.status !== beforeStatus;
  await logActivity(
    'project_updated',
    statusChanged
      ? `${req.user.name} changed “${project.name}” status to ${project.status}`
      : `${req.user.name} updated project “${project.name}”`,
    req.user,
    project.memberIds,
  );
  await Promise.all(
    project.memberIds.map((m) =>
      notify(
        m,
        'project_updated',
        'Project updated',
        statusChanged ? `“${project.name}” status changed to ${project.status}.` : `“${project.name}” was updated.`,
        `/projects/${project.id}`,
      ),
    ),
  );

  const json = project.toJSON();
  const afterRooms = projectRooms(project);
  emitTo(afterRooms, 'project:updated', json);
  // Members removed from the team no longer see the project.
  emitTo(beforeRooms.filter((r) => !afterRooms.includes(r)), 'project:deleted', { id: json.id });
  return ok(res, project, 'Project updated');
}

/** DELETE /api/projects/:id (admin) — also deletes the project's tasks. */
async function deleteProject(req, res) {
  const project = await Project.findById(req.params.id);
  if (!project) throw ApiError.notFound('Project not found');
  const tasks = await Task.find({ projectId: project._id }).lean();

  await Task.deleteMany({ projectId: project._id });
  await project.deleteOne();

  await logActivity('project_deleted', `${req.user.name} deleted project “${project.name}”`, req.user);
  tasks.forEach((t) => emitTo(taskRooms(t), 'task:deleted', { id: String(t._id) }));
  emitTo(projectRooms(project), 'project:deleted', { id: String(project._id) });
  return ok(res, { id: String(project._id), deletedTasks: tasks.length }, 'Project deleted');
}

module.exports = { listProjects, getProject, createProject, updateProject, deleteProject };
