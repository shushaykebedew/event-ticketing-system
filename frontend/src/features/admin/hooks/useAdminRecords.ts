import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import type { ApiClientError } from '../../../lib/api/errors';
import type { Page } from '../../../types/api';
import {
  deleteAdminCheckInRequest,
  deleteAdminPurchaseRequest,
  deleteAdminTicketRequest,
  fetchAdminCheckIn,
  fetchAdminCheckIns,
  fetchAdminPurchase,
  fetchAdminPurchases,
} from '../api/adminApi';
import type { AdminCheckIn, AdminListParams, AdminPurchase } from '../types';

export function useAdminPurchases(params: AdminListParams) {
  return useQuery<Page<AdminPurchase>, ApiClientError>({
    queryKey: ['admin', 'purchases', params],
    queryFn: () => fetchAdminPurchases(params),
    placeholderData: keepPreviousData,
  });
}

export function useAdminPurchase(purchaseId: number | undefined) {
  return useQuery<AdminPurchase, ApiClientError>({
    queryKey: ['admin', 'purchases', 'detail', purchaseId],
    queryFn: () => fetchAdminPurchase(purchaseId!),
    enabled: Number.isFinite(purchaseId) && (purchaseId ?? 0) > 0,
  });
}

export function useAdminCheckIns(params: AdminListParams) {
  return useQuery<Page<AdminCheckIn>, ApiClientError>({
    queryKey: ['admin', 'checkins', params],
    queryFn: () => fetchAdminCheckIns(params),
    placeholderData: keepPreviousData,
  });
}

export function useAdminCheckIn(checkInId: number | undefined) {
  return useQuery<AdminCheckIn, ApiClientError>({
    queryKey: ['admin', 'checkins', 'detail', checkInId],
    queryFn: () => fetchAdminCheckIn(checkInId!),
    enabled: Number.isFinite(checkInId) && (checkInId ?? 0) > 0,
  });
}

/** Removing a record changes admin lists and event sales figures alike. */
function useAdminDelete(mutationFn: (id: number) => Promise<void>) {
  const queryClient = useQueryClient();

  return useMutation<void, ApiClientError, number>({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useDeleteAdminPurchase() {
  return useAdminDelete(deleteAdminPurchaseRequest);
}

export function useDeleteAdminTicket() {
  return useAdminDelete(deleteAdminTicketRequest);
}

export function useDeleteAdminCheckIn() {
  return useAdminDelete(deleteAdminCheckInRequest);
}
