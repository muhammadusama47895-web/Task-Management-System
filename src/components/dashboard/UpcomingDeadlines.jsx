import { Link } from 'react-router-dom';
import { CalendarCheck2 } from 'lucide-react';
import { PriorityBadge } from '../common/Badges.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { daysUntil, dueLabel } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

/** Open tasks ordered by due date (overdue first). */
export default function UpcomingDeadlines({ tasks, projectsById, limit = 5 }) {
  const list = tasks
    .filter((t) => t.status !== 'Completed')
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, limit);

  if (!list.length) {
    return <EmptyState icon={CalendarCheck2} title="No upcoming deadlines" message="You're all caught up." compact />;
  }

  return (
    <ul className="divide-y divide-line">
      {list.map((t) => {
        const n = daysUntil(t.dueDate);
        const d = new Date(`${t.dueDate}T00:00:00`);
        return (
          <li key={t.id}>
            <Link to={`/tasks?task=${t.id}`} className="flex items-center gap-3 py-3 transition-colors hover:bg-slate-50 -mx-2 px-2 rounded-lg">
              <div
                className={cn(
                  'flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg text-center',
                  n < 0 ? 'bg-red-50 text-danger' : n <= 2 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600',
                )}
              >
                <span className="text-[10px] font-semibold uppercase leading-none">{d.toLocaleDateString('en-GB', { month: 'short' })}</span>
                <span className="text-base font-bold leading-tight">{d.getDate()}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{t.title}</p>
                <p className="truncate text-xs text-muted">
                  {projectsById[t.projectId]?.name} ·{' '}
                  <span className={cn(n < 0 && 'font-medium text-danger')}>{dueLabel(t.dueDate, t.status)}</span>
                </p>
              </div>
              <PriorityBadge priority={t.priority} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
