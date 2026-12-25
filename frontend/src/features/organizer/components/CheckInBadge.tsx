import { Badge } from '../../../components/ui/Badge';

export function CheckInBadge({ checkedIn }: { checkedIn: boolean }) {
  return (
    <Badge variant={checkedIn ? 'success' : 'neutral'}>
      {checkedIn ? 'Checked In' : 'Not Checked In'}
    </Badge>
  );
}
