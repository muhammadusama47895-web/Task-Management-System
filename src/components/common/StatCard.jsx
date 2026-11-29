import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '../../utils/helpers.js';

const TONES = {
  brand: 'bg-brand-50 text-brand',
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-green-50 text-success',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-red-50 text-danger',
  violet: 'bg-violet-50 text-violet-600',
  slate: 'bg-slate-100 text-slate-600',
};

/**
 * KPI tile. `trend` = { value: '+12%', direction: 'up'|'down', good: boolean, label }.
 */
export default function StatCard({ icon: Icon, label, value, description, tone = 'brand', trend, onClick }) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      className={cn(
        'tf-card tf-card-pad group w-full min-w-0 p-4 text-left transition-all sm:p-5',
        onClick && 'hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-sm font-medium leading-snug text-muted">{label}</p>
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9', TONES[tone])}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-2 truncate text-2xl font-bold tracking-tight text-ink sm:text-3xl">{value}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {trend && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 font-semibold',
              trend.good ? 'text-success' : 'text-danger',
            )}
          >
            {trend.direction === 'down' ? <TrendingDown className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
            {trend.value}
          </span>
        )}
        {description && <span className="text-muted">{description}</span>}
      </div>
    </Comp>
  );
}
