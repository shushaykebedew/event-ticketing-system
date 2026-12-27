import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanLine,
  ShieldCheck,
  Ticket,
  UserCheck,
  User as UserIcon,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';

import { RouteMotion } from '../../components/motion/RouteMotion';
import { BrandMark } from '../../components/ui/BrandMark';
import { Button } from '../../components/ui/Button';
import { Dropdown } from '../../components/ui/Dropdown';
import { Sheet } from '../../components/ui/Sheet';
import { UserAvatar } from '../../features/auth/components/UserAvatar';
import { UserCard } from '../../features/auth/components/UserCard';
import { EventsFooter } from '../../features/events/components/EventsFooter';
import { useAuth } from '../../features/auth/hooks/useAuth';
import type { UserRole } from '../../features/auth/types';
import { getDisplayName } from '../../features/auth/utils/displayName';
import {
  getRoleHomeRoute,
  ROLE_LABELS,
  ROLE_PROFILE_ROUTES,
} from '../../features/auth/utils/roles';

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

function getSidebarNavItems(isStaff: boolean): readonly NavItem[] {
  if (isStaff) {
    return [
      {
        label: 'Overview',
        to: '/organizer/dashboard',
        icon: LayoutDashboard,
        end: true,
      },
      { label: 'All Events', to: '/organizer/events', icon: CalendarDays },
      {
        label: 'Tickets & Attendees',
        to: '/organizer/tickets',
        icon: Ticket,
      },
      { label: 'Users & Roles', to: '/organizer/users', icon: Users },
      {
        label: 'Purchases & Check-ins',
        to: '/organizer/operations',
        icon: ShieldCheck,
      },
    ];
  }

  return [
    {
      label: 'Overview',
      to: '/organizer/dashboard',
      icon: LayoutDashboard,
      end: true,
    },
    { label: 'My Events', to: '/organizer/events', icon: CalendarDays },
    { label: 'Tickets & Attendees', to: '/organizer/tickets', icon: Ticket },
    { label: 'Door Staff', to: '/organizer/users', icon: UserCheck },
  ];
}

function getTopNavItems(role: UserRole): readonly NavItem[] {
  if (role === 'door_staff') {
    return [
      { label: 'Gate Check-In', to: '/door-staff/check-in', icon: ScanLine },
      { label: 'Public Events', to: '/', icon: Compass, end: true },
    ];
  }

  return [
    { label: 'Discover', to: '/', icon: Compass, end: true },
    { label: 'Browse Events', to: '/attendee/events', icon: CalendarDays },
    { label: 'My Tickets', to: '/attendee/tickets', icon: Ticket },
  ];
}

export function AuthenticatedLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [navOpen, setNavOpen] = useState(false);

  if (!user) {
    return null;
  }

  const useSidebar = user.role === 'organizer';
  const roleBadgeLabel = user.is_staff ? 'System Admin' : ROLE_LABELS[user.role];

  if (!useSidebar) {
    const topNavItems = getTopNavItems(user.role);

    return (
      <div className="min-h-screen bg-surface text-ink antialiased flex flex-col">
        <header className="sticky top-0 z-30 border-b border-outline-variant/60 bg-surface-card/90 shadow-xs backdrop-blur-lg">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 md:h-[72px]">
            <Link
              to={getRoleHomeRoute(user.role)}
              onClick={() => setNavOpen(false)}
              className="flex shrink-0 items-center gap-2.5 text-ink"
            >
              <BrandMark />
            </Link>

            <nav
              aria-label="Workspace navigation"
              className="hidden items-center gap-1 rounded-full border border-outline-variant/60 bg-surface-low/90 p-1 md:flex"
            >
              {topNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-all duration-150 lg:px-4 ${
                        isActive
                          ? 'bg-surface-card text-brand shadow-xs'
                          : 'text-ink-muted hover:text-ink'
                      }`
                    }
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="hidden items-center gap-3 md:flex">
              <Dropdown
                trigger={
                  <button
                    type="button"
                    aria-label={`Account menu for ${getDisplayName(user)}`}
                    className="group flex items-center gap-2.5 rounded-full border border-outline-variant bg-surface-card py-1 pl-1 pr-3 shadow-2xs transition-colors hover:bg-surface-low cursor-pointer"
                  >
                    <UserAvatar
                      user={user}
                      className="size-8 text-xs ring-0 ring-offset-0"
                    />
                    <span className="hidden max-w-36 truncate text-sm font-semibold text-ink lg:block">
                      {getDisplayName(user)}
                    </span>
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
                  {
                    label: 'Profile settings',
                    icon: <UserIcon className="size-4" aria-hidden="true" />,
                    onSelect: () => navigate(ROLE_PROFILE_ROUTES[user.role]),
                  },
                  {
                    label: 'Log out',
                    icon: <LogOut className="size-4" aria-hidden="true" />,
                    variant: 'danger',
                    separator: true,
                    onSelect: () => {
                      logout();
                      navigate('/', { replace: true });
                    },
                  },
                ]}
              />
            </div>

            <div className="flex items-center md:hidden">
              <Sheet
                open={navOpen}
                onOpenChange={setNavOpen}
                desktopBreakpoint={768}
                title="Workspace navigation"
                header={
                  <div className="flex items-center gap-2.5">
                    <BrandMark />
                    <span className="rounded-full border border-indigo-400/25 bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-indigo-200">
                      {roleBadgeLabel}
                    </span>
                  </div>
                }
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    aria-label="Open navigation menu"
                  >
                    <Menu className="size-5" aria-hidden="true" />
                  </Button>
                }
              >
                <nav aria-label="Mobile" className="space-y-1">
                  {topNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setNavOpen(false)}
                        className={({ isActive }) =>
                          isActive
                            ? 'flex items-center gap-3 rounded-xl bg-brand-soft px-3.5 py-2.5 text-sm font-semibold text-brand'
                            : 'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-muted hover:bg-surface-low hover:text-ink'
                        }
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </nav>

                <div className="mt-auto pt-6">
                  <UserCard
                    user={user}
                    profileTo={ROLE_PROFILE_ROUTES[user.role]}
                    onNavigate={() => setNavOpen(false)}
                    onLogout={() => {
                      logout();
                      navigate('/', { replace: true });
                    }}
                  />
                </div>
              </Sheet>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          <RouteMotion>
            <Outlet />
          </RouteMotion>
        </main>
        {user.role === 'attendee' ? <EventsFooter /> : null}
      </div>
    );
  }

  const navItems = getSidebarNavItems(user.is_staff);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'group relative flex items-center gap-3 rounded-xl bg-indigo-500/15 px-3.5 py-2.5 text-sm font-semibold text-white ring-1 ring-indigo-400/25 before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-indigo-400'
      : 'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 hover:bg-white/[0.05] hover:text-slate-100 transition-colors duration-150';

  const sidebarNavigation = (
    <div className="flex flex-1 flex-col justify-between gap-6">
      <nav aria-label="Workspace navigation" className="space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setNavOpen(false)}
              className={navLinkClass}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`size-4 shrink-0 transition-colors duration-150 ${
                      isActive ? 'text-indigo-300' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-3 pt-4 border-t border-slate-800/90">
        <Link
          to="/"
          onClick={() => setNavOpen(false)}
          className="group flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:bg-slate-800/80 hover:text-white transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <Compass className="size-4 shrink-0 text-indigo-400" aria-hidden="true" />
            <span>Public Event Discovery</span>
          </span>
          <ArrowUpRight className="size-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-300" aria-hidden="true" />
        </Link>
        <UserCard
          user={user}
          profileTo={ROLE_PROFILE_ROUTES[user.role]}
          onNavigate={() => setNavOpen(false)}
          onLogout={() => {
            logout();
            navigate('/', { replace: true });
          }}
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-ink antialiased flex">
      <aside className="theme-ink hidden w-68 shrink-0 border-r border-slate-800/90 bg-surface-card bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.14),transparent_55%)] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-5 lg:overflow-y-auto lg:p-4">
        <div className="flex items-center justify-between gap-2 px-2 pb-4 border-b border-slate-800/90">
          <Link to={getRoleHomeRoute(user.role)}>
            <BrandMark />
          </Link>
          <span className="rounded-full border border-indigo-400/25 bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-indigo-200">
            {roleBadgeLabel}
          </span>
        </div>
        {sidebarNavigation}
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-outline-variant/60 bg-surface-card px-4 shadow-xs sm:px-6 lg:hidden">
          <Link to={getRoleHomeRoute(user.role)}>
            <BrandMark />
          </Link>
          <Sheet
            open={navOpen}
            onOpenChange={setNavOpen}
            desktopBreakpoint={1024}
            title="Workspace navigation"
            className="theme-ink"
            header={
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="rounded-full border border-indigo-400/25 bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-indigo-200">
                  {roleBadgeLabel}
                </span>
              </div>
            }
            trigger={
              <Button
                variant="ghost"
                size="icon"
                className="size-11"
                aria-label="Open navigation menu"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            }
          >
            {sidebarNavigation}
          </Sheet>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          <RouteMotion>
            <Outlet />
          </RouteMotion>
        </main>
      </div>
    </div>
  );
}
