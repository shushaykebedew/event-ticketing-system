import { Card, CardContent } from '../../../components/ui/Card';
import { Skeleton } from '../../../components/ui/Skeleton';

export function EventCardSkeleton() {
  return (
    <Card aria-hidden="true" className="h-full min-w-0 overflow-hidden">
      <Skeleton className="aspect-[4/3] w-full sm:aspect-video rounded-none" />
      <CardContent className="flex min-w-0 flex-col gap-1.5 p-2.5 sm:gap-2.5 sm:p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 sm:flex-nowrap">
          <Skeleton className="h-3 w-20 max-w-full sm:w-24" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-4/5 sm:h-5" />
          <Skeleton className="h-3.5 w-3/5" />
        </div>
        <div className="flex min-w-0 items-center justify-between gap-1 border-t border-outline-variant/70 pt-2 sm:gap-2 sm:pt-2.5">
          <Skeleton className="h-3.5 w-20 max-w-full sm:h-4 sm:w-24" />
          <Skeleton className="hidden size-5 shrink-0 rounded-full min-[360px]:block sm:size-7" />
        </div>
      </CardContent>
    </Card>
  );
}
