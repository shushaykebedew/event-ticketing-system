import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { applyServerErrors } from '../../../lib/formErrors';
import { UserAvatar } from '../components/UserAvatar';
import { useAuth } from '../hooks/useAuth';
import {
  profileUpdateSchema,
  type ProfileUpdateFormValues,
} from '../schemas/authSchemas';
import { getDisplayName } from '../utils/displayName';
import { ROLE_LABELS } from '../utils/roles';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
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
      const message = applyServerErrors(
        error,
        ['email', 'first_name', 'last_name'],
        setError,
        'Unable to update profile. Please try again.',
      );
      if (message) {
        setFeedback({ variant: 'danger', message });
      }
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Profile Settings"
        description="Manage your personal information and account details."
      />

      {feedback ? (
        <Toast
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <Card className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant bg-surface-low/60 px-6 py-5">
          <div className="flex items-center gap-4 min-w-0">
            <UserAvatar user={user} className="size-14 text-base shrink-0" />
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-ink truncate">
                {getDisplayName(user)}
              </h2>
              <p className="text-sm text-ink-muted truncate">
                @{user.username}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ROLE_LABELS[user.role]}</span>
            </Badge>
            {user.is_staff ? (
              <Badge variant="success">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>System Admin</span>
              </Badge>
            ) : null}
          </div>
        </div>

        <CardContent className="p-6">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5"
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

            <div className="pt-4 border-t border-outline-variant/60 flex justify-end">
              <Button
                type="submit"
                isLoading={isSubmitting}
                disabled={!isDirty}
              >
                Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
