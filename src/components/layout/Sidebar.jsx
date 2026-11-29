import { NavLink } from 'react-router-dom';
import { ChevronsLeft, ChevronsRight, LogOut, X } from 'lucide-react';
import Logo from './Logo.jsx';
import Avatar from '../common/Avatar.jsx';
import { NAV_SECTIONS } from '../../routes/navigation.js';
import { cn } from '../../utils/helpers.js';

/**
 * Dark navy sidebar. Collapsible on desktop (icons only) and rendered as a
 * slide-in drawer on mobile/tablet.
 */
export default function Sidebar({ user, isAdmin, unreadCount, collapsed, onToggleCollapse, mobileOpen, onCloseMobile, onLogout }) {
  const content = (isMobile) => {
    const mini = collapsed && !isMobile;
    return (
      <div className="flex h-full flex-col">
        <div className={cn('flex h-16 shrink-0 items-center border-b border-white/10', mini ? 'justify-center px-2' : 'justify-between px-5')}>
          <Logo collapsed={mini} />
          {isMobile && (
            <button onClick={onCloseMobile} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="mb-5">
              {!mini && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{section.label}</p>
              )}
              <ul className="space-y-1">
                {section.items
                  .filter((item) => !item.adminOnly || isAdmin)
                  .map(({ to, label, icon: Icon, badge }) => (
                    <li key={to}>
                      <NavLink
                        to={to}
                        onClick={isMobile ? onCloseMobile : undefined}
                        title={mini ? label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                            mini && 'justify-center px-0',
                            isActive ? 'bg-brand text-white shadow-sm shadow-brand/30' : 'text-slate-300 hover:bg-white/5 hover:text-white',
                          )
                        }
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" />
                        {!mini && <span className="flex-1 truncate">{label}</span>}
                        {badge === 'notifications' && unreadCount > 0 && (
                          <span
                            className={cn(
                              'flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[10px] font-bold text-white',
                              mini && 'absolute right-1.5 top-1 h-4 min-w-4 px-1',
                            )}
                          >
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          {!mini && user && (
            <div className="mb-2 flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5">
              <Avatar name={user.name} color={user.avatarColor} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                <p className="truncate text-xs text-slate-400">{isAdmin ? 'Administrator' : user.jobTitle}</p>
              </div>
            </div>
          )}
          <button
            onClick={onLogout}
            title={mini ? 'Logout' : undefined}
            className={cn(
              'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-red-500/10 hover:text-red-400',
              mini && 'justify-center px-0',
            )}
          >
            <LogOut className="h-[18px] w-[18px]" />
            {!mini && 'Logout'}
          </button>
          {!isMobile && (
            <button
              onClick={onToggleCollapse}
              className={cn(
                'mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-white/5 hover:text-white',
                mini && 'justify-center px-0',
              )}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
              {!mini && 'Collapse sidebar'}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden bg-navy transition-[width] duration-200 lg:block',
          collapsed ? 'w-20' : 'w-64',
        )}
      >
        {content(false)}
      </aside>

      {/* Mobile drawer */}
      <div className={cn('fixed inset-0 z-40 lg:hidden', mobileOpen ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!mobileOpen}>
        <div
          className={cn('absolute inset-0 bg-navy/60 transition-opacity duration-200', mobileOpen ? 'opacity-100' : 'opacity-0')}
          onClick={onCloseMobile}
        />
        <aside
          className={cn(
            'absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-navy transition-transform duration-200',
            mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
          )}
        >
          {content(true)}
        </aside>
      </div>
    </>
  );
}
