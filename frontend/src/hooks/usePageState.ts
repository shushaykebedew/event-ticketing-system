import { useState } from 'react';

/** The current page, returning to 1 whenever `resetKey` (the filters) changes. */
export function usePageState(resetKey = '') {
  const [state, setState] = useState({ key: resetKey, page: 1 });
  const page = state.key === resetKey ? state.page : 1;
  const setPage = (next: number) => setState({ key: resetKey, page: next });
  return [page, setPage] as const;
}
