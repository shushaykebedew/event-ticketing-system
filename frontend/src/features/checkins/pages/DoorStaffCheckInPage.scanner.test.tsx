import { screen } from '@testing-library/react';
import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { apiClient } from '../../../lib/api/client';
import { makeEvent, reply } from '../../../test/factories';
import { renderPage } from '../../../test/renderPage';
import { DoorStaffCheckInPage } from './DoorStaffCheckInPage';

// Stands in for a camera still pointed at a pass: it reads the code again
// the moment the console re-arms it.
vi.mock('../components/QrScannerPanel', () => ({
  QrScannerPanel: function FakeScanner(props: {
    disabled: boolean;
    resetSignal: number;
    onDetectedTicketCode: (code: string) => void;
  }) {
    const { disabled, resetSignal, onDetectedTicketCode } = props;
    useEffect(() => {
      if (!disabled && resetSignal > 0) {
        onDetectedTicketCode('550e8400-e29b-41d4-a716-446655440000');
      }
      // Only re-arming triggers a read, as with the real scanner.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resetSignal]);
    return null;
  },
}));

describe('DoorStaffCheckInPage with the camera running', () => {
  it('checks a re-read pass against the newly chosen event', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue(
      reply([
        makeEvent({ id: 1, title: 'First' }),
        makeEvent({ id: 2, title: 'Second' }),
      ]),
    );
    const post = vi
      .spyOn(apiClient, 'post')
      .mockReturnValue(new Promise(() => {}));
    const { user } = renderPage(<DoorStaffCheckInPage />, ['/?event=1']);

    await user.click(
      await screen.findByRole('button', { name: 'Event at this door' }),
    );
    await user.click(screen.getByRole('button', { name: /Second/ }));

    await vi.waitFor(() => expect(post).toHaveBeenCalled());
    expect(post).toHaveBeenCalledWith(
      '/checkins/',
      expect.objectContaining({ event_id: 2 }),
    );
  });
});
