import { useMemo, useState } from 'react';
import { PRIORITY_RANK } from '../utils/constants.js';
import { matchesDeadline } from '../utils/date.js';
import { includesText } from '../utils/helpers.js';

export const TASK_SORTS = [
  { value: 'due-asc', label: 'Due date (soonest)' },
  { value: 'due-desc', label: 'Due date (latest)' },
  { value: 'priority', label: 'Priority (highest)' },
  { value: 'created', label: 'Newest first' },
  { value: 'title', label: 'Title (A–Z)' },
];

export const EMPTY_TASK_FILTERS = {
  search: '',
  project: 'all',
  assignee: 'all',
  priority: 'all',
  status: 'all',
  deadline: 'all',
  sort: 'due-asc',
};

const SORTERS = {
  'due-asc': (a, b) => a.dueDate.localeCompare(b.dueDate),
  'due-desc': (a, b) => b.dueDate.localeCompare(a.dueDate),
  priority: (a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || a.dueDate.localeCompare(b.dueDate),
  created: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  title: (a, b) => a.title.localeCompare(b.title),
};

/** Search / filter / sort state for task lists. */
export function useTaskFilters(tasks, initial = {}) {
  const [filters, setFilters] = useState({ ...EMPTY_TASK_FILTERS, ...initial });

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const resetFilters = () => setFilters(EMPTY_TASK_FILTERS);

  const filtered = useMemo(() => {
    const list = tasks.filter(
      (t) =>
        (!filters.search || includesText(t.title, filters.search) || includesText(t.description, filters.search)) &&
        (filters.project === 'all' || t.projectId === filters.project) &&
        (filters.assignee === 'all' || t.assigneeId === filters.assignee) &&
        (filters.priority === 'all' || t.priority === filters.priority) &&
        (filters.status === 'all' || t.status === filters.status) &&
        matchesDeadline(t.dueDate, filters.deadline, t.status),
    );
    return [...list].sort(SORTERS[filters.sort] || SORTERS['due-asc']);
  }, [tasks, filters]);

  const activeCount = Object.entries(filters).filter(
    ([k, v]) => k !== 'sort' && k !== 'search' && v !== EMPTY_TASK_FILTERS[k],
  ).length;

  return { filters, setFilter, setFilters, resetFilters, filtered, activeCount };
}
