import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { apiClient } from '../../../lib/api/client';
import { makeEvent, reply } from '../../../test/factories';
import { renderPage } from '../../../test/renderPage';
import { BrowseEventsPage } from './BrowseEventsPage';

describe('BrowseEventsPage', () => {
  it('pages and searches on the server', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue(
      reply({ count: 45, next: null, previous: null, results: [makeEvent()] }),
    );
    const { user } = renderPage(<BrowseEventsPage />);

    await user.click(await screen.findByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Page 2 of 3')).toBeTruthy();
    expect(get).toHaveBeenLastCalledWith('/events/', {
      params: { page: 2, search: undefined, sort: 'soonest' },
    });

    // A new search starts again from the first page.
    await user.type(screen.getByRole('searchbox'), 'jazz');
    await vi.waitFor(() =>
      expect(get).toHaveBeenLastCalledWith('/events/', {
        params: { page: 1, search: 'jazz', sort: 'soonest' },
      }),
    );
  });
});
