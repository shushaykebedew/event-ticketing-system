import { Card, CardContent } from '../../../components/ui/Card';
import { Skeleton } from '../../../components/ui/Skeleton';

export function EventDetailSkeleton() {
  return (
    <div
      data-motion-region
      role="status"
      aria-label="Loading event details"
      aria-busy="true"
      className="space-y-6"
    >
      <div className="rounded-2xl sm:rounded-3xl border border-outline-variant bg-surface-card p-5 sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-36 rounded-full" />
            </div>
            <Skeleton className="h-9 w-5/6 sm:h-11" />
            <div className="flex gap-5 pt-1">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <Skeleton className="aspect-[16/10] w-full rounded-xl sm:rounded-2xl" />
          </div>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-7">
        <div className="min-w-0 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 2 }, (_, index) => (
              <div
                key={index}
                className="flex gap-3.5 rounded-2xl border border-outline-variant bg-surface-card p-4 sm:p-5"
              >
                <Skeleton className="size-10 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-3 w-3/5" />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-outline-variant bg-surface-card p-5 sm:p-6 space-y-3">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>

        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex justify-between gap-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-8 w-32" />
              </div>
              <Skeleton className="size-11 rounded-full" />
            </div>
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-12 w-full" />
            <div className="flex justify-between gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-24" />
            </div>
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
