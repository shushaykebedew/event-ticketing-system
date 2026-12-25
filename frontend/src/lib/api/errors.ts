import axios from 'axios';

import type { ApiError, ApiFieldErrors } from '../../types/api';

export class ApiClientError extends Error implements ApiError {
  readonly status: number | null;
  readonly detail?: string;
  readonly fieldErrors?: ApiFieldErrors;
  readonly raw?: unknown;

  constructor(error: ApiError) {
    super(error.message);
    this.name = 'ApiClientError';
    this.status = error.status;
    this.detail = error.detail;
    this.fieldErrors = error.fieldErrors;
    this.raw = error.raw;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractFieldErrors(
  data: Record<string, unknown>,
): ApiFieldErrors | undefined {
  const fieldErrors: ApiFieldErrors = {};

  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail' || key === 'message') {
      continue;
    }

    if (typeof value === 'string') {
      fieldErrors[key] = [value];
    } else if (
      Array.isArray(value) &&
      value.every((item): item is string => typeof item === 'string')
    ) {
      fieldErrors[key] = value;
    }
  }

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiClientError ? error.message : fallback;
}

export function normalizeApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? null;
    const data: unknown = error.response?.data;

    if (isRecord(data)) {
      const detail =
        typeof data.detail === 'string'
          ? data.detail
          : typeof data.message === 'string'
            ? data.message
            : undefined;
      const fieldErrors = extractFieldErrors(data);
      const firstFieldError = fieldErrors
        ? Object.values(fieldErrors)[0]?.[0]
        : undefined;

      return new ApiClientError({
        status,
        detail,
        fieldErrors,
        message:
          detail ??
          firstFieldError ??
          error.message ??
          'An unexpected API error occurred.',
        raw: data,
      });
    }

    return new ApiClientError({
      status,
      message:
        status === null
          ? 'Unable to reach the server. Check your connection and try again.'
          : 'The server could not complete the request. Please try again.',
      raw: data,
    });
  }

  if (error instanceof Error) {
    return new ApiClientError({
      status: null,
      message: error.message,
      raw: error,
    });
  }

  return new ApiClientError({
    status: null,
    message: 'An unknown error occurred.',
    raw: error,
  });
}
