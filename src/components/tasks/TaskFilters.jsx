import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { FilterSelect, SearchInput } from '../common/FormControls.jsx';
import { TASK_SORTS } from '../../hooks/useTaskFilters.js';
import { DEADLINE_FILTERS, TASK_PRIORITIES, TASK_STATUSES } from '../../utils/constants.js';
import { cn } from '../../utils/helpers.js';

/**
 * Search + filter + sort toolbar for tasks. Filters collapse behind a
 * toggle on small screens to save space.
 */
export default function TaskFilters({ filters, setFilter, resetFilters, activeCount, projects, employees, showAssignee = true, extra }) {
  const [showMobile, setShowMobile] = useState(false);

  return (
    <div className="tf-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={filters.search} onChange={(v) => setFilter('search', v)} placeholder="Search tasks by title or description…" className="sm:max-w-xs" />
        <div className="flex items-center gap-2 sm:ml-auto">
          <button
            onClick={() => setShowMobile((s) => !s)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-ink hover:bg-slate-50 lg:hidden"
            aria-expanded={showMobile}
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
            {activeCount > 0 && <span className="rounded-full bg-brand px-1.5 text-[11px] font-semibold text-white">{activeCount}</span>}
          </button>
          <FilterSelect label="Sort tasks" value={filters.sort} onChange={(v) => setFilter('sort', v)} options={TASK_SORTS} className="flex-1 sm:flex-none" />
          {extra}
        </div>
      </div>

      <div className={cn('mt-3 grid-cols-1 gap-2 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid lg:grid-cols-6', showMobile ? 'grid' : 'hidden')}>
        <FilterSelect
          label="Filter by project"
          value={filters.project}
          onChange={(v) => setFilter('project', v)}
          options={[{ value: 'all', label: 'All projects' }, ...projects.map((p) => ({ value: p.id, label: p.name }))]}
          className="sm:w-full"
        />
        {showAssignee && (
          <FilterSelect
            label="Filter by employee"
            value={filters.assignee}
            onChange={(v) => setFilter('assignee', v)}
            options={[{ value: 'all', label: 'All employees' }, ...employees.map((e) => ({ value: e.id, label: e.name }))]}
            className="sm:w-full"
          />
        )}
        <FilterSelect
          label="Filter by priority"
          value={filters.priority}
          onChange={(v) => setFilter('priority', v)}
          options={[{ value: 'all', label: 'All priorities' }, ...TASK_PRIORITIES]}
          className="sm:w-full"
        />
        <FilterSelect
          label="Filter by status"
          value={filters.status}
          onChange={(v) => setFilter('status', v)}
          options={[{ value: 'all', label: 'All statuses' }, ...TASK_STATUSES]}
          className="sm:w-full"
        />
        <FilterSelect label="Filter by deadline" value={filters.deadline} onChange={(v) => setFilter('deadline', v)} options={DEADLINE_FILTERS} className="sm:w-full" />
        <button
          onClick={resetFilters}
          disabled={activeCount === 0 && !filters.search}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          <X className="h-4 w-4" /> Clear filters
        </button>
      </div>
    </div>
  );
}
