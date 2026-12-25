import { Card, CardContent } from './Card';
import { Skeleton } from './Skeleton';

export function TableSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}
