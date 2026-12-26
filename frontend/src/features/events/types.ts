import type { PageParams } from '../../types/api';

export type EventStatus = 'draft' | 'published' | 'cancelled';

export interface PublicEvent {
  id: number;
  organizer: number;
  organizer_username: string;
  title: string;
  slug: string;
  description: string;
  cover_image: string | null;
  venue_name: string;
  venue_address: string;
  starts_at: string;
  ends_at: string;
  ticket_price: string;
  currency: string;
  ticket_quantity: number;
  tickets_available: number;
  status: EventStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type EventSort = 'soonest' | 'newest' | 'price_asc' | 'price_desc';

export interface PublishedEventsParams extends PageParams {
  search?: string;
  sort?: EventSort;
}
