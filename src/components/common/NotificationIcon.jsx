import { AlarmClock, CheckCircle2, FolderSync, Info, UserPlus } from 'lucide-react';

const MAP = {
  task_assigned: { icon: UserPlus, cls: 'bg-blue-50 text-blue-600' },
  deadline: { icon: AlarmClock, cls: 'bg-red-50 text-danger' },
  task_completed: { icon: CheckCircle2, cls: 'bg-green-50 text-success' },
  project_updated: { icon: FolderSync, cls: 'bg-violet-50 text-violet-600' },
  system: { icon: Info, cls: 'bg-brand-50 text-brand' },
};

export default function NotificationIcon({ type }) {
  const { icon: Icon, cls } = MAP[type] || MAP.system;
  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${cls}`}>
      <Icon className="h-4 w-4" />
    </span>
  );
}
