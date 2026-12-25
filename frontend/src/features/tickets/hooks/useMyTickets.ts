import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { ApiClientError } from '../../../lib/api/errors';
import type { Page } from '../../../types/api';
import { fetchMyTicket, fetchMyTickets } from '../api/ticketsApi';
import type { IssuedTicket } from '../types';

export const MY_TICKETS_QUERY_KEY = ['tickets', 'mine'] as const;

export function useMyTickets(page: number) {
  return useQuery<Page<IssuedTicket>, ApiClientError>({
    queryKey: [...MY_TICKETS_QUERY_KEY, page],
    queryFn: () => fetchMyTickets(page),
    placeholderData: keepPreviousData,
  });
}

export function useMyTicket(code: string) {
  return useQuery<IssuedTicket, ApiClientError>({
    queryKey: [...MY_TICKETS_QUERY_KEY, 'detail', code],
    queryFn: () => fetchMyTicket(code),
    retry: (failureCount, error) => error.status !== 404 && failureCount < 1,
  });
}
