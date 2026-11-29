import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function ViewAllLink({ to, label = 'View all' }) {
  return (
    <Link to={to} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover">
      {label} <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}
