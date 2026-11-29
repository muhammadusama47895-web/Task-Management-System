import { Activity, CheckCircle2, FolderPlus, FolderSync, PencilLine, Trash2, UserPlus, ArrowRightLeft } from 'lucide-react';
import EmptyState from '../common/EmptyState.jsx';
import { relativeTime } from '../../utils/date.js';

const ICONS = {
  task_completed: { icon: CheckCircle2, cls: 'bg-green-50 text-success' },
  task_assigned: { icon: UserPlus, cls: 'bg-blue-50 text-blue-600' },
  task_status: { icon: ArrowRightLeft, cls: 'bg-amber-50 text-amber-600' },
  task_updated: { icon: PencilLine, cls: 'bg-slate-100 text-slate-600' },
  task_deleted: { icon: Trash2, cls: 'bg-red-50 text-danger' },
  project_created: { icon: FolderPlus, cls: 'bg-brand-50 text-brand' },
  project_updated: { icon: FolderSync, cls: 'bg-violet-50 text-violet-600' },
  project_completed: { icon: CheckCircle2, cls: 'bg-green-50 text-success' },
  project_deleted: { icon: Trash2, cls: 'bg-red-50 text-danger' },
  employee_added: { icon: UserPlus, cls: 'bg-brand-50 text-brand' },
  employee_updated: { icon: PencilLine, cls: 'bg-slate-100 text-slate-600' },
};

export default function ActivityFeed({ activities, limit = 7 }) {
  if (!activities.length) return <EmptyState icon={Activity} title="No activity yet" compact />;
  return (
    <ol className="relative space-y-4">
      {activities.slice(0, limit).map((a, i, arr) => {
        const { icon: Icon, cls } = ICONS[a.type] || { icon: Activity, cls: 'bg-slate-100 text-slate-600' };
        return (
          <li key={a.id} className="relative flex gap-3">
            {i < arr.length - 1 && <span className="absolute left-4 top-9 h-[calc(100%-12px)] w-px bg-line" aria-hidden="true" />}
            <span className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${cls}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm leading-snug text-ink">{a.message}</p>
              <p className="mt-0.5 text-xs text-muted">{relativeTime(a.createdAt)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
