import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import AuthLayout from '../../components/auth/AuthLayout.jsx';
import PasswordInput from '../../components/auth/PasswordInput.jsx';
import Button from '../../components/common/Button.jsx';
import { Field, Input } from '../../components/common/FormControls.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { EMAIL_PATTERN, PASSWORD_RULES } from '../../utils/helpers.js';

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: '', email: '', password: '', confirm: '', terms: false } });

  const onSubmit = async ({ name, email, password }) => {
    setError('');
    const res = await registerUser({ name, email, password });
    if (res.ok) {
      toast.success('Account created', `Welcome to TaskFlow, ${res.user.name.split(' ')[0]}!`);
      navigate('/dashboard', { replace: true });
    } else {
      setError(res.error);
    }
  };

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Create your account</h1>
      <p className="mt-1.5 text-sm text-muted">Join your team's workspace. New accounts are created with the Employee role.</p>

      {error && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-danger" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <Field label="Full name" htmlFor="name" error={errors.name?.message} required>
          <Input
            id="name"
            autoComplete="name"
            placeholder="Jane Doe"
            error={errors.name}
            {...register('name', {
              required: 'Full name is required',
              minLength: { value: 2, message: 'Name must be at least 2 characters' },
              maxLength: { value: 60, message: 'Name must be 60 characters or fewer' },
              validate: (v) => v.trim().length >= 2 || 'Full name is required',
            })}
          />
        </Field>

        <Field label="Email address" htmlFor="email" error={errors.email?.message} required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            error={errors.email}
            {...register('email', {
              required: 'Email is required',
              pattern: { value: EMAIL_PATTERN, message: 'Enter a valid email address' },
            })}
          />
        </Field>

        <Field
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
          hint="At least 8 characters with uppercase, lowercase and a number."
          required
        >
          <PasswordInput id="password" autoComplete="new-password" placeholder="Create a password" error={errors.password} {...register('password', PASSWORD_RULES)} />
        </Field>

        <Field label="Confirm password" htmlFor="confirm" error={errors.confirm?.message} required>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            placeholder="Repeat your password"
            error={errors.confirm}
            {...register('confirm', {
              required: 'Please confirm your password',
              validate: (v) => v === watch('password') || 'Passwords do not match',
            })}
          />
        </Field>

        <div>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-muted">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-line accent-brand"
              {...register('terms', { required: 'You must accept the terms to continue' })}
            />
            I agree to the Terms of Service and Privacy Policy.
          </label>
          {errors.terms && <p className="mt-1.5 text-xs font-medium text-danger">{errors.terms.message}</p>}
        </div>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand hover:text-brand-hover">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
