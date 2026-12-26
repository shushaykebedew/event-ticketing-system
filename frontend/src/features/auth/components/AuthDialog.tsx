import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Modal } from '../../../components/ui/Modal';
import { Skeleton } from '../../../components/ui/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { authReturnPath, getAuthBackground, type AuthDialogState, type AuthMode } from '../utils/authDialog';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

export function AuthDialog({ mode }: { mode: AuthMode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isLoading } = useAuth();
  const state = location.state as AuthDialogState | null;
  const background = getAuthBackground(location);
  const [closing, setClosing] = useState(false);
  const trigger = useRef(document.activeElement instanceof HTMLElement ? document.activeElement : null);
  const isRegister = mode === 'register';
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useEffect(() => {
    if (!closing) return;
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : window.matchMedia('(max-width: 767px)').matches ? 330 : 230;
    const timeout = window.setTimeout(() => {
      navigate(authReturnPath(background), { replace: true, state: background?.state });
    }, duration);
    return () => window.clearTimeout(timeout);
  }, [closing, background, navigate]);

  function switchMode(next: AuthMode, registered = false) {
    if (!active.current) return;
    navigate(`/${next}`, {
      replace: true,
      state: { ...state, background, registered },
    });
  }

  return (
    <Modal
      mobileDrawer
      isOpen={!closing}
      onClose={() => { active.current = false; setClosing(true); }}
      onCloseAutoFocus={(event) => {
        if (trigger.current?.isConnected) {
          event.preventDefault();
          trigger.current.focus();
        }
      }}
      title={isRegister ? 'Create your account' : 'Sign in to ETS'}
      description={isRegister ? 'Create an attendee account to browse and book tickets.' : 'Sign in to access your tickets or workspace.'}
      className="max-w-[440px] p-6 sm:p-7"
    >
      {isLoading ? (
        <div role="status" aria-label="Restoring session" aria-busy="true" className="space-y-4">
          {Array.from({ length: isRegister ? 5 : 2 }, (_, index) => (
            <div key={index} className="space-y-2"><Skeleton className="h-3 w-20" /><Skeleton className="h-11 w-full" /></div>
          ))}
          <Skeleton className="h-11 w-full" />
        </div>
      ) : isRegister ? (
        <RegisterForm onSuccess={() => switchMode('login', true)} onSignIn={() => switchMode('login')} />
      ) : (
        <LoginForm registered={state?.registered} onRegister={() => switchMode('register')} />
      )}
    </Modal>
  );
}
