import { useCallback, useState } from 'react';
import ProjectFormModal from '../components/projects/ProjectFormModal.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from './useWorkspace.js';

/** Shared create / edit / delete project flows (admin only). */
export function useProjectActions({ onDeleted } = {}) {
  const toast = useToast();
  const { isAdmin, projects, tasks, employees, createProject, updateProject, deleteProject } = useWorkspace();
  const [form, setForm] = useState({ open: false, project: null });
  const [toDelete, setToDelete] = useState(null);

  const openCreate = useCallback(() => isAdmin && setForm({ open: true, project: null }), [isAdmin]);
  const openEdit = useCallback((project) => isAdmin && setForm({ open: true, project }), [isAdmin]);
  const openDelete = useCallback((project) => isAdmin && setToDelete(project), [isAdmin]);
  const closeForm = useCallback(() => setForm((f) => ({ ...f, open: false })), []);

  const handleSubmit = async (values) => {
    try {
      if (form.project) {
        await updateProject(form.project.id, values);
        toast.success('Project updated', `“${values.name}” has been saved.`);
      } else {
        await createProject(values);
        toast.success('Project created', `“${values.name}” is ready for tasks.`);
      }
      closeForm();
    } catch (err) {
      toast.error(form.project ? 'Could not update project' : 'Could not create project', err.message);
    }
  };

  const relatedCount = toDelete ? tasks.filter((t) => t.projectId === toDelete.id).length : 0;

  const modals = isAdmin ? (
    <>
      <ProjectFormModal
        open={form.open}
        onClose={closeForm}
        onSubmit={handleSubmit}
        project={form.project}
        employees={employees}
        existingNames={projects.map((p) => p.name)}
      />
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete project?"
        message={`“${toDelete?.name}” and its ${relatedCount} related task${relatedCount !== 1 ? 's' : ''} will be permanently deleted. This action cannot be undone.`}
        confirmLabel="Delete project"
        onConfirm={async () => {
          try {
            await deleteProject(toDelete.id);
            toast.success('Project deleted', `“${toDelete.name}” was removed.`);
            onDeleted?.(toDelete);
          } catch (err) {
            toast.error('Could not delete project', err.message);
          }
        }}
      />
    </>
  ) : null;

  return { openCreate, openEdit, openDelete, modals };
}
