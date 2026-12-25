import { describe, expect, it, vi } from 'vitest';

import { apiClient } from '../../../lib/api/client';
import { ApiClientError } from '../../../lib/api/errors';
import { checkInTicketRequest } from './checkinsApi';

const request = { ticketCode: 'abc', eventId: 1 };

function failWith(status: number | null, raw?: unknown) {
  vi.spyOn(apiClient, 'post').mockRejectedValue(
    new ApiClientError({ status, raw, message: 'Request failed.' }),
  );
}

describe('checkInTicketRequest', () => {
  it('reports why a ticket is refused', async () => {
    failWith(409, {
      code: 'already_checked_in',
      reason: 'Ticket has already been checked in.',
    });

    await expect(checkInTicketRequest(request)).resolves.toEqual({
      kind: 'already_checked_in',
      ticketCode: 'abc',
      reason: 'Ticket has already been checked in.',
    });
  });

  it('never reads a network failure as a refusal, and allows a retry', async () => {
    failWith(null);

    await expect(checkInTicketRequest(request)).resolves.toMatchObject({
      kind: 'verification_error',
      canRetry: true,
    });
  });

  it('offers no retry when this staff member may not use this door', async () => {
    failWith(403, { detail: 'You are not assigned.' });

    await expect(checkInTicketRequest(request)).resolves.toMatchObject({
      kind: 'verification_error',
      canRetry: false,
    });
  });
});
