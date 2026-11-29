import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { loadAll, resetDemoData, saveCollection } from '../services/dataService.js';
import { readJSON } from '../services/storage.js';
import { STORAGE_KEYS } from '../utils/constants.js';
import { daysUntil } from '../utils/date.js';
import { pickAvatarColor, uid } from '../utils/helpers.js';

const DataContext = createContext(null);

/** Map a notification type to the user preference that controls it. */
const PREF_FOR_TYPE = {
  task_assigned: 'taskAssigned',
  task_completed: 'taskCompleted',
  deadline: 'deadlineReminders',
  project_updated: 'projectUpdates',
};

export function DataProvider({ children }) {
  const [data, setData] = useState(() => loadAll());
  // Keep a ref to the latest data so actions never close over stale state.
  const dataRef = useRef(data);
  dataRef.current = data;

  /** Apply an updater to a collection and persist it. */
  const commit = useCallback((name, updater) => {
    const next = typeof updater === 'function' ? updater(dataRef.current[name]) : updater;
    dataRef.current = { ...dataRef.current, [name]: next };
    saveCollection(name, next);
    setData(dataRef.current);
    return next;
  }, []);

  // ---------- Activity & notifications ----------
  const logActivity = useCallback(
    (type, message, actor) => {
      commit('activities', (list) =>
        [{ id: uid('act'), type, message, actor: actor?.name || 'System', createdAt: new Date().toISOString() }, ...list].slice(0, 100),
      );
    },
    [commit],
  );

  const recipientAllows = useCallback((recipientId, type) => {
    const prefKey = PREF_FOR_TYPE[type];
    if (!prefKey) return true;
    const settings = readJSON(STORAGE_KEYS.settings, {});
    const users = dataRef.current.users.filter((u) =>
      recipientId === 'admin' ? u.role === 'admin' : u.employeeId === recipientId,
    );
    if (!users.length) return true; // no account yet – keep it for when they register
    return users.some((u) => settings[u.id]?.notifications?.[prefKey] !== false);
  }, []);

  const notify = useCallback(
    (recipientId, type, title, message, link = '/dashboard', dedupeKey = null) => {
      if (!recipientId || !recipientAllows(recipientId, type)) return;
      commit('notifications', (list) => {
        if (dedupeKey && list.some((n) => n.dedupeKey === dedupeKey)) return list;
        return [
          { id: uid('ntf'), recipientId, type, title, message, link, read: false, dedupeKey, createdAt: new Date().toISOString() },
          ...list,
        ].slice(0, 200);
      });
    },
    [commit, recipientAllows],
  );

  const markNotificationRead = useCallback(
    (id, read = true) => commit('notifications', (list) => list.map((n) => (n.id === id ? { ...n, read } : n))),
    [commit],
  );

  const markAllNotificationsRead = useCallback(
    (recipientId) =>
      commit('notifications', (list) => list.map((n) => (n.recipientId === recipientId ? { ...n, read: true } : n))),
    [commit],
  );

  const deleteNotification = useCallback(
    (id) => commit('notifications', (list) => list.filter((n) => n.id !== id)),
    [commit],
  );

  /** Simulated scheduler: create reminders for the user's tasks due within 2 days or overdue. */
  const generateDeadlineReminders = useCallback(
    (user) => {
      if (!user) return;
      const recipientId = user.role === 'admin' ? 'admin' : user.employeeId;
      const tasks = dataRef.current.tasks.filter(
        (t) => t.status !== 'Completed' && (user.role === 'admin' || t.assigneeId === user.employeeId),
      );
      tasks.forEach((t) => {
        const n = daysUntil(t.dueDate);
        if (n === null || n > 2) return;
        if (user.role === 'admin' && n >= 0) return; // admins only get overdue alerts
        const overdue = n < 0;
        notify(
          recipientId,
          'deadline',
          overdue ? 'Task overdue' : 'Deadline approaching',
          overdue
            ? `“${t.title}” is ${Math.abs(n)} day${Math.abs(n) > 1 ? 's' : ''} overdue.`
            : `“${t.title}” is due ${n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in 2 days'}.`,
          '/tasks',
          `deadline:${recipientId}:${t.id}:${t.dueDate}:${overdue ? 'o' : 'u'}`,
        );
      });
    },
    [notify],
  );

  // ---------- Projects ----------
  const projectName = (id) => dataRef.current.projects.find((p) => p.id === id)?.name || 'a project';
  const employeeName = (id) => dataRef.current.employees.find((e) => e.id === id)?.name || 'Unassigned';

  const createProject = useCallback(
    (values, actor) => {
      const project = { ...values, id: uid('prj'), createdAt: new Date().toISOString() };
      commit('projects', (list) => [project, ...list]);
      logActivity('project_created', `${actor.name} created project “${project.name}”`, actor);
      project.memberIds.forEach((id) =>
        notify(id, 'project_updated', 'Added to project', `You were added to “${project.name}”.`, `/projects/${project.id}`),
      );
      return project;
    },
    [commit, logActivity, notify],
  );

  const updateProject = useCallback(
    (id, values, actor) => {
      const before = dataRef.current.projects.find((p) => p.id === id);
      commit('projects', (list) => list.map((p) => (p.id === id ? { ...p, ...values } : p)));
      const statusChanged = before && values.status && before.status !== values.status;
      logActivity(
        'project_updated',
        statusChanged
          ? `${actor.name} changed “${values.name || before.name}” status to ${values.status}`
          : `${actor.name} updated project “${values.name || before?.name}”`,
        actor,
      );
      const members = new Set([...(values.memberIds || before?.memberIds || [])]);
      members.forEach((m) =>
        notify(
          m,
          'project_updated',
          'Project updated',
          statusChanged
            ? `“${values.name || before.name}” status changed to ${values.status}.`
            : `“${values.name || before?.name}” was updated.`,
          `/projects/${id}`,
        ),
      );
    },
    [commit, logActivity, notify],
  );

  const deleteProject = useCallback(
    (id, actor) => {
      const name = projectName(id);
      commit('projects', (list) => list.filter((p) => p.id !== id));
      commit('tasks', (list) => list.filter((t) => t.projectId !== id));
      logActivity('project_deleted', `${actor.name} deleted project “${name}”`, actor);
    },
    [commit, logActivity],
  );

  // ---------- Tasks ----------
  const createTask = useCallback(
    (values, actor) => {
      const now = new Date().toISOString();
      const task = {
        ...values,
        id: uid('tsk'),
        createdAt: now,
        updatedAt: now,
        completedAt: values.status === 'Completed' ? now : null,
      };
      commit('tasks', (list) => [task, ...list]);
      logActivity('task_assigned', `${actor.name} assigned “${task.title}” to ${employeeName(task.assigneeId)}`, actor);
      notify(
        task.assigneeId,
        'task_assigned',
        'New task assigned',
        `You have been assigned “${task.title}” (${task.priority}) in ${projectName(task.projectId)}.`,
        '/tasks',
      );
      return task;
    },
    [commit, logActivity, notify],
  );

  const updateTask = useCallback(
    (id, values, actor) => {
      const before = dataRef.current.tasks.find((t) => t.id === id);
      if (!before) return;
      const now = new Date().toISOString();
      const next = { ...before, ...values, updatedAt: now };
      if (values.status && values.status !== before.status) {
        next.completedAt = values.status === 'Completed' ? now : null;
      }
      commit('tasks', (list) => list.map((t) => (t.id === id ? next : t)));

      if (values.assigneeId && values.assigneeId !== before.assigneeId) {
        logActivity('task_assigned', `${actor.name} reassigned “${next.title}” to ${employeeName(next.assigneeId)}`, actor);
        notify(next.assigneeId, 'task_assigned', 'New task assigned', `You have been assigned “${next.title}”.`, '/tasks');
      }
      if (values.status && values.status !== before.status) {
        if (values.status === 'Completed') {
          logActivity('task_completed', `${actor.name} completed “${next.title}”`, actor);
          if (actor.role !== 'admin') {
            notify('admin', 'task_completed', 'Task completed', `${actor.name} completed “${next.title}”.`, '/tasks');
          }
        } else {
          logActivity('task_status', `${actor.name} moved “${next.title}” to ${values.status}`, actor);
        }
        if (actor.role === 'admin' && next.assigneeId) {
          notify(next.assigneeId, 'project_updated', 'Task status changed', `“${next.title}” was moved to ${values.status}.`, '/tasks');
        }
      } else if (!values.assigneeId || values.assigneeId === before.assigneeId) {
        logActivity('task_updated', `${actor.name} updated “${next.title}”`, actor);
      }
    },
    [commit, logActivity, notify],
  );

  const deleteTask = useCallback(
    (id, actor) => {
      const task = dataRef.current.tasks.find((t) => t.id === id);
      commit('tasks', (list) => list.filter((t) => t.id !== id));
      if (task) logActivity('task_deleted', `${actor.name} deleted task “${task.title}”`, actor);
    },
    [commit, logActivity],
  );

  // ---------- Employees ----------
  const createEmployee = useCallback(
    (values, actor) => {
      const employee = {
        ...values,
        id: uid('emp'),
        avatarColor: pickAvatarColor(values.email),
        joinedAt: new Date().toISOString().slice(0, 10),
      };
      commit('employees', (list) => [...list, employee]);
      logActivity('employee_added', `${actor.name} added ${employee.name} to ${employee.department}`, actor);
      return employee;
    },
    [commit, logActivity],
  );

  const updateEmployee = useCallback(
    (id, values, actor) => {
      commit('employees', (list) => list.map((e) => (e.id === id ? { ...e, ...values } : e)));
      // Keep any linked login account in sync.
      commit('users', (list) =>
        list.map((u) =>
          u.employeeId === id
            ? {
                ...u,
                name: values.name ?? u.name,
                email: values.email ?? u.email,
                jobTitle: values.jobTitle ?? u.jobTitle,
                department: values.department ?? u.department,
              }
            : u,
        ),
      );
      if (actor) {
        const name = values.name || employeeName(id);
        const msg =
          values.status && Object.keys(values).length === 1
            ? `${actor.name} ${values.status === 'Active' ? 'reactivated' : 'deactivated'} ${name}`
            : `${actor.name} updated ${name}'s profile`;
        logActivity('employee_updated', msg, actor);
      }
    },
    [commit, logActivity],
  );

  // ---------- Users (auth accounts) ----------
  const addUser = useCallback((user) => commit('users', (list) => [...list, user]), [commit]);
  const updateUser = useCallback(
    (id, values) => commit('users', (list) => list.map((u) => (u.id === id ? { ...u, ...values } : u))),
    [commit],
  );

  const resetAll = useCallback(() => {
    const fresh = resetDemoData();
    dataRef.current = fresh;
    setData(fresh);
  }, []);

  const value = useMemo(
    () => ({
      ...data,
      commit,
      logActivity,
      notify,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      generateDeadlineReminders,
      createProject,
      updateProject,
      deleteProject,
      createTask,
      updateTask,
      deleteTask,
      createEmployee,
      updateEmployee,
      addUser,
      updateUser,
      resetAll,
    }),
    [
      data,
      commit,
      logActivity,
      notify,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      generateDeadlineReminders,
      createProject,
      updateProject,
      deleteProject,
      createTask,
      updateTask,
      deleteTask,
      createEmployee,
      updateEmployee,
      addUser,
      updateUser,
      resetAll,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
