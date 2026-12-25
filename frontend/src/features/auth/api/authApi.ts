import axios from 'axios';

import { API_BASE_URL, apiClient } from '../../../lib/api/client';
import type {
  CreateManagedUserInput,
  LoginInput,
  LoginResponse,
  ManagedUser,
  ProfileUpdateInput,
  RefreshTokenResponse,
  RegisterInput,
  UpdateManagedUserInput,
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
  const { data } = await axios.post<RefreshTokenResponse>(
    `${API_BASE_URL}/auth/token/refresh/`,
    { refresh },
    {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      timeout: 15000,
    },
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

export async function fetchManagedUsersRequest(): Promise<ManagedUser[]> {
  const { data } = await apiClient.get<ManagedUser[]>('/auth/users/');
  return data;
}

export async function createManagedUserRequest(
  payload: CreateManagedUserInput,
): Promise<ManagedUser> {
  const { data } = await apiClient.post<ManagedUser>('/auth/users/', payload);
  return data;
}

export async function updateManagedUserRequest({
  id,
  ...payload
}: UpdateManagedUserInput): Promise<ManagedUser> {
  const { data } = await apiClient.patch<ManagedUser>(
    `/auth/users/${id}/`,
    payload,
  );
  return data;
}

export async function deleteManagedUserRequest(userId: number): Promise<void> {
  await apiClient.delete(`/auth/users/${userId}/`);
}
