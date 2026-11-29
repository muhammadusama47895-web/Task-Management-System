import { TASK_STATUSES } from '../../utils/constants.js';
import { cn } from '../../utils/helpers.js';

const STYLES = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  Completed: 'bg-green-50 text-green-700 border-green-200',
};

/** Inline, colour-coded status dropdown for quick status changes. */
export default function StatusSelect({ value, onChange, className }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      aria-label="Change task status"
      className={cn(
        'h-7 cursor-pointer rounded-full border px-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand/30',
        STYLES[value],
        className,
      )}
    >
      {TASK_STATUSES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}
