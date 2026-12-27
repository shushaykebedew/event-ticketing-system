import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import type { ApiClientError } from '../../../lib/api/errors';
import type { Page } from '../../../types/api';
import {
  createManagedUserRequest,
  deleteManagedUserRequest,
  fetchManagedUserRequest,
  fetchManagedUsersRequest,
  updateManagedUserRequest,
} from '../api/usersApi';
import type {
  CreateManagedUserInput,
  ManagedUser,
  ManagedUsersParams,
  UpdateManagedUserInput,
} from '../types';

const USERS_QUERY_KEY = ['users'];

export function useUsers(params: ManagedUsersParams) {
  return useQuery<Page<ManagedUser>, ApiClientError>({
    queryKey: [...USERS_QUERY_KEY, params],
    queryFn: () => fetchManagedUsersRequest(params),
    placeholderData: keepPreviousData,
  });
}

export function useUser(userId: number | undefined) {
  return useQuery<ManagedUser, ApiClientError>({
    queryKey: [...USERS_QUERY_KEY, 'detail', userId],
    queryFn: () => fetchManagedUserRequest(userId!),
    enabled: Number.isFinite(userId) && (userId ?? 0) > 0,
  });
}

function useUserMutation<TResult, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();

  return useMutation<TResult, ApiClientError, TVariables>({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
    },
  });
}

export function useCreateUser() {
  return useUserMutation<ManagedUser, CreateManagedUserInput>(
    createManagedUserRequest,
  );
}

export function useUpdateUser() {
  return useUserMutation<ManagedUser, UpdateManagedUserInput>(
    updateManagedUserRequest,
  );
}

export function useDeleteUser() {
  return useUserMutation<void, number>(deleteManagedUserRequest);
}
