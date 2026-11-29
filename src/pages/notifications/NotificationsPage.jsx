import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellOff, CheckCheck, Mail, MailOpen, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import IconButton from '../../components/common/IconButton.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import NotificationIcon from '../../components/common/NotificationIcon.jsx';
import { FilterSelect } from '../../components/common/FormControls.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { usePagination } from '../../hooks/usePagination.js';
import { useToast } from '../../context/ToastContext.jsx';
import { NOTIFICATION_TYPES } from '../../utils/constants.js';
import { relativeTime } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { myNotifications, unreadCount, recipientId, markNotificationRead, markAllNotificationsRead, deleteNotification } = useWorkspace();
  const [tab, setTab] = useState('all');
  const [type, setType] = useState('all');

  const list = useMemo(
    () => myNotifications.filter((n) => (tab === 'all' || !n.read) && (type === 'all' || n.type === type)),
    [myNotifications, tab, type],
  );
  const pager = usePagination(list, 10, `${tab}|${type}`);

  return (
    <>
      <PageHeader
        title="Notifications"
        description={unreadCount ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}.` : "You're all caught up."}
        actions={
          <Button
            variant="secondary"
            icon={CheckCheck}
            disabled={!unreadCount}
            onClick={() => {
              markAllNotificationsRead(recipientId);
              toast.success('All caught up', 'All notifications marked as read.');
            }}
          >
            Mark all as read
          </Button>
        }
      />

      <div className="tf-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
            {[
              ['all', `All (${myNotifications.length})`],
              ['unread', `Unread (${unreadCount})`],
            ].map(([value, label]) => (
              <button
                key={value}
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
                className={cn(
                  'flex-1 rounded-md px-4 py-1.5 text-sm font-medium transition-colors sm:flex-none',
                  tab === value ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <FilterSelect
            label="Filter by type"
            value={type}
            onChange={setType}
            options={[{ value: 'all', label: 'All types' }, ...Object.entries(NOTIFICATION_TYPES).map(([value, label]) => ({ value, label }))]}
          />
        </div>

        {list.length === 0 ? (
          <EmptyState
            icon={BellOff}
            title={tab === 'unread' ? 'No unread notifications' : 'No notifications'}
            message="New assignments, deadlines and updates will show up here."
          />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {pager.pageItems.map((n) => (
                <li key={n.id} className={cn('group flex gap-3 px-4 py-4 sm:px-5', !n.read && 'bg-brand-50/40')}>
                  <NotificationIcon type={n.type} />
                  <button
                    className="min-w-0 flex-1 text-left"
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (n.link) navigate(n.link);
                    }}
                  >
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                      {n.title}
                      {!n.read && <span className="rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">New</span>}
                    </p>
                    <p className="mt-0.5 text-sm text-muted">{n.message}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {NOTIFICATION_TYPES[n.type] || 'Update'} · {relativeTime(n.createdAt)}
                    </p>
                  </button>
                  <div className="flex shrink-0 items-start gap-0.5">
                    <IconButton
                      icon={n.read ? Mail : MailOpen}
                      label={n.read ? 'Mark as unread' : 'Mark as read'}
                      onClick={() => markNotificationRead(n.id, !n.read)}
                    />
                    <IconButton
                      icon={Trash2}
                      label="Delete notification"
                      danger
                      onClick={() => {
                        deleteNotification(n.id);
                        toast.info('Notification deleted');
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <Pagination {...pager} onChange={pager.setPage} label="notifications" />
          </>
        )}
      </div>
    </>
  );
}
