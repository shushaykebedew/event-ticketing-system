import type { AxiosResponse } from 'axios';

import type { PublicEvent } from '../features/events/types';

export function makeEvent(overrides: Partial<PublicEvent> = {}): PublicEvent {
  return {
    id: 1,
    organizer: 1,
    organizer_username: 'organizer',
    title: 'Jazz Evening',
    slug: 'jazz-evening',
    description: 'Live music.',
    cover_image: null,
    venue_name: 'Millennium Hall',
    venue_address: 'Bole Road',
    starts_at: '2030-01-01T18:00:00+03:00',
    ends_at: '2030-01-01T21:00:00+03:00',
    ticket_price: '100.00',
    currency: 'ETB',
    ticket_quantity: 50,
    tickets_available: 50,
    status: 'published',
    published_at: null,
    created_at: '2029-01-01T00:00:00+03:00',
    updated_at: '2029-01-01T00:00:00+03:00',
    ...overrides,
  };
}

/** The part of an HTTP response the API modules read. */
export function reply(data: unknown) {
  return { data } as AxiosResponse;
}
