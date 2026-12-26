import { useLayoutEffect, useRef } from 'react';
import { blurReveal } from '../../../components/motion/blurReveal';
import type { PublicEvent } from '../types';
import { EventCard } from './EventCard';
import { EventCardSkeleton } from './EventCardSkeleton';

interface EventGridProps {
  events?: PublicEvent[];
  isLoading?: boolean;
}

export function EventGrid({ events = [], isLoading = false }: EventGridProps) {
  const grid = useRef<HTMLDivElement>(null);
  const ready = !isLoading && events.length > 0;

  useLayoutEffect(() => {
    if (!grid.current || !ready) return;
    const targets = Array.from(grid.current.children).filter(
      (element): element is HTMLElement => element instanceof HTMLElement,
    );
    // Do not restart a full-page reveal on each search keystroke/sort change.
    return blurReveal(targets.slice(0, 9), { duration: 0.82, stagger: 0.065, blur: 7 });
  }, [ready]);

  return (
    <div ref={grid} data-motion-region role={isLoading ? "status" : undefined} aria-busy={isLoading} aria-label={isLoading ? 'Loading upcoming events' : undefined} className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 xl:grid-cols-4">
      {isLoading
        ? Array.from({ length: 8 }, (_, index) => <EventCardSkeleton key={index} />)
        : events.map((event) => <EventCard key={event.id} event={event} />)}
    </div>
  );
}
