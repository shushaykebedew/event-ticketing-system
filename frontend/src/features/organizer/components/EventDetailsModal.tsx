import { useNavigate } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { DetailItem, DetailList } from '../../../components/ui/DetailList';
import { Modal } from '../../../components/ui/Modal';
import { EventStatusBadge } from '../../events/components/EventStatusBadge';
import {
  formatEventDate,
  formatTicketPrice,
} from '../../events/utils/formatters';
import type { OrganizerEvent } from '../types';

interface EventDetailsModalProps {
  event: OrganizerEvent;
  onClose: () => void;
}

export function EventDetailsModal({ event, onClose }: EventDetailsModalProps) {
  const navigate = useNavigate();

  return (
    <Modal
      onClose={onClose}
      title={event.title}
      description={`Slug: /${event.slug}`}
    >
      <div className="space-y-4 text-sm">
        <DetailList>
          <DetailItem label="Status">
            <EventStatusBadge status={event.status} />
          </DetailItem>
          <DetailItem label="Organizer">
            {event.organizer_username}
          </DetailItem>
          <DetailItem label="Venue">
            {event.venue_name}
          </DetailItem>
          <DetailItem label="Address">
            {event.venue_address}
          </DetailItem>
          <DetailItem label="Starts">
            {formatEventDate(event.starts_at)}
          </DetailItem>
          <DetailItem label="Ends">
            {formatEventDate(event.ends_at)}
          </DetailItem>
          <DetailItem label="Ticket Price">
            {formatTicketPrice(event.ticket_price, event.currency)}
          </DetailItem>
          <DetailItem label="Sold / Capacity / Checked In">
            {event.tickets_sold} / {event.ticket_quantity} (
            {event.checked_in_count} checked in)
          </DetailItem>
          <DetailItem label="Description" wide>
            {event.description}
          </DetailItem>
        </DetailList>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {event.status === 'published' ? (
            <Button
              variant="outline"
              onClick={() => navigate(`/events/${event.slug}`)}
            >
              Public Page
            </Button>
          ) : null}
          {event.status !== 'cancelled' ? (
            <Button
              onClick={() =>
                navigate(`/organizer/events/${event.slug}/edit`)
              }
            >
              Edit Event
            </Button>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
