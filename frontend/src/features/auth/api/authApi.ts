import { apiClient } from '../../../lib/api/client';
import type {
  LoginInput,
  LoginResponse,
  ProfileUpdateInput,
  RefreshTokenResponse,
  RegisterInput,
  UserProfile,
} from '../types';

export async function loginRequest(
  payload: LoginInput,
): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>(
    '/auth/login/',
    payload,
  );
  return data;
}

export async function registerRequest(
  payload: RegisterInput,
): Promise<UserProfile> {
  const { data } = await apiClient.post<UserProfile>(
    '/auth/register/',
    payload,
  );
  return data;
}

export async function refreshAccessTokenRequest(
  refresh: string,
): Promise<RefreshTokenResponse> {
  const { data } = await apiClient.post<RefreshTokenResponse>(
    '/auth/token/refresh/',
    { refresh },
  );
  return data;
}

export async function fetchCurrentUserRequest(): Promise<UserProfile> {
  const { data } = await apiClient.get<UserProfile>('/auth/me/');
  return data;
}

export async function updateCurrentUserRequest(
  payload: ProfileUpdateInput,
): Promise<UserProfile> {
  const { data } = await apiClient.patch<UserProfile>('/auth/me/', payload);
  return data;
}
