import type { PageParams } from '../../types/api';
import type { EventStatus, PublicEvent } from '../events/types';

export interface OrganizerEvent extends PublicEvent {
  tickets_sold: number;
  checked_in_count: number;
}

export interface EventWritePayload {
  /** A new photo, or null to remove the saved one. */
  cover_image?: File | null;
  title: string;
  slug: string;
  description: string;
  venue_name: string;
  venue_address: string;
  starts_at: string;
  ends_at: string;
  ticket_price: string;
  currency: string;
  ticket_quantity: number;
}

export interface OrganizerTicket {
  id: number;
  code: string;
  event_id: number;
  event_title: string;
  event_slug: string;
  attendee_id: number;
  attendee_username: string;
  attendee_email: string;
  attendee_first_name: string;
  attendee_last_name: string;
  purchase_id: number;
  unit_price: string;
  currency: string;
  issued_at: string;
  is_checked_in: boolean;
  checked_in_at: string | null;
  checked_in_by_username: string | null;
}

export interface UpdateEventVariables {
  slug: string;
  payload: Partial<EventWritePayload>;
}

export interface MyEventsParams extends PageParams {
  status?: EventStatus;
}

export interface OrganizerTicketsParams extends PageParams {
  eventSlug?: string;
  search?: string;
  checked_in?: 'true' | 'false';
}

export interface EventSummary {
  total_events: number;
  published: number;
  draft: number;
  cancelled: number;
  capacity: number;
  tickets_sold: number;
  checked_in: number;
}

export interface EventDoorStaff {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  assigned: boolean;
}

export interface SetDoorStaffVariables {
  slug: string;
  staffIds: number[];
}
