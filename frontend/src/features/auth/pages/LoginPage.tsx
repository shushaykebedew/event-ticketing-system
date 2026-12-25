import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, ShieldCheck, Ticket } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, type Location } from 'react-router-dom';

import { ApiClientError } from '../../../lib/api/errors';
import { useAuth } from '../hooks/useAuth';
import { loginSchema, type LoginFormValues } from '../schemas/authSchemas';
import { getRoleHomeRoute, isPathAllowedForRole } from '../utils/roles';

interface LoginLocationState { from?: Location; registered?: boolean; }

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LoginLocationState | null;
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  async function onSubmit(values: LoginFormValues) {
    setFormError(null);
    try {
      const profile = await login(values);
      const fromLocation = state?.from;
      const requestedPath = fromLocation ? \`\${fromLocation.pathname}\${fromLocation.search}\${fromLocation.hash}\` : null;
      if (fromLocation && requestedPath && isPathAllowedForRole(fromLocation.pathname, profile.role)) {
        navigate(requestedPath, { replace: true });
        return;
      }
      navigate(getRoleHomeRoute(profile.role), { replace: true });
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.fieldErrors) {
          for (const [field, messages] of Object.entries(error.fieldErrors)) {
            if (field === 'username' || field === 'password') setError(field, { message: messages[0] });
          }
        }
        setFormError(error.detail ?? error.message);
        return;
      }
      setFormError('Unable to sign in. Please try again.');
    }
  }

  return (
    <div className="auth-stage">
      <aside className="auth-visual">
        <Link to="/" className="relative z-10 inline-flex items-center gap-3 text-white">
          <span className="grid h-10 w-10 place-items-center rounded-[14px] border border-white/20 bg-white/10"><Ticket className="h-5 w-5" aria-hidden="true" /></span>
          <span className="font-display text-xl font-extrabold tracking-[-.06em]">Eventra<span className="text-[#c8baff]">.</span></span>
        </Link>
        <div className="auth-visual-content">
          <span className="auth-visual-chip"><span className="h-2 w-2 rounded-full bg-[#9cf0d1]" /> YOUR NEXT EXPERIENCE STARTS HERE</span>
          <h1 className="mt-7">Good things happen when you show up.</h1>
          <p>Pick a moment. Bring your people. We’ll take care of the ticket, so you can focus on the experience.</p>
          <div className="mt-9 flex items-center gap-3 text-xs font-semibold text-white/65"><ShieldCheck className="h-4 w-4 text-[#b8a7ff]" aria-hidden="true" /> Secure access to your Eventra account</div>
        </div>
        <p className="relative z-10 text-[11px] text-white/45">Discover. Book. Experience.</p>
      </aside>

      <main className="auth-card-wrap">
        <section className="auth-card">
          <Link to="/" className="auth-brand"><span className="auth-brand-mark"><Ticket className="h-[18px] w-[18px]" aria-hidden="true" /></span>Eventra<span className="text-brand">.</span></Link>
          <p className="mt-8 text-[11px] font-extrabold uppercase tracking-[.16em] text-brand">Welcome back</p>
          <h1 className="auth-form-title">Sign in to your account</h1>
          <p className="auth-form-subtitle">Your next great experience is just a few clicks away.</p>

          {state?.registered ? <div role="status" className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-[13px] leading-5 text-emerald-800"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />Account created successfully. Sign in to continue.</div> : null}
          {formError ? <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-[13px] leading-5 text-red-800">{formError}</div> : null}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <div><label htmlFor="login-username" className="auth-field-label">Username</label><input id="login-username" type="text" autoComplete="username" placeholder="Enter your username" disabled={isSubmitting} className="auth-field" {...register('username')} />{errors.username ? <p className="mt-1.5 text-xs text-red-600">{errors.username.message}</p> : null}</div>
            <div><label htmlFor="login-password" className="auth-field-label">Password</label><div className="relative"><input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" disabled={isSubmitting} className="auth-field pr-12" {...register('password')} /><button type="button" onClick={() => setShowPassword((prev) => !prev)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-ink-muted transition-colors hover:bg-surface-low hover:text-ink">{showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}</button></div>{errors.password ? <p className="mt-1.5 text-xs text-red-600">{errors.password.message}</p> : null}</div>
            <button type="submit" disabled={isSubmitting} className="auth-submit mt-2">{isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Signing in...</> : <>Sign in <ArrowLeft className="h-4 w-4 rotate-180" aria-hidden="true" /></>}</button>
          </form>

          <div className="auth-divider">NEW TO EVENTRA?</div>
          <p className="text-center text-sm text-ink-muted">Don't have an account? <Link to="/register" className="font-extrabold text-brand hover:text-brand-hover">Create one</Link></p>
          <p className="mt-9 text-center auth-footnote">By continuing, you agree to use Eventra responsibly. Your account access is protected by secure authentication.</p>
        </section>
      </main>
    </div>
  );
}
