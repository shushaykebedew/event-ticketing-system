import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, Loader2, Ticket, UserRoundPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';

import { ApiClientError } from '../../../lib/api/errors';
import { useAuth } from '../hooks/useAuth';
import { registerSchema, type RegisterFormValues } from '../schemas/authSchemas';

const REGISTER_FIELDS: ReadonlyArray<keyof RegisterFormValues> = ['username', 'email', 'first_name', 'last_name', 'password', 'password_confirm'];
function isRegisterField(value: string): value is keyof RegisterFormValues {
  return (REGISTER_FIELDS as readonly string[]).includes(value);
}

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', email: '', first_name: '', last_name: '', password: '', password_confirm: '' },
  });

  async function onSubmit(values: RegisterFormValues) {
    setFormError(null);
    try {
      await registerUser({ username: values.username, email: values.email, first_name: values.first_name, last_name: values.last_name, password: values.password, password_confirm: values.password_confirm });
      navigate('/login', { replace: true, state: { registered: true } });
    } catch (error) {
      if (error instanceof ApiClientError) {
        let mappedFieldError = false;
        if (error.fieldErrors) {
          for (const [field, messages] of Object.entries(error.fieldErrors)) {
            if (isRegisterField(field)) { setError(field, { message: messages.join(' ') }); mappedFieldError = true; }
          }
        }
        if (!mappedFieldError || error.detail) setFormError(error.detail ?? error.message);
        return;
      }
      setFormError('Unable to create account. Please try again.');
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
          <span className="auth-visual-chip"><span className="h-2 w-2 rounded-full bg-[#9cf0d1]" /> YOUR PLACE IN THE CROWD</span>
          <h1 className="mt-7">The best stories start with a plan.</h1>
          <p>Create your account, discover experiences you love, and keep every ticket ready when it matters.</p>
          <div className="mt-9 grid max-w-sm grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur"><Ticket className="h-5 w-5 text-[#c8baff]" aria-hidden="true" /><p className="mt-3 text-sm font-bold">Digital tickets</p><p className="mt-1 text-[11px] leading-5 text-white/55">All your passes in one place.</p></div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur"><UserRoundPlus className="h-5 w-5 text-[#a9f0d4]" aria-hidden="true" /><p className="mt-3 text-sm font-bold">Easy access</p><p className="mt-1 text-[11px] leading-5 text-white/55">A simpler way to show up.</p></div>
          </div>
        </div>
        <p className="relative z-10 text-[11px] text-white/45">Discover. Book. Experience.</p>
      </aside>

      <main className="auth-card-wrap">
        <section className="auth-card">
          <Link to="/" className="auth-brand"><span className="auth-brand-mark"><Ticket className="h-[18px] w-[18px]" aria-hidden="true" /></span>Eventra<span className="text-brand">.</span></Link>
          <p className="mt-7 text-[11px] font-extrabold uppercase tracking-[.16em] text-brand">Get started</p>
          <h1 className="auth-form-title mt-3">Create your account</h1>
          <p className="auth-form-subtitle">Join Eventra and get closer to the experiences you love.</p>

          {formError ? <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-[13px] leading-5 text-red-800">{formError}</div> : null}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div><label htmlFor="register-username" className="auth-field-label">Username</label><input id="register-username" type="text" autoComplete="username" placeholder="Choose a username" disabled={isSubmitting} className="auth-field" {...register('username')} />{errors.username ? <p className="mt-1.5 text-xs text-red-600">{errors.username.message}</p> : null}</div>
            <div><label htmlFor="register-email" className="auth-field-label">Email address</label><input id="register-email" type="email" autoComplete="email" placeholder="you@example.com" disabled={isSubmitting} className="auth-field" {...register('email')} />{errors.email ? <p className="mt-1.5 text-xs text-red-600">{errors.email.message}</p> : null}</div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label htmlFor="register-first-name" className="auth-field-label">First name</label><input id="register-first-name" type="text" autoComplete="given-name" placeholder="First name" disabled={isSubmitting} className="auth-field" {...register('first_name')} />{errors.first_name ? <p className="mt-1.5 text-xs text-red-600">{errors.first_name.message}</p> : null}</div>
              <div><label htmlFor="register-last-name" className="auth-field-label">Last name</label><input id="register-last-name" type="text" autoComplete="family-name" placeholder="Last name" disabled={isSubmitting} className="auth-field" {...register('last_name')} />{errors.last_name ? <p className="mt-1.5 text-xs text-red-600">{errors.last_name.message}</p> : null}</div>
            </div>
            <div><label htmlFor="register-password" className="auth-field-label">Password</label><div className="relative"><input id="register-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Create a strong password" disabled={isSubmitting} className="auth-field pr-12" {...register('password')} /><button type="button" onClick={() => setShowPassword((prev) => !prev)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-ink-muted transition-colors hover:bg-surface-low hover:text-ink">{showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}</button></div>{errors.password ? <p className="mt-1.5 text-xs text-red-600">{errors.password.message}</p> : null}</div>
            <div><label htmlFor="register-password-confirm" className="auth-field-label">Confirm password</label><input id="register-password-confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Enter your password again" disabled={isSubmitting} className="auth-field" {...register('password_confirm')} />{errors.password_confirm ? <p className="mt-1.5 text-xs text-red-600">{errors.password_confirm.message}</p> : null}</div>
            <button type="submit" disabled={isSubmitting} className="auth-submit mt-2">{isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Creating account...</> : <>Create attendee account <ArrowRight className="h-4 w-4" aria-hidden="true" /></>}</button>
          </form>

          <div className="auth-divider">ALREADY A MEMBER?</div>
          <p className="text-center text-sm text-ink-muted">Already have an account? <Link to="/login" className="font-extrabold text-brand hover:text-brand-hover">Sign in</Link></p>
          <p className="mt-7 text-center auth-footnote">Public registration creates an Attendee account. Organizer and Door Staff access is managed separately.</p>
        </section>
      </main>
    </div>
  );
}
