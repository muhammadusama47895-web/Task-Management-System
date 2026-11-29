import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { useData } from '../../context/DataContext.jsx';
import { ROUTE_TITLES } from '../../routes/navigation.js';

/** Builds breadcrumbs from the URL, resolving project ids to names. */
export function useBreadcrumbs() {
  const { pathname } = useLocation();
  const { projects } = useData();
  const parts = pathname.split('/').filter(Boolean);
  const crumbs = parts.map((part, i) => {
    const to = `/${parts.slice(0, i + 1).join('/')}`;
    let label = ROUTE_TITLES[part];
    if (!label && parts[i - 1] === 'projects') label = projects.find((p) => p.id === part)?.name || 'Project details';
    return { to, label: label || part };
  });
  return crumbs;
}

export default function Breadcrumbs({ crumbs }) {
  return (
    <nav aria-label="Breadcrumb" className="hidden items-center gap-1 text-xs text-muted sm:flex">
      <Link to="/dashboard" className="flex items-center hover:text-brand" aria-label="Home">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {crumbs.map((c, i) => (
        <span key={c.to} className="flex min-w-0 items-center gap-1">
          <ChevronRight className="h-3 w-3 shrink-0" />
          {i === crumbs.length - 1 ? (
            <span className="truncate font-medium text-ink">{c.label}</span>
          ) : (
            <Link to={c.to} className="truncate hover:text-brand">
              {c.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
