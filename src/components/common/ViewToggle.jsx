import { cn } from '../../utils/helpers.js';

/** Segmented control. `options` = [{ value, label, icon }] */
export default function ViewToggle({ value, onChange, options }) {
  return (
    <div className="inline-flex h-10 shrink-0 rounded-lg border border-line bg-white p-1" role="tablist">
      {options.map(({ value: v, label, icon: Icon }) => (
        <button
          key={v}
          role="tab"
          aria-selected={value === v}
          title={label}
          onClick={() => onChange(v)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors',
            value === v ? 'bg-navy text-white' : 'text-muted hover:text-ink',
          )}
        >
          {Icon && <Icon className="h-4 w-4" />}
          {/* Icon-only on mobile when an icon exists; text-only options always show their label. */}
          <span className={Icon ? 'hidden sm:inline' : ''}>{label}</span>
        </button>
      ))}
    </div>
  );
}
