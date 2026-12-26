import {
  Calendar,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  ShieldCheck,
  Ticket,
  User as UserIcon,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';

import { RouteMotion } from '../../components/motion/RouteMotion';
import { Badge } from '../../components/ui/Badge';
import { BrandMark } from '../../components/ui/BrandMark';
import { Button } from '../../components/ui/Button';
import { Dropdown, type DropdownItem } from '../../components/ui/Dropdown';
import { Sheet } from '../../components/ui/Sheet';
import { useAuth } from '../../features/auth/hooks/useAuth';
import type { UserRole } from '../../features/auth/types';
import { getRoleHomeRoute, ROLE_LABELS } from '../../features/auth/utils/roles';

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

const ROLE_NAV_ITEMS: Record<UserRole, readonly NavItem[]> = {
  attendee: [
    { label: 'Events', to: '/attendee/events', icon: Calendar },
    { label: 'My Tickets', to: '/attendee/tickets', icon: Ticket },
    { label: 'Profile', to: '/attendee/profile', icon: UserIcon },
  ],
  organizer: [
    {
      label: 'Dashboard',
      to: '/organizer/dashboard',
      icon: LayoutDashboard,
      end: true,
    },
    { label: 'My Events', to: '/organizer/events', icon: Calendar, end: true },
    { label: 'Tickets & Attendees', to: '/organizer/tickets', icon: Ticket },
    { label: 'Users & Staff', to: '/organizer/users', icon: Users },
    { label: 'Profile', to: '/organizer/profile', icon: UserIcon },
  ],
  door_staff: [
    { label: 'Check-in', to: '/door-staff/check-in', icon: QrCode },
    { label: 'Profile', to: '/door-staff/profile', icon: UserIcon },
  ],
};

const ROLE_PROFILE_ROUTES: Record<UserRole, string> = {
  attendee: '/attendee/profile',
  organizer: '/organizer/profile',
  door_staff: '/door-staff/profile',
};

function getNavItems(role: UserRole, isStaff: boolean): readonly NavItem[] {
  const base = ROLE_NAV_ITEMS[role];
  if (role === 'organizer' && isStaff) {
    return [
      ...base,
      {
        label: 'Purchases & Check-ins',
        to: '/organizer/operations',
        icon: ShieldCheck,
      },
    ];
  }
  return base;
}

export function AuthenticatedLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) {
    return null;
  }

  const navItems = getNavItems(user.role, user.is_staff);

  const accountMenuItems: DropdownItem[] = [
    {
      label: 'Profile',
      icon: <UserIcon className="w-4 h-4" aria-hidden="true" />,
      onSelect: () => navigate(ROLE_PROFILE_ROUTES[user.role]),
    },
    {
      label: 'Log out',
      icon: <LogOut className="w-4 h-4" aria-hidden="true" />,
      variant: 'danger',
      onSelect: () => {
        logout();
        navigate('/', { replace: true });
      },
    },
  ];

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'flex items-center gap-3 rounded-lg bg-brand-soft px-3 py-2 text-sm font-medium text-brand'
      : 'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:bg-surface-low hover:text-ink transition-colors duration-120';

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
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
      <Link
        to="/"
        onClick={() => setSidebarOpen(false)}
        className="block rounded-lg bg-surface-low px-3 py-3 text-xs font-medium text-ink-muted hover:text-ink"
      >
        Public Event Discovery
      </Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-ink antialiased flex">
      <aside className="hidden w-64 shrink-0 bg-surface-card lg:flex lg:flex-col lg:gap-6 lg:p-4">
        <Link to={getRoleHomeRoute(user.role)} className="px-2">
          <BrandMark />
        </Link>
        {sidebarNavigation}
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-surface-card shadow-xs px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sheet
              open={sidebarOpen}
              onOpenChange={setSidebarOpen}
              desktopBreakpoint={1024}
              title="Workspace navigation"
              header={<BrandMark />}
              trigger={
                <Button variant="ghost" size="icon" className="size-11 lg:hidden" aria-label="Open navigation menu">
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              }
            >
              {sidebarNavigation}
            </Sheet>
            <Badge variant="brand">{ROLE_LABELS[user.role]}</Badge>
          </div>

          <Dropdown
            trigger={
              <Button variant="subtle" className="px-3">
                <span className="max-w-[140px] truncate">{user.username}</span>
                <ChevronDown className="w-4 h-4 text-ink-muted" aria-hidden="true" />
              </Button>
            }
            items={accountMenuItems}
          />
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
