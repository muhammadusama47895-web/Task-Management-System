import { Link } from 'react-router-dom';
import { Building2, CalendarDays, Mail, Pencil, Phone, Power } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import Avatar from '../common/Avatar.jsx';
import ProgressBar from '../common/ProgressBar.jsx';
import { EmployeeStatusBadge, StatusBadge } from '../common/Badges.jsx';
import { taskStats } from '../../utils/analytics.js';
import { formatDate } from '../../utils/date.js';

export default function EmployeeDetailsModal({ employee, open, onClose, tasks, projects, onEdit, onToggleStatus }) {
  if (!employee) return null;
  const mine = tasks.filter((t) => t.assigneeId === employee.id);
  const stats = taskStats(mine);
  const memberOf = projects.filter((p) => p.memberIds.includes(employee.id) || p.managerId === employee.id);
  const active = employee.status === 'Active';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Employee details"
      size="lg"
      footer={
        <>
          <Button variant="secondary" icon={Power} onClick={onToggleStatus} className={active ? 'text-danger sm:mr-auto' : 'text-success sm:mr-auto'}>
            {active ? 'Deactivate' : 'Reactivate'}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button icon={Pencil} onClick={onEdit}>
            Edit
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Avatar name={employee.name} color={employee.avatarColor} size="lg" />
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-ink">{employee.name}</h3>
          <p className="text-sm text-muted">{employee.jobTitle}</p>
          <div className="mt-1.5">
            <EmployeeStatusBadge status={employee.status} />
          </div>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-line bg-slate-50/60 p-4 text-sm sm:grid-cols-2">
        <Row icon={Mail}>{employee.email}</Row>
        <Row icon={Building2}>{employee.department}</Row>
        <Row icon={Phone}>{employee.phone || 'No phone number'}</Row>
        <Row icon={CalendarDays}>Joined {formatDate(employee.joinedAt)}</Row>
      </dl>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Assigned', stats.total],
          ['Open', stats.open],
          ['Completed', stats.completed],
          ['Overdue', stats.overdue],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-line p-3 text-center">
            <p className="text-xl font-bold text-ink">{value}</p>
            <p className="text-xs text-muted">{label}</p>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <p className="mb-1.5 text-xs font-medium text-muted">Completion rate</p>
        <ProgressBar value={stats.completionRate} showLabel />
      </div>

      <h4 className="mb-2 mt-6 text-sm font-semibold text-ink">Projects ({memberOf.length})</h4>
      <div className="flex flex-wrap gap-2">
        {memberOf.length === 0 && <p className="text-sm text-muted">Not assigned to any project.</p>}
        {memberOf.map((p) => (
          <Link key={p.id} to={`/projects/${p.id}`} onClick={onClose} className="rounded-full border border-line px-3 py-1 text-xs font-medium text-ink hover:border-brand hover:text-brand">
            {p.name}
          </Link>
        ))}
      </div>

      <h4 className="mb-2 mt-6 text-sm font-semibold text-ink">Recent tasks</h4>
      {mine.length === 0 ? (
        <p className="text-sm text-muted">No tasks assigned yet.</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {[...mine]
            .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
            .slice(0, 5)
            .map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <Link to={`/tasks?task=${t.id}`} onClick={onClose} className="truncate text-sm text-ink hover:text-brand">
                  {t.title}
                </Link>
                <StatusBadge status={t.status} />
              </li>
            ))}
        </ul>
      )}
    </Modal>
  );
}

function Row({ icon: Icon, children }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-ink">
      <Icon className="h-4 w-4 shrink-0 text-muted" />
      <span className="truncate">{children}</span>
    </div>
  );
}
