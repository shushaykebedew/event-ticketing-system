import { useQueryClient } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import {
  registerTokenRefreshHandler,
  registerUnauthorizedHandler,
} from '../../../lib/api/client';
import { authTokenStore } from '../../../lib/api/tokenStorage';
import {
  fetchCurrentUserRequest,
  loginRequest,
  refreshAccessTokenRequest,
  registerRequest,
  updateCurrentUserRequest,
} from '../api/authApi';
import type {
  LoginInput,
  ProfileUpdateInput,
  RegisterInput,
  UserProfile,
} from '../types';
import { AuthContext, type AuthContextValue } from './authContextValue';

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const logout = useCallback(() => {
    authTokenStore.clearTokens();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    registerTokenRefreshHandler(async () => {
      const refreshToken = authTokenStore.getRefreshToken();
      if (!refreshToken) {
        return null;
      }

      const { access } = await refreshAccessTokenRequest(refreshToken);
      authTokenStore.setTokens({ access });
      return access;
    });

    registerUnauthorizedHandler(logout);

    return () => {
      registerTokenRefreshHandler(null);
      registerUnauthorizedHandler(null);
    };
  }, [logout]);

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      if (
        !authTokenStore.getAccessToken() &&
        !authTokenStore.getRefreshToken()
      ) {
        if (isMounted) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const profile = await fetchCurrentUserRequest();
        if (isMounted) {
          setUser(profile);
        }
      } catch {
        // The API client already cleared the tokens if the session is invalid.
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (input: LoginInput): Promise<UserProfile> => {
    const tokens = await loginRequest(input);
    authTokenStore.setTokens(tokens);

    try {
      const profile = await fetchCurrentUserRequest();
      setUser(profile);
      return profile;
    } catch (error) {
      authTokenStore.clearTokens();
      setUser(null);
      throw error;
    }
  }, []);

  const register = useCallback(
    async (input: RegisterInput): Promise<UserProfile> => {
      return registerRequest(input);
    },
    [],
  );

  const updateProfile = useCallback(
    async (input: ProfileUpdateInput): Promise<UserProfile> => {
      const updated = await updateCurrentUserRequest(input);
      setUser(updated);
      return updated;
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      register,
      updateProfile,
      logout,
    }),
    [user, isLoading, login, register, updateProfile, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
