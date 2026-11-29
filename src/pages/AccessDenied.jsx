import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function AccessDenied() {
  return (
    <div className="tf-card mx-auto mt-6 max-w-lg px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-danger">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-bold text-ink">Access restricted</h1>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
        This area is only available to administrators. If you think you should have access, please contact your workspace admin.
      </p>
      <Link
        to="/dashboard"
        className="mt-6 inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
