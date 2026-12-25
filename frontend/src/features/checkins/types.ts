export interface CheckInEventSummary {
  id: number;
  title: string;
  slug: string;
}

export interface CheckInAdmittedResponse {
  decision: 'admitted';
  message: string;
  ticket_code: string;
  event: CheckInEventSummary;
  checked_in_at: string;
}

export type RefusalKind = 'already_checked_in' | 'not_found' | 'not_valid';

export interface CheckInRequest {
  ticketCode: string;
  eventId: number;
}

export type AdmissionResult =
  | {
      kind: 'admitted';
      ticketCode: string;
      message: string;
      event: CheckInEventSummary;
      checkedInAt: string;
    }
  | {
      kind: RefusalKind;
      ticketCode: string;
      reason: string;
    }
  | {
      kind: 'verification_error';
      ticketCode: string;
      status: number | null;
      message: string;
      canRetry: boolean;
    };
