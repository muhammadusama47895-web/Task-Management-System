import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlarmClock, Bell, CheckCircle2, Circle, Clock, ListChecks, SquareKanban } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import ChartCard from '../../components/common/ChartCard.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import NotificationIcon from '../../components/common/NotificationIcon.jsx';
import ProductivityChart from '../../components/dashboard/ProductivityChart.jsx';
import ProjectOverview from '../../components/dashboard/ProjectOverview.jsx';
import RecentTasksTable from '../../components/dashboard/RecentTasksTable.jsx';
import UpcomingDeadlines from '../../components/dashboard/UpcomingDeadlines.jsx';
import ViewAll from '../../components/common/ViewAllLink.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { dailyActivity, taskStats } from '../../utils/analytics.js';
import { relativeTime } from '../../utils/date.js';
import { PRIORITY_RANK } from '../../utils/constants.js';
import { cn } from '../../utils/helpers.js';

export default function EmployeeDashboard() {
  const navigate = useNavigate();
  const { user, visibleTasks, visibleProjects, tasks, employeesById, projectsById, myNotifications, markNotificationRead } = useWorkspace();

  const stats = useMemo(() => taskStats(visibleTasks), [visibleTasks]);
  const weekly = useMemo(() => dailyActivity(visibleTasks, 7), [visibleTasks]);
  const myOpen = useMemo(
    () =>
      visibleTasks
        .filter((t) => t.status !== 'Completed')
        .sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || new Date(a.dueDate) - new Date(b.dueDate))
        .slice(0, 6),
    [visibleTasks],
  );

  return (
    <>
      <PageHeader
        title="My Dashboard"
        description={`Welcome back, ${user.name.split(' ')[0]}! Here's an overview of your work.`}
        actions={
          <Button icon={SquareKanban} onClick={() => navigate('/kanban')}>
            Open my board
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1">
        <StatCard icon={ListChecks} label="My Total Tasks" value={stats.total} description={`${stats.completionRate}% complete`} tone="blue" onClick={() => navigate('/tasks')} />
        <StatCard icon={Circle} label="Pending" value={stats.pending} description="Not started yet" tone="amber" onClick={() => navigate('/tasks?status=Pending')} />
        <StatCard icon={Clock} label="In Progress" value={stats.inProgress} description="Currently working on" tone="brand" onClick={() => navigate('/tasks?status=In%20Progress')} />
        <StatCard icon={CheckCircle2} label="Completed" value={stats.completed} description="Great work!" tone="green" onClick={() => navigate('/tasks?status=Completed')} />
        <StatCard icon={AlarmClock} label="Overdue" value={stats.overdue} description={stats.overdue ? 'Need attention' : 'All on track'} tone="red" onClick={() => navigate('/tasks?deadline=overdue')} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <ChartCard title="My Assigned Tasks" subtitle="Open tasks ordered by priority" className="xl:col-span-2" action={<ViewAll to="/tasks" />}>
          <RecentTasksTable
            tasks={myOpen}
            employeesById={employeesById}
            projectsById={projectsById}
            showAssignee={false}
            emptyMessage="You have no open tasks. Enjoy the calm!"
          />
        </ChartCard>
        <ChartCard title="Upcoming Deadlines" subtitle="Your next due tasks">
          <UpcomingDeadlines tasks={visibleTasks} projectsById={projectsById} />
        </ChartCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <ChartCard title="Personal Productivity" subtitle="Your tasks created and completed in the last 7 days" className="xl:col-span-2">
          <ProductivityChart data={weekly} height={240} />
        </ChartCard>
        <ChartCard title="Recent Notifications" action={<ViewAll to="/notifications" />}>
          {myNotifications.length === 0 ? (
            <EmptyState icon={Bell} title="No notifications" compact />
          ) : (
            <ul className="space-y-1">
              {myNotifications.slice(0, 4).map((n) => (
                <li key={n.id}>
                  <Link
                    to={n.link || '/notifications'}
                    onClick={() => markNotificationRead(n.id)}
                    className={cn('-mx-2 flex gap-3 rounded-lg px-2 py-2.5 hover:bg-slate-50', !n.read && 'bg-brand-50/50')}
                  >
                    <NotificationIcon type={n.type} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{n.title}</p>
                      <p className="line-clamp-1 text-xs text-muted">{n.message}</p>
                      <p className="text-[11px] text-slate-400">{relativeTime(n.createdAt)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>

      <ChartCard title="My Current Projects" subtitle="Projects you are a member of" className="mt-6" action={<ViewAll to="/projects" />}>
        <ProjectOverview projects={visibleProjects} tasks={tasks} limit={6} />
      </ChartCard>
    </>
  );
}
