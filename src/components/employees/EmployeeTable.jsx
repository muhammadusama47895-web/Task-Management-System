import { Eye, Pencil, Power, Trash2 } from 'lucide-react';
import Avatar from '../common/Avatar.jsx';
import IconButton from '../common/IconButton.jsx';
import { EmployeeStatusBadge } from '../common/Badges.jsx';

/** Employees as a table on desktop and stacked cards on mobile. */
export default function EmployeeTable({ rows, onView, onEdit, onToggleStatus, onDelete }) {
  const actions = (e) => (
    <div className="flex justify-end gap-1">
      <IconButton icon={Eye} label="View details" onClick={() => onView(e)} />
      <IconButton icon={Pencil} label="Edit employee" onClick={() => onEdit(e)} />
      <IconButton
        icon={Power}
        label={e.status === 'Active' ? 'Deactivate employee' : 'Reactivate employee'}
        onClick={() => onToggleStatus(e)}
        danger={e.status === 'Active'}
      />
      {onDelete && <IconButton icon={Trash2} label="Delete employee" onClick={() => onDelete(e)} danger />}
    </div>
  );

  return (
    <>
      {/* Mobile cards */}
      <ul className="divide-y divide-line md:hidden">
        {rows.map(({ employee: e, open, total }) => (
          <li key={e.id} className="p-4">
            <div className="flex items-start gap-3">
              <Avatar name={e.name} color={e.avatarColor} size="md" />
              <div className="min-w-0 flex-1">
                <button onClick={() => onView(e)} className="block max-w-full truncate text-left font-semibold text-ink hover:text-brand">
                  {e.name}
                </button>
                <p className="truncate text-xs text-muted">{e.email}</p>
                <p className="mt-1 text-xs text-muted">
                  {e.jobTitle} · {e.department}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <EmployeeStatusBadge status={e.status} />
                  <span className="text-xs text-muted">
                    {open} open / {total} tasks
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-2">{actions(e)}</div>
          </li>
        ))}
      </ul>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="tf-table">
          <thead>
            <tr>
              <th className="tf-th">Employee</th>
              <th className="tf-th">Department</th>
              <th className="tf-th">Job title</th>
              <th className="tf-th">Assigned tasks</th>
              <th className="tf-th">Status</th>
              <th className="tf-th text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ employee: e, open, total, completed }) => (
              <tr key={e.id} className="transition-colors hover:bg-slate-50/70">
                <td className="tf-td">
                  <div className="flex items-center gap-3">
                    <Avatar name={e.name} color={e.avatarColor} size="sm" />
                    <div className="min-w-0">
                      <button onClick={() => onView(e)} className="block truncate text-left font-medium text-ink hover:text-brand">
                        {e.name}
                      </button>
                      <p className="truncate text-xs text-muted">{e.email}</p>
                    </div>
                  </div>
                </td>
                <td className="tf-td whitespace-nowrap text-muted">{e.department}</td>
                <td className="tf-td whitespace-nowrap">{e.jobTitle}</td>
                <td className="tf-td whitespace-nowrap">
                  <span className="font-semibold text-ink">{total}</span>
                  <span className="ml-1 text-xs text-muted">
                    ({open} open · {completed} done)
                  </span>
                </td>
                <td className="tf-td">
                  <EmployeeStatusBadge status={e.status} />
                </td>
                <td className="tf-td">{actions(e)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
