import type { PublicEvent } from '../events/types';

export interface OrganizerEvent extends PublicEvent {
  tickets_sold: number;
  checked_in_count: number;
}

export interface EventWritePayload {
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

export interface AdminPurchase {
  id: number;
  attendee_id: number;
  attendee_username: string;
  attendee_email: string;
  event_id: number;
  event_title: string;
  event_slug: string;
  event_currency: string;
  quantity: number;
  unit_price: string;
  total_amount: string;
  status: 'pending' | 'succeeded' | 'failed';
  tickets_count: number;
  created_at: string;
  updated_at: string;
}

export interface AdminCheckIn {
  id: number;
  ticket_id: number;
  ticket_code: string;
  event_id: number;
  event_title: string;
  event_slug: string;
  attendee_username: string;
  attendee_email: string;
  checked_in_by_username: string;
  checked_in_at: string;
}
