import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';

/**
 * Role-aware view of the workspace data.
 * Admins see everything; employees only see their own tasks and the
 * projects they belong to. All pages read data through this hook so
 * permissions are enforced consistently.
 */
export function useWorkspace() {
  const { user, isAdmin } = useAuth();
  const data = useData();
  const { tasks, projects, employees, notifications } = data;

  return useMemo(() => {
    const employeeId = user?.employeeId || null;
    const recipientId = isAdmin ? 'admin' : employeeId;

    const visibleTasks = isAdmin ? tasks : tasks.filter((t) => t.assigneeId === employeeId);
    const myProjectIds = new Set(visibleTasks.map((t) => t.projectId));
    const visibleProjects = isAdmin
      ? projects
      : projects.filter((p) => p.memberIds?.includes(employeeId) || p.managerId === employeeId || myProjectIds.has(p.id));

    const employeesById = Object.fromEntries(employees.map((e) => [e.id, e]));
    const projectsById = Object.fromEntries(projects.map((p) => [p.id, p]));
    const myNotifications = notifications
      .filter((n) => n.recipientId === recipientId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      ...data,
      user,
      isAdmin,
      employeeId,
      recipientId,
      visibleTasks,
      visibleProjects,
      employeesById,
      projectsById,
      activeEmployees: employees.filter((e) => e.status === 'Active'),
      myNotifications,
      unreadCount: myNotifications.filter((n) => !n.read).length,
      canEditTask: (task) => isAdmin || task.assigneeId === employeeId,
    };
  }, [data, user, isAdmin, tasks, projects, employees, notifications]);
}
