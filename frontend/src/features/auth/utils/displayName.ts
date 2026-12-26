import type { UserProfile } from '../types';

export function getDisplayName(user: UserProfile): string {
  return `${user.first_name} ${user.last_name}`.trim() || user.username;
}

/** Up to two letters for the avatar: "Abebe Kebede" gives "AK". */
export function getInitials(user: UserProfile): string {
  const words = getDisplayName(user).split(/\s+/);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2);
  return letters.toUpperCase();
}
