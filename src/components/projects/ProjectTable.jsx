import { Link } from 'react-router-dom';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import Avatar, { AvatarGroup } from '../common/Avatar.jsx';
import { PriorityBadge, ProjectStatusBadge } from '../common/Badges.jsx';
import ProgressBar from '../common/ProgressBar.jsx';
import IconButton from '../common/IconButton.jsx';
import { dueLabel, formatDate, daysUntil } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

export default function ProjectTable({ rows, isAdmin, onView, onEdit, onDelete }) {
  return (
    <div className="overflow-x-auto">
      <table className="tf-table">
        <thead>
          <tr>
            <th className="tf-th">Project</th>
            <th className="tf-th">Manager</th>
            <th className="tf-th">Team</th>
            <th className="tf-th w-44">Progress</th>
            <th className="tf-th">Due date</th>
            <th className="tf-th">Priority</th>
            <th className="tf-th">Status</th>
            <th className="tf-th text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ project: p, progress, members, manager, taskCount }) => {
            const late = p.status !== 'Completed' && daysUntil(p.dueDate) < 0;
            return (
              <tr key={p.id} className="transition-colors hover:bg-slate-50/70">
                <td className="tf-td min-w-[220px] max-w-[300px]">
                  <Link to={`/projects/${p.id}`} className="block truncate font-medium text-ink hover:text-brand">
                    {p.name}
                  </Link>
                  <span className="text-xs text-muted">{taskCount} tasks</span>
                </td>
                <td className="tf-td">
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <Avatar name={manager?.name || '—'} color={manager?.avatarColor} size="xs" />
                    {manager?.name || '—'}
                  </div>
                </td>
                <td className="tf-td">
                  <AvatarGroup people={members} max={3} size="xs" />
                </td>
                <td className="tf-td">
                  <ProgressBar value={progress} showLabel size="sm" />
                </td>
                <td className="tf-td whitespace-nowrap">
                  <p>{formatDate(p.dueDate)}</p>
                  <p className={cn('text-xs', late ? 'font-medium text-danger' : 'text-muted')}>{dueLabel(p.dueDate, p.status)}</p>
                </td>
                <td className="tf-td">
                  <PriorityBadge priority={p.priority} />
                </td>
                <td className="tf-td">
                  <ProjectStatusBadge status={p.status} />
                </td>
                <td className="tf-td">
                  <div className="flex justify-end gap-1">
                    <IconButton icon={Eye} label="View project" onClick={() => onView(p)} />
                    {isAdmin && <IconButton icon={Pencil} label="Edit project" onClick={() => onEdit(p)} />}
                    {isAdmin && <IconButton icon={Trash2} label="Delete project" onClick={() => onDelete(p)} danger />}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
