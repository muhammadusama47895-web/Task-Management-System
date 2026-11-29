import { CalendarDays, FolderKanban, Pencil, Trash2 } from 'lucide-react';
import Avatar from '../common/Avatar.jsx';
import { PriorityBadge, StatusBadge } from '../common/Badges.jsx';
import StatusSelect from './StatusSelect.jsx';
import IconBtn from '../common/IconButton.jsx';
import { dueLabel, isOverdue } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

/** Card view of a single task (used in the Tasks grid). */
export default function TaskCard({ task, employee, project, isAdmin, canEdit, onView, onEdit, onDelete, onStatusChange }) {
  const overdue = isOverdue(task);
  return (
    <article className="tf-card flex flex-col p-4 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <PriorityBadge priority={task.priority} />
        {isAdmin && (
          <div className="-mr-2 -mt-1 flex">
            <IconBtn label="Edit task" icon={Pencil} onClick={() => onEdit(task)} />
            <IconBtn label="Delete task" icon={Trash2} onClick={() => onDelete(task)} danger />
          </div>
        )}
      </div>
      <button onClick={() => onView(task)} className="mt-3 text-left">
        <h3 className="line-clamp-1 font-semibold text-ink hover:text-brand">{task.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{task.description}</p>
      </button>
      <div className="mt-3 space-y-1.5 text-xs text-muted">
        <p className="flex items-center gap-1.5 truncate">
          <FolderKanban className="h-3.5 w-3.5 shrink-0" /> {project?.name || '—'}
        </p>
        <p className={cn('flex items-center gap-1.5', overdue && 'font-medium text-danger')}>
          <CalendarDays className="h-3.5 w-3.5 shrink-0" /> {dueLabel(task.dueDate, task.status)}
        </p>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar name={employee?.name || 'Unassigned'} color={employee?.avatarColor} size="xs" />
          <span className="truncate text-xs font-medium text-ink">{employee?.name || 'Unassigned'}</span>
        </div>
        {canEdit ? <StatusSelect value={task.status} onChange={(s) => onStatusChange(task, s)} /> : <StatusBadge status={task.status} />}
      </div>
    </article>
  );
}
