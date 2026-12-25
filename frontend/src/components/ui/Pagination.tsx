import { Button } from './Button';

/** Must match the API's default page size. */
export const PAGE_SIZE = 20;

interface PaginationProps {
  page: number;
  count: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, count, onChange }: PaginationProps) {
  if (count <= PAGE_SIZE) {
    return null;
  }

  const totalPages = Math.ceil(count / PAGE_SIZE);
  // Deleting the last row of the last page leaves `page` past the end.
  const current = Math.min(page, totalPages);
  const first = (current - 1) * PAGE_SIZE + 1;
  const last = Math.min(current * PAGE_SIZE, count);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted"
    >
      <span className="tabular-nums">
        Showing {first}–{last} of {count}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={current <= 1}
          onClick={() => onChange(current - 1)}
        >
          Previous
        </Button>
        <span className="tabular-nums">
          Page {current} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={current >= totalPages}
          onClick={() => onChange(current + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
