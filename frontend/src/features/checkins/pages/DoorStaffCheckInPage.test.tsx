import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { apiClient } from '../../../lib/api/client';
import { makeEvent, reply } from '../../../test/factories';
import { renderPage } from '../../../test/renderPage';
import { DoorStaffCheckInPage } from './DoorStaffCheckInPage';

// The scanner needs a real camera.
vi.mock('../components/QrScannerPanel', () => ({ QrScannerPanel: () => null }));

const CODE = '550e8400-e29b-41d4-a716-446655440000';

describe('DoorStaffCheckInPage', () => {
  it('admits a typed code for the assigned event', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValue(reply([makeEvent({ id: 7 })]));
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue(
      reply({
        decision: 'admitted',
        message: 'Ticket admitted.',
        ticket_code: CODE,
        event: { id: 7, title: 'Jazz Evening', slug: 'jazz-evening' },
        checked_in_at: '2030-01-01T18:05:00+03:00',
      }),
    );
    const { user } = renderPage(<DoorStaffCheckInPage />);

    const input = screen.getByLabelText('Ticket UUID');
    await vi.waitFor(() => expect(input).toHaveProperty('disabled', false));
    await user.type(input, CODE);
    await user.click(screen.getByRole('button', { name: 'Validate Ticket' }));

    expect(await screen.findByText('ADMITTED')).toBeTruthy();
    expect(get).toHaveBeenCalledWith('/events/assigned/');
    expect(post).toHaveBeenCalledWith('/checkins/', {
      ticket_code: CODE,
      event_id: 7,
    });
  });

  it('explains itself and blocks entry when nothing is assigned', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue(reply([]));
    renderPage(<DoorStaffCheckInPage />);

    expect(await screen.findByText(/not assigned to any/)).toBeTruthy();
    expect(screen.getByLabelText('Ticket UUID')).toHaveProperty(
      'disabled',
      true,
    );
  });
});
