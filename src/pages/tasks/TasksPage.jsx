import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, ListChecks, Plus, Table2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import ViewToggle from '../../components/common/ViewToggle.jsx';
import TaskFilters from '../../components/tasks/TaskFilters.jsx';
import TaskTable from '../../components/tasks/TaskTable.jsx';
import TaskCard from '../../components/tasks/TaskCard.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { useTaskFilters } from '../../hooks/useTaskFilters.js';
import { useTaskActions } from '../../hooks/useTaskActions.jsx';
import { usePagination } from '../../hooks/usePagination.js';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { taskStats } from '../../utils/analytics.js';

export default function TasksPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const { settings, updateSettings } = useSettings();
  const { isAdmin, visibleTasks, visibleProjects, employees, employeesById, projectsById, canEditTask } = useWorkspace();
  const { openView, openCreate, openEdit, openDelete, changeStatus, modals } = useTaskActions();
  const view = settings.preferences.defaultTaskView;

  // Initial filters can come from the URL (e.g. dashboard stat cards).
  const { filters, setFilter, resetFilters, filtered, activeCount } = useTaskFilters(visibleTasks, {
    status: params.get('status') || 'all',
    deadline: params.get('deadline') || 'all',
    project: params.get('project') || 'all',
  });

  const pageSize = view === 'cards' ? 9 : settings.preferences.itemsPerPage;
  const pager = usePagination(filtered, pageSize, JSON.stringify(filters));
  const stats = useMemo(() => taskStats(visibleTasks), [visibleTasks]);

  // Deep links: ?task=<id> opens details, ?new=1 opens the create form.
  useEffect(() => {
    const taskId = params.get('task');
    const isNew = params.get('new');
    if (!taskId && !isNew) return;
    if (taskId) {
      const task = visibleTasks.find((t) => t.id === taskId);
      if (task) openView(task);
      else toast.error('Task not available', 'It may have been deleted or is not assigned to you.');
    }
    if (isNew && isAdmin) openCreate();
    const next = new URLSearchParams(params);
    next.delete('task');
    next.delete('new');
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Tasks' : 'My Tasks'}
        description={
          isAdmin
            ? `${stats.total} tasks · ${stats.inProgress} in progress · ${stats.overdue} overdue`
            : `You have ${stats.open} open task${stats.open !== 1 ? 's' : ''} and ${stats.overdue} overdue.`
        }
        actions={
          isAdmin && (
            <Button icon={Plus} onClick={() => openCreate()}>
              New task
            </Button>
          )
        }
      />

      <TaskFilters
        filters={filters}
        setFilter={setFilter}
        resetFilters={resetFilters}
        activeCount={activeCount}
        projects={visibleProjects}
        employees={employees}
        showAssignee={isAdmin}
        extra={
          <ViewToggle
            value={view}
            onChange={(v) => updateSettings('preferences', { defaultTaskView: v })}
            options={[
              { value: 'table', label: 'Table', icon: Table2 },
              { value: 'cards', label: 'Cards', icon: LayoutGrid },
            ]}
          />
        }
      />

      <div className="mt-4">
        {filtered.length === 0 ? (
          <div className="tf-card">
            <EmptyState
              icon={ListChecks}
              title={visibleTasks.length ? 'No tasks match your filters' : 'No tasks yet'}
              message={visibleTasks.length ? 'Try adjusting your search or filters.' : isAdmin ? 'Create your first task to get started.' : 'Tasks assigned to you will appear here.'}
              action={
                visibleTasks.length ? (
                  <Button variant="secondary" onClick={resetFilters}>
                    Clear filters
                  </Button>
                ) : (
                  isAdmin && (
                    <Button icon={Plus} onClick={() => openCreate()}>
                      New task
                    </Button>
                  )
                )
              }
            />
          </div>
        ) : view === 'table' ? (
          <div className="tf-card overflow-hidden">
            <TaskTable
              tasks={pager.pageItems}
              employeesById={employeesById}
              projectsById={projectsById}
              isAdmin={isAdmin}
              canEditTask={canEditTask}
              onView={openView}
              onEdit={openEdit}
              onDelete={openDelete}
              onStatusChange={changeStatus}
            />
            <Pagination {...pager} onChange={pager.setPage} label="tasks" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {pager.pageItems.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  employee={employeesById[t.assigneeId]}
                  project={projectsById[t.projectId]}
                  isAdmin={isAdmin}
                  canEdit={canEditTask(t)}
                  onView={openView}
                  onEdit={openEdit}
                  onDelete={openDelete}
                  onStatusChange={changeStatus}
                />
              ))}
            </div>
            <div className="tf-card mt-4">
              <Pagination {...pager} onChange={pager.setPage} label="tasks" />
            </div>
          </>
        )}
      </div>

      {modals}
    </>
  );
}
