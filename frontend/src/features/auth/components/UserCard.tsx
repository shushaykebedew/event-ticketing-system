import { ChevronRight, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import type { UserProfile } from '../types';
import { getDisplayName } from '../utils/displayName';
import { ROLE_LABELS } from '../utils/roles';
import { UserAvatar } from './UserAvatar';

interface UserCardProps {
  user: UserProfile;
  profileTo: string;
  onNavigate: () => void;
  onLogout: () => void;
}

/** Who is signed in, shown at the foot of the workspace sidebar. */
export function UserCard({ user, profileTo, onNavigate, onLogout }: UserCardProps) {
  return (
    <div className="rounded-xl border border-outline-variant bg-surface/80 p-3 shadow-xs">
      <Link to={profileTo} onClick={onNavigate} className="group flex items-center gap-3 rounded-lg p-1 hover:bg-white/[0.04] transition-colors">
        <UserAvatar user={user} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink">{getDisplayName(user)}</span>
          <span className="block truncate text-xs text-ink-muted">@{user.username}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        <span className="sr-only">View profile</span>
      </Link>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-outline-variant pt-2.5">
        <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">{user.is_staff ? 'Admin' : ROLE_LABELS[user.role]}</span>
        <Button variant="ghost" size="sm" onClick={onLogout} leftIcon={<LogOut className="size-4" aria-hidden="true" />}>Log out</Button>
      </div>
    </div>
  );
}
