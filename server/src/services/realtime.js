/**
 * Thin wrapper around the Socket.IO server so controllers can broadcast changes
 * without knowing about sockets. Rooms used:
 *   "admins"        – every connected administrator
 *   "user:<id>"     – every tab/device of one user
 *   "workspace"     – every authenticated client
 */
let io = null;

const rooms = {
  admins: 'admins',
  workspace: 'workspace',
  user: (id) => `user:${id}`,
};

function setIO(instance) {
  io = instance;
}

function getIO() {
  return io;
}

/** Emit an event to one or more rooms (duplicates are collapsed by Socket.IO). */
function emitTo(roomList, event, payload) {
  if (!io) return; // e.g. scripts or tests running without a socket server
  const list = [...new Set(roomList.filter(Boolean))];
  if (!list.length) return;
  io.to(list).emit(event, payload);
}

/** Rooms that should hear about a task: admins + the assigned employee. */
const taskRooms = (task) => [rooms.admins, task.assigneeId && rooms.user(task.assigneeId)];

/** Rooms that should hear about a project: admins + manager + every member. */
const projectRooms = (project) => [
  rooms.admins,
  project.managerId && rooms.user(project.managerId),
  ...(project.memberIds || []).map((m) => rooms.user(m)),
];

module.exports = { setIO, getIO, emitTo, rooms, taskRooms, projectRooms };
