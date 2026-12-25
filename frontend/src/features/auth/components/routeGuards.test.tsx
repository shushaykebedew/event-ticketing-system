import { screen } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { renderPage } from '../../../test/renderPage';
import { AuthContext, type AuthContextValue } from '../context/authContextValue';
import type { UserRole } from '../types';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicOnlyRoute } from './PublicOnlyRoute';

function Where() {
  return <p>at {useLocation().pathname}</p>;
}

function visit(path: string, role: UserRole | null, from?: string) {
  const user = role
    ? {
        id: 1,
        username: 'u',
        email: 'u@example.com',
        first_name: '',
        last_name: '',
        role,
        is_staff: false,
      }
    : null;
  const auth: AuthContextValue = {
    user,
    isAuthenticated: user !== null,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    updateProfile: vi.fn(),
    logout: vi.fn(),
  };
  const state = from
    ? { from: { pathname: from, search: '', hash: '' } }
    : undefined;

  renderPage(
    <AuthContext.Provider value={auth}>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<Where />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['organizer']} />}>
          <Route path="/organizer/events" element={<Where />} />
        </Route>
        <Route path="*" element={<Where />} />
      </Routes>
    </AuthContext.Provider>,
    [{ pathname: path, state }],
  );
}

describe('route guards', () => {
  it('sends a signed-out visitor to sign in', () => {
    visit('/organizer/events', null);
    expect(screen.getByText('at /login')).toBeTruthy();
  });

  it('keeps other roles out of the organizer workspace', () => {
    visit('/organizer/events', 'attendee');
    expect(screen.getByText('at /attendee/events')).toBeTruthy();
  });

  it('returns someone to the public page that asked them to sign in', () => {
    visit('/login', 'attendee', '/events/jazz-evening');
    expect(screen.getByText('at /events/jazz-evening')).toBeTruthy();
  });

  it("does not return someone to another role's page", () => {
    visit('/login', 'door_staff', '/organizer/events');
    expect(screen.getByText('at /door-staff/check-in')).toBeTruthy();
  });
});
