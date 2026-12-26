import { Skeleton } from '../../../components/ui/Skeleton';
import { FeaturedEventFrame } from './FeaturedEventFrame';

export function FeaturedEventSkeleton() {
  return (
    <FeaturedEventFrame role="status" aria-label="Loading featured event" aria-busy="true" media={<Skeleton className="absolute inset-0 rounded-none bg-navy-soft" />}>
      <Skeleton className="h-3.5 w-28 bg-white/15" />
      <Skeleton className="h-8 w-3/4 bg-white/15" />
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-full bg-white/15" />
        <Skeleton className="hidden h-3.5 w-4/5 bg-white/15 md:block" />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 md:block md:space-y-2">
        <Skeleton className="h-3.5 w-28 bg-white/15 md:w-36" />
        <Skeleton className="h-3.5 w-32 bg-white/15 md:w-44" />
      </div>
      <div className="mt-2 flex items-center gap-4">
        <Skeleton className="h-10 w-28 bg-white/20" />
        <Skeleton className="h-4 w-20 bg-white/15" />
      </div>
    </FeaturedEventFrame>
  );
}
