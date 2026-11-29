import { AlertCircle, ArrowDown, ArrowUp, CheckCircle2, ChevronsUp, Circle, Clock, Minus, PauseCircle, PenTool } from 'lucide-react';
import { cn } from '../../utils/helpers.js';

function Badge({ className, icon: Icon, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        className,
      )}
    >
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  );
}

const TASK_STATUS = {
  Pending: { cls: 'bg-amber-50 text-amber-700 ring-amber-200', icon: Circle },
  'In Progress': { cls: 'bg-blue-50 text-blue-700 ring-blue-200', icon: Clock },
  Completed: { cls: 'bg-green-50 text-green-700 ring-green-200', icon: CheckCircle2 },
};

const PROJECT_STATUS = {
  Planning: { cls: 'bg-violet-50 text-violet-700 ring-violet-200', icon: PenTool },
  'In Progress': { cls: 'bg-blue-50 text-blue-700 ring-blue-200', icon: Clock },
  Completed: { cls: 'bg-green-50 text-green-700 ring-green-200', icon: CheckCircle2 },
  'On Hold': { cls: 'bg-slate-100 text-slate-600 ring-slate-200', icon: PauseCircle },
};

const PRIORITY = {
  Low: { cls: 'bg-slate-100 text-slate-600 ring-slate-200', icon: ArrowDown },
  Medium: { cls: 'bg-sky-50 text-sky-700 ring-sky-200', icon: Minus },
  High: { cls: 'bg-orange-50 text-orange-700 ring-orange-200', icon: ArrowUp },
  Urgent: { cls: 'bg-red-50 text-red-700 ring-red-200', icon: ChevronsUp },
};

export function StatusBadge({ status }) {
  const s = TASK_STATUS[status] || TASK_STATUS.Pending;
  return (
    <Badge className={s.cls} icon={s.icon}>
      {status}
    </Badge>
  );
}

export function ProjectStatusBadge({ status }) {
  const s = PROJECT_STATUS[status] || PROJECT_STATUS.Planning;
  return (
    <Badge className={s.cls} icon={s.icon}>
      {status}
    </Badge>
  );
}

export function PriorityBadge({ priority }) {
  const p = PRIORITY[priority] || PRIORITY.Low;
  return (
    <Badge className={p.cls} icon={p.icon}>
      {priority}
    </Badge>
  );
}

export function EmployeeStatusBadge({ status }) {
  return (
    <Badge
      className={status === 'Active' ? 'bg-green-50 text-green-700 ring-green-200' : 'bg-slate-100 text-slate-500 ring-slate-200'}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', status === 'Active' ? 'bg-success' : 'bg-slate-400')} />
      {status}
    </Badge>
  );
}

export function OverdueBadge() {
  return (
    <Badge className="bg-red-50 text-red-700 ring-red-200" icon={AlertCircle}>
      Overdue
    </Badge>
  );
}

export function RoleBadge({ role }) {
  return (
    <Badge className={role === 'admin' ? 'bg-brand-50 text-brand-hover ring-brand-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}>
      {role === 'admin' ? 'Admin' : 'Employee'}
    </Badge>
  );
}
