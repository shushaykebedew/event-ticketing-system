import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { apiClient } from '../../../lib/api/client';
import { makeEvent, reply } from '../../../test/factories';
import { renderPage } from '../../../test/renderPage';
import type { Purchase, PurchaseStatus } from '../types';
import { CheckoutPage } from './CheckoutPage';

const purchase: Purchase = {
  id: 3,
  event: makeEvent(),
  quantity: 2,
  unit_price: '100.00',
  total_amount: '200.00',
  status: 'pending',
  created_at: '2029-01-01T00:00:00+03:00',
  updated_at: '2029-01-01T00:00:00+03:00',
};

async function pay(outcomeLabel: string, status: PurchaseStatus) {
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue(
    reply({ purchase_status: status, transaction_reference: 'sim-1' }),
  );
  const { user } = renderPage(<CheckoutPage />, [
    { pathname: '/', state: { purchase } },
  ]);

  await user.click(screen.getByRole('radio', { name: new RegExp(outcomeLabel) }));
  await user.click(
    screen.getByRole('button', { name: /Submit Simulated Payment/ }),
  );
  return post;
}

describe('CheckoutPage', () => {
  it('confirms issued tickets after a successful payment', async () => {
    const post = await pay('Successful', 'succeeded');

    expect(await screen.findByText('Payment Succeeded')).toBeTruthy();
    expect(post).toHaveBeenCalledWith('/purchases/3/pay/', {
      outcome: 'succeeded',
    });
  });

  it('says no tickets were issued after a failed payment', async () => {
    await pay('Failed', 'failed');

    expect(await screen.findByText('No tickets were issued')).toBeTruthy();
  });
});
