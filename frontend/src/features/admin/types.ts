import type { PageParams } from '../../types/api';

export interface AdminListParams extends PageParams {
  search?: string;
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
