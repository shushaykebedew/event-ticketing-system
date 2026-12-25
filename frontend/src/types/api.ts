export type ApiFieldErrors = Record<string, string[]>;

export interface ApiError {
  status: number | null;
  message: string;
  detail?: string;
  fieldErrors?: ApiFieldErrors;
  raw?: unknown;
}

export interface AuthTokens {
  access: string;
  refresh?: string;
}

export interface AuthTokenStore {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  setTokens: (tokens: AuthTokens) => void;
  clearTokens: () => void;
}

export type TokenRefreshHandler = () => Promise<string | null>;

export interface Page<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface PageParams {
  page?: number;
  page_size?: number;
}
