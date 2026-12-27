import type { UserRole } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  attendee: 'Attendee',
  organizer: 'Organizer',
  door_staff: 'Door Staff',
};

const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  attendee: '/attendee/events',
  organizer: '/organizer/dashboard',
  door_staff: '/door-staff/check-in',
};

export const ROLE_PROFILE_ROUTES: Record<UserRole, string> = {
  attendee: '/attendee/profile',
  organizer: '/organizer/profile',
  door_staff: '/door-staff/profile',
};

const ROLE_ROUTE_PREFIXES: Record<UserRole, string> = {
  attendee: '/attendee',
  organizer: '/organizer',
  door_staff: '/door-staff',
};

export function getRoleHomeRoute(role: UserRole): string {
  return ROLE_HOME_ROUTES[role];
}

function isWithin(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** True for public pages and for the role's own workspace. */
export function isPathAllowedForRole(
  pathname: string,
  role: UserRole,
): boolean {
  return Object.entries(ROLE_ROUTE_PREFIXES).every(
    ([owner, prefix]) => owner === role || !isWithin(pathname, prefix),
  );
}
