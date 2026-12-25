import { apiClient } from '../../../lib/api/client';
import type { PublicEvent } from '../../events/types';
import type {
  AdminCheckIn,
  AdminPurchase,
  EventWritePayload,
  OrganizerEvent,
  OrganizerTicket,
  UpdateEventVariables,
} from '../types';

export async function fetchMyEvents(): Promise<OrganizerEvent[]> {
  const { data } = await apiClient.get<OrganizerEvent[]>('/events/mine/');
  return data;
}

export async function fetchOrganizerEventBySlug(
  slug: string,
): Promise<PublicEvent> {
  const { data } = await apiClient.get<PublicEvent>(
    `/events/${encodeURIComponent(slug)}/`,
  );
  return data;
}

export async function createEventRequest(
  payload: EventWritePayload,
): Promise<PublicEvent> {
  const { data } = await apiClient.post<PublicEvent>('/events/', payload);
  return data;
}

export async function updateEventRequest({
  slug,
  payload,
}: UpdateEventVariables): Promise<PublicEvent> {
  const { data } = await apiClient.patch<PublicEvent>(
    `/events/${encodeURIComponent(slug)}/`,
    payload,
  );
  return data;
}

export async function publishEventRequest(slug: string): Promise<PublicEvent> {
  const { data } = await apiClient.post<PublicEvent>(
    `/events/${encodeURIComponent(slug)}/publish/`,
  );
  return data;
}

export async function cancelEventRequest(slug: string): Promise<PublicEvent> {
  const { data } = await apiClient.post<PublicEvent>(
    `/events/${encodeURIComponent(slug)}/cancel/`,
  );
  return data;
}

export async function fetchOrganizerTickets(
  eventSlug?: string,
): Promise<OrganizerTicket[]> {
  const url = eventSlug
    ? `/events/${encodeURIComponent(eventSlug)}/tickets/`
    : '/events/mine/tickets/';
  const { data } = await apiClient.get<OrganizerTicket[]>(url);
  return data;
}

export async function deleteEventRequest(slug: string): Promise<void> {
  await apiClient.delete(`/events/${encodeURIComponent(slug)}/`);
}

export async function fetchAdminPurchases(): Promise<AdminPurchase[]> {
  const { data } = await apiClient.get<AdminPurchase[]>(
    '/tickets/admin/purchases/',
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

export async function fetchAdminCheckIns(): Promise<AdminCheckIn[]> {
  const { data } = await apiClient.get<AdminCheckIn[]>('/checkins/');
  return data;
}

export async function deleteAdminCheckInRequest(
  checkInId: number,
): Promise<void> {
  await apiClient.delete(`/checkins/${checkInId}/`);
}
