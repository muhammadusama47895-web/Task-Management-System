import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="tf-card mx-auto mt-6 max-w-lg px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand">
        <Compass className="h-7 w-7" />
      </div>
      <p className="text-sm font-semibold text-brand">404</p>
      <h1 className="mt-1 text-xl font-bold text-ink">Page not found</h1>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted">The page you're looking for doesn't exist or has been moved.</p>
      <Link
        to="/dashboard"
        className="mt-6 inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover"
      >
        Go to dashboard
      </Link>
    </div>
  );
}
