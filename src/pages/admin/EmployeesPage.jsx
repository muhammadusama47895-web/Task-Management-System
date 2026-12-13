import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { UserCheck, UserPlus, Users, UserX, X } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import { FilterSelect, SearchInput } from '../../components/common/FormControls.jsx';
import EmployeeTable from '../../components/employees/EmployeeTable.jsx';
import EmployeeFormModal from '../../components/employees/EmployeeFormModal.jsx';
import EmployeeDetailsModal from '../../components/employees/EmployeeDetailsModal.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { usePagination } from '../../hooks/usePagination.js';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { DEPARTMENTS, EMPLOYEE_STATUSES } from '../../utils/constants.js';
import { includesText } from '../../utils/helpers.js';

export default function EmployeesPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const { settings } = useSettings();
  const { employees, users, tasks, projects, createEmployee, updateEmployee, deleteEmployee } = useWorkspace();

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [status, setStatus] = useState('all');
  const [viewId, setViewId] = useState(null);
  const [form, setForm] = useState({ open: false, employee: null });
  const [toToggle, setToToggle] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  // Deep link from global search: ?employee=<id>
  useEffect(() => {
    const id = params.get('employee');
    if (id) {
      if (employees.some((e) => e.id === id)) setViewId(id);
      setParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const rows = useMemo(
    () =>
      employees
        .filter(
          (e) =>
            (includesText(e.name, search) || includesText(e.email, search) || includesText(e.jobTitle, search)) &&
            (department === 'all' || e.department === department) &&
            (status === 'all' || e.status === status),
        )
        .sort((a, b) => (a.status === b.status ? a.name.localeCompare(b.name) : a.status === 'Active' ? -1 : 1))
        .map((e) => {
          const mine = tasks.filter((t) => t.assigneeId === e.id);
          const completed = mine.filter((t) => t.status === 'Completed').length;
          return { employee: e, total: mine.length, completed, open: mine.length - completed };
        }),
    [employees, tasks, search, department, status],
  );

  const pager = usePagination(rows, settings.preferences.itemsPerPage, `${search}|${department}|${status}`);
  const viewing = employees.find((e) => e.id === viewId) || null;
  const activeCount = employees.filter((e) => e.status === 'Active').length;
  const hasFilters = search || department !== 'all' || status !== 'all';

  // Emails that the edited/new employee may not use.
  const takenEmails = useMemo(() => {
    const current = form.employee;
    return [
      ...employees.filter((e) => e.id !== current?.id).map((e) => e.email.toLowerCase()),
      ...users.filter((u) => !current || u.employeeId !== current.id).map((u) => u.email.toLowerCase()),
    ];
  }, [employees, users, form.employee]);

  const handleSubmit = async (values) => {
    try {
      if (form.employee) {
        await updateEmployee(form.employee.id, values);
        toast.success('Employee updated', `${values.name}'s details were saved.`);
      } else {
        const created = await createEmployee(values);
        toast.success(
          'Employee added',
          created.hasLogin ? `${values.name} can now sign in.` : `${values.name} can activate their login by registering with ${values.email}.`,
        );
      }
      setForm({ open: false, employee: null });
    } catch (err) {
      toast.error('Could not save employee', err.message);
    }
  };

  const confirmToggle = async () => {
    const next = toToggle.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updateEmployee(toToggle.id, { status: next });
      toast.success(next === 'Active' ? 'Employee reactivated' : 'Employee deactivated', `${toToggle.name} is now ${next.toLowerCase()}.`);
    } catch (err) {
      toast.error('Could not update employee', err.message);
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteEmployee(toDelete.id);
      toast.success('Employee deleted', `${toDelete.name}'s account was removed.`);
    } catch (err) {
      toast.error('Could not delete employee', err.message);
    }
  };

  const clear = () => {
    setSearch('');
    setDepartment('all');
    setStatus('all');
  };

  const openTasksOfDelete = toDelete ? tasks.filter((t) => t.assigneeId === toDelete.id && t.status !== 'Completed').length : 0;
  const openTasksOfToggle = toToggle ? tasks.filter((t) => t.assigneeId === toToggle.id && t.status !== 'Completed').length : 0;

  return (
    <>
      <PageHeader
        title="Employees"
        description="Manage your team members, their roles and workload."
        actions={
          <Button icon={UserPlus} onClick={() => setForm({ open: true, employee: null })}>
            Add employee
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label="Total employees" value={employees.length} description={`${DEPARTMENTS.length} departments`} tone="brand" />
        <StatCard icon={UserCheck} label="Active" value={activeCount} description="Can be assigned work" tone="green" onClick={() => setStatus('Active')} />
        <StatCard icon={UserX} label="Inactive" value={employees.length - activeCount} description="Deactivated accounts" tone="slate" onClick={() => setStatus('Inactive')} />
      </div>

      <div className="tf-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, email or job title…" className="md:max-w-sm" />
          <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 sm:flex md:ml-auto">
            <FilterSelect
              label="Filter by department"
              value={department}
              onChange={setDepartment}
              options={[{ value: 'all', label: 'All departments' }, ...DEPARTMENTS]}
            />
            <FilterSelect label="Filter by status" value={status} onChange={setStatus} options={[{ value: 'all', label: 'All statuses' }, ...EMPLOYEE_STATUSES]} />
            {hasFilters && (
              <Button variant="ghost" icon={X} onClick={clear}>
                Clear
              </Button>
            )}
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No employees found"
            message={hasFilters ? 'Try a different search or filter.' : 'Add your first team member.'}
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clear}>
                  Clear filters
                </Button>
              ) : (
                <Button icon={UserPlus} onClick={() => setForm({ open: true, employee: null })}>
                  Add employee
                </Button>
              )
            }
          />
        ) : (
          <>
            <EmployeeTable
              rows={pager.pageItems}
              onView={(e) => setViewId(e.id)}
              onEdit={(e) => setForm({ open: true, employee: e })}
              onToggleStatus={setToToggle}
              onDelete={setToDelete}
            />
            <Pagination {...pager} onChange={pager.setPage} label="employees" />
          </>
        )}
      </div>

      <EmployeeDetailsModal
        open={!!viewing}
        employee={viewing}
        onClose={() => setViewId(null)}
        tasks={tasks}
        projects={projects}
        onEdit={() => {
          setForm({ open: true, employee: viewing });
          setViewId(null);
        }}
        onToggleStatus={() => {
          setToToggle(viewing);
          setViewId(null);
        }}
      />

      <EmployeeFormModal
        open={form.open}
        onClose={() => setForm({ open: false, employee: null })}
        onSubmit={handleSubmit}
        employee={form.employee}
        takenEmails={takenEmails}
      />

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete employee?"
        confirmLabel="Delete employee"
        message={`${toDelete?.name}'s account will be permanently deleted. Their ${openTasksOfDelete} open task${openTasksOfDelete !== 1 ? 's' : ''} will become unassigned and they will be removed from project teams. This cannot be undone.`}
      />

      <ConfirmDialog
        open={!!toToggle}
        onClose={() => setToToggle(null)}
        onConfirm={confirmToggle}
        variant={toToggle?.status === 'Active' ? 'danger' : 'primary'}
        title={toToggle?.status === 'Active' ? 'Deactivate employee?' : 'Reactivate employee?'}
        confirmLabel={toToggle?.status === 'Active' ? 'Deactivate' : 'Reactivate'}
        message={
          toToggle?.status === 'Active'
            ? `${toToggle?.name} will no longer be able to sign in or receive new assignments. Their ${openTasksOfToggle} open task${openTasksOfToggle !== 1 ? 's' : ''} will stay assigned until you reassign them.`
            : `${toToggle?.name} will be able to sign in and receive new task assignments again.`
        }
      />
    </>
  );
}
