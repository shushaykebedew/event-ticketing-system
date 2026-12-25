import { zodResolver } from '@hookform/resolvers/zod';
import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Toast } from '../../../components/ui/Toast';
import { ApiClientError } from '../../../lib/api/errors';
import { useAuth } from '../hooks/useAuth';
import {
  profileUpdateSchema,
  type ProfileUpdateFormValues,
} from '../schemas/authSchemas';

const ROLE_LABELS: Record<string, string> = {
  attendee: 'Attendee',
  organizer: 'Organizer',
  door_staff: 'Door Staff',
};

export function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileUpdateFormValues>({
    resolver: zodResolver(profileUpdateSchema),
    values: {
      email: user?.email ?? '',
      first_name: user?.first_name ?? '',
      last_name: user?.last_name ?? '',
    },
  });

  if (!user) {
    return null;
  }

  async function onSubmit(values: ProfileUpdateFormValues) {
    setFeedback(null);

    try {
      await updateProfile(values);
      setFeedback({
        variant: 'success',
        message: 'Profile updated successfully.',
      });
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.fieldErrors) {
          for (const [field, messages] of Object.entries(error.fieldErrors)) {
            if (
              field === 'email' ||
              field === 'first_name' ||
              field === 'last_name'
            ) {
              setError(field, { message: messages.join(' ') });
            }
          }
        }
        setFeedback({
          variant: 'danger',
          message: error.detail ?? error.message,
        });
        return;
      }

      setFeedback({
        variant: 'danger',
        message: 'Unable to update profile. Please try again.',
      });
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title="My Profile"
        description="View and update your account details."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="brand">
              {ROLE_LABELS[user.role] ?? user.role}
            </Badge>
            {user.is_staff ? <Badge variant="success">System Admin</Badge> : null}
          </div>
        }
      />

      {feedback ? (
        <Toast
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-ink">Account Details</h2>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-outline-variant text-sm">
            <div>
              <span className="block text-xs text-ink-muted">Username</span>
              <span className="font-medium text-ink">@{user.username}</span>
            </div>
            <div>
              <span className="block text-xs text-ink-muted">Assigned Role</span>
              <span className="font-mono text-xs text-ink">
                {user.role}
                {user.is_staff ? ' (admin)' : ''}
              </span>
            </div>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            <Input
              label="Email address"
              type="email"
              disabled={isSubmitting}
              error={errors.email?.message}
              {...register('email')}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="First name"
                disabled={isSubmitting}
                error={errors.first_name?.message}
                {...register('first_name')}
              />

              <Input
                label="Last name"
                disabled={isSubmitting}
                error={errors.last_name?.message}
                {...register('last_name')}
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  logout();
                  navigate('/', { replace: true });
                }}
                leftIcon={<LogOut className="w-4 h-4" aria-hidden="true" />}
              >
                Sign Out
              </Button>

              <Button type="submit" isLoading={isSubmitting}>
                Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
