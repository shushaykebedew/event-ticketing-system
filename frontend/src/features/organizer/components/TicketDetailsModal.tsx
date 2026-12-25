import { Button } from '../../../components/ui/Button';
import { DetailItem, DetailList } from '../../../components/ui/DetailList';
import { Modal } from '../../../components/ui/Modal';
import {
  formatEventShortDateTime,
  formatTicketPrice,
} from '../../events/utils/formatters';
import type { OrganizerTicket } from '../types';
import { CheckInBadge } from './CheckInBadge';

interface TicketDetailsModalProps {
  ticket: OrganizerTicket;
  onClose: () => void;
}

export function TicketDetailsModal({ ticket, onClose }: TicketDetailsModalProps) {
  return (
    <Modal
      onClose={onClose}
      title="Ticket Details"
      description={`Ticket UUID: ${ticket.code}`}
    >
      <div className="space-y-4">
        <DetailList>
          <DetailItem label="Ticket ID">
            #{ticket.id}
          </DetailItem>
          <DetailItem label="Purchase ID">
            #{ticket.purchase_id}
          </DetailItem>
          <DetailItem label="Attendee">
            @{ticket.attendee_username}
          </DetailItem>
          <DetailItem label="Email">
            {ticket.attendee_email}
          </DetailItem>
          <DetailItem label="Event">
            {ticket.event_title}
          </DetailItem>
          <DetailItem label="Unit Price">
            {formatTicketPrice(ticket.unit_price, ticket.currency)}
          </DetailItem>
          <DetailItem label="Issued At">
            {formatEventShortDateTime(ticket.issued_at)}
          </DetailItem>
          <DetailItem label="Check-In">
            <CheckInBadge checkedIn={ticket.is_checked_in} />
          </DetailItem>
        </DetailList>
        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
