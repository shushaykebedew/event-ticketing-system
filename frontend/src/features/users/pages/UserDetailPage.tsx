import {
  ArrowLeft,
  CalendarDays,
  Mail,
  Shield,
  Trash2,
  User,
  UserCog,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Badge, type BadgeVariant } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../../components/ui/Card';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { DetailItem, DetailList } from '../../../components/ui/DetailList';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { useAuth } from '../../auth/hooks/useAuth';
import type { UserRole } from '../../auth/types';
import { ROLE_LABELS } from '../../auth/utils/roles';
import { formatEventDate } from '../../events/utils/formatters';
import { EditUserModal } from '../components/EditUserModal';
import { useDeleteUser, useUser } from '../hooks/useUsers';
import type { ManagedUser } from '../types';

const ROLE_BADGE: Record<UserRole, BadgeVariant> = {
  attendee: 'neutral',
  organizer: 'brand',
  door_staff: 'warning',
};

const ROLE_DESCRIPTION: Record<UserRole, string> = {
  attendee: 'Can browse public events, purchase tickets, and view QR passes.',
  organizer: 'Can create and manage events, assign door staff, and view event tickets.',
  door_staff: 'Can scan and validate attendee tickets for assigned events.',
};

function getFullName(user: ManagedUser): string {
  return [user.first_name, user.last_name].filter(Boolean).join(' ');
}

export function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const parsedId = userId ? Number(userId) : NaN;
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const isSystemAdmin = Boolean(currentUser?.is_staff);

  const {
    data: managedUser,
    isLoading,
    isError,
    error,
    refetch,
  } = useUser(Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined);
  const deleteUser = useDeleteUser();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const backLabel = isSystemAdmin ? 'Back to Users & Roles' : 'Back to Door Staff';

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-44" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardContent className="space-y-4">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3">
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isError || !managedUser) {
    return (
      <div className="space-y-6">
        <Link
          to="/organizer/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
        <ErrorState
          title="Unable to load user"
          message={
            error?.message ??
            'The user account could not be found or you do not have permission to view it.'
          }
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const name = getFullName(managedUser);
  const isSelf = managedUser.id === currentUser?.id;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/organizer/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
      </div>

      {feedback ? (
        <Toast
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-brand/10 text-brand flex items-center justify-center shrink-0">
            <User className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl truncate">
                {name || `@${managedUser.username}`}
              </h1>
              <Badge variant={managedUser.is_active ? 'success' : 'danger'}>
                {managedUser.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <p className="text-sm text-ink-muted">
              @{managedUser.username} · User #{managedUser.id}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditOpen(true)}
            leftIcon={<UserCog className="w-4 h-4" aria-hidden="true" />}
          >
            Edit User
          </Button>
          {!isSelf ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              leftIcon={<Trash2 className="w-4 h-4" aria-hidden="true" />}
            >
              Delete User
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <h2 className="text-base font-semibold text-ink">Account Profile</h2>
          </CardHeader>
          <CardContent>
            <DetailList>
              <DetailItem label="User ID">#{managedUser.id}</DetailItem>
              <DetailItem label="Username">@{managedUser.username}</DetailItem>
              <DetailItem label="First Name">
                {managedUser.first_name || '—'}
              </DetailItem>
              <DetailItem label="Last Name">
                {managedUser.last_name || '—'}
              </DetailItem>
              <DetailItem label="Email Address" wide>
                <span className="inline-flex items-center gap-1.5 break-all">
                  <Mail className="w-3.5 h-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                  <span>{managedUser.email}</span>
                </span>
              </DetailItem>
              <DetailItem label="Date Joined" wide>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                  <span>{formatEventDate(managedUser.date_joined)}</span>
                </span>
              </DetailItem>
            </DetailList>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-brand" aria-hidden="true" />
              <h2 className="text-base font-semibold text-ink">
                Role &amp; Permissions
              </h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={ROLE_BADGE[managedUser.role]}>
                {ROLE_LABELS[managedUser.role]}
              </Badge>
              {managedUser.is_staff ? (
                <Badge variant="success">
                  <Shield className="w-3 h-3" aria-hidden="true" />
                  <span>System Admin</span>
                </Badge>
              ) : null}
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">
              {ROLE_DESCRIPTION[managedUser.role]}
            </p>
            {managedUser.is_staff ? (
              <div className="rounded-lg border border-outline-variant bg-surface-low p-3 text-xs text-ink-muted">
                This account has full platform administration privileges across all events, users, purchases, and check-ins.
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {editOpen ? (
        <EditUserModal
          user={managedUser}
          isSystemAdmin={isSystemAdmin}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => {
            setEditOpen(false);
            setFeedback({
              variant: 'success',
              message: `Updated user "@${updated.username}".`,
            });
          }}
        />
      ) : null}

      {deleteOpen ? (
        <ConfirmDialog
          title="Delete user account?"
          description={`Are you sure you want to permanently delete @${managedUser.username} (${managedUser.email})?`}
          confirmLabel="Delete User"
          successMessage={`Deleted user "@${managedUser.username}".`}
          onConfirm={async () => {
            await deleteUser.mutateAsync(managedUser.id);
            navigate('/organizer/users', { replace: true });
          }}
          onClose={() => setDeleteOpen(false)}
          onResult={setFeedback}
        />
      ) : null}
    </div>
  );
}
