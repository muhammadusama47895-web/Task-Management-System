import { useCallback, useState } from 'react';
import TaskFormModal from '../components/tasks/TaskFormModal.jsx';
import TaskDetailsModal from '../components/tasks/TaskDetailsModal.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from './useWorkspace.js';

/**
 * Shared task interactions (view / create / edit / delete / status change)
 * with permission checks. Returns open* handlers plus the modal elements to render.
 */
export function useTaskActions() {
  const toast = useToast();
  const { user, isAdmin, tasks, projects, employees, employeesById, projectsById, canEditTask, createTask, updateTask, deleteTask } =
    useWorkspace();

  const [viewId, setViewId] = useState(null);
  const [form, setForm] = useState({ open: false, task: null, projectId: '' });
  const [toDelete, setToDelete] = useState(null);

  const viewing = tasks.find((t) => t.id === viewId) || null;

  const openView = useCallback((task) => setViewId(task.id), []);
  const closeView = useCallback(() => setViewId(null), []);
  const openCreate = useCallback((projectId = '') => {
    if (!isAdmin) return;
    setForm({ open: true, task: null, projectId });
  }, [isAdmin]);
  const openEdit = useCallback((task) => {
    if (!isAdmin) return;
    setViewId(null);
    setForm({ open: true, task, projectId: '' });
  }, [isAdmin]);
  const openDelete = useCallback((task) => {
    if (!isAdmin) return;
    setToDelete(task);
  }, [isAdmin]);
  const closeForm = useCallback(() => setForm((f) => ({ ...f, open: false })), []);

  const changeStatus = useCallback(
    (task, status) => {
      if (!canEditTask(task)) {
        toast.error('Permission denied', 'You can only update tasks assigned to you.');
        return;
      }
      if (task.status === status) return;
      updateTask(task.id, { status }, user);
      toast.success(status === 'Completed' ? 'Task completed 🎉' : 'Status updated', `“${task.title}” moved to ${status}.`);
    },
    [canEditTask, updateTask, user, toast],
  );

  const handleSubmit = (values) => {
    if (form.task) {
      updateTask(form.task.id, values, user);
      toast.success('Task updated', `“${values.title}” has been saved.`);
    } else {
      createTask(values, user);
      toast.success('Task created', `“${values.title}” was assigned to ${employeesById[values.assigneeId]?.name}.`);
    }
    closeForm();
  };

  const modals = (
    <>
      <TaskDetailsModal
        open={!!viewing}
        task={viewing}
        onClose={closeView}
        employee={viewing && employeesById[viewing.assigneeId]}
        project={viewing && projectsById[viewing.projectId]}
        canEdit={viewing && canEditTask(viewing)}
        isAdmin={isAdmin}
        onStatusChange={(s) => changeStatus(viewing, s)}
        onEdit={() => openEdit(viewing)}
        onDelete={() => {
          setToDelete(viewing);
          setViewId(null);
        }}
      />
      {isAdmin && (
        <>
          <TaskFormModal
            open={form.open}
            onClose={closeForm}
            onSubmit={handleSubmit}
            task={form.task}
            defaultProjectId={form.projectId}
            projects={projects}
            employees={employees}
          />
          <ConfirmDialog
            open={!!toDelete}
            onClose={() => setToDelete(null)}
            title="Delete task?"
            message={`“${toDelete?.title}” will be permanently removed. This action cannot be undone.`}
            confirmLabel="Delete task"
            onConfirm={() => {
              deleteTask(toDelete.id, user);
              toast.success('Task deleted', `“${toDelete.title}” was removed.`);
            }}
          />
        </>
      )}
    </>
  );

  return { openView, openCreate, openEdit, openDelete, changeStatus, modals };
}
