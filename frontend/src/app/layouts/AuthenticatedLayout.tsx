import {
  Calendar,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  QrCode,
  ShieldCheck,
  Ticket,
  User as UserIcon,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';

import { Badge } from '../../components/ui/Badge';
import { Dropdown, type DropdownItem } from '../../components/ui/Dropdown';
import { useAuth } from '../../features/auth/hooks/useAuth';
import type { UserRole } from '../../features/auth/types';
import { getRoleHomeRoute } from '../../features/auth/utils/roles';

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

const ROLE_LABELS: Record<UserRole, string> = {
  attendee: 'Attendee',
  organizer: 'Organizer',
  door_staff: 'Door Staff',
};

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
    {
      label: 'Create Event',
      to: '/organizer/events/new',
      icon: PlusCircle,
    },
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

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <Link
          to={getRoleHomeRoute(user.role)}
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-2.5 px-2 text-ink"
        >
          <span className="w-8 h-8 rounded-lg bg-navy text-white flex items-center justify-center">
            <Ticket className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Eventra</span>
        </Link>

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
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-outline-variant pt-4 space-y-3">
        <Link
          to="/"
          onClick={() => setSidebarOpen(false)}
          className="block rounded-lg px-3 py-2 text-xs font-medium text-ink-muted hover:bg-surface-low hover:text-ink"
        >
          Public Event Discovery
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-ink antialiased flex">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-outline-variant bg-surface-card">
        {sidebarContent}
      </aside>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-navy/50"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-surface-card border-r border-outline-variant h-full">
            <div className="flex justify-end p-2 lg:hidden">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-low hover:text-ink"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-outline-variant bg-surface-card px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg border border-outline-variant p-2 text-ink hover:bg-surface-low"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
            <Badge variant="brand">{ROLE_LABELS[user.role]}</Badge>
          </div>

          <Dropdown
            trigger={
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-card px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-low transition-colors duration-120 cursor-pointer"
              >
                <span className="max-w-[140px] truncate">{user.username}</span>
                <ChevronDown
                  className="w-4 h-4 text-ink-muted"
                  aria-hidden="true"
                />
              </button>
            }
            items={accountMenuItems}
          />
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
