import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { useClickOutside } from '../../hooks/useClickOutside.js';
import NotificationIcon from '../common/NotificationIcon.jsx';
import { relativeTime } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

export default function NotificationMenu() {
  const navigate = useNavigate();
  const { myNotifications, unreadCount, markNotificationRead, markAllNotificationsRead, recipientId } = useWorkspace();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  const latest = myNotifications.slice(0, 5);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-ink"
        aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 animate-fade-in overflow-hidden rounded-xl border border-line bg-white shadow-pop sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-semibold text-ink">
              Notifications {unreadCount > 0 && <span className="ml-1 text-xs font-medium text-brand">{unreadCount} new</span>}
            </p>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllNotificationsRead(recipientId)}
                className="flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-hover"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {latest.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted">You're all caught up!</li>}
            {latest.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => {
                    markNotificationRead(n.id);
                    setOpen(false);
                    navigate(n.link || '/notifications');
                  }}
                  className={cn('flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50', !n.read && 'bg-brand-50/50')}
                >
                  <NotificationIcon type={n.type} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-medium text-ink">
                      <span className="truncate">{n.title}</span>
                      {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />}
                    </p>
                    <p className="line-clamp-2 text-xs text-muted">{n.message}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{relativeTime(n.createdAt)}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-line px-4 py-3 text-center text-sm font-medium text-brand hover:bg-slate-50"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
