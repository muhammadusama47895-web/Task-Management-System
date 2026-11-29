import { Link } from 'react-router-dom';
import { CalendarClock, CalendarPlus, CheckCircle2, FolderKanban, Pencil, Trash2, User } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import Avatar from '../common/Avatar.jsx';
import { OverdueBadge, PriorityBadge, StatusBadge } from '../common/Badges.jsx';
import { TASK_STATUSES } from '../../utils/constants.js';
import { dueLabel, formatDate, isOverdue } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

/** Read-only task details with quick status update (and edit/delete for admins). */
export default function TaskDetailsModal({ task, open, onClose, employee, project, canEdit, isAdmin, onStatusChange, onEdit, onDelete }) {
  if (!task) return null;
  const overdue = isOverdue(task);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Task details"
      size="lg"
      footer={
        isAdmin ? (
          <>
            <Button variant="secondary" icon={Trash2} onClick={onDelete} className="text-danger sm:mr-auto">
              Delete
            </Button>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Button icon={Pencil} onClick={onEdit}>
              Edit task
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={task.status} />
        <PriorityBadge priority={task.priority} />
        {overdue && <OverdueBadge />}
      </div>
      <h3 className="mt-3 text-lg font-semibold text-ink">{task.title}</h3>
      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted">{task.description}</p>

      <dl className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-line bg-slate-50/60 p-4 sm:grid-cols-2">
        <Detail icon={FolderKanban} label="Project">
          {project ? (
            <Link to={`/projects/${project.id}`} onClick={onClose} className="font-medium text-ink hover:text-brand">
              {project.name}
            </Link>
          ) : (
            '—'
          )}
        </Detail>
        <Detail icon={User} label="Assigned to">
          <span className="flex items-center gap-2">
            <Avatar name={employee?.name || 'Unassigned'} color={employee?.avatarColor} size="xs" />
            <span className="font-medium text-ink">{employee?.name || 'Unassigned'}</span>
          </span>
        </Detail>
        <Detail icon={CalendarPlus} label="Created">
          {formatDate(task.createdAt)}
        </Detail>
        <Detail icon={CalendarClock} label="Due date">
          <span className={cn(overdue && 'font-medium text-danger')}>
            {formatDate(task.dueDate)} · {dueLabel(task.dueDate, task.status)}
          </span>
        </Detail>
        {task.completedAt && (
          <Detail icon={CheckCircle2} label="Completed">
            {formatDate(task.completedAt)}
          </Detail>
        )}
      </dl>

      {canEdit && (
        <div className="mt-6">
          <p className="tf-label">Update status</p>
          <div className="grid grid-cols-3 gap-2">
            {TASK_STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => s !== task.status && onStatusChange(s)}
                className={cn(
                  'rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm',
                  task.status === s ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:border-brand hover:text-brand',
                )}
                aria-pressed={task.status === s}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Detail({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="mt-0.5 text-sm text-ink">{children}</dd>
      </div>
    </div>
  );
}
