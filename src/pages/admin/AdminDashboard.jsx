import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import ViewAll from '../../components/common/ViewAllLink.jsx';
import { AlarmClock, CheckCircle2, Clock, FolderKanban, ListChecks, Plus, Users } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import ChartCard from '../../components/common/ChartCard.jsx';
import Button from '../../components/common/Button.jsx';
import TaskStatusChart from '../../components/dashboard/TaskStatusChart.jsx';
import ProductivityChart from '../../components/dashboard/ProductivityChart.jsx';
import ProjectOverview from '../../components/dashboard/ProjectOverview.jsx';
import ActivityFeed from '../../components/dashboard/ActivityFeed.jsx';
import RecentTasksTable from '../../components/dashboard/RecentTasksTable.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { dailyActivity, taskStats, weekOverWeek } from '../../utils/analytics.js';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, tasks, projects, employees, activities, employeesById, projectsById } = useWorkspace();

  const stats = useMemo(() => taskStats(tasks), [tasks]);
  const weekly = useMemo(() => dailyActivity(tasks, 7), [tasks]);
  const recent = useMemo(() => [...tasks].sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)).slice(0, 6), [tasks]);
  const activeProjects = projects.filter((p) => p.status === 'In Progress').length;
  const activeEmployees = employees.filter((e) => e.status === 'Active').length;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${user.name.split(' ')[0]}! Here's what's happening with your workspace.`}
        actions={
          <>
            <Button variant="secondary" icon={FolderKanban} onClick={() => navigate('/projects?new=1')}>
              New project
            </Button>
            <Button icon={Plus} onClick={() => navigate('/tasks?new=1')}>
              New task
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 2xl:grid-cols-6">
        <StatCard icon={FolderKanban} label="Total Projects" value={projects.length} description={`${activeProjects} in progress`} tone="brand" onClick={() => navigate('/projects')} />
        <StatCard icon={Users} label="Total Employees" value={employees.length} description={`${activeEmployees} active`} tone="violet" onClick={() => navigate('/employees')} />
        <StatCard
          icon={ListChecks}
          label="Total Tasks"
          value={stats.total}
          trend={weekOverWeek(tasks, 'createdAt')}
          description="created vs last week"
          tone="blue"
          onClick={() => navigate('/tasks')}
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed Tasks"
          value={stats.completed}
          trend={weekOverWeek(tasks, 'completedAt')}
          description="vs last week"
          tone="green"
          onClick={() => navigate('/tasks?status=Completed')}
        />
        <StatCard icon={Clock} label="Pending Tasks" value={stats.open} description={`${stats.inProgress} in progress`} tone="amber" onClick={() => navigate('/tasks?status=Pending')} />
        <StatCard
          icon={AlarmClock}
          label="Overdue Tasks"
          value={stats.overdue}
          description={stats.overdue ? 'Need attention' : 'All on track'}
          tone="red"
          onClick={() => navigate('/tasks?deadline=overdue')}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <ChartCard title="Task Analytics" subtitle="Distribution of all tasks by status">
          <TaskStatusChart tasks={tasks} />
        </ChartCard>
        <ChartCard title="Weekly Productivity" subtitle="Tasks created and completed over the last 7 days" className="xl:col-span-2">
          <ProductivityChart data={weekly} height={280} />
        </ChartCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <ChartCard
          title="Project Overview"
          subtitle="Progress based on completed tasks"
          className="xl:col-span-2"
          action={<ViewAll to="/projects" />}
        >
          <ProjectOverview projects={projects} tasks={tasks} />
        </ChartCard>
        <ChartCard title="Recent Activity" subtitle="Latest updates across the workspace">
          <ActivityFeed activities={activities} />
        </ChartCard>
      </div>

      <ChartCard title="Recent Tasks" subtitle="Most recently updated tasks" className="mt-6" action={<ViewAll to="/tasks" />}>
        <RecentTasksTable tasks={recent} employeesById={employeesById} projectsById={projectsById} />
      </ChartCard>
    </>
  );
}
