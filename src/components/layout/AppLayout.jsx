import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';
import { PageLoader } from '../common/Loader.jsx';
import Button from '../common/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { cn } from '../../utils/helpers.js';

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const { settings, updateSettings } = useSettings();
  const { unreadCount, loading, loadError, reload, connected, onlineIds, tasks, projects } = useWorkspace();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = settings.appearance.sidebarCollapsed;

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
          {loadError ? (
            <div className="tf-card mx-auto max-w-lg p-8 text-center" role="alert">
              <p className="font-semibold text-ink">Could not load your workspace</p>
              <p className="mt-1 text-sm text-muted">{loadError}</p>
              <Button className="mt-5" onClick={reload}>
                Try again
              </Button>
            </div>
          ) : loading && !tasks.length && !projects.length ? (
            <PageLoader />
          ) : (
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          )}
        </main>
        <footer className="px-4 pb-6 text-center text-xs text-muted sm:px-6">
          © {new Date().getFullYear()} TaskFlow ·{' '}
          <span className="inline-flex items-center gap-1.5" title={connected ? 'Real-time updates are active' : 'Reconnecting to real-time updates…'}>
            <span className={cn('h-2 w-2 rounded-full', connected ? 'bg-success' : 'bg-slate-300')} aria-hidden="true" />
            {connected ? `Live · ${onlineIds.length} online` : 'Offline – reconnecting…'}
          </span>
        </footer>
      </div>
    </div>
  );
}
