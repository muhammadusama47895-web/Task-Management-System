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
  const { isAdmin, tasks, projects, employees, employeesById, projectsById, canEditTask, createTask, updateTask, deleteTask } =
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
    async (task, status) => {
      if (!canEditTask(task)) {
        toast.error('Permission denied', 'You can only update tasks assigned to you.');
        return;
      }
      if (task.status === status) return;
      try {
        await updateTask(task.id, { status });
        toast.success(status === 'Completed' ? 'Task completed 🎉' : 'Status updated', `“${task.title}” moved to ${status}.`);
      } catch (err) {
        toast.error('Could not update status', err.message);
      }
    },
    [canEditTask, updateTask, toast],
  );

  // Returning the promise lets the form show its loading state until the server responds.
  const handleSubmit = async (values) => {
    try {
      if (form.task) {
        await updateTask(form.task.id, values);
        toast.success('Task updated', `“${values.title}” has been saved.`);
      } else {
        await createTask(values);
        toast.success('Task created', `“${values.title}” was assigned to ${employeesById[values.assigneeId]?.name}.`);
      }
      closeForm();
    } catch (err) {
      toast.error(form.task ? 'Could not update task' : 'Could not create task', err.message);
    }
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
            onConfirm={async () => {
              try {
                await deleteTask(toDelete.id);
                toast.success('Task deleted', `“${toDelete.title}” was removed.`);
              } catch (err) {
                toast.error('Could not delete task', err.message);
              }
            }}
          />
        </>
      )}
    </>
  );

  return { openView, openCreate, openEdit, openDelete, changeStatus, modals };
}
