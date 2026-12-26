import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { BrandMark } from '../../../components/ui/BrandMark';
import { AuthLink } from '../../auth/components/AuthLink';
import { useAuth } from '../../auth/hooks/useAuth';
import { getRoleHomeRoute } from '../../auth/utils/roles';

export function EventsFooter() {
  const { user, isAuthenticated, logout } = useAuth();
  const year = new Date().getFullYear();

  const isAttendee = isAuthenticated && user?.role === 'attendee';
  const isOrganizer = isAuthenticated && user?.role === 'organizer';
  const isDoorStaff = isAuthenticated && user?.role === 'door_staff';

  return (
    <footer className="relative overflow-hidden border-t border-slate-800 bg-[#090e1a] text-slate-300">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-6">
            <BrandMark />
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              Modern event ticketing, instant QR passes, and single-use gate
              verification built for live venues, organizers, and attendees.
            </p>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Discover
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/"
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  Featured Events
                </Link>
              </li>
              <li>
                <Link
                  to={isAttendee ? '/attendee/events' : '/events'}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  Browse All Events
                </Link>
              </li>
              {isAttendee ? (
                <li>
                  <Link
                    to="/attendee/tickets"
                    className="text-slate-300 transition-colors hover:text-white"
                  >
                    My Tickets
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Account
            </h2>
            <ul className="space-y-2.5 text-sm">
              {isAuthenticated && user ? (
                <>
                  <li>
                    <Link
                      to={getRoleHomeRoute(user.role)}
                      className="inline-flex items-center gap-1 font-medium text-indigo-300 transition-colors hover:text-indigo-200"
                    >
                      <span>
                        {isOrganizer
                          ? 'Organizer Studio'
                          : isDoorStaff
                            ? 'Gate Check-In Console'
                            : 'Attendee Events'}
                      </span>
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={
                        isOrganizer
                          ? '/organizer/profile'
                          : isDoorStaff
                            ? '/door-staff/profile'
                            : '/attendee/profile'
                      }
                      className="text-slate-300 transition-colors hover:text-white"
                    >
                      Profile Settings
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={logout}
                      className="text-slate-300 transition-colors hover:text-white cursor-pointer"
                    >
                      Log out
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <AuthLink
                      mode="login"
                      className="text-slate-300 transition-colors hover:text-white"
                    >
                      Sign In
                    </AuthLink>
                  </li>
                  <li>
                    <AuthLink
                      mode="register"
                      className="inline-flex items-center gap-1 font-medium text-indigo-300 transition-colors hover:text-indigo-200"
                    >
                      <span>Create Account</span>
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </AuthLink>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; {year} Event Ticketing System (ETS). All rights reserved.</p>
          <p>Server-authoritative ticketing &amp; single-use QR admission.</p>
        </div>
      </div>
    </footer>
  );
}
