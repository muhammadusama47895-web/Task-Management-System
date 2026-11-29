import { Link } from 'react-router-dom';
import { ListChecks } from 'lucide-react';
import Avatar from '../common/Avatar.jsx';
import { PriorityBadge, StatusBadge } from '../common/Badges.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { dueLabel, formatDate, isOverdue } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

/** Compact task table for dashboards. Rows link to the task details. */
export default function RecentTasksTable({ tasks, employeesById, projectsById, showAssignee = true, emptyMessage }) {
  if (!tasks.length) {
    return <EmptyState icon={ListChecks} title="No tasks to show" message={emptyMessage} compact />;
  }
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="tf-table">
        <thead>
          <tr>
            <th className="tf-th pl-5">Task</th>
            {showAssignee && <th className="tf-th">Assignee</th>}
            <th className="tf-th">Project</th>
            <th className="tf-th">Priority</th>
            <th className="tf-th">Status</th>
            <th className="tf-th pr-5">Due date</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => {
            const emp = employeesById[t.assigneeId];
            const overdue = isOverdue(t);
            return (
              <tr key={t.id} className="transition-colors hover:bg-slate-50/70">
                <td className="tf-td max-w-[260px] pl-5">
                  <Link to={`/tasks?task=${t.id}`} className="block truncate font-medium text-ink hover:text-brand">
                    {t.title}
                  </Link>
                </td>
                {showAssignee && (
                  <td className="tf-td">
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <Avatar name={emp?.name || 'Unassigned'} color={emp?.avatarColor} size="xs" />
                      <span className="text-ink">{emp?.name || 'Unassigned'}</span>
                    </div>
                  </td>
                )}
                <td className="tf-td max-w-[180px] truncate whitespace-nowrap text-muted">{projectsById[t.projectId]?.name || '—'}</td>
                <td className="tf-td">
                  <PriorityBadge priority={t.priority} />
                </td>
                <td className="tf-td">
                  <StatusBadge status={t.status} />
                </td>
                <td className="tf-td whitespace-nowrap pr-5">
                  <p className="text-ink">{formatDate(t.dueDate)}</p>
                  <p className={cn('text-xs', overdue ? 'font-medium text-danger' : 'text-muted')}>{dueLabel(t.dueDate, t.status)}</p>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
