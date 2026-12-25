import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { ApiClientError } from './api/errors';

/**
 * Shows server-side field errors next to their inputs.
 *
 * Returns the message to display for the whole form, or null when every error
 * was attached to one of the given fields.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  fields: readonly Path<T>[],
  setError: UseFormSetError<T>,
  fallback: string,
): string | null {
  if (!(error instanceof ApiClientError)) {
    return fallback;
  }

  const fieldErrors = Object.entries(error.fieldErrors ?? {});
  let hasUnmatchedError = fieldErrors.length === 0 || Boolean(error.detail);

  for (const [name, messages] of fieldErrors) {
    const field = fields.find((candidate) => candidate === name);
    if (field) {
      setError(field, { message: messages.join(' ') });
    } else {
      hasUnmatchedError = true;
    }
  }

  return hasUnmatchedError ? error.message : null;
}
