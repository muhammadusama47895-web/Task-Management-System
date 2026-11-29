import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { Info, Plus } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import { FilterSelect, SearchInput } from '../../components/common/FormControls.jsx';
import KanbanColumn from '../../components/kanban/KanbanColumn.jsx';
import { KanbanCardContent } from '../../components/kanban/KanbanCard.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { useTaskFilters } from '../../hooks/useTaskFilters.js';
import { useTaskActions } from '../../hooks/useTaskActions.jsx';
import { PRIORITY_RANK, TASK_PRIORITIES, TASK_STATUSES } from '../../utils/constants.js';

export default function KanbanPage() {
  const { isAdmin, visibleTasks, visibleProjects, employees, employeesById, projectsById, canEditTask } = useWorkspace();
  const { openView, openCreate, changeStatus, modals } = useTaskActions();
  const { filters, setFilter, filtered } = useTaskFilters(visibleTasks);
  const [activeTask, setActiveTask] = useState(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const columns = useMemo(() => {
    const sorted = [...filtered].sort(
      (a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || a.dueDate.localeCompare(b.dueDate),
    );
    return Object.fromEntries(TASK_STATUSES.map((s) => [s, sorted.filter((t) => t.status === s)]));
  }, [filtered]);

  const onDragEnd = ({ active, over }) => {
    setActiveTask(null);
    if (!over) return;
    const task = visibleTasks.find((t) => t.id === active.id);
    const status = over.id;
    if (task && TASK_STATUSES.includes(status) && task.status !== status) changeStatus(task, status);
  };

  return (
    <>
      <PageHeader
        title="Kanban Board"
        description={isAdmin ? 'Drag and drop tasks between columns to update their status.' : 'Drag your tasks between columns to update their progress.'}
        actions={
          isAdmin && (
            <Button icon={Plus} onClick={() => openCreate()}>
              New task
            </Button>
          )
        }
      />

      <div className="tf-card mb-5 flex flex-col gap-2 p-4 md:flex-row md:items-center">
        <SearchInput value={filters.search} onChange={(v) => setFilter('search', v)} placeholder="Search tasks…" className="md:max-w-xs" />
        <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-3 md:ml-auto md:flex">
          <FilterSelect
            label="Filter by project"
            value={filters.project}
            onChange={(v) => setFilter('project', v)}
            options={[{ value: 'all', label: 'All projects' }, ...visibleProjects.map((p) => ({ value: p.id, label: p.name }))]}
          />
          {isAdmin && (
            <FilterSelect
              label="Filter by employee"
              value={filters.assignee}
              onChange={(v) => setFilter('assignee', v)}
              options={[{ value: 'all', label: 'All employees' }, ...employees.map((e) => ({ value: e.id, label: e.name }))]}
            />
          )}
          <FilterSelect
            label="Filter by priority"
            value={filters.priority}
            onChange={(v) => setFilter('priority', v)}
            options={[{ value: 'all', label: 'All priorities' }, ...TASK_PRIORITIES]}
          />
        </div>
      </div>

      <p className="mb-3 flex items-center gap-1.5 text-xs text-muted lg:hidden">
        <Info className="h-3.5 w-3.5" /> Swipe to see all columns · press and hold a card to drag it.
      </p>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={({ active }) => setActiveTask(active.data.current?.task || null)}
        onDragCancel={() => setActiveTask(null)}
        onDragEnd={onDragEnd}
      >
        <div className="scrollbar-thin -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:snap-none lg:overflow-visible lg:px-0">
          {TASK_STATUSES.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              tasks={columns[status]}
              employeesById={employeesById}
              projectsById={projectsById}
              onOpen={openView}
              canDrag={canEditTask}
            />
          ))}
        </div>
        <DragOverlay dropAnimation={{ duration: 180 }}>
          {activeTask && (
            <div className="w-72">
              <KanbanCardContent
                task={activeTask}
                employee={employeesById[activeTask.assigneeId]}
                project={projectsById[activeTask.projectId]}
                overlay
              />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {modals}
    </>
  );
}
