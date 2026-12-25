import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Toast } from '../../../components/ui/Toast';
import { applyServerErrors } from '../../../lib/formErrors';
import { AuthCard } from '../components/AuthCard';
import { PasswordToggle } from '../components/PasswordToggle';
import { useAuth } from '../hooks/useAuth';
import { loginSchema, type LoginFormValues } from '../schemas/authSchemas';
import type { AuthLocationState } from '../types';

export function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const state = location.state as AuthLocationState | null;
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setFormError(null);

    try {
      // PublicOnlyRoute redirects once the user is set.
      await login(values);
    } catch (error) {
      setFormError(
        applyServerErrors(
          error,
          ['username', 'password'],
          setError,
          'Unable to sign in. Please try again.',
        ),
      );
    }
  }

  return (
    <AuthCard
      title="Sign in to Eventra"
      description="Access your tickets, organizer workspace, or gate console."
      footnote="Protected by Eventra Session Security"
    >
      {state?.registered ? (
        <Toast
          variant="success"
          message="Account created successfully. Sign in to continue."
        />
      ) : null}

      {formError ? <Toast variant="danger" message={formError} /> : null}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <Input
          label="Username"
          autoComplete="username"
          placeholder="Enter your username"
          disabled={isSubmitting}
          error={errors.username?.message}
          {...register('username')}
        />
        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="Enter your password"
          disabled={isSubmitting}
          error={errors.password?.message}
          trailing={
            <PasswordToggle
              visible={showPassword}
              onToggle={() => setShowPassword((previous) => !previous)}
            />
          }
          {...register('password')}
        />
        <Button
          type="submit"
          size="lg"
          isLoading={isSubmitting}
          className="w-full mt-2"
        >
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>

      <p className="text-[13px] text-ink-muted text-center pt-3 border-t border-outline-variant">
        New to Eventra?{' '}
        <Link
          to="/register"
          state={state}
          className="text-xs font-medium text-brand hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
