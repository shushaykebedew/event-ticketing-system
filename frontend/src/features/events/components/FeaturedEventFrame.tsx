import { type ComponentPropsWithRef, type ReactNode } from 'react';
import { cn } from '../../../lib/utils';

type FeaturedEventFrameProps = ComponentPropsWithRef<'section'> & {
  media: ReactNode;
};

export function FeaturedEventFrame({ media, children, className, ...props }: FeaturedEventFrameProps) {
  return (
    <section
      {...props}
      data-motion-region
      className={cn('relative isolate grid min-h-80 overflow-hidden rounded-3xl bg-navy text-white ring-1 ring-white/10 md:min-h-0 md:grid-cols-2', className)}
    >
      <div className="relative z-10 flex min-w-0 flex-col justify-end gap-2 p-4 pt-20 md:justify-center md:gap-1.5 md:p-4">
        {children}
      </div>
      <div className="absolute inset-0 -z-10 md:relative md:z-auto md:min-h-44">
        {media}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-navy via-navy/95 via-55% to-navy/5 md:hidden" />
    </section>
  );
}
