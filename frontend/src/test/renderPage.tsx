import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter, type MemoryRouterProps } from 'react-router-dom';

/** Renders with the providers a page needs, and a user to drive it. */
export function renderPage(
  page: ReactElement,
  initialEntries: MemoryRouterProps['initialEntries'] = ['/'],
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return {
    user: userEvent.setup(),
    ...render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={initialEntries}>{page}</MemoryRouter>
      </QueryClientProvider>,
    ),
  };
}
