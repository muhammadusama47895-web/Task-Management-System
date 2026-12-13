/**
 * Workspace data backed by the TaskFlow REST API + Socket.IO.
 *
 *  1. After sign-in, every collection is loaded from the API (MongoDB is the source of truth).
 *  2. CRUD actions call the API and apply the server's response to local state.
 *  3. A Socket.IO connection receives changes made by *other* users/tabs
 *     (task:created, task:updated, project:updated, notification:new, …) and applies them instantly,
 *     so dashboards update without a page refresh.
 *
 * The action names and the shape of the data are unchanged from the original LocalStorage version,
 * so pages and components did not need to be rewritten. Actions now return Promises and throw an
 * Error (with a user-friendly message) when the server rejects the request.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, getToken } from '../services/api.js';
import { connectSocket } from '../services/socket.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const DataContext = createContext(null);

const EMPTY = { users: [], projects: [], tasks: [], activities: [], notifications: [] };

/** Insert or replace an item by id (newest first). Idempotent, so a socket echo of our own change is harmless. */
const upsert = (list, item) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? { ...x, ...item } : x)) : [item, ...list]);
const removeById = (list, id) => list.filter((x) => x.id !== id);

export function DataProvider({ children }) {
  const { user, signOutLocally, applyRemoteUpdate } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [connected, setConnected] = useState(false);
  const [onlineIds, setOnlineIds] = useState([]);
  const userId = user?.id;
  const userRef = useRef(user);
  userRef.current = user;

  const patch = useCallback((name, fn) => setData((d) => ({ ...d, [name]: fn(d[name]) })), []);

  // ---------- initial load ----------
  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [users, projects, tasks, activities, notifications] = await Promise.all([
        api.get('/users'),
        api.get('/projects'),
        api.get('/tasks'),
        api.get('/activities'),
        api.get('/notifications'),
      ]);
      setData({ users, projects, tasks, activities, notifications });
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      setData(EMPTY);
      return;
    }
    loadAll();
  }, [userId, loadAll]);

  // ---------- real-time updates ----------
  useEffect(() => {
    if (!userId) return undefined;
    let socket = null;
    let cancelled = false; // user signed out before the (lazy-loaded) client was ready
    let firstConnect = true;

    connectSocket(getToken()).then((s) => {
      if (cancelled) {
        s.disconnect();
        return;
      }
      socket = s;
      registerHandlers(s);
    });

    const registerHandlers = (socket) => {
      socket.on('connect', () => {
        setConnected(true);
        if (!firstConnect) loadAll(); // re-sync anything missed while offline
        firstConnect = false;
      });
      socket.on('disconnect', () => setConnected(false));
      socket.on('presence:update', ({ online }) => setOnlineIds(online));

      socket.on('task:created', (task) => patch('tasks', (l) => upsert(l, task)));
      socket.on('task:updated', (task) => patch('tasks', (l) => upsert(l, task)));
      socket.on('task:deleted', ({ id }) => patch('tasks', (l) => removeById(l, id)));

      socket.on('project:created', (p) => patch('projects', (l) => upsert(l, p)));
      socket.on('project:updated', (p) => patch('projects', (l) => upsert(l, p)));
      socket.on('project:deleted', ({ id }) => {
        patch('projects', (l) => removeById(l, id));
        patch('tasks', (l) => l.filter((t) => t.projectId !== id));
      });

      socket.on('user:created', (u) => patch('users', (l) => upsert(l, u)));
      socket.on('user:updated', (u) => {
        patch('users', (l) => upsert(l, u));
        applyRemoteUpdate(u);
      });
      socket.on('user:deleted', ({ id }) => {
        patch('users', (l) => removeById(l, id));
        patch('tasks', (l) => l.map((t) => (t.assigneeId === id ? { ...t, assigneeId: null } : t)));
        patch('projects', (l) => l.map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== id) })));
      });

      socket.on('activity:new', (a) => patch('activities', (l) => upsert(l, a).slice(0, 100)));
      socket.on('notification:new', (n) => {
        patch('notifications', (l) => upsert(l, n));
        toast.info(n.title, n.message); // visible real-time alert
      });

      socket.on('workspace:reset', ({ by }) => {
        loadAll();
        if (by !== userRef.current?.name) toast.info('Workspace reset', `${by} restored the demo data.`);
      });
      socket.on('session:revoked', ({ reason }) => signOutLocally(reason));
      socket.on('connect_error', () => setConnected(false));
    };

    return () => {
      cancelled = true;
      socket?.disconnect();
      setConnected(false);
      setOnlineIds([]);
    };
  }, [userId, loadAll, patch, applyRemoteUpdate, signOutLocally, toast]);

  /** Run a background request (notifications) and show a toast if it fails. */
  const quietly = useCallback((promise) => promise.catch((err) => toast.error('Something went wrong', err.message)), [toast]);

  // ---------- notifications ----------
  const markNotificationRead = useCallback(
    (id, read = true) => {
      patch('notifications', (l) => l.map((n) => (n.id === id ? { ...n, read } : n)));
      return quietly(api.patch(`/notifications/${id}`, { read }));
    },
    [patch, quietly],
  );

  const markAllNotificationsRead = useCallback(() => {
    patch('notifications', (l) => l.map((n) => ({ ...n, read: true })));
    return quietly(api.patch('/notifications/read-all'));
  }, [patch, quietly]);

  const deleteNotification = useCallback(
    (id) => {
      patch('notifications', (l) => removeById(l, id));
      return quietly(api.delete(`/notifications/${id}`));
    },
    [patch, quietly],
  );

  // ---------- projects ----------
  const createProject = useCallback(
    async (values) => {
      const project = await api.post('/projects', values);
      patch('projects', (l) => upsert(l, project));
      return project;
    },
    [patch],
  );

  const updateProject = useCallback(
    async (id, values) => {
      const project = await api.put(`/projects/${id}`, values);
      patch('projects', (l) => upsert(l, project));
      return project;
    },
    [patch],
  );

  const deleteProject = useCallback(
    async (id) => {
      await api.delete(`/projects/${id}`);
      patch('projects', (l) => removeById(l, id));
      patch('tasks', (l) => l.filter((t) => t.projectId !== id));
    },
    [patch],
  );

  // ---------- tasks ----------
  const createTask = useCallback(
    async (values) => {
      const task = await api.post('/tasks', values);
      patch('tasks', (l) => upsert(l, task));
      return task;
    },
    [patch],
  );

  const updateTask = useCallback(
    async (id, values) => {
      // Optimistic for quick interactions such as Kanban drag-and-drop; rolled back on failure.
      let previous;
      patch('tasks', (l) => {
        previous = l.find((t) => t.id === id);
        return l.map((t) => (t.id === id ? { ...t, ...values } : t));
      });
      try {
        const task = await api.patch(`/tasks/${id}`, values);
        patch('tasks', (l) => upsert(l, task));
        return task;
      } catch (err) {
        if (previous) patch('tasks', (l) => upsert(l, previous));
        throw err;
      }
    },
    [patch],
  );

  const deleteTask = useCallback(
    async (id) => {
      await api.delete(`/tasks/${id}`);
      patch('tasks', (l) => removeById(l, id));
    },
    [patch],
  );

  // ---------- employees (users with role "employee") ----------
  const createEmployee = useCallback(
    async (values) => {
      const created = await api.post('/users', { ...values, role: 'employee' });
      patch('users', (l) => upsert(l, created));
      return created;
    },
    [patch],
  );

  const updateEmployee = useCallback(
    async (id, values) => {
      const updated = await api.put(`/users/${id}`, values);
      patch('users', (l) => upsert(l, updated));
      return updated;
    },
    [patch],
  );

  const deleteEmployee = useCallback(
    async (id) => {
      await api.delete(`/users/${id}`);
      patch('users', (l) => removeById(l, id));
      patch('tasks', (l) => l.map((t) => (t.assigneeId === id ? { ...t, assigneeId: null } : t)));
      patch('projects', (l) => l.map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== id) })));
    },
    [patch],
  );

  /** Admin: restore the demo workspace on the server, then reload. */
  const resetAll = useCallback(async () => {
    await api.post('/admin/reset-demo');
    await loadAll();
  }, [loadAll]);

  const employees = useMemo(() => data.users.filter((u) => u.role === 'employee'), [data.users]);

  const value = useMemo(
    () => ({
      ...data,
      employees,
      loading,
      loadError,
      reload: loadAll,
      connected,
      onlineIds,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      createProject,
      updateProject,
      deleteProject,
      createTask,
      updateTask,
      deleteTask,
      createEmployee,
      updateEmployee,
      deleteEmployee,
      resetAll,
    }),
    [
      data,
      employees,
      loading,
      loadError,
      loadAll,
      connected,
      onlineIds,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      createProject,
      updateProject,
      deleteProject,
      createTask,
      updateTask,
      deleteTask,
      createEmployee,
      updateEmployee,
      deleteEmployee,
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
