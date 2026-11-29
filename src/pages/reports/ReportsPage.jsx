import { useMemo, useState } from 'react';
import { AlarmClock, BarChart3, CheckCircle2, Download, ListChecks, Target } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import ChartCard from '../../components/common/ChartCard.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Avatar from '../../components/common/Avatar.jsx';
import ProgressBar from '../../components/common/ProgressBar.jsx';
import ViewToggle from '../../components/common/ViewToggle.jsx';
import TaskStatusChart from '../../components/dashboard/TaskStatusChart.jsx';
import {
  CompletionTrendChart,
  EmployeeProductivityChart,
  OverdueChart,
  PriorityChart,
  ProjectProgressChart,
} from '../../components/reports/ReportCharts.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  dailyActivity,
  employeeProductivity,
  overdueByProject,
  priorityBreakdown,
  projectProgressSeries,
  taskStats,
  tasksInRange,
  weeklyActivity,
} from '../../utils/analytics.js';
import { formatDate, isOverdue } from '../../utils/date.js';
import { downloadCsv } from '../../utils/exportCsv.js';

const RANGES = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
];

export default function ReportsPage() {
  const toast = useToast();
  const { isAdmin, visibleTasks, visibleProjects, tasks, employees, employeesById, projectsById } = useWorkspace();
  const [range, setRange] = useState('30');
  const days = Number(range);

  const periodTasks = useMemo(() => tasksInRange(visibleTasks, days), [visibleTasks, days]);
  const stats = useMemo(() => taskStats(periodTasks), [periodTasks]);
  const completedInPeriod = useMemo(
    () => visibleTasks.filter((t) => t.completedAt && new Date(t.completedAt) >= Date.now() - days * 86400000).length,
    [visibleTasks, days],
  );
  const createdInPeriod = useMemo(
    () => visibleTasks.filter((t) => new Date(t.createdAt) >= Date.now() - days * 86400000).length,
    [visibleTasks, days],
  );
  const trend = useMemo(() => (days <= 7 ? dailyActivity(visibleTasks, 7) : weeklyActivity(visibleTasks, days)), [visibleTasks, days]);
  const priorities = useMemo(() => priorityBreakdown(periodTasks), [periodTasks]);
  const projectSeries = useMemo(() => projectProgressSeries(visibleProjects, tasks), [visibleProjects, tasks]);
  const productivity = useMemo(() => employeeProductivity(periodTasks, employees), [periodTasks, employees]);
  const overdueProjects = useMemo(() => overdueByProject(visibleTasks, visibleProjects), [visibleTasks, visibleProjects]);
  const overdueTasks = useMemo(
    () => visibleTasks.filter(isOverdue).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [visibleTasks],
  );

  const exportCsv = () => {
    downloadCsv(
      `taskflow-report-last-${days}-days.csv`,
      ['Title', 'Project', 'Assignee', 'Priority', 'Status', 'Created', 'Due date', 'Completed', 'Overdue'],
      periodTasks.map((t) => [
        t.title,
        projectsById[t.projectId]?.name,
        employeesById[t.assigneeId]?.name,
        t.priority,
        t.status,
        formatDate(t.createdAt),
        formatDate(t.dueDate),
        t.completedAt ? formatDate(t.completedAt) : '',
        isOverdue(t) ? 'Yes' : 'No',
      ]),
    );
    toast.success('Report exported', `${periodTasks.length} tasks saved to CSV.`);
  };

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        description={isAdmin ? 'Insights into task completion, project progress and team productivity.' : 'Insights into your personal task performance.'}
        actions={
          <>
            <ViewToggle value={range} onChange={setRange} options={RANGES} />
            <Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!periodTasks.length}>
              Export CSV
            </Button>
          </>
        }
      />

      {visibleTasks.length === 0 ? (
        <div className="tf-card">
          <EmptyState icon={BarChart3} title="No data to report yet" message="Reports will appear once tasks have been created." />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard icon={Target} label="Completion rate" value={`${stats.completionRate}%`} description="of tasks active in period" tone="brand" />
            <StatCard icon={ListChecks} label="Tasks created" value={createdInPeriod} description={RANGES.find((r) => r.value === range).label.toLowerCase()} tone="blue" />
            <StatCard icon={CheckCircle2} label="Tasks completed" value={completedInPeriod} description={RANGES.find((r) => r.value === range).label.toLowerCase()} tone="green" />
            <StatCard icon={AlarmClock} label="Overdue now" value={overdueTasks.length} description={`${stats.open} open tasks in period`} tone="red" />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <ChartCard
              title="Overall task completion"
              subtitle={days <= 7 ? 'Tasks created and completed per day' : 'Tasks created and completed per week'}
              className="xl:col-span-2"
            >
              <CompletionTrendChart data={trend} />
            </ChartCard>
            <ChartCard title="Tasks by status" subtitle="Tasks active in the selected period">
              <TaskStatusChart tasks={periodTasks} height={200} />
            </ChartCard>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <ChartCard title="Tasks by priority" subtitle="Open vs completed per priority level">
              <PriorityChart data={priorities} />
            </ChartCard>
            <ChartCard title="Project progress" subtitle="Share of completed tasks per project">
              {projectSeries.length ? <ProjectProgressChart data={projectSeries} /> : <EmptyState title="No projects" compact />}
            </ChartCard>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <ChartCard title={isAdmin ? 'Employee productivity' : 'My productivity'} subtitle="Completed and open tasks in the selected period">
              {productivity.length ? (
                <>
                  <EmployeeProductivityChart data={productivity} />
                  <div className="-mx-5 mt-4 overflow-x-auto border-t border-line">
                    <table className="tf-table">
                      <thead>
                        <tr>
                          <th className="tf-th pl-5">Employee</th>
                          <th className="tf-th">Tasks</th>
                          <th className="tf-th">Overdue</th>
                          <th className="tf-th w-40 pr-5">Completion</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productivity.map((p) => (
                          <tr key={p.id}>
                            <td className="tf-td pl-5">
                              <div className="flex items-center gap-2 whitespace-nowrap">
                                <Avatar name={p.fullName} color={employeesById[p.id]?.avatarColor} size="xs" />
                                {p.fullName}
                              </div>
                            </td>
                            <td className="tf-td">
                              {p.completed}/{p.total}
                            </td>
                            <td className={`tf-td ${p.overdue ? 'font-semibold text-danger' : 'text-muted'}`}>{p.overdue}</td>
                            <td className="tf-td pr-5">
                              <ProgressBar value={p.rate} showLabel size="sm" />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <EmptyState title="No activity in this period" compact />
              )}
            </ChartCard>

            <ChartCard title="Overdue task statistics" subtitle={`${overdueTasks.length} task${overdueTasks.length !== 1 ? 's' : ''} past their due date`}>
              {overdueTasks.length === 0 ? (
                <EmptyState icon={CheckCircle2} title="Nothing overdue" message="Every open task is on schedule." compact />
              ) : (
                <>
                  <OverdueChart data={overdueProjects} />
                  <ul className="mt-4 divide-y divide-line border-t border-line">
                    {overdueTasks.slice(0, 6).map((t) => (
                      <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{t.title}</p>
                          <p className="truncate text-xs text-muted">
                            {projectsById[t.projectId]?.name} · {employeesById[t.assigneeId]?.name}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-danger">Due {formatDate(t.dueDate, { day: 'numeric', month: 'short' })}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </ChartCard>
          </div>
        </>
      )}
    </>
  );
}
