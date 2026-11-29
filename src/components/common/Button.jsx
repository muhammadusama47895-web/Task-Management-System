import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/helpers.js';

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-hover focus-visible:ring-brand/40 shadow-sm',
  secondary: 'bg-white text-ink border border-line hover:bg-slate-50 focus-visible:ring-slate-300',
  ghost: 'text-muted hover:bg-slate-100 hover:text-ink focus-visible:ring-slate-300',
  danger: 'bg-danger text-white hover:bg-danger-hover focus-visible:ring-danger/40 shadow-sm',
  dark: 'bg-navy text-white hover:bg-navy-800 focus-visible:ring-slate-400',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
  icon: 'h-9 w-9 justify-center',
};

const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, icon: Icon, className, children, disabled, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon && <Icon className="h-4 w-4" />}
      {children}
    </button>
  );
});

export default Button;
