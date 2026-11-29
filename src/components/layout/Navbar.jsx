import { useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import Breadcrumbs, { useBreadcrumbs } from './Breadcrumbs.jsx';
import GlobalSearch from './GlobalSearch.jsx';
import NotificationMenu from './NotificationMenu.jsx';
import ProfileMenu from './ProfileMenu.jsx';

export default function Navbar({ user, onOpenMobile, onLogout }) {
  const crumbs = useBreadcrumbs();
  const title = crumbs[crumbs.length - 1]?.label || 'Dashboard';
  const [mobileSearch, setMobileSearch] = useState(false);

  return (
    <header
      className="sticky z-20 border-b border-line bg-white/90 backdrop-blur"
      style={{ top: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          onClick={onOpenMobile}
          className="-ml-1 rounded-lg p-2 text-muted hover:bg-slate-100 hover:text-ink lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1 md:flex-none md:basis-64 lg:basis-72">
          <p className="truncate text-base font-semibold text-ink sm:text-[15px]">{title}</p>
          <Breadcrumbs crumbs={crumbs} />
        </div>

        <div className="hidden flex-1 justify-center md:flex">
          <GlobalSearch className="w-full max-w-md" />
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <button
            onClick={() => setMobileSearch((s) => !s)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-slate-100 hover:text-ink md:hidden"
            aria-label={mobileSearch ? 'Close search' : 'Open search'}
          >
            {mobileSearch ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>
          <NotificationMenu />
          <div className="mx-1 hidden h-6 w-px bg-line sm:block" />
          <ProfileMenu user={user} onLogout={onLogout} />
        </div>
      </div>

      {mobileSearch && (
        <div className="border-t border-line px-4 py-3 md:hidden">
          <GlobalSearch autoFocus onNavigate={() => setMobileSearch(false)} />
        </div>
      )}
    </header>
  );
}
