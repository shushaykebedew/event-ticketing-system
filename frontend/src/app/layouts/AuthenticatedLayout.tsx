import {
  CalendarDays,
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  QrCode,
  Ticket,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';

import { Dropdown, type DropdownItem } from '../../components/ui/Dropdown';
import { useAuth } from '../../features/auth/hooks/useAuth';
import type { UserRole } from '../../features/auth/types';
import { getRoleHomeRoute } from '../../features/auth/utils/roles';

interface NavItem { label: string; to: string; icon: LucideIcon; end?: boolean; }
const ROLE_LABELS: Record<UserRole, string> = { attendee: 'Attendee', organizer: 'Organizer', door_staff: 'Door Staff' };
const ROLE_NAV_ITEMS: Record<UserRole, readonly NavItem[]> = {
  attendee: [
    { label: 'Discover events', to: '/attendee/events', icon: Compass },
    { label: 'My tickets', to: '/attendee/tickets', icon: Ticket },
    { label: 'Profile', to: '/attendee/profile', icon: UserRound },
  ],
  organizer: [
    { label: 'Overview', to: '/organizer/dashboard', icon: LayoutDashboard, end: true },
    { label: 'My events', to: '/organizer/events', icon: CalendarDays, end: true },
    { label: 'Create event', to: '/organizer/events/new', icon: Plus },
    { label: 'Profile', to: '/organizer/profile', icon: UserRound },
  ],
  door_staff: [
    { label: 'Live check-in', to: '/door-staff/check-in', icon: QrCode },
    { label: 'Profile', to: '/door-staff/profile', icon: UserRound },
  ],
};
const ROLE_PROFILE_ROUTES: Record<UserRole, string> = {
  attendee: '/attendee/profile', organizer: '/organizer/profile', door_staff: '/door-staff/profile',
};

export function AuthenticatedLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  if (!user) return null;

  const navItems = ROLE_NAV_ITEMS[user.role];
  const accountMenuItems: DropdownItem[] = [
    { label: 'Profile', icon: <UserRound className="h-4 w-4" aria-hidden="true" />, onSelect: () => navigate(ROLE_PROFILE_ROUTES[user.role]) },
    { label: 'Log out', icon: <LogOut className="h-4 w-4" aria-hidden="true" />, variant: 'danger', onSelect: () => { logout(); navigate('/', { replace: true }); } },
  ];
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    \`group flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-semibold transition-all \${isActive ? 'bg-brand text-white shadow-[0_8px_20px_rgba(109,74,255,.22)]' : 'text-ink-muted hover:bg-surface-low hover:text-ink'}\`;

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="px-6 pb-8 pt-7">
        <Link to={getRoleHomeRoute(user.role)} onClick={() => setSidebarOpen(false)} className="inline-flex items-center gap-3 text-ink">
          <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-gradient-to-br from-[#896dff] to-[#5d3ce8] text-white shadow-[0_8px_18px_rgba(109,74,255,.25)]">
            <Ticket className="h-[19px] w-[19px]" strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span className="font-display text-[21px] font-extrabold tracking-[-.06em]">Eventra<span className="text-brand">.</span></span>
        </Link>
      </div>
      <div className="px-5">
        <p className="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[.16em] text-[#aaa8b8]">Workspace</p>
        <nav aria-label="Workspace navigation" className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setSidebarOpen(false)} className={navLinkClass}>
              <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>;
          })}
        </nav>
      </div>
      <div className="mt-auto px-5 pb-6">
        <Link to="/" onClick={() => setSidebarOpen(false)} className="flex items-center gap-3 rounded-xl border border-outline-variant bg-surface p-3 text-xs font-semibold text-ink-muted transition-colors hover:border-brand/30 hover:text-brand">
          <Compass className="h-4 w-4" aria-hidden="true" /> Explore public events
        </Link>
        <div className="mt-5 flex items-center gap-3 border-t border-outline-variant px-2 pt-5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-extrabold uppercase text-brand">{user.username.slice(0, 2)}</div>
          <div className="min-w-0"><p className="truncate text-xs font-bold text-ink">{user.username}</p><p className="mt-0.5 text-[10px] font-medium text-ink-muted">{ROLE_LABELS[user.role]}</p></div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-ink antialiased lg:flex">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-outline-variant/80 bg-white lg:block">{sidebarContent}</aside>
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} className="absolute inset-0 bg-[#17152b]/50 backdrop-blur-sm" />
          <aside className="relative z-10 h-full w-[280px] max-w-[85vw] bg-white shadow-2xl">
            <div className="absolute right-3 top-3 z-10"><button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar" className="grid h-9 w-9 place-items-center rounded-xl bg-surface-low text-ink"><X className="h-4 w-4" aria-hidden="true" /></button></div>
            {sidebarContent}
          </aside>
        </div>
      ) : null}
      <div className="min-w-0 flex-1 lg:ml-[260px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-outline-variant/80 bg-white/90 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation menu" className="grid h-10 w-10 place-items-center rounded-xl border border-outline-variant text-ink lg:hidden"><Menu className="h-4 w-4" aria-hidden="true" /></button>
            <div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-ink-muted">Eventra workspace</p><p className="mt-0.5 text-sm font-bold text-ink">{ROLE_LABELS[user.role]} portal</p></div>
          </div>
          <Dropdown trigger={<button type="button" className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline-variant bg-white px-3 text-xs font-bold text-ink transition-colors hover:bg-surface"><span className="grid h-7 w-7 place-items-center rounded-full bg-brand-soft text-[10px] font-extrabold uppercase text-brand">{user.username.slice(0, 2)}</span><span className="max-w-[120px] truncate">{user.username}</span><ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden="true" /></button>} items={accountMenuItems} />
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
