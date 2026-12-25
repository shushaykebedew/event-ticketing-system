import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ApiClientError } from '../../../lib/api/errors';
import { getEventDetailQueryKey } from '../../events/hooks/useEventDetail';
import { PUBLISHED_EVENTS_QUERY_KEY } from '../../events/hooks/usePublishedEvents';
import type { PublicEvent } from '../../events/types';
import {
  cancelEventRequest,
  createEventRequest,
  deleteAdminCheckInRequest,
  deleteAdminPurchaseRequest,
  deleteAdminTicketRequest,
  deleteEventRequest,
  fetchAdminCheckIns,
  fetchAdminPurchases,
  fetchMyEvents,
  fetchOrganizerEventBySlug,
  fetchOrganizerTickets,
  publishEventRequest,
  updateEventRequest,
} from '../api/organizerEventsApi';
import type {
  AdminCheckIn,
  AdminPurchase,
  EventWritePayload,
  OrganizerEvent,
  OrganizerTicket,
  UpdateEventVariables,
} from '../types';

export const MY_EVENTS_QUERY_KEY = ['events', 'mine'] as const;

export function useMyEvents() {
  return useQuery<OrganizerEvent[], ApiClientError>({
    queryKey: MY_EVENTS_QUERY_KEY,
    queryFn: fetchMyEvents,
  });
}

export function useOrganizerEvent(slug: string | undefined) {
  return useQuery<PublicEvent, ApiClientError>({
    queryKey: getEventDetailQueryKey(slug),
    queryFn: () => {
      if (!slug) {
        throw new Error('Event slug is required.');
      }
      return fetchOrganizerEventBySlug(slug);
    },
    enabled: Boolean(slug),
    retry: (failureCount, error) => {
      if (error.status === 404 || error.status === 403) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();

  return useMutation<PublicEvent, ApiClientError, EventWritePayload>({
    mutationFn: createEventRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MY_EVENTS_QUERY_KEY });
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();

  return useMutation<PublicEvent, ApiClientError, UpdateEventVariables>({
    mutationFn: updateEventRequest,
    onSuccess: (updated, variables) => {
      void queryClient.invalidateQueries({ queryKey: MY_EVENTS_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: PUBLISHED_EVENTS_QUERY_KEY,
      });
      void queryClient.invalidateQueries({
        queryKey: getEventDetailQueryKey(variables.slug),
      });
      if (updated.slug !== variables.slug) {
        void queryClient.invalidateQueries({
          queryKey: getEventDetailQueryKey(updated.slug),
        });
      }
    },
  });
}

export function usePublishEvent() {
  const queryClient = useQueryClient();

  return useMutation<PublicEvent, ApiClientError, string>({
    mutationFn: publishEventRequest,
    onSuccess: (published) => {
      void queryClient.invalidateQueries({ queryKey: MY_EVENTS_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: PUBLISHED_EVENTS_QUERY_KEY,
      });
      void queryClient.invalidateQueries({
        queryKey: getEventDetailQueryKey(published.slug),
      });
    },
  });
}

export function useCancelEvent() {
  const queryClient = useQueryClient();

  return useMutation<PublicEvent, ApiClientError, string>({
    mutationFn: cancelEventRequest,
    onSuccess: (cancelled) => {
      void queryClient.invalidateQueries({ queryKey: MY_EVENTS_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: PUBLISHED_EVENTS_QUERY_KEY,
      });
      void queryClient.invalidateQueries({
        queryKey: getEventDetailQueryKey(cancelled.slug),
      });
    },
  });
}

export function useOrganizerTickets(eventSlug?: string) {
  return useQuery<OrganizerTicket[], ApiClientError>({
    queryKey: ['events', 'mine', 'tickets', eventSlug ?? 'all'] as const,
    queryFn: () => fetchOrganizerTickets(eventSlug),
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiClientError, string>({
    mutationFn: deleteEventRequest,
    onSuccess: (_data, slug) => {
      void queryClient.invalidateQueries({ queryKey: MY_EVENTS_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: PUBLISHED_EVENTS_QUERY_KEY,
      });
      void queryClient.invalidateQueries({
        queryKey: getEventDetailQueryKey(slug),
      });
    },
  });
}

export const ADMIN_PURCHASES_QUERY_KEY = ['admin', 'purchases'] as const;
export const ADMIN_CHECKINS_QUERY_KEY = ['admin', 'checkins'] as const;

export function useAdminPurchases() {
  return useQuery<AdminPurchase[], ApiClientError>({
    queryKey: ADMIN_PURCHASES_QUERY_KEY,
    queryFn: fetchAdminPurchases,
  });
}

export function useDeleteAdminPurchase() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiClientError, number>({
    mutationFn: deleteAdminPurchaseRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ADMIN_PURCHASES_QUERY_KEY,
      });
    },
  });
}

export function useDeleteAdminTicket() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiClientError, number>({
    mutationFn: deleteAdminTicketRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['events', 'mine', 'tickets'],
      });
      void queryClient.invalidateQueries({ queryKey: MY_EVENTS_QUERY_KEY });
    },
  });
}

export function useAdminCheckIns() {
  return useQuery<AdminCheckIn[], ApiClientError>({
    queryKey: ADMIN_CHECKINS_QUERY_KEY,
    queryFn: fetchAdminCheckIns,
  });
}

export function useDeleteAdminCheckIn() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiClientError, number>({
    mutationFn: deleteAdminCheckInRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ADMIN_CHECKINS_QUERY_KEY,
      });
      void queryClient.invalidateQueries({
        queryKey: ['events', 'mine', 'tickets'],
      });
      void queryClient.invalidateQueries({ queryKey: MY_EVENTS_QUERY_KEY });
    },
  });
}
