import type { Page } from '../../types/api';
import { apiClient } from './client';

/** For pickers that must offer every option, not one screen of them. */
export async function fetchAllPages<T>(url: string): Promise<T[]> {
  const results: T[] = [];
  let page = 1;
  let hasNext = true;

  while (hasNext) {
    const { data } = await apiClient.get<Page<T>>(url, {
      params: { page, page_size: 100 },
    });
    results.push(...data.results);
    hasNext = data.next !== null;
    page += 1;
  }

  return results;
}
