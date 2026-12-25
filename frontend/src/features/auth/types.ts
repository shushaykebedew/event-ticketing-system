import type { Location } from 'react-router-dom';

export type UserRole = 'attendee' | 'organizer' | 'door_staff';

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_staff: boolean;
}

export interface ProfileUpdateInput {
  email: string;
  first_name: string;
  last_name: string;
}

export interface LoginInput {
  username: string;
  password: string;
}

export interface RegisterInput {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  password_confirm: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
}

export interface RefreshTokenResponse {
  access: string;
}

/** Router state carried between the pages that send a visitor to sign in. */
export interface AuthLocationState {
  from?: Location;
  registered?: boolean;
}
