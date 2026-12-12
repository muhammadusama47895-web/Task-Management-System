import { Check } from 'lucide-react';
import { cn } from '../../utils/helpers.js';

export default function Logo({ collapsed = false, dark = true, className }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand shadow-sm shadow-brand/30">
        <Check className="h-5 w-5 text-white" strokeWidth={3} />
      </span>
      {!collapsed && (
        <span className={cn('text-lg font-bold tracking-tight', dark ? 'text-white' : 'text-ink')}>
          Task<span className={dark ? 'text-brand-light' : 'text-brand'}>Flow</span>
        </span>
      )}
    </div>
  );
}
