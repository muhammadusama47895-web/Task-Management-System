import { Link } from 'react-router-dom';
import { CalendarDays, FolderKanban } from 'lucide-react';
import ProgressBar from '../common/ProgressBar.jsx';
import { ProjectStatusBadge } from '../common/Badges.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { projectProgress } from '../../utils/helpers.js';
import { dueLabel } from '../../utils/date.js';

export default function ProjectOverview({ projects, tasks, limit = 5 }) {
  if (!projects.length) {
    return <EmptyState icon={FolderKanban} title="No projects" message="Projects you are part of will appear here." compact />;
  }
  const list = [...projects]
    .sort((a, b) => (a.status === 'Completed') - (b.status === 'Completed') || new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, limit);

  return (
    <ul className="space-y-4">
      {list.map((p) => {
        const progress = projectProgress(p, tasks);
        const count = tasks.filter((t) => t.projectId === p.id).length;
        return (
          <li key={p.id}>
            <Link to={`/projects/${p.id}`} className="group block rounded-lg p-2 -m-2 transition-colors hover:bg-slate-50">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink group-hover:text-brand">{p.name}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                    <CalendarDays className="h-3 w-3" /> {dueLabel(p.dueDate, p.status)} · {count} task{count !== 1 && 's'}
                  </p>
                </div>
                <ProjectStatusBadge status={p.status} />
              </div>
              <ProgressBar value={progress} showLabel size="sm" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
