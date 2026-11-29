import { cn } from '../../utils/helpers.js';

/** Square icon-only button with an accessible label and tooltip. */
export default function IconButton({ icon: Icon, label, onClick, danger, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        'rounded-lg p-2 text-muted transition-colors',
        danger ? 'hover:bg-red-50 hover:text-danger' : 'hover:bg-slate-100 hover:text-ink',
        className,
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
