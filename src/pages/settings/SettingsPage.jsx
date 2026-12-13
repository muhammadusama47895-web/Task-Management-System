import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Bell, Database, KeyRound, LayoutDashboard, MonitorCog, RotateCcw, UserCog } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import PasswordInput from '../../components/auth/PasswordInput.jsx';
import { Field, Select, Toggle } from '../../components/common/FormControls.jsx';
import { RoleBadge } from '../../components/common/Badges.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { PASSWORD_RULES } from '../../utils/helpers.js';

export default function SettingsPage() {
  const { user, isAdmin, changePassword } = useAuth();
  const { resetAll } = useData();
  const { settings, updateSettings, resetSettings } = useSettings();
  const toast = useToast();
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmPrefs, setConfirmPrefs] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { current: '', password: '', confirm: '' } });

  const onChangePassword = async ({ current, password }) => {
    const res = await changePassword(current, password);
    if (res.ok) {
      toast.success('Password changed', 'Use your new password next time you sign in.');
      reset();
    } else {
      toast.error('Could not change password', res.error);
    }
  };

  const setNotif = (key) => (value) => {
    updateSettings('notifications', { [key]: value });
    toast.success('Preference saved');
  };
  const setAppearance = (key) => (value) => updateSettings('appearance', { [key]: value });

  return (
    <>
      <PageHeader title="Settings" description="Manage your account, notifications and appearance preferences." />

      <div className="space-y-6">
        {/* Account */}
        <Section icon={UserCog} title="Account" description="Basic account information and security.">
          <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-slate-50 p-4 text-sm">
            <span>
              <span className="text-muted">Signed in as </span>
              <span className="font-semibold text-ink">{user.email}</span>
            </span>
            <RoleBadge role={user.role} />
          </div>
          <form onSubmit={handleSubmit(onChangePassword)} className="grid max-w-3xl grid-cols-1 gap-4 md:grid-cols-3" noValidate>
            <Field label="Current password" htmlFor="s-current" error={errors.current?.message} required>
              <PasswordInput id="s-current" autoComplete="current-password" error={errors.current} {...register('current', { required: 'Current password is required' })} />
            </Field>
            <Field label="New password" htmlFor="s-new" error={errors.password?.message} required>
              <PasswordInput
                id="s-new"
                autoComplete="new-password"
                error={errors.password}
                {...register('password', {
                  ...PASSWORD_RULES,
                  validate: { ...PASSWORD_RULES.validate, different: (v) => v !== watch('current') || 'New password must be different' },
                })}
              />
            </Field>
            <Field label="Confirm new password" htmlFor="s-confirm" error={errors.confirm?.message} required>
              <PasswordInput
                id="s-confirm"
                autoComplete="new-password"
                error={errors.confirm}
                {...register('confirm', {
                  required: 'Please confirm your new password',
                  validate: (v) => v === watch('password') || 'Passwords do not match',
                })}
              />
            </Field>
            <div className="md:col-span-3">
              <Button type="submit" icon={KeyRound} loading={isSubmitting}>
                Update password
              </Button>
            </div>
          </form>
        </Section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {/* Notifications */}
          <Section icon={Bell} title="Notification preferences" description="Choose which in-app notifications you receive.">
            <div className="divide-y divide-line">
              <Toggle
                id="n-assigned"
                label="Task assignments"
                description="When a task is assigned to you."
                checked={settings.notifications.taskAssigned}
                onChange={setNotif('taskAssigned')}
              />
              <Toggle
                id="n-completed"
                label="Task completions"
                description={isAdmin ? 'When an employee completes a task.' : 'When a task you follow is completed.'}
                checked={settings.notifications.taskCompleted}
                onChange={setNotif('taskCompleted')}
              />
              <Toggle
                id="n-deadline"
                label="Deadline reminders"
                description={isAdmin ? 'Alerts about overdue tasks across the workspace.' : 'When your tasks are due within 2 days or overdue.'}
                checked={settings.notifications.deadlineReminders}
                onChange={setNotif('deadlineReminders')}
              />
              <Toggle
                id="n-project"
                label="Project & status updates"
                description="When a project you belong to, or your task status, changes."
                checked={settings.notifications.projectUpdates}
                onChange={setNotif('projectUpdates')}
              />
            </div>
          </Section>

          {/* Appearance */}
          <Section icon={MonitorCog} title="Appearance" description="Personalise how TaskFlow looks on this device.">
            <div className="divide-y divide-line">
              <Toggle
                id="a-compact"
                label="Compact density"
                description="Reduce padding in tables and cards to show more information."
                checked={settings.appearance.compactMode}
                onChange={setAppearance('compactMode')}
              />
              <Toggle
                id="a-motion"
                label="Reduce motion"
                description="Turn off animations and transitions."
                checked={settings.appearance.reduceMotion}
                onChange={setAppearance('reduceMotion')}
              />
              <Toggle
                id="a-sidebar"
                label="Collapsed sidebar"
                description="Show only icons in the desktop sidebar."
                checked={settings.appearance.sidebarCollapsed}
                onChange={setAppearance('sidebarCollapsed')}
              />
            </div>
          </Section>
        </div>

        {/* Workspace preferences */}
        <Section icon={LayoutDashboard} title="Workspace preferences" description="Default views and list sizes.">
          <div className="grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Default task view" htmlFor="p-taskview">
              <Select
                id="p-taskview"
                value={settings.preferences.defaultTaskView}
                onChange={(e) => updateSettings('preferences', { defaultTaskView: e.target.value })}
                options={[
                  { value: 'table', label: 'Table' },
                  { value: 'cards', label: 'Cards' },
                ]}
              />
            </Field>
            <Field label="Default project view" htmlFor="p-projview">
              <Select
                id="p-projview"
                value={settings.preferences.defaultProjectView}
                onChange={(e) => updateSettings('preferences', { defaultProjectView: e.target.value })}
                options={[
                  { value: 'grid', label: 'Grid' },
                  { value: 'table', label: 'Table' },
                ]}
              />
            </Field>
            <Field label="Rows per page" htmlFor="p-rows">
              <Select
                id="p-rows"
                value={String(settings.preferences.itemsPerPage)}
                onChange={(e) => updateSettings('preferences', { itemsPerPage: Number(e.target.value) })}
                options={['5', '8', '10', '20']}
              />
            </Field>
          </div>
          <Button variant="secondary" icon={RotateCcw} className="mt-5" onClick={() => setConfirmPrefs(true)}>
            Restore default preferences
          </Button>
        </Section>

        {/* Admin data management */}
        {isAdmin && (
          <Section icon={Database} title="Data management" description="Administrator tools for the demo workspace." danger>
            <div className="flex flex-col gap-4 rounded-lg border border-red-200 bg-red-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-ink">Reset demo data</p>
                <p className="mt-0.5 text-sm text-muted">
                  Restore all projects, tasks, employees, activity and notifications to the original demo state. Registered accounts are kept.
                </p>
              </div>
              <Button variant="danger" icon={RotateCcw} onClick={() => setConfirmReset(true)}>
                Reset data
              </Button>
            </div>
          </Section>
        )}
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset all demo data?"
        message="All changes to projects, tasks, employees, notifications and activity will be lost and replaced with the original demo data. This cannot be undone."
        confirmLabel="Yes, reset data"
        onConfirm={async () => {
          try {
            await resetAll();
            toast.success('Demo data restored', 'The workspace has been reset to its original state.');
          } catch (err) {
            toast.error('Could not reset data', err.message);
          }
        }}
      />
      <ConfirmDialog
        open={confirmPrefs}
        onClose={() => setConfirmPrefs(false)}
        title="Restore default preferences?"
        message="Your notification, appearance and workspace preferences will be reset to their defaults."
        confirmLabel="Restore defaults"
        variant="primary"
        onConfirm={() => {
          resetSettings();
          toast.success('Preferences restored');
        }}
      />
    </>
  );
}

function Section({ icon: Icon, title, description, children, danger }) {
  return (
    <section className="tf-card p-5 sm:p-6">
      <header className="mb-5 flex items-start gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${danger ? 'bg-red-50 text-danger' : 'bg-brand-50 text-brand'}`}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          <p className="text-sm text-muted">{description}</p>
        </div>
      </header>
      {children}
    </section>
  );
}
