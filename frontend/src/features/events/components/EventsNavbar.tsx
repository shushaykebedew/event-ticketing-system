import { ChevronDown, LayoutDashboard, LogOut, Menu } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandMark } from '../../../components/ui/BrandMark';
import { Button } from '../../../components/ui/Button';
import { Dropdown } from '../../../components/ui/Dropdown';
import { Sheet } from '../../../components/ui/Sheet';
import { AuthLink } from '../../auth/components/AuthLink';
import { UserAvatar } from '../../auth/components/UserAvatar';
import { useAuth } from '../../auth/hooks/useAuth';
import { getDisplayName } from '../../auth/utils/displayName';
import { getRoleHomeRoute } from '../../auth/utils/roles';

export function EventsNavbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const handingOffToAuth = useRef(false);
  const navigate = useNavigate();
  const links = [
    { to: '/', label: 'Discover', end: true },
    { to: '/events', label: 'Browse events', end: false },
    ...(isAuthenticated && user ? [{ to: getRoleHomeRoute(user.role), label: 'My workspace', end: false }] : []),
  ];

  function closeMenu() { setMobileOpen(false); }

  function openAuthFromMenu() {
    handingOffToAuth.current = true;
    closeMenu();
  }

  return (
    <header className="sticky top-0 z-30 bg-surface-card/95 shadow-xs backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 md:h-[72px] md:gap-4 px-4 sm:px-6">
        <Link to="/" onClick={closeMenu} className="flex shrink-0 items-center gap-2.5 text-ink">
          <BrandMark />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-1 rounded-full bg-surface-low p-1 md:flex">
          {links.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `whitespace-nowrap rounded-full px-3 py-2.5 text-sm font-semibold lg:px-4 ${isActive ? 'bg-surface-card text-brand shadow-xs' : 'text-ink-muted hover:text-ink'}`}>{label}</NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && user ? (
            <>
              <Dropdown
                trigger={
                  <button
                    type="button"
                    className="group flex items-center gap-2.5 rounded-full border border-outline-variant bg-surface-card py-1 pl-1 pr-3 hover:bg-surface-low cursor-pointer"
                    aria-label={`Account menu for ${getDisplayName(user)}`}
                  >
                    <UserAvatar user={user} className="size-8 text-xs ring-0 ring-offset-0" />
                    <span className="hidden max-w-32 truncate text-sm font-semibold text-ink lg:block">{user.first_name || user.username}</span>
                    <ChevronDown
                      className="size-4 text-ink-muted transition-transform duration-150 group-data-[state=open]:rotate-180"
                      aria-hidden="true"
                    />
                  </button>
                }
                header={
                  <div className="flex items-center gap-2.5">
                    <UserAvatar user={user} className="size-9 text-xs shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {getDisplayName(user)}
                      </p>
                      <p className="truncate text-xs text-ink-muted">
                        @{user.username}
                      </p>
                    </div>
                  </div>
                }
                items={[
                  { label: 'My workspace', icon: <LayoutDashboard className="size-4" aria-hidden="true" />, onSelect: () => navigate(getRoleHomeRoute(user.role)) },
                  { label: 'Log out', icon: <LogOut className="size-4" aria-hidden="true" />, variant: 'danger', separator: true, onSelect: logout },
                ]}
              />
            </>
          ) : (
            <>
              <Button asChild variant="ghost"><AuthLink mode="login">Sign in</AuthLink></Button>
              <Button asChild><AuthLink mode="register">Create account</AuthLink></Button>
            </>
          )}
        </div>
        <div className="flex items-center gap-1.5 md:hidden">
          {!isAuthenticated && <Button asChild variant="ghost" size="sm" className="text-brand"><AuthLink mode="login">Sign in</AuthLink></Button>}
          <Sheet
            open={mobileOpen}
            onOpenChange={setMobileOpen}
            desktopBreakpoint={768}
            title="Navigation menu"
            header={<BrandMark />}
            onCloseAutoFocus={(event) => {
              if (handingOffToAuth.current) {
                event.preventDefault();
                handingOffToAuth.current = false;
              }
            }}
            trigger={<Button variant="ghost" size="icon" className="size-11 md:hidden" aria-label="Open menu"><Menu className="size-5" aria-hidden="true" /></Button>}
          >
            <nav aria-label="Mobile" className="space-y-1.5">
              {links.map(({ to, label, end }) => (
                <NavLink key={to} to={to} end={end} onClick={closeMenu} className={({ isActive }) => `block rounded-lg px-3.5 py-3 text-sm font-medium ${isActive ? 'bg-brand-soft text-brand' : 'text-ink hover:bg-surface-low'}`}>{label}</NavLink>
              ))}
            </nav>
            <div className="mt-auto space-y-3 pt-8">
              {isAuthenticated && user ? (
                <>
                  <div className="flex items-center gap-3 rounded-xl bg-surface-low p-3">
                    <UserAvatar user={user} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">{getDisplayName(user)}</span>
                      <span className="block truncate text-xs text-ink-muted">@{user.username}</span>
                    </span>
                  </div>
                  <Button variant="subtle" className="w-full" onClick={() => { closeMenu(); logout(); }} leftIcon={<LogOut className="size-4" aria-hidden="true" />}>Log out</Button>
                </>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2">
                  <Button asChild variant="subtle"><AuthLink mode="login" onClick={openAuthFromMenu}>Sign in</AuthLink></Button>
                  <Button asChild><AuthLink mode="register" onClick={openAuthFromMenu}>Create account</AuthLink></Button>
                </div>
              )}
            </div>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
