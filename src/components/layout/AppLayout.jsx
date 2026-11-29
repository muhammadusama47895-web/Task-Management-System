import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';
import { PageLoader } from '../common/Loader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { cn } from '../../utils/helpers.js';

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const { settings, updateSettings } = useSettings();
  const { unreadCount, generateDeadlineReminders } = useWorkspace();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = settings.appearance.sidebarCollapsed;

  // Simulated reminder job: runs once per signed-in user per page load.
  useEffect(() => {
    generateDeadlineReminders(user);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Scroll to top and close the drawer on navigation.
  useEffect(() => {
    window.scrollTo(0, 0);
    setMobileOpen(false);
  }, [pathname]);

  const handleLogout = () => {
    logout();
    toast.success('Signed out', 'You have been logged out successfully.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-surface">
      <Sidebar
        user={user}
        isAdmin={isAdmin}
        unreadCount={unreadCount}
        collapsed={collapsed}
        onToggleCollapse={() => updateSettings('appearance', { sidebarCollapsed: !collapsed })}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={handleLogout}
      />
      <div className={cn('flex min-h-screen flex-col transition-[padding] duration-200', collapsed ? 'lg:pl-20' : 'lg:pl-64')}>
        <Navbar user={user} onOpenMobile={() => setMobileOpen(true)} onLogout={handleLogout} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="px-4 pb-6 text-center text-xs text-muted sm:px-6">
          © {new Date().getFullYear()} TaskFlow · Frontend demo – data is stored in your browser
        </footer>
      </div>
    </div>
  );
}
