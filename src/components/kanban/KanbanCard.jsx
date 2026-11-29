import { useDraggable } from '@dnd-kit/core';
import { CalendarDays, FolderKanban, GripVertical } from 'lucide-react';
import Avatar from '../common/Avatar.jsx';
import { PriorityBadge } from '../common/Badges.jsx';
import { dueLabel, isOverdue } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

export function KanbanCardContent({ task, employee, project, dragging = false, overlay = false }) {
  const overdue = isOverdue(task);
  return (
    <div
      className={cn(
        'rounded-xl border border-line bg-white p-3.5 shadow-card transition-shadow',
        overlay && 'rotate-2 cursor-grabbing shadow-pop ring-2 ring-brand/40',
        dragging && 'opacity-40',
        !overlay && 'hover:shadow-md',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <PriorityBadge priority={task.priority} />
        <GripVertical className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
      </div>
      <h4 className="mt-2.5 line-clamp-2 text-sm font-semibold leading-snug text-ink">{task.title}</h4>
      <p className="mt-1 line-clamp-2 text-xs text-muted">{task.description}</p>
      <p className="mt-3 flex items-center gap-1.5 truncate text-xs text-muted">
        <FolderKanban className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{project?.name || '—'}</span>
      </p>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <Avatar name={employee?.name || 'Unassigned'} color={employee?.avatarColor} size="xs" />
          <span className="truncate text-xs font-medium text-ink">{employee?.name?.split(' ')[0] || 'Unassigned'}</span>
        </div>
        <span
          className={cn(
            'flex shrink-0 items-center gap-1 text-xs',
            overdue ? 'font-semibold text-danger' : task.status === 'Completed' ? 'text-success' : 'text-muted',
          )}
        >
          <CalendarDays className="h-3.5 w-3.5" />
          {dueLabel(task.dueDate, task.status)}
        </span>
      </div>
    </div>
  );
}

/** Draggable Kanban card. Click (without dragging) opens the task details. */
export default function KanbanCard({ task, employee, project, onOpen, disabled }) {
  // The DragOverlay renders the moving copy, so the original stays in place (faded).
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
    data: { task },
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn('touch-manipulation rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50', disabled ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing')}
      onClick={() => onOpen(task)}
      aria-label={`${task.title}. Click to open. ${disabled ? '' : 'Press space to pick up, then use arrow keys to move.'}`}
      {...listeners}
      {...attributes}
    >
      <KanbanCardContent task={task} employee={employee} project={project} dragging={isDragging} />
    </div>
  );
}
