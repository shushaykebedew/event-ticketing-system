import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { ApiClientError } from '../../../lib/api/errors';
import type { Page } from '../../../types/api';
import { fetchPublishedEvents } from '../api/eventsApi';
import type { PublicEvent, PublishedEventsParams } from '../types';

export function usePublishedEvents(params: PublishedEventsParams = {}) {
  return useQuery<Page<PublicEvent>, ApiClientError>({
    queryKey: ['events', 'published', params],
    queryFn: () => fetchPublishedEvents(params),
    placeholderData: keepPreviousData,
  });
}
