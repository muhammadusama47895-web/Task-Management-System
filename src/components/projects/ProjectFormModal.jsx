import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import Avatar from '../common/Avatar.jsx';
import { Field, Input, Select, Textarea } from '../common/FormControls.jsx';
import { PROJECT_PRIORITIES, PROJECT_STATUSES } from '../../utils/constants.js';
import { offsetDate, todayISO } from '../../utils/date.js';
import { cn } from '../../utils/helpers.js';

const blank = () => ({
  name: '',
  description: '',
  startDate: todayISO(),
  dueDate: offsetDate(30),
  managerId: '',
  memberIds: [],
  status: 'Planning',
  priority: 'Medium',
});

export default function ProjectFormModal({ open, onClose, onSubmit, project, employees, existingNames = [] }) {
  const isEdit = !!project;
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
        project
          ? {
              name: project.name,
              description: project.description,
              startDate: project.startDate,
              dueDate: project.dueDate,
              managerId: project.managerId,
              memberIds: project.memberIds,
              status: project.status,
              priority: project.priority,
            }
          : blank(),
      );
    }
  }, [open, project, reset]);

  const selectable = useMemo(
    () => employees.filter((e) => e.status === 'Active' || project?.memberIds?.includes(e.id) || project?.managerId === e.id),
    [employees, project],
  );
  const selected = watch('memberIds') || [];

  const submit = (values) =>
    onSubmit({ ...values, name: values.name.trim(), description: values.description.trim(), memberIds: values.memberIds || [] });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit project' : 'Create new project'}
      description={isEdit ? 'Update the project details below.' : 'Set up a new project and assign your team.'}
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit(submit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
        <Field label="Project name" htmlFor="p-name" error={errors.name?.message} required className="sm:col-span-2">
          <Input
            id="p-name"
            placeholder="e.g. Customer Portal Launch"
            error={errors.name}
            {...register('name', {
              required: 'Project name is required',
              validate: {
                length: (v) => v.trim().length >= 3 || 'Name must be at least 3 characters',
                unique: (v) =>
                  !existingNames.some((n) => n.toLowerCase() === v.trim().toLowerCase() && n !== project?.name) ||
                  'A project with this name already exists',
              },
              maxLength: { value: 80, message: 'Name must be 80 characters or fewer' },
            })}
          />
        </Field>

        <Field label="Description" htmlFor="p-desc" error={errors.description?.message} required className="sm:col-span-2">
          <Textarea
            id="p-desc"
            rows={3}
            placeholder="What is this project about?"
            error={errors.description}
            {...register('description', {
              required: 'Description is required',
              validate: (v) => v.trim().length >= 10 || 'Description must be at least 10 characters',
              maxLength: { value: 600, message: 'Description must be 600 characters or fewer' },
            })}
          />
        </Field>

        <Field label="Start date" htmlFor="p-start" error={errors.startDate?.message} required>
          <Input id="p-start" type="date" error={errors.startDate} {...register('startDate', { required: 'Start date is required' })} />
        </Field>

        <Field label="Due date" htmlFor="p-due" error={errors.dueDate?.message} required>
          <Input
            id="p-due"
            type="date"
            error={errors.dueDate}
            {...register('dueDate', {
              required: 'Due date is required',
              validate: (v, all) => !all.startDate || v >= all.startDate || 'Due date must be on or after the start date',
            })}
          />
        </Field>

        <Field label="Project manager" htmlFor="p-manager" error={errors.managerId?.message} required>
          <Select
            id="p-manager"
            placeholder="Select a manager"
            options={selectable.map((e) => ({ value: e.id, label: `${e.name} — ${e.jobTitle}` }))}
            error={errors.managerId}
            {...register('managerId', { required: 'Please choose a project manager' })}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Status" htmlFor="p-status" required>
            <Select id="p-status" options={PROJECT_STATUSES} {...register('status')} />
          </Field>
          <Field label="Priority" htmlFor="p-priority" required>
            <Select id="p-priority" options={PROJECT_PRIORITIES} {...register('priority')} />
          </Field>
        </div>

        <Field
          label={`Assigned employees (${selected.length} selected)`}
          error={errors.memberIds?.message}
          required
          className="sm:col-span-2"
        >
          <div
            className={cn(
              'scrollbar-thin grid max-h-56 grid-cols-1 gap-1 overflow-y-auto rounded-lg border p-2 sm:grid-cols-2',
              errors.memberIds ? 'border-danger' : 'border-line',
            )}
          >
            {selectable.map((e) => (
              <label
                key={e.id}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-slate-50',
                  selected.includes(e.id) && 'bg-brand-50/70',
                )}
              >
                <input
                  type="checkbox"
                  value={e.id}
                  className="h-4 w-4 rounded border-line accent-brand"
                  {...register('memberIds', { validate: (v) => (v && v.length > 0) || 'Assign at least one employee' })}
                />
                <Avatar name={e.name} color={e.avatarColor} size="xs" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">{e.name}</span>
                  <span className="block truncate text-xs text-muted">{e.jobTitle}</span>
                </span>
              </label>
            ))}
          </div>
        </Field>
      </form>
    </Modal>
  );
}
