import { cn } from '../../../lib/utils';
import type { UserProfile } from '../types';
import { getInitials } from '../utils/displayName';

export function UserAvatar({ user, className }: { user: UserProfile; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground ring-2 ring-primary/30 ring-offset-2 ring-offset-surface-card', className)}
    >
      {getInitials(user)}
    </span>
  );
}
