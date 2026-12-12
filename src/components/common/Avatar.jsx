import { cn, initials, pickAvatarColor } from '../../utils/helpers.js';
import { LEGACY_AVATAR_COLORS } from '../../utils/constants.js';

const SIZES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
};

export default function Avatar({ name = '?', color, size = 'sm', className, ring = false }) {
  return (
    <span
      title={name}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white',
        ring && 'ring-2 ring-white',
        SIZES[size],
        className,
      )}
      style={{ backgroundColor: LEGACY_AVATAR_COLORS[color?.toUpperCase()] || color || pickAvatarColor(name) }}
    >
      {initials(name) || '?'}
    </span>
  );
}

/** Overlapping avatar stack with an overflow counter. */
export function AvatarGroup({ people = [], max = 4, size = 'sm' }) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <div className="flex -space-x-2">
      {shown.map((p) => (
        <Avatar key={p.id} name={p.name} color={p.avatarColor} size={size} ring />
      ))}
      {extra > 0 && (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-slate-100 font-semibold text-muted ring-2 ring-white',
            SIZES[size],
          )}
        >
          +{extra}
        </span>
      )}
    </div>
  );
}
