import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types';
import { getRoleHomeRoute } from '../utils/roles';

interface ProtectedRouteProps {
  allowedRoles: readonly UserRole[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <LoadingSpinner label="Restoring session..." className="min-h-[60vh]" />
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomeRoute(user.role)} replace />;
  }

  return <Outlet />;
}
