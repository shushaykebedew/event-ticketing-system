import axios, { type InternalAxiosRequestConfig } from 'axios';

import type { TokenRefreshHandler } from '../../types/api';
import { normalizeApiError } from './errors';
import { authTokenStore } from './tokenStorage';

const DEFAULT_API_BASE_URL = 'http://localhost:8000/api';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL;

const AUTH_NO_REFRESH_PATHS = [
  '/auth/login/',
  '/auth/register/',
  '/auth/token/refresh/',
];

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshHandler: TokenRefreshHandler | null = null;
let unauthorizedHandler: (() => void) | null = null;
let pendingRefresh: Promise<string | null> | null = null;

/**
 * Extension point for registering a JWT refresh handler in the auth feature.
 */
export function registerTokenRefreshHandler(
  handler: TokenRefreshHandler | null,
): void {
  refreshHandler = handler;
}

/**
 * Extension point for notifying auth state when token refresh fails.
 */
export function registerUnauthorizedHandler(
  handler: (() => void) | null,
): void {
  unauthorizedHandler = handler;
}

function expireSession(): void {
  authTokenStore.clearTokens();
  unauthorizedHandler?.();
}

function shouldSkipRefresh(url: string | undefined): boolean {
  if (!url) {
    return false;
  }
  return AUTH_NO_REFRESH_PATHS.some((path) => url.includes(path));
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const accessToken = authTokenStore.getAccessToken();
  if (accessToken && !shouldSkipRefresh(config.url)) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const originalRequest = error.config as
        | RetryableRequestConfig
        | undefined;

      if (
        originalRequest &&
        !originalRequest._retry &&
        !shouldSkipRefresh(originalRequest.url) &&
        refreshHandler
      ) {
        originalRequest._retry = true;
        try {
          if (!pendingRefresh) {
            pendingRefresh = refreshHandler().finally(() => {
              pendingRefresh = null;
            });
          }

          const nextAccessToken = await pendingRefresh;
          if (nextAccessToken) {
            originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
            return apiClient(originalRequest);
          }

          expireSession();
        } catch (refreshError) {
          const normalized = normalizeApiError(refreshError);
          // A network failure says nothing about the session; keep it.
          if (normalized.status === 401) {
            expireSession();
          }
          return Promise.reject(normalized);
        }
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);
