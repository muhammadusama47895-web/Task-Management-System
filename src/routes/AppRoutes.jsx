import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import { FullScreenLoader } from '../components/common/Loader.jsx';
import { GuestRoute, ProtectedRoute, RoleRoute } from './guards.jsx';
import { ROLES } from '../utils/constants.js';

// Route-level code splitting keeps the initial bundle small.
const LoginPage = lazy(() => import('../pages/auth/LoginPage.jsx'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage.jsx'));
const DashboardPage = lazy(() => import('../pages/DashboardPage.jsx'));
const ProjectsPage = lazy(() => import('../pages/projects/ProjectsPage.jsx'));
const ProjectDetailsPage = lazy(() => import('../pages/projects/ProjectDetailsPage.jsx'));
const TasksPage = lazy(() => import('../pages/tasks/TasksPage.jsx'));
const KanbanPage = lazy(() => import('../pages/tasks/KanbanPage.jsx'));
const EmployeesPage = lazy(() => import('../pages/admin/EmployeesPage.jsx'));
const ReportsPage = lazy(() => import('../pages/reports/ReportsPage.jsx'));
const NotificationsPage = lazy(() => import('../pages/notifications/NotificationsPage.jsx'));
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage.jsx'));
const SettingsPage = lazy(() => import('../pages/settings/SettingsPage.jsx'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage.jsx'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/kanban" element={<KanbanPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route element={<RoleRoute roles={[ROLES.ADMIN]} />}>
              <Route path="/employees" element={<EmployeesPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
