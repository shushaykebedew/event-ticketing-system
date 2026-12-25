import { apiClient } from '../../../lib/api/client';
import type { Page } from '../../../types/api';
import type { PublicEvent, PublishedEventsParams } from '../types';

export async function fetchPublishedEvents(
  params: PublishedEventsParams,
): Promise<Page<PublicEvent>> {
  const { data } = await apiClient.get<Page<PublicEvent>>('/events/', {
    params,
  });
  return data;
}

export async function fetchEventBySlug(slug: string): Promise<PublicEvent> {
  const { data } = await apiClient.get<PublicEvent>(
    `/events/${encodeURIComponent(slug)}/`,
  );
  return data;
}
