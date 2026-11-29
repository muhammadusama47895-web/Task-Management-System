import { Eye, Pencil, Trash2 } from 'lucide-react';
import Avatar from '../common/Avatar.jsx';
import { PriorityBadge, StatusBadge } from '../common/Badges.jsx';
import IconBtn from '../common/IconButton.jsx';
import StatusSelect from './StatusSelect.jsx';
import { dueLabel, formatDate, isOverdue } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

export default function TaskTable({ tasks, employeesById, projectsById, isAdmin, canEditTask, onView, onEdit, onDelete, onStatusChange }) {
  return (
    <div className="overflow-x-auto">
      <table className="tf-table">
        <thead>
          <tr>
            <th className="tf-th">Task</th>
            <th className="tf-th">Project</th>
            {isAdmin && <th className="tf-th">Assignee</th>}
            <th className="tf-th">Created</th>
            <th className="tf-th">Due date</th>
            <th className="tf-th">Priority</th>
            <th className="tf-th">Status</th>
            <th className="tf-th text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => {
            const emp = employeesById[t.assigneeId];
            const overdue = isOverdue(t);
            return (
              <tr key={t.id} className="group transition-colors hover:bg-slate-50/70">
                <td className="tf-td min-w-[220px] max-w-[320px]">
                  <button onClick={() => onView(t)} className="block max-w-full text-left">
                    <span className="block truncate font-medium text-ink hover:text-brand">{t.title}</span>
                    <span className="block truncate text-xs text-muted">{t.description}</span>
                  </button>
                </td>
                <td className="tf-td whitespace-nowrap text-muted">{projectsById[t.projectId]?.name || '—'}</td>
                {isAdmin && (
                  <td className="tf-td">
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <Avatar name={emp?.name || 'Unassigned'} color={emp?.avatarColor} size="xs" />
                      {emp?.name || 'Unassigned'}
                    </div>
                  </td>
                )}
                <td className="tf-td whitespace-nowrap text-muted">{formatDate(t.createdAt)}</td>
                <td className="tf-td whitespace-nowrap">
                  <p>{formatDate(t.dueDate)}</p>
                  <p className={cn('text-xs', overdue ? 'font-medium text-danger' : 'text-muted')}>{dueLabel(t.dueDate, t.status)}</p>
                </td>
                <td className="tf-td">
                  <PriorityBadge priority={t.priority} />
                </td>
                <td className="tf-td">
                  {canEditTask(t) ? <StatusSelect value={t.status} onChange={(s) => onStatusChange(t, s)} /> : <StatusBadge status={t.status} />}
                </td>
                <td className="tf-td">
                  <div className="flex justify-end gap-1">
                    <IconBtn label="View task" onClick={() => onView(t)} icon={Eye} />
                    {isAdmin && <IconBtn label="Edit task" onClick={() => onEdit(t)} icon={Pencil} />}
                    {isAdmin && <IconBtn label="Delete task" onClick={() => onDelete(t)} icon={Trash2} danger />}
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
