import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle2, Info } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import { Field, Input } from '../common/FormControls.jsx';
import PasswordInput from './PasswordInput.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { EMAIL_PATTERN, PASSWORD_RULES } from '../../utils/helpers.js';

/**
 * Simulated password recovery. A real backend would email a one-time reset
 * link; here the user sets a new password directly after confirming their email.
 */
export default function ForgotPasswordModal({ open, onClose, defaultEmail = '' }) {
  const { resetPassword } = useAuth();
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: defaultEmail, password: '', confirm: '' } });

  useEffect(() => {
    if (open) {
      reset({ email: defaultEmail, password: '', confirm: '' });
      setDone(false);
      setServerError('');
    }
  }, [open, defaultEmail, reset]);

  const onSubmit = async ({ email, password }) => {
    setServerError('');
    const res = await resetPassword(email, password);
    if (res.ok) setDone(true);
    else setServerError(res.error);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reset your password"
      description="Enter your account email and choose a new password."
      size="sm"
      footer={
        done ? (
          <Button onClick={onClose}>Back to login</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="forgot-form" loading={isSubmitting}>
              Reset password
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div className="py-4 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
          <p className="mt-3 font-semibold text-ink">Password updated</p>
          <p className="mt-1 text-sm text-muted">You can now sign in with your new password.</p>
        </div>
      ) : (
        <form id="forgot-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="flex gap-2 rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
            <Info className="h-4 w-4 shrink-0" />
            Demo mode: no email is sent. In production this would send a secure reset link.
          </div>
          {serverError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{serverError}</p>}
          <Field label="Email address" htmlFor="fp-email" error={errors.email?.message} required>
            <Input
              id="fp-email"
              type="email"
              autoComplete="email"
              error={errors.email}
              {...register('email', {
                required: 'Email is required',
                pattern: { value: EMAIL_PATTERN, message: 'Enter a valid email address' },
              })}
            />
          </Field>
          <Field label="New password" htmlFor="fp-password" error={errors.password?.message} required>
            <PasswordInput id="fp-password" autoComplete="new-password" error={errors.password} {...register('password', PASSWORD_RULES)} />
          </Field>
          <Field label="Confirm new password" htmlFor="fp-confirm" error={errors.confirm?.message} required>
            <PasswordInput
              id="fp-confirm"
              autoComplete="new-password"
              error={errors.confirm}
              {...register('confirm', {
                required: 'Please confirm your password',
                validate: (v) => v === watch('password') || 'Passwords do not match',
              })}
            />
          </Field>
        </form>
      )}
    </Modal>
  );
}
