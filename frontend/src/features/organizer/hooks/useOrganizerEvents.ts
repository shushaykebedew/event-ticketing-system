import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import type { ApiClientError } from '../../../lib/api/errors';
import type { Page } from '../../../types/api';
import type { PublicEvent } from '../../events/types';
import {
  cancelEventRequest,
  createEventRequest,
  deleteEventRequest,
  fetchEventDoorStaff,
  fetchMyEventOptions,
  fetchMyEvents,
  fetchMyEventSummary,
  fetchOrganizerTicket,
  fetchOrganizerTickets,
  publishEventRequest,
  setEventDoorStaffRequest,
  updateEventRequest,
} from '../api/organizerEventsApi';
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

export function useMyEvents(params: MyEventsParams) {
  return useQuery<Page<OrganizerEvent>, ApiClientError>({
    queryKey: ['events', 'mine', params],
    queryFn: () => fetchMyEvents(params),
    placeholderData: keepPreviousData,
  });
}

export function useMyEventOptions() {
  return useQuery<OrganizerEvent[], ApiClientError>({
    queryKey: ['events', 'mine', 'options'],
    queryFn: fetchMyEventOptions,
  });
}

export function useMyEventSummary() {
  return useQuery<EventSummary, ApiClientError>({
    queryKey: ['events', 'summary'],
    queryFn: fetchMyEventSummary,
  });
}

export function useOrganizerTickets(params: OrganizerTicketsParams) {
  return useQuery<Page<OrganizerTicket>, ApiClientError>({
    queryKey: ['events', 'tickets', params],
    queryFn: () => fetchOrganizerTickets(params),
    placeholderData: keepPreviousData,
  });
}

export function useOrganizerTicket(ticketId: number | undefined) {
  return useQuery<OrganizerTicket, ApiClientError>({
    queryKey: ['events', 'tickets', 'detail', ticketId],
    queryFn: () => fetchOrganizerTicket(ticketId!),
    enabled: Number.isFinite(ticketId) && (ticketId ?? 0) > 0,
  });
}

export function useEventDoorStaff(slug: string) {
  return useQuery<EventDoorStaff[], ApiClientError>({
    queryKey: ['events', 'door-staff', slug],
    queryFn: () => fetchEventDoorStaff(slug),
  });
}

/**
 * Every event query is keyed under 'events', and any change to an event can
 * show up in several of them, so a mutation simply refreshes them all.
 */
function useEventMutation<TResult, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();

  return useMutation<TResult, ApiClientError, TVariables>({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useCreateEvent() {
  return useEventMutation<PublicEvent, EventWritePayload>(createEventRequest);
}

export function useUpdateEvent() {
  return useEventMutation<PublicEvent, UpdateEventVariables>(
    updateEventRequest,
  );
}

export function usePublishEvent() {
  return useEventMutation<PublicEvent, string>(publishEventRequest);
}

export function useCancelEvent() {
  return useEventMutation<PublicEvent, string>(cancelEventRequest);
}

export function useDeleteEvent() {
  return useEventMutation<void, string>(deleteEventRequest);
}

export function useSetEventDoorStaff() {
  return useEventMutation<EventDoorStaff[], SetDoorStaffVariables>(
    setEventDoorStaffRequest,
  );
}
