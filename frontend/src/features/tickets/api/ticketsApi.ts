import { apiClient } from '../../../lib/api/client';
import type { Page } from '../../../types/api';
import type { IssuedTicket } from '../types';

export async function fetchMyTickets(page: number): Promise<Page<IssuedTicket>> {
  const { data } = await apiClient.get<Page<IssuedTicket>>('/tickets/mine/', {
    params: { page },
  });
  return data;
}

export async function fetchMyTicket(code: string): Promise<IssuedTicket> {
  const { data } = await apiClient.get<IssuedTicket>(
    `/tickets/mine/${encodeURIComponent(code)}/`,
  );
  return data;
}
