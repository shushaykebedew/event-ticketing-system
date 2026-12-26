import { Card, CardContent } from '../../../components/ui/Card';
import { Skeleton } from '../../../components/ui/Skeleton';

export function EventDetailSkeleton() {
  return (
    <div data-motion-region role="status" aria-label="Loading event details" aria-busy="true" className="space-y-6 sm:space-y-7">
      <div className="space-y-3">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-10 w-3/4 sm:h-12" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,350px)] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:gap-y-7">
        <div className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-1">
          <Skeleton className="aspect-video w-full rounded-xl sm:rounded-2xl" />
          <div className="grid gap-5 rounded-xl bg-surface-card p-4 sm:grid-cols-2 sm:p-5">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="flex gap-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2"><Skeleton className="h-3 w-20" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-3 w-3/5" /></div>
              </div>
            ))}
          </div>
        </div>
        <Card className="border-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex justify-between gap-4"><div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-8 w-32" /></div><Skeleton className="size-11 rounded-full" /></div>
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-12 w-full" />
            <div className="flex justify-between gap-3"><Skeleton className="h-4 w-24" /><Skeleton className="h-6 w-24" /></div>
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
        <div className="space-y-3 lg:col-start-1 lg:row-start-2"><Skeleton className="h-6 w-40" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" /></div>
      </div>
    </div>
  );
}
