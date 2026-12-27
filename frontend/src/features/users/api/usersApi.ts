import { apiClient } from '../../../lib/api/client';
import type { Page } from '../../../types/api';
import type {
  CreateManagedUserInput,
  ManagedUser,
  ManagedUsersParams,
  UpdateManagedUserInput,
} from '../types';

export async function fetchManagedUsersRequest(
  params: ManagedUsersParams,
): Promise<Page<ManagedUser>> {
  const { data } = await apiClient.get<Page<ManagedUser>>('/auth/users/', {
    params,
  });
  return data;
}

export async function fetchManagedUserRequest(
  userId: number,
): Promise<ManagedUser> {
  const { data } = await apiClient.get<ManagedUser>(`/auth/users/${userId}/`);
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
