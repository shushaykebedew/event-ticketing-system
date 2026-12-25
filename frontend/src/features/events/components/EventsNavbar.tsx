import { LogOut, Menu, Ticket, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

import { useAuth } from '../../auth/hooks/useAuth';
import type { UserRole } from '../../auth/types';
import { getRoleHomeRoute, ROLE_LABELS } from '../../auth/utils/roles';

const WORKSPACE_LINKS: Record<UserRole, { to: string; label: string }> = {
  attendee: { to: '/attendee/tickets', label: 'My Tickets' },
  organizer: {
    to: getRoleHomeRoute('organizer'),
    label: 'Organizer Workspace',
  },
  door_staff: {
    to: getRoleHomeRoute('door_staff'),
    label: 'Door Staff Console',
  },
};

export function EventsNavbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const workspace = user ? WORKSPACE_LINKS[user.role] : null;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'text-sm font-medium text-brand border-b-2 border-brand py-5'
      : 'text-sm font-medium text-ink-muted hover:text-ink py-5 transition-colors duration-120';

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'block rounded-lg bg-brand-soft px-3 py-2 text-sm font-medium text-brand'
      : 'block rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:bg-surface-low hover:text-ink';

  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <div className="flex items-center gap-10">
          <Link to="/" className="flex items-center gap-2.5 text-ink">
            <span className="w-8 h-8 rounded-lg bg-navy text-white flex items-center justify-center">
              <Ticket className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight">
              Eventra
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
            <NavLink to="/" end className={navLinkClass}>
              Discover
            </NavLink>
            <NavLink to="/events" className={navLinkClass}>
              Browse Events
            </NavLink>
            {workspace ? (
              <NavLink to={workspace.to} className={navLinkClass}>
                {workspace.label}
              </NavLink>
            ) : null}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated && user ? (
            <>
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-ink">{user.username}</span>
                <span className="rounded-full bg-surface-low border border-outline-variant px-2.5 py-0.5 text-xs font-medium text-ink-muted">
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-card px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-low transition-colors duration-120 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Log out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-low transition-colors duration-120"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover text-sm font-medium transition-colors duration-120"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="md:hidden inline-flex items-center justify-center rounded-lg border border-outline-variant bg-surface-card p-2 text-ink hover:bg-surface-low"
        >
          {mobileOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen ? (
        <div className="md:hidden border-t border-outline-variant bg-surface-card px-4 py-4 space-y-3">
          <nav aria-label="Mobile" className="space-y-1">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className={mobileNavLinkClass}
            >
              Discover
            </NavLink>
            <NavLink
              to="/events"
              onClick={() => setMobileOpen(false)}
              className={mobileNavLinkClass}
            >
              Browse Events
            </NavLink>
            {workspace ? (
              <NavLink
                to={workspace.to}
                onClick={() => setMobileOpen(false)}
                className={mobileNavLinkClass}
              >
                {workspace.label}
              </NavLink>
            ) : null}
          </nav>

          <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3">
            {isAuthenticated && user ? (
              <>
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium text-ink">{user.username}</span>
                  <span className="rounded-full bg-surface-low px-2 py-0.5 text-xs text-ink-muted">
                    {ROLE_LABELS[user.role]}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Log out</span>
                </button>
              </>
            ) : (
              <div className="flex w-full items-center gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2 rounded-lg border border-outline-variant text-sm font-medium text-ink hover:bg-surface-low"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
