import { ArrowLeft, SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-10">
      <Card>
        <CardContent className="flex flex-col items-center text-center gap-4 p-8">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <SearchX className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              404 · Page Not Found
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              We couldn&rsquo;t find that page
            </h1>
            <p className="text-sm text-ink-muted">
              The link may be broken or the page may have moved.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button asChild variant="outline">
              <Link to="/">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back Home
              </Link>
            </Button>
            <Button asChild>
              <Link to="/events">Browse Events</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
