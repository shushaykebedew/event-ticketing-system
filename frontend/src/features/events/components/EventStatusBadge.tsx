import { Badge, type BadgeVariant } from '../../../components/ui/Badge';
import type { EventStatus } from '../types';

const STATUS_VARIANT: Record<EventStatus, BadgeVariant> = {
  published: 'success',
  draft: 'warning',
  cancelled: 'danger',
};

export function EventStatusBadge({ status }: { status: EventStatus }) {
  return (
    <Badge variant={STATUS_VARIANT[status]} className="capitalize">
      {status}
    </Badge>
  );
}
