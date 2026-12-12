import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ShieldCheck, UserRound } from 'lucide-react';
import AuthLayout from '../../components/auth/AuthLayout.jsx';
import PasswordInput from '../../components/auth/PasswordInput.jsx';
import ForgotPasswordModal from '../../components/auth/ForgotPasswordModal.jsx';
import Button from '../../components/common/Button.jsx';
import { Field, Input } from '../../components/common/FormControls.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { DEMO_CREDENTIALS, HAS_DEMO_ACCOUNTS } from '../../config/demo.js';
import { EMAIL_PATTERN } from '../../utils/helpers.js';

export default function LoginPage() {
  const { login, sessionMessage } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  // Show why the user was signed out (e.g. account deactivated by an admin).
  const [error, setError] = useState(sessionMessage);
  const [demoLoading, setDemoLoading] = useState(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: '', password: '', remember: true } });

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const doLogin = async (email, password, remember) => {
    setError('');
    const res = await login(email, password, remember);
    if (res.ok) {
      toast.success(`Welcome back, ${res.user.name.split(' ')[0]}!`, 'You are now signed in.');
      navigate(redirectTo, { replace: true });
    } else {
      setError(res.error);
    }
  };

  const onSubmit = ({ email, password, remember }) => doLogin(email, password, remember);

  const demoLogin = async (role) => {
    setDemoLoading(role);
    await doLogin(DEMO_CREDENTIALS[role].email, DEMO_CREDENTIALS[role].password, true);
    setDemoLoading(null);
  };

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Welcome back</h1>
      <p className="mt-1.5 text-sm text-muted">Sign in to your TaskFlow workspace to continue.</p>

      {error && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-danger" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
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

        <Field label="Password" htmlFor="password" error={errors.password?.message} required>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            error={errors.password}
            {...register('password', { required: 'Password is required' })}
          />
        </Field>

        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
            <input type="checkbox" className="h-4 w-4 rounded border-line accent-brand" {...register('remember')} />
            Remember me
          </label>
          <button type="button" onClick={() => setForgotOpen(true)} className="text-sm font-medium text-brand hover:text-brand-hover">
            Forgot password?
          </button>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting && !demoLoading}>
          Sign in
        </Button>
      </form>

      {HAS_DEMO_ACCOUNTS && (
        <>
      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        Or try a demo account
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {DEMO_CREDENTIALS.admin && (
        <DemoButton
          icon={ShieldCheck}
          title="Admin demo"
          email={DEMO_CREDENTIALS.admin.email}
          loading={demoLoading === 'admin'}
          disabled={!!demoLoading}
          onClick={() => demoLogin('admin')}
        />
        )}
        {DEMO_CREDENTIALS.employee && (
        <DemoButton
          icon={UserRound}
          title="Employee demo"
          email={DEMO_CREDENTIALS.employee.email}
          loading={demoLoading === 'employee'}
          disabled={!!demoLoading}
          onClick={() => demoLogin('employee')}
        />
        )}
      </div>
        </>
      )}

      <p className="mt-8 text-center text-sm text-muted">
        Don't have an account?{' '}
        <Link to="/register" className="font-semibold text-brand hover:text-brand-hover">
          Create one
        </Link>
      </p>

      <ForgotPasswordModal open={forgotOpen} onClose={() => setForgotOpen(false)} />
    </AuthLayout>
  );
}

function DemoButton({ icon: Icon, title, email, onClick, loading, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex items-center gap-3 rounded-xl border border-line bg-white p-3 text-left transition-all hover:border-brand hover:bg-brand-50/40 disabled:cursor-wait disabled:opacity-70"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy text-white group-hover:bg-brand">
        {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Icon className="h-4 w-4" />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="block truncate text-xs text-muted">{email}</span>
      </span>
    </button>
  );
}
