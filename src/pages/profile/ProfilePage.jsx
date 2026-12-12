import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Briefcase, Building2, CalendarDays, Mail, Palette, Pencil, X } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import Avatar from '../../components/common/Avatar.jsx';
import ChartCard from '../../components/common/ChartCard.jsx';
import { RoleBadge } from '../../components/common/Badges.jsx';
import { Field, Input, Select } from '../../components/common/FormControls.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useWorkspace } from '../../hooks/useWorkspace.js';
import { taskStats } from '../../utils/analytics.js';
import { AVATAR_COLORS, DEPARTMENTS } from '../../utils/constants.js';
import { formatDate } from '../../utils/date.js';
import { EMAIL_PATTERN, cn } from '../../utils/helpers.js';

export default function ProfilePage() {
  const { user, isAdmin, updateProfile } = useAuth();
  const { visibleTasks, visibleProjects } = useWorkspace();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const stats = useMemo(() => taskStats(visibleTasks), [visibleTasks]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty, isSubmitting },
  } = useForm();

  const values = () => ({
    name: user.name,
    email: user.email,
    jobTitle: user.jobTitle || '',
    department: user.department || '',
    avatarColor: user.avatarColor || AVATAR_COLORS[0],
  });

  useEffect(() => {
    reset(values());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, reset]);

  const onSubmit = async (v) => {
    const res = await updateProfile({
      name: v.name.trim(),
      email: v.email.trim(),
      jobTitle: v.jobTitle.trim(),
      department: v.department,
      avatarColor: v.avatarColor,
    });
    if (res.ok) {
      toast.success('Profile updated', 'Your changes have been saved.');
      setEditing(false);
    } else {
      toast.error('Could not save profile', res.error);
    }
  };

  const cancel = () => {
    reset(values());
    setEditing(false);
  };

  const color = watch('avatarColor') || user.avatarColor;
  const name = watch('name') || user.name;

  return (
    <>
      <PageHeader title="My Profile" description="View and update your personal information." />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="tf-card overflow-hidden">
          <div className="h-24 bg-navy" />
          <div className="-mt-12 px-6 pb-6 text-center">
            <Avatar name={name} color={color} size="xl" className="mx-auto ring-4 ring-white" />
            <h2 className="mt-3 text-lg font-semibold text-ink">{user.name}</h2>
            <p className="text-sm text-muted">{user.jobTitle}</p>
            <div className="mt-2">
              <RoleBadge role={user.role} />
            </div>
            <dl className="mt-6 space-y-3 text-left text-sm">
              <Info icon={Mail}>{user.email}</Info>
              <Info icon={Building2}>{user.department || '—'}</Info>
              <Info icon={Briefcase}>{user.jobTitle || '—'}</Info>
              <Info icon={CalendarDays}>Member since {formatDate(user.createdAt)}</Info>
            </dl>
            {!isAdmin && (
              <div className="mt-6 grid grid-cols-3 gap-2 border-t border-line pt-5">
                <Stat label="Tasks" value={stats.total} />
                <Stat label="Done" value={stats.completed} />
                <Stat label="Projects" value={visibleProjects.length} />
              </div>
            )}
          </div>
        </section>

        <ChartCard
          title="Personal information"
          subtitle={editing ? 'Edit your details and save your changes.' : 'Your account details.'}
          className="xl:col-span-2"
          action={
            !editing && (
              <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setEditing(true)}>
                Edit profile
              </Button>
            )
          }
        >
          <form onSubmit={handleSubmit(onSubmit)} className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
            <Field label="Full name" htmlFor="pf-name" error={errors.name?.message} required>
              <Input
                id="pf-name"
                disabled={!editing}
                error={errors.name}
                {...register('name', {
                  required: 'Full name is required',
                  validate: (v) => v.trim().length >= 2 || 'Name must be at least 2 characters',
                  maxLength: { value: 60, message: 'Name must be 60 characters or fewer' },
                })}
              />
            </Field>
            <Field label="Email address" htmlFor="pf-email" error={errors.email?.message} required>
              <Input
                id="pf-email"
                type="email"
                disabled={!editing}
                error={errors.email}
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: EMAIL_PATTERN, message: 'Enter a valid email address' },
                })}
              />
            </Field>
            <Field label="Job title" htmlFor="pf-title" error={errors.jobTitle?.message} required>
              <Input
                id="pf-title"
                disabled={!editing}
                error={errors.jobTitle}
                {...register('jobTitle', { required: 'Job title is required', validate: (v) => v.trim().length >= 2 || 'Job title is required' })}
              />
            </Field>
            <Field label="Department" htmlFor="pf-dept" error={errors.department?.message} required>
              <Select
                id="pf-dept"
                disabled={!editing}
                placeholder="Select a department"
                options={DEPARTMENTS}
                error={errors.department}
                {...register('department', { required: 'Please select a department' })}
              />
            </Field>

            <div className="sm:col-span-2">
              <p className="tf-label flex items-center gap-1.5">
                <Palette className="h-4 w-4 text-muted" /> Avatar colour
              </p>
              <input type="hidden" {...register('avatarColor')} />
              <div className="flex flex-wrap gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    disabled={!editing}
                    onClick={() => setValue('avatarColor', c, { shouldDirty: true })}
                    className={cn(
                      'h-8 w-8 rounded-full ring-offset-2 transition disabled:cursor-not-allowed disabled:opacity-50',
                      color === c && 'ring-2 ring-ink',
                    )}
                    style={{ backgroundColor: c }}
                    aria-label={`Use colour ${c}`}
                    aria-pressed={color === c}
                  />
                ))}
              </div>
            </div>

            {editing && (
              <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:col-span-2 sm:flex-row sm:justify-end">
                <Button variant="secondary" icon={X} onClick={cancel}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!isDirty} loading={isSubmitting}>
                  Save changes
                </Button>
              </div>
            )}
          </form>
        </ChartCard>
      </div>
    </>
  );
}

function Info({ icon: Icon, children }) {
  return (
    <div className="flex items-center gap-3 text-ink">
      <Icon className="h-4 w-4 shrink-0 text-muted" />
      <span className="truncate">{children}</span>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <p className="text-xl font-bold text-ink">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
