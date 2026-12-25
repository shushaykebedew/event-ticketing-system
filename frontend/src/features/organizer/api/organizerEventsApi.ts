import { apiClient } from '../../../lib/api/client';
import { fetchAllPages } from '../../../lib/api/fetchAllPages';
import type { Page } from '../../../types/api';
import type { PublicEvent } from '../../events/types';
import type {
  EventDoorStaff,
  EventSummary,
  EventWritePayload,
  MyEventsParams,
  OrganizerEvent,
  OrganizerTicket,
  OrganizerTicketsParams,
  SetDoorStaffVariables,
  UpdateEventVariables,
} from '../types';

export async function fetchMyEvents(
  params: MyEventsParams,
): Promise<Page<OrganizerEvent>> {
  const { data } = await apiClient.get<Page<OrganizerEvent>>('/events/mine/', {
    params,
  });
  return data;
}

export function fetchMyEventOptions(): Promise<OrganizerEvent[]> {
  return fetchAllPages<OrganizerEvent>('/events/mine/');
}

export async function fetchMyEventSummary(): Promise<EventSummary> {
  const { data } = await apiClient.get<EventSummary>('/events/mine/summary/');
  return data;
}

export async function fetchEventDoorStaff(
  slug: string,
): Promise<EventDoorStaff[]> {
  const { data } = await apiClient.get<EventDoorStaff[]>(
    `/events/${encodeURIComponent(slug)}/door-staff/`,
  );
  return data;
}

export async function setEventDoorStaffRequest({
  slug,
  staffIds,
}: SetDoorStaffVariables): Promise<EventDoorStaff[]> {
  const { data } = await apiClient.put<EventDoorStaff[]>(
    `/events/${encodeURIComponent(slug)}/door-staff/`,
    { door_staff: staffIds },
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

export async function fetchOrganizerTickets({
  eventSlug,
  ...params
}: OrganizerTicketsParams): Promise<Page<OrganizerTicket>> {
  const url = eventSlug
    ? `/events/${encodeURIComponent(eventSlug)}/tickets/`
    : '/events/mine/tickets/';
  const { data } = await apiClient.get<Page<OrganizerTicket>>(url, { params });
  return data;
}

export async function deleteEventRequest(slug: string): Promise<void> {
  await apiClient.delete(`/events/${encodeURIComponent(slug)}/`);
}
