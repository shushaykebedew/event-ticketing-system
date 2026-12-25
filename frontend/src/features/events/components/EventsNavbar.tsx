import { ArrowUpRight, LogOut, Menu, Ticket, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';

import { useAuth } from '../../auth/hooks/useAuth';
import { getRoleHomeRoute } from '../../auth/utils/roles';

const ROLE_LABELS: Record<string, string> = {
  attendee: 'Attendee',
  organizer: 'Organizer',
  door_staff: 'Door Staff',
};

export function EventsNavbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    \`text-[13px] font-semibold transition-colors \${isActive ? 'text-brand' : 'text-ink-muted hover:text-ink'}\`;

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    \`block rounded-xl px-4 py-3 text-sm font-semibold transition-colors \${isActive ? 'bg-brand-soft text-brand' : 'text-ink-muted hover:bg-surface-low'}\`;

  function handleLogout() {
    logout();
    setMobileOpen(false);
    navigate('/', { replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between gap-5 px-5 sm:px-8">
        <div className="flex items-center gap-12">
          <Link to="/" className="inline-flex items-center gap-3 text-ink">
            <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-gradient-to-br from-[#896dff] to-[#5d3ce8] text-white shadow-[0_8px_18px_rgba(109,74,255,.25)]">
              <Ticket className="h-[19px] w-[19px]" strokeWidth={2.4} aria-hidden="true" />
            </span>
            <span className="font-display text-[21px] font-extrabold tracking-[-.06em]">Eventra<span className="text-brand">.</span></span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
            <NavLink to="/" end className={navLinkClass}>Discover</NavLink>
            <NavLink to="/events" className={navLinkClass}>Explore events</NavLink>
            {isAuthenticated && user?.role === 'attendee' ? (
              <NavLink to="/attendee/tickets" className={navLinkClass}>My tickets</NavLink>
            ) : null}
            {isAuthenticated && user && user.role !== 'attendee' ? (
              <NavLink to={getRoleHomeRoute(user.role)} className={navLinkClass}>
                {user.role === 'organizer' ? 'Organizer studio' : 'Gate console'}
              </NavLink>
            ) : null}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && user ? (
            <>
              <div className="mr-1 text-right">
                <p className="text-[13px] font-bold text-ink">{user.username}</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[.13em] text-ink-muted">{ROLE_LABELS[user.role] ?? user.role}</p>
              </div>
              <Link to={getRoleHomeRoute(user.role)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-soft px-4 text-[13px] font-bold text-brand transition-colors hover:bg-[#e7e1ff]">
                Workspace <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button type="button" onClick={handleLogout} aria-label="Log out" className="grid h-10 w-10 place-items-center rounded-xl border border-outline-variant text-ink-muted transition-colors hover:bg-surface-low hover:text-ink">
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="rounded-xl px-4 py-2.5 text-[13px] font-bold text-ink-muted transition-colors hover:bg-surface-low hover:text-ink">Sign in</Link>
              <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-[13px] font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-brand">
                Create account <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>

        <button type="button" onClick={() => setMobileOpen((prev) => !prev)} aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileOpen} className="grid h-10 w-10 place-items-center rounded-xl border border-outline-variant bg-white text-ink md:hidden">
          {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-outline-variant bg-white px-5 py-4 md:hidden">
          <nav aria-label="Mobile" className="space-y-1">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>Discover</NavLink>
            <NavLink to="/events" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>Explore events</NavLink>
            {isAuthenticated && user?.role === 'attendee' ? <NavLink to="/attendee/tickets" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>My tickets</NavLink> : null}
            {isAuthenticated && user && user.role !== 'attendee' ? <NavLink to={getRoleHomeRoute(user.role)} onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>{user.role === 'organizer' ? 'Organizer studio' : 'Gate console'}</NavLink> : null}
          </nav>
          <div className="mt-4 flex items-center gap-2 border-t border-outline-variant pt-4">
            {isAuthenticated && user ? (
              <>
                <span className="mr-auto text-xs font-semibold text-ink-muted">{user.username} · {ROLE_LABELS[user.role] ?? user.role}</span>
                <button type="button" onClick={handleLogout} className="rounded-xl border border-outline-variant px-4 py-2.5 text-xs font-bold text-ink">Log out</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 rounded-xl border border-outline-variant px-4 py-3 text-center text-sm font-bold text-ink">Sign in</Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1 rounded-xl bg-brand px-4 py-3 text-center text-sm font-bold text-white">Create account</Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
