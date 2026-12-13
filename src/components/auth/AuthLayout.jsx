import { BarChart3, CheckCircle2, SquareKanban, Users } from 'lucide-react';
import Logo from '../layout/Logo.jsx';

const FEATURES = [
  { icon: SquareKanban, title: 'Visual Kanban boards', text: 'Drag tasks between stages and keep work flowing.' },
  { icon: Users, title: 'Team management', text: 'Assign work, track ownership and balance workloads.' },
  { icon: BarChart3, title: 'Real-time insights', text: 'Dashboards and reports built from your live data.' },
];

/** Split-screen layout shared by the login and register pages. */
export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-white">
      <aside className="relative hidden w-[46%] max-w-2xl flex-col justify-between overflow-hidden bg-navy p-10 text-white lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-light/20 blur-3xl"
          aria-hidden="true"
        />
        <Logo />
        <div className="relative">
          <h2 className="max-w-md text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
            Plan, track and deliver projects <span className="text-brand-light">with clarity.</span>
          </h2>
          <p className="mt-4 max-w-md text-slate-400">
            TaskFlow brings your projects, tasks and people together in one focused workspace.
          </p>
          <ul className="mt-10 space-y-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-light">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative flex items-center gap-2 text-sm text-slate-400">
          <CheckCircle2 className="h-4 w-4 text-success" />
          Trusted by teams who like shipping on time.
        </div>
      </aside>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Logo dark={false} className="mb-8 lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}
