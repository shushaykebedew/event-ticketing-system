import { createContext } from 'react';

import type {
  LoginInput,
  ProfileUpdateInput,
  RegisterInput,
  UserProfile,
} from '../types';

export interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<UserProfile>;
  register: (input: RegisterInput) => Promise<UserProfile>;
  updateProfile: (input: ProfileUpdateInput) => Promise<UserProfile>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
