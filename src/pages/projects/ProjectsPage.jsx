import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FolderKanban, LayoutGrid, Plus, Table2, X } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ViewToggle from '../../components/common/ViewToggle.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import { FilterSelect, SearchInput } from '../../components/common/FormControls.jsx';
import ProjectCard from '../../components/projects/ProjectCard.jsx';
import ProjectTable from '../../components/projects/ProjectTable.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { useProjectActions } from '../../hooks/useProjectActions.jsx';
import { usePagination } from '../../hooks/usePagination.js';
import { useSettings } from '../../context/SettingsContext.jsx';
import { DEADLINE_FILTERS, PRIORITY_RANK, PROJECT_STATUSES } from '../../utils/constants.js';
import { matchesDeadline } from '../../utils/date.js';
import { includesText, projectProgress } from '../../utils/helpers.js';

const SORTS = [
  { value: 'due-asc', label: 'Due date (soonest)' },
  { value: 'due-desc', label: 'Due date (latest)' },
  { value: 'progress-desc', label: 'Progress (highest)' },
  { value: 'progress-asc', label: 'Progress (lowest)' },
  { value: 'priority', label: 'Priority (highest)' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'newest', label: 'Newest first' },
];

const PROJECT_DEADLINES = DEADLINE_FILTERS.filter((d) => d.value !== 'today');

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { settings, updateSettings } = useSettings();
  const { isAdmin, visibleProjects, tasks, employeesById } = useWorkspace();
  const { openCreate, openEdit, openDelete, modals } = useProjectActions();
  const view = settings.preferences.defaultProjectView;

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [deadline, setDeadline] = useState('all');
  const [sort, setSort] = useState('due-asc');

  useEffect(() => {
    if (params.get('new') && isAdmin) {
      openCreate();
      setParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const rows = useMemo(() => {
    const list = visibleProjects
      .filter(
        (p) =>
          (includesText(p.name, search) || includesText(p.description, search)) &&
          (status === 'all' || p.status === status) &&
          matchesDeadline(p.dueDate, deadline, p.status),
      )
      .map((p) => ({
        project: p,
        progress: projectProgress(p, tasks),
        taskCount: tasks.filter((t) => t.projectId === p.id).length,
        members: p.memberIds.map((id) => employeesById[id]).filter(Boolean),
        manager: employeesById[p.managerId],
      }));
    const sorters = {
      'due-asc': (a, b) => a.project.dueDate.localeCompare(b.project.dueDate),
      'due-desc': (a, b) => b.project.dueDate.localeCompare(a.project.dueDate),
      'progress-desc': (a, b) => b.progress - a.progress,
      'progress-asc': (a, b) => a.progress - b.progress,
      priority: (a, b) => PRIORITY_RANK[b.project.priority] - PRIORITY_RANK[a.project.priority],
      name: (a, b) => a.project.name.localeCompare(b.project.name),
      newest: (a, b) => new Date(b.project.createdAt) - new Date(a.project.createdAt),
    };
    return list.sort(sorters[sort]);
  }, [visibleProjects, tasks, employeesById, search, status, deadline, sort]);

  const pager = usePagination(rows, view === 'grid' ? 9 : settings.preferences.itemsPerPage, `${search}|${status}|${deadline}|${sort}`);
  const hasFilters = search || status !== 'all' || deadline !== 'all';
  const clear = () => {
    setSearch('');
    setStatus('all');
    setDeadline('all');
  };

  const counts = PROJECT_STATUSES.map((s) => ({ s, n: visibleProjects.filter((p) => p.status === s).length }));

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Projects' : 'My Projects'}
        description={isAdmin ? 'Plan, track and manage all projects in your workspace.' : 'Projects you are a member of.'}
        actions={
          isAdmin && (
            <Button icon={Plus} onClick={openCreate}>
              New project
            </Button>
          )
        }
      />

      {/* Quick status chips */}
      <div className="scrollbar-thin -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
        <Chip active={status === 'all'} onClick={() => setStatus('all')} label="All" count={visibleProjects.length} />
        {counts.map(({ s, n }) => (
          <Chip key={s} active={status === s} onClick={() => setStatus(s)} label={s} count={n} />
        ))}
      </div>

      <div className="tf-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search projects…" className="lg:max-w-xs" />
        <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 sm:flex sm:flex-wrap lg:ml-auto">
          <FilterSelect label="Filter by status" value={status} onChange={setStatus} options={[{ value: 'all', label: 'All statuses' }, ...PROJECT_STATUSES]} />
          <FilterSelect label="Filter by deadline" value={deadline} onChange={setDeadline} options={PROJECT_DEADLINES} />
          <FilterSelect label="Sort projects" value={sort} onChange={setSort} options={SORTS} />
          {hasFilters && (
            <Button variant="ghost" icon={X} onClick={clear}>
              Clear
            </Button>
          )}
          <ViewToggle
            value={view}
            onChange={(v) => updateSettings('preferences', { defaultProjectView: v })}
            options={[
              { value: 'grid', label: 'Grid', icon: LayoutGrid },
              { value: 'table', label: 'Table', icon: Table2 },
            ]}
          />
        </div>
      </div>

      <div className="mt-4">
        {rows.length === 0 ? (
          <div className="tf-card">
            <EmptyState
              icon={FolderKanban}
              title={visibleProjects.length ? 'No projects match your filters' : 'No projects yet'}
              message={
                visibleProjects.length
                  ? 'Try a different search or filter.'
                  : isAdmin
                    ? 'Create your first project to start organising work.'
                    : "You haven't been added to any projects yet."
              }
              action={
                visibleProjects.length ? (
                  <Button variant="secondary" onClick={clear}>
                    Clear filters
                  </Button>
                ) : (
                  isAdmin && (
                    <Button icon={Plus} onClick={openCreate}>
                      New project
                    </Button>
                  )
                )
              }
            />
          </div>
        ) : view === 'grid' ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {pager.pageItems.map((r) => (
                <ProjectCard key={r.project.id} {...r} isAdmin={isAdmin} onEdit={openEdit} onDelete={openDelete} />
              ))}
            </div>
            {pager.totalPages > 1 && (
              <div className="tf-card mt-4">
                <Pagination {...pager} onChange={pager.setPage} label="projects" />
              </div>
            )}
          </>
        ) : (
          <div className="tf-card overflow-hidden">
            <ProjectTable rows={pager.pageItems} isAdmin={isAdmin} onView={(p) => navigate(`/projects/${p.id}`)} onEdit={openEdit} onDelete={openDelete} />
            <Pagination {...pager} onChange={pager.setPage} label="projects" />
          </div>
        )}
      </div>

      {modals}
    </>
  );
}

function Chip({ active, onClick, label, count }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
        active ? 'border-navy bg-navy text-white' : 'border-line bg-white text-muted hover:border-slate-300 hover:text-ink'
      }`}
    >
      {label}
      <span className={`rounded-full px-1.5 text-[11px] ${active ? 'bg-white/20' : 'bg-slate-100'}`}>{count}</span>
    </button>
  );
}
