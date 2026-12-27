import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

import { AuthenticatedLayout } from '../layouts/AuthenticatedLayout';
import { PublicContainer, PublicLayout } from '../layouts/PublicLayout';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ProtectedRoute } from '../../features/auth/components/ProtectedRoute';
import { PublicOnlyRoute } from '../../features/auth/components/PublicOnlyRoute';
import { AuthDialog } from '../../features/auth/components/AuthDialog';
import { getAuthBackground, getAuthMode } from '../../features/auth/utils/authDialog';
import { ProfilePage } from '../../features/auth/pages/ProfilePage';
import { UsersPage } from '../../features/users/pages/UsersPage';
import { UserDetailPage } from '../../features/users/pages/UserDetailPage';
import { BrowseEventsPage } from '../../features/events/pages/BrowseEventsPage';
import { EventDetailsPage } from '../../features/events/pages/EventDetailsPage';
import { EventDiscoveryPage } from '../../features/events/pages/EventDiscoveryPage';
import { CreateEventPage } from '../../features/organizer/pages/CreateEventPage';
import { EditEventPage } from '../../features/organizer/pages/EditEventPage';
import { OrganizerDashboardPage } from '../../features/organizer/pages/OrganizerDashboardPage';
import { OrganizerEventDetailPage } from '../../features/organizer/pages/OrganizerEventDetailPage';
import { OrganizerEventsPage } from '../../features/organizer/pages/OrganizerEventsPage';
import { OrganizerTicketDetailPage } from '../../features/organizer/pages/OrganizerTicketDetailPage';
import { OrganizerTicketsPage } from '../../features/organizer/pages/OrganizerTicketsPage';
import { AdminCheckInDetailPage } from '../../features/admin/pages/AdminCheckInDetailPage';
import { AdminPurchaseDetailPage } from '../../features/admin/pages/AdminPurchaseDetailPage';
import { SystemAdminOperationsPage } from '../../features/admin/pages/SystemAdminOperationsPage';
import { CheckoutPage } from '../../features/purchases/pages/CheckoutPage';
import { MyTicketsPage } from '../../features/tickets/pages/MyTicketsPage';
import { TicketDetailPage } from '../../features/tickets/pages/TicketDetailPage';

// Only door staff need the camera scanner library, so load it on demand.
const DoorStaffCheckInPage = lazy(async () => {
  const page = await import(
    '../../features/checkins/pages/DoorStaffCheckInPage'
  );
  return { default: page.DoorStaffCheckInPage };
});

const ROUTE_TITLES: ReadonlyArray<readonly [RegExp, string]> = [
  [/^\/$/, 'Discover Events'],
  [/^\/events$/, 'Browse Events'],
  [/^\/events\/[^/]+$/, 'Event Details'],
  [/^\/login$/, 'Sign In'],
  [/^\/register$/, 'Create Account'],
  [/^\/attendee\/events$/, 'Browse Events'],
  [/^\/attendee\/checkout$/, 'Checkout'],
  [/^\/attendee\/tickets$/, 'My Tickets'],
  [/^\/attendee\/tickets\/[^/]+$/, 'Ticket Pass'],
  [/^\/attendee\/profile$/, 'Profile Settings'],
  [/^\/organizer\/dashboard$/, 'Organizer Overview'],
  [/^\/organizer\/events$/, 'Manage Events'],
  [/^\/organizer\/events\/new$/, 'Create Event'],
  [/^\/organizer\/events\/[^/]+$/, 'Event Details'],
  [/^\/organizer\/events\/[^/]+\/edit$/, 'Edit Event'],
  [/^\/organizer\/events\/[^/]+\/tickets$/, 'Event Tickets'],
  [/^\/organizer\/tickets$/, 'Tickets & Attendees'],
  [/^\/organizer\/tickets\/\d+$/, 'Ticket Details'],
  [/^\/organizer\/users$/, 'Users & Staff'],
  [/^\/organizer\/users\/\d+$/, 'User Details'],
  [/^\/organizer\/operations$/, 'Purchases & Check-ins'],
  [/^\/organizer\/operations\/purchases\/\d+$/, 'Purchase Details'],
  [/^\/organizer\/operations\/check-ins\/\d+$/, 'Check-In Details'],
  [/^\/organizer\/profile$/, 'Profile Settings'],
  [/^\/door-staff\/check-in$/, 'Gate Check-In'],
  [/^\/door-staff\/profile$/, 'Profile Settings'],
];

function getDocumentTitle(pathname: string): string {
  const match = ROUTE_TITLES.find(([pattern]) => pattern.test(pathname));
  return match ? `${match[1]} · ETS` : 'ETS — Event Ticketing System';
}

export function AppRouter() {
  const location = useLocation();
  const authMode = getAuthMode(location.pathname);
  // Sign-in opens as a dialog over the public page it was requested from.
  const background = getAuthBackground(location);

  useEffect(() => {
    document.title = getDocumentTitle(location.pathname);
    if (!background) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [location.pathname, background]);

  return (
    <>
      <Routes location={background ?? location}>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<EventDiscoveryPage />} />
          <Route element={<PublicContainer />}>
            <Route path="/events" element={<BrowseEventsPage />} />
            <Route path="/events/:slug" element={<EventDetailsPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['attendee']} />}>
          <Route element={<AuthenticatedLayout />}>
            <Route path="/attendee/events" element={<BrowseEventsPage />} />
            <Route path="/attendee/checkout" element={<CheckoutPage />} />
            <Route path="/attendee/tickets" element={<MyTicketsPage />} />
            <Route
              path="/attendee/tickets/:code"
              element={<TicketDetailPage />}
            />
            <Route
              path="/attendee/profile"
              element={<ProfilePage />}
            />
            <Route
              path="/attendee/*"
              element={<Navigate to="/attendee/events" replace />}
            />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['organizer']} />}>
          <Route element={<AuthenticatedLayout />}>
            <Route
              path="/organizer/dashboard"
              element={<OrganizerDashboardPage />}
            />
            <Route
              path="/organizer/events"
              element={<OrganizerEventsPage />}
            />
            <Route
              path="/organizer/events/new"
              element={<CreateEventPage />}
            />
            <Route
              path="/organizer/events/:slug"
              element={<OrganizerEventDetailPage />}
            />
            <Route
              path="/organizer/events/:slug/edit"
              element={<EditEventPage />}
            />
            <Route
              path="/organizer/events/:slug/tickets"
              element={<OrganizerTicketsPage />}
            />
            <Route
              path="/organizer/tickets"
              element={<OrganizerTicketsPage />}
            />
            <Route
              path="/organizer/tickets/:ticketId"
              element={<OrganizerTicketDetailPage />}
            />
            <Route
              path="/organizer/users"
              element={<UsersPage />}
            />
            <Route
              path="/organizer/users/:userId"
              element={<UserDetailPage />}
            />
            <Route
              path="/organizer/operations"
              element={<SystemAdminOperationsPage />}
            />
            <Route
              path="/organizer/operations/purchases/:purchaseId"
              element={<AdminPurchaseDetailPage />}
            />
            <Route
              path="/organizer/operations/check-ins/:checkInId"
              element={<AdminCheckInDetailPage />}
            />
            <Route
              path="/organizer/profile"
              element={<ProfilePage />}
            />
            <Route
              path="/organizer/*"
              element={<Navigate to="/organizer/dashboard" replace />}
            />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['door_staff']} />}>
          <Route element={<AuthenticatedLayout />}>
            <Route
              path="/door-staff/check-in"
              element={
                <Suspense fallback={<LoadingSpinner fullPage />}>
                  <DoorStaffCheckInPage />
                </Suspense>
              }
            />
            <Route
              path="/door-staff/profile"
              element={<ProfilePage />}
            />
            <Route
              path="/door-staff/*"
              element={<Navigate to="/door-staff/check-in" replace />}
            />
          </Route>
        </Route>

        <Route element={<PublicLayout />}>
          <Route element={<PublicContainer />}>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>

      {authMode && (
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<AuthDialog mode="login" />} />
            <Route path="/register" element={<AuthDialog mode="register" />} />
          </Route>
        </Routes>
      )}
    </>
  );
}
