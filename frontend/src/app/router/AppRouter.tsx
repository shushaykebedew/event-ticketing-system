import { lazy, Suspense } from 'react';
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
import { BrowseEventsPage } from '../../features/events/pages/BrowseEventsPage';
import { EventDetailsPage } from '../../features/events/pages/EventDetailsPage';
import { EventDiscoveryPage } from '../../features/events/pages/EventDiscoveryPage';
import { CreateEventPage } from '../../features/organizer/pages/CreateEventPage';
import { EditEventPage } from '../../features/organizer/pages/EditEventPage';
import { OrganizerDashboardPage } from '../../features/organizer/pages/OrganizerDashboardPage';
import { OrganizerEventsPage } from '../../features/organizer/pages/OrganizerEventsPage';
import { OrganizerTicketsPage } from '../../features/organizer/pages/OrganizerTicketsPage';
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

export function AppRouter() {
  const location = useLocation();
  const authMode = getAuthMode(location.pathname);
  // Sign-in opens as a dialog over the public page it was requested from.
  const background = getAuthBackground(location);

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
              path="/organizer/users"
              element={<UsersPage />}
            />
            <Route
              path="/organizer/operations"
              element={<SystemAdminOperationsPage />}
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
