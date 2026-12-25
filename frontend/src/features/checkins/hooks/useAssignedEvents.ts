import { useQuery } from '@tanstack/react-query';

import type { ApiClientError } from '../../../lib/api/errors';
import type { PublicEvent } from '../../events/types';
import { fetchAssignedEvents } from '../api/assignedEventsApi';

export function useAssignedEvents() {
  return useQuery<PublicEvent[], ApiClientError>({
    queryKey: ['events', 'assigned'],
    queryFn: fetchAssignedEvents,
  });
}
