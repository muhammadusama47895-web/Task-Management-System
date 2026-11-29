import { useAuth } from '../context/AuthContext.jsx';
import AdminDashboard from './admin/AdminDashboard.jsx';
import EmployeeDashboard from './employee/EmployeeDashboard.jsx';

/** Renders the dashboard that matches the signed-in user's role. */
export default function DashboardPage() {
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminDashboard /> : <EmployeeDashboard />;
}
