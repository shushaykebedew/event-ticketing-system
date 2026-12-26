import type { Location } from 'react-router-dom';

export type AuthMode = 'login' | 'register';

export interface AuthDialogState {
  background?: Location;
  from?: Location;
  registered?: boolean;
}

export function getAuthMode(pathname: string): AuthMode | null {
  const path = pathname.replace(/\/+$/, '');
  if (path === '/login') return 'login';
  if (path === '/register') return 'register';
  return null;
}

function isPublicEventPath(path: string): boolean {
  return path === '/' || path === '/events' || path === '/events/' || /^\/events\/[^/]+\/?$/.test(path);
}

const HOME_BACKGROUND: Location = { pathname: '/', search: '', hash: '', state: null, key: 'auth-background' };

export function getAuthBackground(location: Location): Location | undefined {
  if (!getAuthMode(location.pathname)) return undefined;
  const state = location.state as AuthDialogState | null;
  if (state?.background && isPublicEventPath(state.background.pathname)) {
    return state.background;
  }
  return HOME_BACKGROUND;
}

export function authReturnPath(location: Location | undefined): string {
  return location ? location.pathname + location.search + location.hash : '/';
}
