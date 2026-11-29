import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderKanban, ListChecks, Search, Users, X } from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { useClickOutside } from '../../hooks/useClickOutside.js';
import { includesText, cn } from '../../utils/helpers.js';
import { StatusBadge, ProjectStatusBadge, EmployeeStatusBadge } from '../common/Badges.jsx';

/** Workspace-wide search across tasks, projects and (for admins) employees. */
export default function GlobalSearch({ className, autoFocus = false, onNavigate }) {
  const navigate = useNavigate();
  const { visibleTasks, visibleProjects, employees, isAdmin } = useWorkspace();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  const results = useMemo(() => {
    const q = query.trim();
    if (q.length < 2) return null;
    return {
      tasks: visibleTasks.filter((t) => includesText(t.title, q) || includesText(t.description, q)).slice(0, 5),
      projects: visibleProjects.filter((p) => includesText(p.name, q) || includesText(p.description, q)).slice(0, 4),
      employees: isAdmin
        ? employees.filter((e) => includesText(e.name, q) || includesText(e.email, q) || includesText(e.jobTitle, q)).slice(0, 4)
        : [],
    };
  }, [query, visibleTasks, visibleProjects, employees, isAdmin]);

  const go = (path) => {
    navigate(path);
    setQuery('');
    setOpen(false);
    onNavigate?.();
  };

  const count = results ? results.tasks.length + results.projects.length + results.employees.length : 0;

  return (
    <div ref={ref} className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={query}
        autoFocus={autoFocus}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={isAdmin ? 'Search tasks, projects, people…' : 'Search tasks and projects…'}
        className="tf-input h-10 bg-slate-50 pl-9 pr-8 focus:bg-white [&::-webkit-search-cancel-button]:hidden"
        aria-label="Search workspace"
      />
      {query && (
        <button
          onClick={() => setQuery('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-ink"
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && results && (
        <div className="absolute left-0 right-0 top-12 z-50 max-h-[70vh] animate-fade-in overflow-y-auto rounded-xl border border-line bg-white p-2 shadow-pop">
          {count === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted">No results for “{query}”</p>
          ) : (
            <>
              <Group icon={ListChecks} label="Tasks" items={results.tasks}>
                {(t) => (
                  <ResultRow key={t.id} onClick={() => go(`/tasks?task=${t.id}`)} title={t.title} right={<StatusBadge status={t.status} />} />
                )}
              </Group>
              <Group icon={FolderKanban} label="Projects" items={results.projects}>
                {(p) => (
                  <ResultRow key={p.id} onClick={() => go(`/projects/${p.id}`)} title={p.name} right={<ProjectStatusBadge status={p.status} />} />
                )}
              </Group>
              <Group icon={Users} label="Employees" items={results.employees}>
                {(e) => (
                  <ResultRow
                    key={e.id}
                    onClick={() => go(`/employees?employee=${e.id}`)}
                    title={e.name}
                    subtitle={e.jobTitle}
                    right={<EmployeeStatusBadge status={e.status} />}
                  />
                )}
              </Group>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Group({ icon: Icon, label, items, children }) {
  if (!items.length) return null;
  return (
    <div className="mb-1">
      <p className="flex items-center gap-1.5 px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
        <Icon className="h-3.5 w-3.5" /> {label}
      </p>
      {items.map(children)}
    </div>
  );
}

function ResultRow({ title, subtitle, right, onClick }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-50">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
      </div>
      {right}
    </button>
  );
}
