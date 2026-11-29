import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/helpers.js';

export default function Pagination({ page, totalPages, total, pageSize, onChange, label = 'results' }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1,
  );

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 sm:flex-row">
      <p className="text-xs text-muted">
        Showing <span className="font-semibold text-ink">{from}</span>–<span className="font-semibold text-ink">{to}</span> of{' '}
        <span className="font-semibold text-ink">{total}</span> {label}
      </p>
      {totalPages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          <PageBtn disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" />
          </PageBtn>
          {pages.map((p, i) => (
            <span key={p} className="flex items-center gap-1">
              {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 text-xs text-muted">…</span>}
              <PageBtn active={p === page} onClick={() => onChange(p)}>
                {p}
              </PageBtn>
            </span>
          ))}
          <PageBtn disabled={page === totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">
            <ChevronRight className="h-4 w-4" />
          </PageBtn>
        </nav>
      )}
    </div>
  );
}

function PageBtn({ active, className, ...props }) {
  return (
    <button
      className={cn(
        'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        active ? 'bg-brand text-white' : 'text-muted hover:bg-slate-100 hover:text-ink',
        className,
      )}
      {...props}
    />
  );
}
