import { Link } from 'react-router-dom';
import { CalendarDays, ListChecks, Pencil, Trash2 } from 'lucide-react';
import { AvatarGroup } from '../common/Avatar.jsx';
import { PriorityBadge, ProjectStatusBadge } from '../common/Badges.jsx';
import ProgressBar from '../common/ProgressBar.jsx';
import IconButton from '../common/IconButton.jsx';
import { dueLabel, formatDate, daysUntil } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

export default function ProjectCard({ project, progress, taskCount, members, manager, isAdmin, onEdit, onDelete }) {
  const late = project.status !== 'Completed' && daysUntil(project.dueDate) < 0;
  return (
    <article className="tf-card flex flex-col p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <ProjectStatusBadge status={project.status} />
        {isAdmin && (
          <div className="-mr-2 -mt-1 flex">
            <IconButton icon={Pencil} label="Edit project" onClick={() => onEdit(project)} />
            <IconButton icon={Trash2} label="Delete project" onClick={() => onDelete(project)} danger />
          </div>
        )}
      </div>
      <Link to={`/projects/${project.id}`} className="group mt-3">
        <h3 className="line-clamp-1 text-base font-semibold text-ink group-hover:text-brand">{project.name}</h3>
        <p className="mt-1 line-clamp-2 min-h-[40px] text-sm text-muted">{project.description}</p>
      </Link>

      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="text-muted">Progress</span>
        </div>
        <ProgressBar value={progress} showLabel />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1">
          <ListChecks className="h-3.5 w-3.5" /> {taskCount} tasks
        </span>
        <span className={cn('flex items-center gap-1', late && 'font-medium text-danger')} title={formatDate(project.dueDate)}>
          <CalendarDays className="h-3.5 w-3.5" /> {dueLabel(project.dueDate, project.status)}
        </span>
        <PriorityBadge priority={project.priority} />
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
        <AvatarGroup people={members} max={4} size="xs" />
        <span className="truncate pl-2 text-xs text-muted">
          PM: <span className="font-medium text-ink">{manager?.name || '—'}</span>
        </span>
      </div>
    </article>
  );
}
