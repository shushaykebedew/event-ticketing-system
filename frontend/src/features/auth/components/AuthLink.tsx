import type { ComponentProps } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { AuthMode } from '../utils/authDialog';

type AuthLinkProps = Omit<ComponentProps<typeof Link>, 'to' | 'state'> & {
  mode: AuthMode;
};

export function AuthLink({ mode, ...props }: AuthLinkProps) {
  const location = useLocation();
  return <Link {...props} to={`/${mode}`} state={{ background: location }} />;
}
