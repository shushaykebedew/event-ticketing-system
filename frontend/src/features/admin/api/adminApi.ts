import { apiClient } from '../../../lib/api/client';
import type { Page } from '../../../types/api';
import type { AdminCheckIn, AdminListParams, AdminPurchase } from '../types';

export async function fetchAdminPurchases(
  params: AdminListParams,
): Promise<Page<AdminPurchase>> {
  const { data } = await apiClient.get<Page<AdminPurchase>>(
    '/tickets/admin/purchases/',
    { params },
  );
  return data;
}

export async function fetchAdminPurchase(
  purchaseId: number,
): Promise<AdminPurchase> {
  const { data } = await apiClient.get<AdminPurchase>(
    `/tickets/admin/purchases/${purchaseId}/`,
  );
  return data;
}

export async function deleteAdminPurchaseRequest(
  purchaseId: number,
): Promise<void> {
  await apiClient.delete(`/tickets/admin/purchases/${purchaseId}/`);
}

export async function deleteAdminTicketRequest(
  ticketId: number,
): Promise<void> {
  await apiClient.delete(`/tickets/admin/tickets/${ticketId}/`);
}

export async function fetchAdminCheckIns(
  params: AdminListParams,
): Promise<Page<AdminCheckIn>> {
  const { data } = await apiClient.get<Page<AdminCheckIn>>('/checkins/', {
    params,
  });
  return data;
}

export async function fetchAdminCheckIn(
  checkInId: number,
): Promise<AdminCheckIn> {
  const { data } = await apiClient.get<AdminCheckIn>(`/checkins/${checkInId}/`);
  return data;
}

export async function deleteAdminCheckInRequest(
  checkInId: number,
): Promise<void> {
  await apiClient.delete(`/checkins/${checkInId}/`);
}
