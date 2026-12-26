import {
  Calendar,
  Compass,
  LayoutDashboard,
  Menu,
  QrCode,
  ShieldCheck,
  Ticket,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';

import { RouteMotion } from '../../components/motion/RouteMotion';
import { Badge } from '../../components/ui/Badge';
import { BrandMark } from '../../components/ui/BrandMark';
import { Button } from '../../components/ui/Button';
import { Sheet } from '../../components/ui/Sheet';
import { UserCard } from '../../features/auth/components/UserCard';
import { useAuth } from '../../features/auth/hooks/useAuth';
import type { UserRole } from '../../features/auth/types';
import { getRoleHomeRoute, ROLE_LABELS } from '../../features/auth/utils/roles';

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

const ROLE_PROFILE_ROUTES: Record<UserRole, string> = {
  attendee: '/attendee/profile',
  organizer: '/organizer/profile',
  door_staff: '/door-staff/profile',
};

function getNavItems(role: UserRole, isStaff: boolean): readonly NavItem[] {
  if (role === 'attendee') {
    return [
      { label: 'Browse Events', to: '/attendee/events', icon: Calendar },
      { label: 'My Tickets', to: '/attendee/tickets', icon: Ticket },
    ];
  }

  if (role === 'door_staff') {
    return [
      { label: 'Gate Check-In', to: '/door-staff/check-in', icon: QrCode },
    ];
  }

  if (isStaff) {
    return [
      {
        label: 'Overview',
        to: '/organizer/dashboard',
        icon: LayoutDashboard,
        end: true,
      },
      { label: 'All Events', to: '/organizer/events', icon: Calendar },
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
    { label: 'My Events', to: '/organizer/events', icon: Calendar },
    { label: 'Tickets & Attendees', to: '/organizer/tickets', icon: Ticket },
    { label: 'Door Staff', to: '/organizer/users', icon: Users },
  ];
}

export function AuthenticatedLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) {
    return null;
  }

  const navItems = getNavItems(user.role, user.is_staff);
  const roleBadgeLabel = user.is_staff ? 'System Admin' : ROLE_LABELS[user.role];

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'group flex items-center gap-3 rounded-xl bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_8px_20px_-10px_rgb(91_67_214/0.85)]'
      : 'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-muted hover:bg-surface-low hover:text-ink transition-colors duration-150';

  const sidebarNavigation = (
    <div className="flex flex-1 flex-col justify-between gap-6">
      <nav aria-label="Workspace navigation" className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={navLinkClass}
            >
              <Icon
                className="size-4 shrink-0 transition-transform duration-150 group-hover:scale-105"
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-3 pt-4 border-t border-outline-variant/60">
        <Link
          to="/"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-2.5 rounded-xl border border-outline-variant/70 bg-surface-low/60 px-3.5 py-2.5 text-xs font-medium text-ink-muted hover:bg-surface-low hover:text-ink transition-colors"
        >
          <Compass className="size-4 shrink-0 text-brand" aria-hidden="true" />
          <span>Public Event Discovery</span>
        </Link>
        <UserCard
          user={user}
          profileTo={ROLE_PROFILE_ROUTES[user.role]}
          onNavigate={() => setSidebarOpen(false)}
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
      <aside className="theme-ink hidden w-68 shrink-0 border-r border-outline-variant/60 bg-surface-card lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-5 lg:overflow-y-auto lg:p-4">
        <div className="flex items-center justify-between gap-2 px-2 pb-4 border-b border-outline-variant/60">
          <Link to={getRoleHomeRoute(user.role)}>
            <BrandMark />
          </Link>
          <Badge variant="neutral" className="text-[10px]">
            {roleBadgeLabel}
          </Badge>
        </div>
        {sidebarNavigation}
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-outline-variant/60 bg-surface-card px-4 shadow-xs sm:px-6 lg:hidden">
          <Link to={getRoleHomeRoute(user.role)}>
            <BrandMark />
          </Link>
          <Sheet
            open={sidebarOpen}
            onOpenChange={setSidebarOpen}
            desktopBreakpoint={1024}
            title="Workspace navigation"
            className="theme-ink"
            header={
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <Badge variant="neutral" className="text-[10px]">
                  {roleBadgeLabel}
                </Badge>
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
