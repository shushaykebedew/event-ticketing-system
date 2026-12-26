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

      <Card className="overflow-hidden rounded-3xl shadow-xl shadow-slate-900/10">
        <div className="stage flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-6 sm:px-8">
          <div className="flex items-center gap-4 min-w-0">
            <UserAvatar
              user={user}
              className="size-16 text-lg shrink-0 ring-2 ring-white/25 ring-offset-0"
            />
            <div className="min-w-0 space-y-0.5">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c4b8ff]">
                Account Profile
              </span>
              <h2 className="text-xl font-bold text-white truncate">
                {getDisplayName(user)}
              </h2>
              <p className="text-sm text-slate-300 truncate">
                @{user.username}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="brand"
              className="border border-white/15 bg-white/10 text-white"
            >
              <UserCheck className="w-3.5 h-3.5 text-indigo-300" aria-hidden="true" />
              <span>{ROLE_LABELS[user.role]}</span>
            </Badge>
            {user.is_staff ? (
              <Badge
                variant="success"
                className="border border-emerald-400/25 bg-emerald-500/20 text-emerald-200"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>System Admin</span>
              </Badge>
            ) : null}
          </div>
        </div>

        <CardContent className="p-6 sm:p-8">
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

            <div className="pt-4 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-ink-muted">
                Username and role are managed by system administrators.
              </p>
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
