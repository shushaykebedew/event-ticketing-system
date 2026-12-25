import type { PageParams } from '../../types/api';
import type { UserRole } from '../auth/types';

export interface ManagedUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_staff: boolean;
  is_active: boolean;
  date_joined: string;
}

export interface CreateManagedUserInput {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_staff: boolean;
  password: string;
  password_confirm: string;
}

export interface UpdateManagedUserInput {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_staff: boolean;
  is_active: boolean;
}

export interface ManagedUsersParams extends PageParams {
  search?: string;
  role?: string;
}
