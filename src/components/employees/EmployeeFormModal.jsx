import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import { Field, Input, Select } from '../common/FormControls.jsx';
import { DEPARTMENTS, EMPLOYEE_STATUSES } from '../../utils/constants.js';
import { EMAIL_PATTERN } from '../../utils/helpers.js';

const blank = { name: '', email: '', department: '', jobTitle: '', phone: '', status: 'Active' };

export default function EmployeeFormModal({ open, onClose, onSubmit, employee, takenEmails = [] }) {
  const isEdit = !!employee;
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: blank });

  useEffect(() => {
    if (open) reset(employee ? { ...blank, ...employee } : blank);
  }, [open, employee, reset]);

  const submit = (v) =>
    onSubmit({
      name: v.name.trim(),
      email: v.email.trim().toLowerCase(),
      department: v.department,
      jobTitle: v.jobTitle.trim(),
      phone: v.phone.trim(),
      status: v.status,
    });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit employee' : 'Add employee'}
      description={isEdit ? 'Update employee information.' : 'Add a new team member. They can register with this email to activate a login.'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="employee-form" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Add employee'}
          </Button>
        </>
      }
    >
      <form id="employee-form" onSubmit={handleSubmit(submit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
        <Field label="Full name" htmlFor="e-name" error={errors.name?.message} required>
          <Input
            id="e-name"
            placeholder="e.g. Alex Morgan"
            error={errors.name}
            {...register('name', {
              required: 'Full name is required',
              validate: (v) => v.trim().length >= 2 || 'Name must be at least 2 characters',
              maxLength: { value: 60, message: 'Name must be 60 characters or fewer' },
            })}
          />
        </Field>
        <Field label="Email address" htmlFor="e-email" error={errors.email?.message} required>
          <Input
            id="e-email"
            type="email"
            placeholder="name@taskflow.com"
            error={errors.email}
            {...register('email', {
              required: 'Email is required',
              pattern: { value: EMAIL_PATTERN, message: 'Enter a valid email address' },
              validate: (v) =>
                !takenEmails.includes(v.trim().toLowerCase()) || 'This email is already used by another employee or account',
            })}
          />
        </Field>
        <Field label="Department" htmlFor="e-dept" error={errors.department?.message} required>
          <Select
            id="e-dept"
            placeholder="Select a department"
            options={DEPARTMENTS}
            error={errors.department}
            {...register('department', { required: 'Please select a department' })}
          />
        </Field>
        <Field label="Job title" htmlFor="e-title" error={errors.jobTitle?.message} required>
          <Input
            id="e-title"
            placeholder="e.g. Software Engineer"
            error={errors.jobTitle}
            {...register('jobTitle', {
              required: 'Job title is required',
              validate: (v) => v.trim().length >= 2 || 'Job title is required',
            })}
          />
        </Field>
        <Field label="Phone" htmlFor="e-phone" error={errors.phone?.message} hint="Optional">
          <Input
            id="e-phone"
            type="tel"
            placeholder="+44 20 7946 0000"
            error={errors.phone}
            {...register('phone', {
              pattern: { value: /^[+()\d\s-]{0,20}$/, message: 'Enter a valid phone number' },
            })}
          />
        </Field>
        <Field label="Status" htmlFor="e-status" required>
          <Select id="e-status" options={EMPLOYEE_STATUSES} {...register('status')} />
        </Field>
      </form>
    </Modal>
  );
}
