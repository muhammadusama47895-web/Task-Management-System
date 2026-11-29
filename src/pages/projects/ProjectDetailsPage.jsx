import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, CalendarDays, CheckCircle2, Flag, FolderX, ListChecks, Pencil, Plus, Trash2, UserCog, Users } from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import Avatar from '../../components/common/Avatar.jsx';
import ChartCard from '../../components/common/ChartCard.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ProgressBar from '../../components/common/ProgressBar.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import { PriorityBadge, ProjectStatusBadge } from '../../components/common/Badges.jsx';
import TaskTable from '../../components/tasks/TaskTable.jsx';
import TaskStatusChart from '../../components/dashboard/TaskStatusChart.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { useTaskActions } from '../../hooks/useTaskActions.jsx';
import { useProjectActions } from '../../hooks/useProjectActions.jsx';
import { taskStats } from '../../utils/analytics.js';
import { daysUntil, dueLabel, formatDate } from '../../utils/date.js';
import { projectProgress } from '../../utils/helpers.js';

export default function ProjectDetailsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { isAdmin, employeeId, visibleProjects, tasks, employeesById, projectsById, canEditTask } = useWorkspace();
  const taskActions = useTaskActions();
  const projectActions = useProjectActions({ onDeleted: () => navigate('/projects', { replace: true }) });

  const project = visibleProjects.find((p) => p.id === projectId);
  const allTasks = useMemo(() => tasks.filter((t) => t.projectId === projectId), [tasks, projectId]);
  // Employees only see their own tasks inside a project.
  const shownTasks = useMemo(
    () => (isAdmin ? allTasks : allTasks.filter((t) => t.assigneeId === employeeId)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [allTasks, isAdmin, employeeId],
  );

  if (!project) {
    return (
      <div className="tf-card">
        <EmptyState
          icon={FolderX}
          title="Project not found"
          message="This project doesn't exist or you don't have access to it."
          action={
            <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/projects')}>
              Back to projects
            </Button>
          }
        />
        {projectActions.modals}
      </div>
    );
  }

  const stats = taskStats(allTasks);
  const progress = projectProgress(project, tasks);
  const manager = employeesById[project.managerId];
  const team = project.memberIds.map((id) => employeesById[id]).filter(Boolean);
  const left = daysUntil(project.dueDate);

  return (
    <>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-brand">
        <ArrowLeft className="h-4 w-4" /> All projects
      </Link>

      <div className="tf-card mb-6 p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <ProjectStatusBadge status={project.status} />
              <PriorityBadge priority={project.priority} />
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink">{project.name}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">{project.description}</p>
          </div>
          {isAdmin && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={Trash2} className="text-danger" onClick={() => projectActions.openDelete(project)}>
                Delete
              </Button>
              <Button variant="secondary" icon={Pencil} onClick={() => projectActions.openEdit(project)}>
                Edit
              </Button>
              <Button icon={Plus} onClick={() => taskActions.openCreate(project.id)}>
                Add task
              </Button>
            </div>
          )}
        </div>
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-ink">Overall progress</span>
            <span className="text-muted">
              {stats.completed} of {stats.total} tasks completed
            </span>
          </div>
          <ProgressBar value={progress} showLabel />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={CheckCircle2} label="Completed" value={`${stats.completionRate}%`} description={`${stats.completed} tasks done`} tone="green" />
        <StatCard icon={ListChecks} label="Open tasks" value={stats.open} description={`${stats.inProgress} in progress`} tone="blue" />
        <StatCard
          icon={CalendarClock}
          label="Deadline"
          value={project.status === 'Completed' ? 'Done' : left < 0 ? `${Math.abs(left)}d late` : `${left}d`}
          description={formatDate(project.dueDate)}
          tone={project.status !== 'Completed' && left < 0 ? 'red' : 'amber'}
        />
        <StatCard icon={Users} label="Team size" value={team.length} description={`${stats.overdue} overdue tasks`} tone="violet" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <ChartCard
          title={isAdmin ? 'Related tasks' : 'My tasks in this project'}
          subtitle={`${shownTasks.length} task${shownTasks.length !== 1 ? 's' : ''}`}
          className="xl:col-span-2"
          bodyClassName="px-0 pb-0"
        >
          {shownTasks.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="No tasks yet"
              message={isAdmin ? 'Add the first task for this project.' : 'You have no tasks in this project.'}
              action={
                isAdmin && (
                  <Button icon={Plus} onClick={() => taskActions.openCreate(project.id)}>
                    Add task
                  </Button>
                )
              }
              compact
            />
          ) : (
            <TaskTable
              tasks={shownTasks}
              employeesById={employeesById}
              projectsById={projectsById}
              isAdmin={isAdmin}
              canEditTask={canEditTask}
              onView={taskActions.openView}
              onEdit={taskActions.openEdit}
              onDelete={taskActions.openDelete}
              onStatusChange={taskActions.changeStatus}
            />
          )}
        </ChartCard>

        <div className="space-y-6">
          <ChartCard title="Project information">
            <dl className="space-y-3 text-sm">
              <InfoRow icon={UserCog} label="Project manager">
                <span className="flex items-center gap-2">
                  <Avatar name={manager?.name || '—'} color={manager?.avatarColor} size="xs" />
                  {manager?.name || '—'}
                </span>
              </InfoRow>
              <InfoRow icon={CalendarDays} label="Start date">
                {formatDate(project.startDate)}
              </InfoRow>
              <InfoRow icon={CalendarClock} label="Due date">
                {formatDate(project.dueDate)} <span className="text-xs text-muted">({dueLabel(project.dueDate, project.status)})</span>
              </InfoRow>
              <InfoRow icon={Flag} label="Priority">
                <PriorityBadge priority={project.priority} />
              </InfoRow>
            </dl>
          </ChartCard>

          <ChartCard title="Assigned team" subtitle={`${team.length} member${team.length !== 1 ? 's' : ''}`}>
            <ul className="space-y-3">
              {team.map((m) => {
                const mine = allTasks.filter((t) => t.assigneeId === m.id);
                return (
                  <li key={m.id} className="flex items-center gap-3">
                    <Avatar name={m.name} color={m.avatarColor} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {m.name} {m.id === project.managerId && <span className="text-xs font-normal text-brand">· PM</span>}
                      </p>
                      <p className="truncate text-xs text-muted">{m.jobTitle}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted">
                      {mine.filter((t) => t.status === 'Completed').length}/{mine.length} done
                    </span>
                  </li>
                );
              })}
            </ul>
          </ChartCard>

          <ChartCard title="Task status">
            <TaskStatusChart tasks={allTasks} height={180} />
          </ChartCard>
        </div>
      </div>

      {taskActions.modals}
      {projectActions.modals}
    </>
  );
}

function InfoRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="flex items-center gap-2 text-muted">
        <Icon className="h-4 w-4" /> {label}
      </dt>
      <dd className="text-right font-medium text-ink">{children}</dd>
    </div>
  );
}
