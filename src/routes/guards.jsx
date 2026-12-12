import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AccessDenied from '../pages/AccessDenied.jsx';
import { FullScreenLoader } from '../components/common/Loader.jsx';

/** Requires a signed-in user; otherwise redirects to /login and remembers the target. */
export function ProtectedRoute() {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();
  if (initializing) return <FullScreenLoader />; // validating a stored token with the server
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/** Restricts nested routes to the given role(s). */
export function RoleRoute({ roles }) {
  const { user } = useAuth();
  if (!roles.includes(user?.role)) return <AccessDenied />;
  return <Outlet />;
}

/** Login/register are only for signed-out visitors. */
export function GuestRoute() {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();
  if (initializing) return <FullScreenLoader />;
  // After signing in, go to the page the user originally asked for (set by ProtectedRoute), else the dashboard.
  if (isAuthenticated) return <Navigate to={location.state?.from?.pathname || '/dashboard'} replace />;
  return <Outlet />;
}
