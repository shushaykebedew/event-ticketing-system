import { Outlet } from 'react-router-dom';

import { RouteMotion } from '../../components/motion/RouteMotion';
import { EventsFooter } from '../../features/events/components/EventsFooter';
import { EventsNavbar } from '../../features/events/components/EventsNavbar';

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-surface text-ink antialiased flex flex-col">
      <EventsNavbar />
      <main className="flex-1 flex flex-col">
        <RouteMotion>
          <Outlet />
        </RouteMotion>
      </main>
      <EventsFooter />
    </div>
  );
}

/** Centers pages that, unlike the landing page, have no full-width sections. */
export function PublicContainer() {
  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <Outlet />
    </div>
  );
}
