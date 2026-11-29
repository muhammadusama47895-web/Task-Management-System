import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import { Field, Input, Select, Textarea } from '../common/FormControls.jsx';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../utils/constants.js';
import { offsetDate, todayISO } from '../../utils/date.js';

const blank = (projectId = '') => ({
  title: '',
  description: '',
  projectId,
  assigneeId: '',
  dueDate: offsetDate(7),
  priority: 'Medium',
  status: 'Pending',
});

/** Create / edit task form (admin). */
export default function TaskFormModal({ open, onClose, onSubmit, task, projects, employees, defaultProjectId }) {
  const isEdit = !!task;
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: blank() });

  useEffect(() => {
    if (open) {
      reset(
        task
          ? {
              title: task.title,
              description: task.description,
              projectId: task.projectId,
              assigneeId: task.assigneeId,
              dueDate: task.dueDate,
              priority: task.priority,
              status: task.status,
            }
          : blank(defaultProjectId || ''),
      );
    }
  }, [open, task, defaultProjectId, reset]);

  const projectId = watch('projectId');
  const project = projects.find((p) => p.id === projectId);

  // Active employees, project members listed first; keep current (possibly inactive) assignee.
  const assigneeOptions = useMemo(() => {
    const list = employees.filter((e) => e.status === 'Active' || e.id === task?.assigneeId);
    const members = new Set(project?.memberIds || []);
    return [...list]
      .sort((a, b) => members.has(b.id) - members.has(a.id) || a.name.localeCompare(b.name))
      .map((e) => ({
        value: e.id,
        label: `${e.name} — ${e.jobTitle}${members.has(e.id) ? ' (project member)' : ''}${e.status === 'Inactive' ? ' (inactive)' : ''}`,
      }));
  }, [employees, project, task]);

  const submit = (values) => {
    onSubmit({ ...values, title: values.title.trim(), description: values.description.trim() });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit task' : 'Create new task'}
      description={isEdit ? 'Update the task details below.' : 'Fill in the details and assign the task to a team member.'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit(submit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
        <Field label="Task title" htmlFor="t-title" error={errors.title?.message} required className="sm:col-span-2">
          <Input
            id="t-title"
            placeholder="e.g. Design onboarding screens"
            error={errors.title}
            {...register('title', {
              required: 'Task title is required',
              validate: (v) => v.trim().length >= 3 || 'Title must be at least 3 characters',
              maxLength: { value: 100, message: 'Title must be 100 characters or fewer' },
            })}
          />
        </Field>

        <Field label="Description" htmlFor="t-desc" error={errors.description?.message} required className="sm:col-span-2">
          <Textarea
            id="t-desc"
            rows={3}
            placeholder="Describe what needs to be done…"
            error={errors.description}
            {...register('description', {
              required: 'Description is required',
              validate: (v) => v.trim().length >= 10 || 'Description must be at least 10 characters',
              maxLength: { value: 600, message: 'Description must be 600 characters or fewer' },
            })}
          />
        </Field>

        <Field label="Project" htmlFor="t-project" error={errors.projectId?.message} required>
          <Select
            id="t-project"
            placeholder="Select a project"
            options={projects.map((p) => ({ value: p.id, label: p.name }))}
            error={errors.projectId}
            {...register('projectId', { required: 'Please select a project' })}
          />
        </Field>

        <Field label="Assign to" htmlFor="t-assignee" error={errors.assigneeId?.message} required>
          <Select
            id="t-assignee"
            placeholder="Select an employee"
            options={assigneeOptions}
            error={errors.assigneeId}
            {...register('assigneeId', { required: 'Please assign the task to an employee' })}
          />
        </Field>

        <Field label="Due date" htmlFor="t-due" error={errors.dueDate?.message} required>
          <Input
            id="t-due"
            type="date"
            min={isEdit ? undefined : todayISO()}
            error={errors.dueDate}
            {...register('dueDate', {
              required: 'Due date is required',
              validate: (v) => isEdit || v >= todayISO() || 'Due date cannot be in the past',
            })}
          />
        </Field>

        <Field label="Priority" htmlFor="t-priority" required>
          <Select id="t-priority" options={TASK_PRIORITIES} {...register('priority')} />
        </Field>

        <Field label="Status" htmlFor="t-status" required>
          <Select id="t-status" options={TASK_STATUSES} {...register('status')} />
        </Field>
      </form>
    </Modal>
  );
}
