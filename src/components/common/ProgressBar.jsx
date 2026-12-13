import { cn } from '../../utils/helpers.js';

export default function ProgressBar({ value = 0, size = 'md', showLabel = false, label, className }) {
  const v = Math.max(0, Math.min(100, value));
  const color = v === 100 ? 'bg-success' : 'bg-brand';
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        className={cn('w-full overflow-hidden rounded-full bg-slate-100', size === 'sm' ? 'h-1.5' : 'h-2')}
        role="progressbar"
        aria-label={label || `${v}% complete`}
        aria-valuenow={v}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${v}%` }} />
      </div>
      {showLabel && <span className="w-10 shrink-0 text-right text-xs font-semibold text-ink">{v}%</span>}
    </div>
  );
}
