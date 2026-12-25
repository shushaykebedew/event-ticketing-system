import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import type { AuthLocationState } from '../types';
import { getRoleHomeRoute, isPathAllowedForRole } from '../utils/roles';

/**
 * Keeps signed-in users off the sign-in pages.
 *
 * This is also what moves someone on after they sign in: back to the page that
 * asked them to, when their role may see it, otherwise to their workspace.
 */
export function PublicOnlyRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingSpinner className="min-h-[60vh]" />;
  }

  if (user) {
    const from = (location.state as AuthLocationState | null)?.from;
    const target =
      from && isPathAllowedForRole(from.pathname, user.role)
        ? `${from.pathname}${from.search}${from.hash}`
        : getRoleHomeRoute(user.role);
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
