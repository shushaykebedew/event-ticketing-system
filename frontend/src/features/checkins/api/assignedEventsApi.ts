import { apiClient } from '../../../lib/api/client';
import type { PublicEvent } from '../../events/types';

export async function fetchAssignedEvents(): Promise<PublicEvent[]> {
  const { data } = await apiClient.get<PublicEvent[]>('/events/assigned/');
  return data;
}
