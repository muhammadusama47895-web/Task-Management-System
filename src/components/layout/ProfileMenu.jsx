import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, Settings, User } from 'lucide-react';
import Avatar from '../common/Avatar.jsx';
import { RoleBadge } from '../common/Badges.jsx';
import { useClickOutside } from '../../hooks/useClickOutside.js';

export default function ProfileMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-lg p-1 pr-2 transition-colors hover:bg-slate-100"
        aria-expanded={open}
        aria-label="Open profile menu"
      >
        <Avatar name={user.name} color={user.avatarColor} size="sm" />
        <div className="hidden text-left md:block">
          <p className="max-w-[140px] truncate text-sm font-semibold leading-tight text-ink">{user.name}</p>
          <p className="text-xs leading-tight text-muted">{user.role === 'admin' ? 'Administrator' : 'Employee'}</p>
        </div>
        <ChevronDown className="hidden h-4 w-4 text-muted md:block" />
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-64 animate-fade-in overflow-hidden rounded-xl border border-line bg-white shadow-pop">
          <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <Avatar name={user.name} color={user.avatarColor} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
              <div className="mt-1">
                <RoleBadge role={user.role} />
              </div>
            </div>
          </div>
          <div className="p-1.5">
            <MenuLink to="/profile" icon={User} onClick={close}>
              My profile
            </MenuLink>
            <MenuLink to="/settings" icon={Settings} onClick={close}>
              Settings
            </MenuLink>
            <button
              onClick={() => {
                close();
                onLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-danger hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuLink({ to, icon: Icon, children, onClick }) {
  return (
    <Link to={to} onClick={onClick} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-slate-50">
      <Icon className="h-4 w-4 text-muted" /> {children}
    </Link>
  );
}
