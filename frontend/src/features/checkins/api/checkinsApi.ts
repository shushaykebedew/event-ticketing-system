import { apiClient } from '../../../lib/api/client';
import { ApiClientError } from '../../../lib/api/errors';
import type {
  AdmissionResult,
  CheckInAdmittedResponse,
  CheckInRequest,
  RefusalKind,
} from '../types';

interface RefusalBody {
  code: RefusalKind;
  reason: string;
}

function isRefusalBody(body: unknown): body is RefusalBody {
  return (
    typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    'reason' in body
  );
}

/** Resolves for every outcome so the gate screen always has an answer. */
export async function checkInTicketRequest({
  ticketCode,
  eventId,
}: CheckInRequest): Promise<AdmissionResult> {
  try {
    const { data } = await apiClient.post<CheckInAdmittedResponse>(
      '/checkins/',
      { ticket_code: ticketCode, event_id: eventId },
    );

    return {
      kind: 'admitted',
      ticketCode: data.ticket_code,
      message: data.message,
      event: data.event,
      checkedInAt: data.checked_in_at,
    };
  } catch (error) {
    const apiError = error instanceof ApiClientError ? error : null;

    if (apiError && isRefusalBody(apiError.raw)) {
      return {
        kind: apiError.raw.code,
        ticketCode,
        reason: apiError.raw.reason,
      };
    }

    const status = apiError?.status ?? null;
    return {
      kind: 'verification_error',
      ticketCode,
      status,
      message:
        apiError?.message ?? 'Unable to reach verification server. Please retry.',
      canRetry: status === null || status >= 500,
    };
  }
}
