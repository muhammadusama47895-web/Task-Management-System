import { useDroppable } from '@dnd-kit/core';
import { Inbox } from 'lucide-react';
import KanbanCard from './KanbanCard.jsx';
import { CHART_COLORS } from '../../utils/constants.js';
import { cn } from '../../utils/helpers.js';

export default function KanbanColumn({ status, tasks, employeesById, projectsById, onOpen, canDrag, footer }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <section className="flex w-[85vw] max-w-[360px] shrink-0 snap-start flex-col sm:w-80 lg:w-auto lg:max-w-none lg:flex-1">
      <header className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[status] }} />
          <h2 className="text-sm font-semibold text-ink">{status}</h2>
          <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-xs font-semibold text-muted">{tasks.length}</span>
        </div>
        {footer}
      </header>
      <div
        ref={setNodeRef}
        className={cn(
          'flex min-h-[420px] flex-1 flex-col gap-3 rounded-xl border-2 border-dashed p-2.5 transition-colors',
          isOver ? 'border-brand bg-brand-50/60' : 'border-transparent bg-slate-100/80',
        )}
      >
        {tasks.map((t) => (
          <KanbanCard
            key={t.id}
            task={t}
            employee={employeesById[t.assigneeId]}
            project={projectsById[t.projectId]}
            onOpen={onOpen}
            disabled={!canDrag(t)}
          />
        ))}
        {tasks.length === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center py-10 text-center text-xs text-muted">
            <Inbox className="mb-2 h-6 w-6 text-slate-300" />
            {isOver ? 'Release to drop here' : 'Drag tasks here'}
          </div>
        )}
      </div>
    </section>
  );
}
